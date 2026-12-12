import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AuthGate } from "@/components/AuthGate";
import { signIn } from "@/lib/session";
import { mockRouter } from "@/test/router";

afterEach(cleanup);

describe("AuthGate", () => {
  it("sends a signed-out user to the login page without showing the content", async () => {
    render(
      <AuthGate>
        <p>Secret content</p>
      </AuthGate>,
    );

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/login/"));
    expect(screen.queryByText("Secret content")).toBeNull();
  });

  it("shows the content to a signed-in user", async () => {
    await signIn("ada@example.com");
    render(
      <AuthGate>
        <p>Secret content</p>
      </AuthGate>,
    );

    expect(await screen.findByText("Secret content")).toBeTruthy();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
