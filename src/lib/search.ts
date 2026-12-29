/** Accent-insensitive normalization: "Mbappé" -> "mbappe", "Ødegaard" -> "odegaard". */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/gi, 'o').replace(/æ/gi, 'ae').replace(/ß/gi, 'ss')
    .replace(/đ/gi, 'd').replace(/ł/gi, 'l').replace(/þ/gi, 'th')
    .toLowerCase()
    .trim();
}

export function matchesQuery(haystacks: (string | undefined)[], query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const terms = q.split(/\s+/);
  const hay = haystacks.filter(Boolean).map((h) => normalizeText(h as string)).join(' ');
  return terms.every((t) => hay.includes(t));
}
