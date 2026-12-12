// The user's sign-in state.
//
// For now sign-in is a stand-in: any email and password are accepted and a flag
// is kept in sessionStorage until the tab is closed. Nothing is checked on the
// server. The functions are async so that real authentication (calls to
// /api/auth/*) can replace this module without changing its callers.

export const SESSION_KEY = "prelegal.session";

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.sessionStorage;
}

export async function isSignedIn(): Promise<boolean> {
  return (storage()?.getItem(SESSION_KEY) ?? null) !== null;
}

export async function signIn(email: string): Promise<void> {
  storage()?.setItem(SESSION_KEY, JSON.stringify({ email }));
}

export async function signOut(): Promise<void> {
  storage()?.removeItem(SESSION_KEY);
}
