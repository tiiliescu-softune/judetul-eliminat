import { ogImage, OG_SIZE } from "@/lib/og";
import { countyHeadline, siteHeadline } from "@/lib/share-data";
import { codeFromSlug } from "@/lib/counties";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Ultimul Județ – situația județului";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const code = codeFromSlug((await params).slug);
  return ogImage(code ? await countyHeadline(code) : await siteHeadline());
}
