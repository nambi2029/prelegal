import { vi } from "vitest";

// The router that `useRouter()` returns in tests (see src/test/setup.ts).
export const mockRouter = {
  replace: vi.fn(),
  push: vi.fn(),
};
