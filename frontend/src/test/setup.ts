import { beforeEach, vi } from "vitest";

// Components call useRouter() from next/navigation, which needs the Next.js
// app router. In tests it returns a stand-in whose calls can be checked.
vi.mock("next/navigation", async () => {
  const { mockRouter } = await import("@/test/router");
  return { useRouter: () => mockRouter };
});

beforeEach(() => {
  vi.clearAllMocks();
  // Start each test signed out. (Node-environment tests have no sessionStorage.)
  if (typeof sessionStorage !== "undefined") sessionStorage.clear();
});
