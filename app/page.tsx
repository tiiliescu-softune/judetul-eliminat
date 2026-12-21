import Header from "@/components/Header";
import HomeClient from "@/components/HomeClient";
import AutoRefresh from "@/components/AutoRefresh";
import { gameState } from "@/lib/state";
import { guessCountyFromNetwork, readIdentity } from "@/lib/identity";
import { COUNTY_BY_CODE } from "@/lib/counties";
import { turnstileEnabled } from "@/lib/turnstile";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export const dynamic = "force-dynamic";

export default async function Home() {
  const state = await gameState((await readIdentity()).voterHash);
  return (
    <>
      <Header round={state.round?.number ?? null} gameOver={state.gameOver} />
      <HomeClient
        state={state}
        networkHome={state.myHome ? null : await guessCountyFromNetwork(new Set(Object.keys(COUNTY_BY_CODE)))}
        turnstileSiteKey={turnstileEnabled() ? process.env.TURNSTILE_SITE_KEY || null : null}
      />
      <AutoRefresh seconds={30} />
    </>
  );
}
