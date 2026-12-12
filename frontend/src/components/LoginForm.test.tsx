import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { LoginForm } from "@/components/LoginForm";
import { isSignedIn, signIn } from "@/lib/session";
import { mockRouter } from "@/test/router";

afterEach(cleanup);

describe("LoginForm", () => {
  it("signs in with any email and password and opens the app", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "anything");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/"));
    expect(await isSignedIn()).toBe(true);
  });

  it("requires an email and a password", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const button = screen.getByRole("button", { name: "Sign in" });
    expect(button.closest("form")!.checkValidity()).toBe(false);

    await user.click(button);

    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(await isSignedIn()).toBe(false);
  });

  it("rejects an email address that isn't valid", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "anything");

    expect(screen.getByRole("button", { name: "Sign in" }).closest("form")!.checkValidity()).toBe(
      false,
    );
  });

  it("disables the button while signing in", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "anything");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const button = await screen.findByRole("button", { name: "Signing in…" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it("sends an already signed-in user straight to the app", async () => {
    await signIn("ada@example.com");
    render(<LoginForm />);

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/"));
  });
});
