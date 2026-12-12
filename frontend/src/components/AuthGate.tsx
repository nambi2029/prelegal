"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { LOGIN_PATH } from "@/lib/routes";
import { useSignedIn } from "@/lib/useSignedIn";

// Shows its children only to a signed-in user and sends anyone else to the
// login page. This runs in the browser because the app is served as static
// files, so it is a convenience, not security: the page's HTML is public.
export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const signedIn = useSignedIn();

  useEffect(() => {
    if (signedIn === false) router.replace(LOGIN_PATH);
  }, [signedIn, router]);

  return signedIn ? children : null;
}
