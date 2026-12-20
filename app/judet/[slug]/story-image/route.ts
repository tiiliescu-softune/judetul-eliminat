import { storyImage } from "@/lib/og";
import { countyHeadline, siteHeadline } from "@/lib/share-data";
import { codeFromSlug, countySlug } from "@/lib/counties";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Instagram Story image for one county. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const code = codeFromSlug((await ctx.params).slug);
  const host = new URL(siteUrl()).host;
  if (!code) return storyImage({ ...(await siteHeadline()), site: host });
  return storyImage({ ...(await countyHeadline(code)), site: `${host}/judet/${countySlug(code)}` });
}
