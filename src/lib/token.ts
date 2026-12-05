// The access token lives only in memory: it is never written to localStorage / cookies,
// so an XSS bug can't read it back from storage and a page reload drops it
// (the HttpOnly refresh cookie then silently gets a new one).

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}
