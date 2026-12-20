import { storyImage } from "@/lib/og";
import { siteHeadline } from "@/lib/share-data";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Instagram Story image for the game (no specific county). */
export async function GET() {
  return storyImage({ ...(await siteHeadline()), site: new URL(siteUrl()).host });
}
