-- Ultimul Județ: database schema (PostgreSQL 14+ / Supabase)
-- Safe to run more than once, and upgrades databases created by earlier versions.

create table if not exists rounds (
  id           serial primary key,
  number       int not null unique,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  closed_at    timestamptz,
  eliminated_county text,          -- null if the round had no votes
  total_votes  int
);
create index if not exists rounds_open_idx on rounds (number desc) where closed_at is null;

-- One row per browser that has voted. voter_hash = HMAC of the random ID in the
-- browser's signed cookie; the cookie value itself is never stored.
create table if not exists voters (
  voter_hash  text primary key,
  home_county text not null,       -- chosen on the first vote, then fixed
  created_at  timestamptz not null default now()
);

create table if not exists votes (
  id            bigserial primary key,
  round_id      int not null references rounds(id),
  target_county text not null,     -- county voted out
  home_county   text not null,     -- voter's own county (self-declared)
  voter_hash    text,              -- one vote per browser per round (unique index below)
  ip_hash       text not null,     -- salted hash of the IP, used only for the per-IP cap
  created_at    timestamptz not null default now()
);
create index if not exists votes_round_target_idx on votes (round_id, target_county);
create index if not exists votes_round_created_idx on votes (round_id, created_at desc);
create index if not exists votes_round_ip_idx on votes (round_id, ip_hash);

create table if not exists comments (
  id            bigserial primary key,
  vote_id       bigint not null unique references votes(id) on delete cascade,
  round_id      int not null references rounds(id),
  target_county text not null,
  body          text not null check (char_length(body) between 1 and 280),
  laughs        int not null default 0,
  hidden        boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists comments_round_funny_idx on comments (round_id, laughs desc, id desc) where not hidden;
create index if not exists comments_round_new_idx on comments (round_id, id desc) where not hidden;
create index if not exists comments_target_idx on comments (target_county, round_id);

create table if not exists laughs (
  comment_id bigint not null references comments(id) on delete cascade,
  voter_hash text,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);

-- Upgrade from the first version (one vote per IP): identity moves to voter_hash.
alter table votes  add column if not exists voter_hash text;
alter table laughs add column if not exists voter_hash text;
update votes  set voter_hash = 'ip:' || ip_hash where voter_hash is null;
update laughs set voter_hash = 'ip:' || ip_hash where voter_hash is null;
alter table votes  alter column voter_hash set not null;
alter table laughs alter column voter_hash set not null;
alter table votes  drop constraint if exists votes_round_id_ip_hash_key;
alter table laughs drop constraint if exists laughs_pkey;
create unique index if not exists votes_round_voter_uq on votes (round_id, voter_hash);
create unique index if not exists laughs_comment_voter_uq on laughs (comment_id, voter_hash);
create index if not exists laughs_comment_ip_idx on laughs (comment_id, ip_hash);

-- Reports of comments ("Raportează"), required for user content under the EU Digital Services Act.
create table if not exists reports (
  id          bigserial primary key,
  comment_id  bigint not null references comments(id) on delete cascade,
  voter_hash  text not null,          -- who reported (pseudonymous), one report per comment each
  reason      text not null,
  details     text not null default '' check (char_length(details) <= 500),
  status      text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  created_at  timestamptz not null default now(),
  unique (comment_id, voter_hash)
);
create index if not exists reports_open_idx on reports (created_at desc) where status = 'open';
alter table comments add column if not exists hidden_reason text;

-- Data minimisation: the IP hash is only needed while a round is open (per-IP cap).
-- The app clears it when a round closes; this catches rounds closed before that existed.
update votes v set ip_hash = 'purged'
from rounds r where v.round_id = r.id and r.closed_at is not null and v.ip_hash <> 'purged';
update laughs l set ip_hash = 'purged'
from comments c join rounds r on r.id = c.round_id
where l.comment_id = c.id and r.closed_at is not null and l.ip_hash <> 'purged';

-- How a tie for most votes was decided (filled when the round closes).
alter table rounds add column if not exists tie_counties text[];  -- all counties tied for most votes
alter table rounds add column if not exists tie_break text;       -- 'laughs' or 'first'
alter table rounds add column if not exists tie_votes int;        -- the tied vote count
alter table rounds add column if not exists tie_laughs int;       -- 😆 on the eliminated county's best comment

-- Automatic Facebook post for each closed round (see lib/facebook.ts).
alter table rounds add column if not exists fb_post_id text;
alter table rounds add column if not exists fb_posted_at timestamptz;
alter table rounds add column if not exists fb_attempts int not null default 0;
alter table rounds add column if not exists fb_error text;
alter table rounds add column if not exists fb_claimed_at timestamptz;

-- Game settings edited from /admin (round lengths, first round start). Values are JSON.
create table if not exists settings (
  key   text primary key,
  value text not null
);

-- Supabase: these tables are only accessed from the server with the
-- connection string, so lock them away from the public REST API.
alter table rounds   enable row level security;
alter table voters   enable row level security;
alter table votes    enable row level security;
alter table comments enable row level security;
alter table laughs   enable row level security;
alter table reports  enable row level security;
alter table settings enable row level security;
