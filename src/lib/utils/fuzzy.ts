function normalizeForFuzzy(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Folds common Indian/English transliteration spelling differences (double letters, ph->f, etc.). */
function phoneticFold(token: string): string {
  return token
    .toLowerCase()
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u");
}

/** Damerau-Levenshtein distance with fast exit for typo tolerance (handles swapped/missing/extra chars). */
export function damerauLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const dp: number[][] = Array.from({ length: la + 1 }, () =>
    new Array<number>(lb + 1).fill(0)
  );
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;

  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[la][lb];
}

function tokenMatchesTarget(queryToken: string, targetTokens: string[]): boolean {
  const foldedQuery = phoneticFold(queryToken);
  const maxDist = queryToken.length >= 7 ? 2 : queryToken.length >= 4 ? 1 : 0;

  for (const target of targetTokens) {
    if (target.includes(queryToken)) return true;
    const foldedTarget = phoneticFold(target);
    if (foldedTarget.includes(foldedQuery)) return true;

    if (maxDist > 0) {
      if (Math.abs(target.length - queryToken.length) <= maxDist) {
        if (damerauLevenshtein(queryToken, target) <= maxDist) return true;
      }
      if (Math.abs(foldedTarget.length - foldedQuery.length) <= maxDist) {
        if (damerauLevenshtein(foldedQuery, foldedTarget) <= maxDist) return true;
      }
      // Handle missing suffix letter like "kudremukh" vs "kudremukha" or prefix search typos
      if (target.length >= queryToken.length && queryToken.length >= 4) {
        const prefixSlice = target.slice(0, queryToken.length);
        if (damerauLevenshtein(queryToken, prefixSlice) <= 1) return true;
      }
    }
  }
  return false;
}

/**
 * Matches a user search query against text fields while tolerating common spelling mistakes,
 * swapped letters, missing double letters, and transliteration variants.
 */
export function matchesFuzzyQuery(
  query: string,
  fields: Array<string | null | undefined>
): boolean {
  const cleanQuery = normalizeForFuzzy(query);
  if (!cleanQuery) return true;

  const combined = normalizeForFuzzy(fields.filter(Boolean).join(" "));
  if (!combined) return false;
  if (combined.includes(cleanQuery)) return true;

  const queryTokens = cleanQuery.split(" ").filter(Boolean);
  const targetTokens = combined.split(" ").filter(Boolean);
  return queryTokens.every((token) => tokenMatchesTarget(token, targetTokens));
}

/** Ranks candidate items by similarity to a misspelled path or search phrase. */
export function rankBestMatches<T>(
  query: string,
  items: T[],
  getSearchText: (item: T) => string,
  limit = 4
): T[] {
  const cleanQuery = normalizeForFuzzy(query);
  if (!cleanQuery) return items.slice(0, limit);
  const queryTokens = cleanQuery.split(" ").filter(Boolean);

  return items
    .map((item) => {
      const text = normalizeForFuzzy(getSearchText(item));
      const targetTokens = text.split(" ").filter(Boolean);
      let score = 0;
      if (text.includes(cleanQuery)) score += 10;
      for (const qt of queryTokens) {
        if (tokenMatchesTarget(qt, targetTokens)) {
          score += 5;
        } else {
          let bestRatio = 0;
          for (const tt of targetTokens) {
            const dist = damerauLevenshtein(phoneticFold(qt), phoneticFold(tt));
            const maxLen = Math.max(qt.length, tt.length, 1);
            const sim = Math.max(0, 1 - dist / maxLen);
            if (sim > bestRatio) bestRatio = sim;
          }
          if (bestRatio >= 0.45) score += bestRatio * 3;
        }
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}
