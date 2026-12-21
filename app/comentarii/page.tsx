import type { Metadata } from "next";
import Header from "@/components/Header";
import CommentsClient from "@/components/CommentsClient";
import { currentRound, eliminatedCounties, laughsLeft, listComments, myVote } from "@/lib/game";
import { LAUGHS_PER_ROUND } from "@/lib/config";
import { readIdentity } from "@/lib/identity";
import { COUNTY_BY_CODE } from "@/lib/counties";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cele mai amuzante motive – Ultimul Județ",
  description: "De ce vor românii să scoată un județ din joc? Cele mai amuzante motive, votate cu 😆.",
  // Filter/sort variants (?judet=…&sort=…) all point to the main page so they don't compete in search.
  alternates: { canonical: "/comentarii" },
};

type SP = Promise<{ judet?: string; sort?: string; scope?: string }>;

export default async function CommentsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const county = sp.judet && COUNTY_BY_CODE[sp.judet] ? sp.judet : null;
  const sort = sp.sort === "new" ? "new" : "funny";
  const scope = sp.scope === "all" ? "all" : "round";
  const { voterHash } = await readIdentity();
  const round = await currentRound();
  const eliminated = await eliminatedCounties();
  const data = await listComments({
    roundId: scope === "all" || !round ? null : round.id,
    county,
    sort,
    voterHash,
  });

  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      <CommentsClient
        key={`${county}-${sort}-${scope}`}
        initial={JSON.parse(JSON.stringify(data))}
        county={county}
        sort={sort}
        scope={scope}
        round={round?.number ?? null}
        votedThisRound={!!(round && (await myVote(round.id, voterHash)))}
        laughBudget={LAUGHS_PER_ROUND}
        laughsLeft={round ? await laughsLeft(round.id, voterHash) : 0}
        eliminated={eliminated.map((e) => e.code)}
      />
    </>
  );
}
