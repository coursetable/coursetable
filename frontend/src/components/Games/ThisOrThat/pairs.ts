import type { CatalogListing } from '../../../queries/api/catalog';
import { getWorkloadRatings } from '../../../utilities/course';

export const NUM_ROUNDS = 10;

export type GamePair = [CatalogListing, CatalogListing];

// Cross-listed listings share one course, so dedupe by course to avoid
// pairing a course with itself or counting it twice toward the minimum
export function getEligibleListings(
  searchData: CatalogListing[],
): CatalogListing[] {
  const seen = new Set<number>();
  return searchData.filter((l) => {
    if (l.school !== 'YC' || getWorkloadRatings(l.course, 'stat') === null)
      return false;
    if (seen.has(l.course.course_id)) return false;
    seen.add(l.course.course_id);
    return true;
  });
}

// Cards show workloads rounded to one decimal, so compare at that precision;
// otherwise e.g. 3.04 vs 2.96 would both show 3.0 but still have a "winner"
function displayedWorkload(listing: CatalogListing): number {
  return Number(getWorkloadRatings(listing.course, 'stat')!.toFixed(1));
}

// At least NUM_ROUNDS pairs with distinct displayed workloads must exist for
// selectPairs to fill every round without repeats
export function hasEnoughPairs(eligible: CatalogListing[]): boolean {
  if (eligible.length < 20) return false;
  const workloads = new Set(eligible.map(displayedWorkload));
  return workloads.size >= 2;
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export function selectPairs(eligible: CatalogListing[]): GamePair[] {
  const pool = shuffle(eligible).slice(0, 200);

  const pairs: { a: CatalogListing; b: CatalogListing; diff: number }[] = [];
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      if (displayedWorkload(pool[i]!) === displayedWorkload(pool[j]!)) continue;
      const wa = getWorkloadRatings(pool[i]!.course, 'stat')!;
      const wb = getWorkloadRatings(pool[j]!.course, 'stat')!;
      pairs.push({ a: pool[i]!, b: pool[j]!, diff: Math.abs(wa - wb) });
    }
  }
  if (pairs.length < NUM_ROUNDS) return [];

  pairs.sort((x, y) => y.diff - x.diff);

  // Split the ranked pairs into NUM_ROUNDS equal buckets (easiest first) and
  // sample one pair uniformly from each, so difficulty rises every round
  const bucketSize = Math.floor(pairs.length / NUM_ROUNDS);
  return Array.from({ length: NUM_ROUNDS }, (_, i) => {
    const idx = i * bucketSize + Math.floor(Math.random() * bucketSize);
    const { a, b } = pairs[idx]!;
    return (Math.random() < 0.5 ? [a, b] : [b, a]) as GamePair;
  });
}
