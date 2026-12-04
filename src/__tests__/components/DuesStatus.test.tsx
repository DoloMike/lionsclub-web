// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
import { DuesStatus } from "@/components/dues/DuesStatus";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("silently syncs account membership without displaying a status box", async () => {
  const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ paid: true })));
  vi.stubGlobal("fetch", request);
  const { container } = render(<DuesStatus year={2027} paid={false} silent />);
  await waitFor(() => expect(router.refresh).toHaveBeenCalledOnce());
  expect(request).toHaveBeenCalledWith("/api/dues/status", { method: "POST" });
  expect(container.firstChild).toBeNull();
});
