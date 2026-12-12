"use client";

import { useRouter } from "next/navigation";

import { LOGIN_PATH } from "@/lib/routes";
import { signOut } from "@/lib/session";

export function SignOutButton() {
  const router = useRouter();

  async function handleClick() {
    await signOut();
    router.replace(LOGIN_PATH);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted hover:bg-blotter hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen"
    >
      Sign out
    </button>
  );
}
