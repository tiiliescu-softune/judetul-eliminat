import { ogImage, OG_SIZE } from "@/lib/og";
import { siteHeadline } from "@/lib/share-data";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Ultimul Județ – harta județelor rămase în joc";

export default async function Image() {
  return ogImage(await siteHeadline());
}
