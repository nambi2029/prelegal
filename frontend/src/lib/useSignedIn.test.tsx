import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { signIn } from "@/lib/session";
import { useSignedIn } from "@/lib/useSignedIn";

afterEach(cleanup);

describe("useSignedIn", () => {
  it("is null until known, then false when signed out", async () => {
    const { result } = renderHook(() => useSignedIn());
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).toBe(false));
  });

  it("is true when signed in", async () => {
    await signIn("ada@example.com");
    const { result } = renderHook(() => useSignedIn());
    await waitFor(() => expect(result.current).toBe(true));
  });
});
