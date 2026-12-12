"use client";

import { useEffect, useState } from "react";

import { isSignedIn } from "@/lib/session";

/** Whether the user is signed in: `null` until it is known (just after mount). */
export function useSignedIn(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    isSignedIn().then((value) => {
      if (active) setSignedIn(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return signedIn;
}
