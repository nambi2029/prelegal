import { describe, expect, it } from "vitest";

import { isSignedIn, SESSION_KEY, signIn, signOut } from "@/lib/session";

describe("session", () => {
  it("starts signed out", async () => {
    expect(await isSignedIn()).toBe(false);
  });

  it("is signed in after signIn and keeps the email", async () => {
    await signIn("ada@example.com");
    expect(await isSignedIn()).toBe(true);
    expect(JSON.parse(sessionStorage.getItem(SESSION_KEY)!)).toEqual({
      email: "ada@example.com",
    });
  });

  it("is signed out after signOut", async () => {
    await signIn("ada@example.com");
    await signOut();
    expect(await isSignedIn()).toBe(false);
  });
});
