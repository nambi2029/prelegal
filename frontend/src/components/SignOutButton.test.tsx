import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { SignOutButton } from "@/components/SignOutButton";
import { isSignedIn, signIn } from "@/lib/session";
import { mockRouter } from "@/test/router";

afterEach(cleanup);

describe("SignOutButton", () => {
  it("signs the user out and returns to the login page", async () => {
    const user = userEvent.setup();
    await signIn("ada@example.com");
    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/login/"));
    expect(await isSignedIn()).toBe(false);
  });
});
