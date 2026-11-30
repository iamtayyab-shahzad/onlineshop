import { getSearchIndex } from "@/lib/catalog";

/**
 * Every product's public name, price and photo, for the suggestions shown while typing in search.
 * Public columns only (see src/lib/catalog.ts). Cached, so it costs almost nothing per visit.
 */
export async function GET() {
  const items = await getSearchIndex();
  return Response.json(items, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
