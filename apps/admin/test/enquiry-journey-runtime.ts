// Test-only adapter for Clerk's current session and Next's request lifecycle.
// Defined inside an app so pnpm resolves its declared framework dependencies.
import { vi } from 'vitest';

export const runtime = {
  clerkId: null as string | null,
  after: [] as Array<() => Promise<void>>,
};
vi.doMock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: runtime.clerkId }),
}));
vi.doMock('next/server', () => ({
  after: (task: () => Promise<void>) => runtime.after.push(task),
}));
vi.doMock('next/cache', () => ({ revalidatePath: vi.fn() }));
