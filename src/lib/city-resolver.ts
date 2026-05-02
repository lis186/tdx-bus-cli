import { CITY_CODES, CITY_LABELS, isCityCode, type CityCode } from '../data/cities.js';

export interface CityMatch {
  code: CityCode;
  reason: 'exact-code' | 'exact-zh' | 'exact-en' | 'alias' | 'prefix' | 'levenshtein';
  distance?: number;
}

/**
 * Resolve a user input string to a CityCode.
 * Tries (in order): exact code, exact Zh_tw, exact En, alias match, En prefix,
 * Levenshtein on En name (≤ 2 edits).
 *
 * Returns null if no match found.
 */
export function resolveCity(input: string): CityMatch | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. exact code match (case-insensitive)
  const lc = trimmed.toLowerCase();
  for (const code of CITY_CODES) {
    if (code.toLowerCase() === lc) return { code, reason: 'exact-code' };
  }

  // 2. exact Zh_tw / 3. exact En / 4. alias
  for (const code of CITY_CODES) {
    const lbl = CITY_LABELS[code];
    if (lbl.zh === trimmed) return { code, reason: 'exact-zh' };
    if (lbl.en.toLowerCase() === lc) return { code, reason: 'exact-en' };
    if (lbl.aliases.some((a) => a.toLowerCase() === lc)) return { code, reason: 'alias' };
  }

  // 5. En prefix (e.g. "Tao" → Taoyuan, "Hsin" → Hsinchu but ambiguous)
  const prefixMatches: CityCode[] = [];
  for (const code of CITY_CODES) {
    if (CITY_LABELS[code].en.toLowerCase().startsWith(lc)) prefixMatches.push(code);
  }
  if (prefixMatches.length === 1) return { code: prefixMatches[0]!, reason: 'prefix' };

  // 6. Levenshtein on En name, ≤ 2 edits
  let best: { code: CityCode; distance: number } | null = null;
  for (const code of CITY_CODES) {
    const dist = levenshtein(lc, CITY_LABELS[code].en.toLowerCase());
    if (dist <= 2 && (best === null || dist < best.distance)) {
      best = { code, distance: dist };
    }
  }
  if (best) return { code: best.code, reason: 'levenshtein', distance: best.distance };

  return null;
}

/** Re-export for command-line type narrowing. */
export { isCityCode };

/**
 * Iterative Levenshtein with O(min(a,b)) memory.
 * Suffices for short inputs (≤ ~30 chars) which is all we need for city names.
 */
function levenshtein(a: string, b: string): number {
  if (a.length > b.length) [a, b] = [b, a];

  let prev = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    const curr: number[] = [j];
    for (let i = 1; i <= a.length; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[i] = Math.min(
        (curr[i - 1] as number) + 1,
        (prev[i] as number) + 1,
        (prev[i - 1] as number) + cost
      );
    }
    prev = curr;
  }
  return prev[a.length] as number;
}
