import type { ListingQuery } from "./types";

export type SP = Promise<Record<string, string | string[] | undefined>>;

export async function toQuery(sp: SP): Promise<ListingQuery> {
  const raw = await sp;
  const q: ListingQuery = {};
  for (const [k, v] of Object.entries(raw)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (val != null && val !== "") q[k] = val;
  }
  return q;
}
