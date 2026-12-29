/** Share-link encoding: base64url(JSON {e:edition, f:formation, p:playerIds, b:bench, c:captain}) */
export interface SharedSquad {
  e: string;
  f: string;
  p: (string | null)[];
  b?: (string | null)[];
  c?: string | null;
  n?: string;
}

export function encodeSquad(s: SharedSquad): string {
  const json = JSON.stringify(s);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSquad(encoded: string): SharedSquad | null {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json) as SharedSquad;
    if (!parsed || typeof parsed.e !== 'string' || !Array.isArray(parsed.p)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function shareUrl(s: SharedSquad): string {
  return `${location.origin}${location.pathname}#/squad/${encodeSquad(s)}`;
}
