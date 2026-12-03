// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@/components/auth/useGoogleOAuthSignIn", () => ({ useGoogleOAuthSignIn: () => ({ pending: false, signIn: vi.fn() }) }));
import { ZeffyDuesForm } from "@/components/dues/ZeffyDuesForm";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function fillForm() {
  for (const [label, value] of [["Full name", "Test Member"], ["Email", "member@example.com"], ["Mailing address", "123 Test Street"], ["City", "Lewisport"], ["State / province", "KY"], ["ZIP / postal code", "42351"]]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}
describe("dues registration checkout handoff", () => {
  it("collects required contact details before offering a safe Zeffy link and optional embed", async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: "https://www.zeffy.com/ticketing/club-dues" })));
    vi.stubGlobal("fetch", request);
    render(<ZeffyDuesForm amount="$55.00" />); fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    const link = await screen.findByRole("link", { name: "Pay $55.00 securely with Zeffy" });
    expect(link).toHaveAttribute("href", "https://www.zeffy.com/ticketing/club-dues");
    expect(link).toHaveAttribute("target", "_blank"); expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const body = JSON.parse(request.mock.calls[0][1].body);
    expect(body).toMatchObject({ email: "member@example.com", line1: "123 Test Street", postal_code: "42351", country: "US" });
    expect(body.attemptId).toMatch(/^[0-9a-f-]{36}$/);
    expect(screen.queryByTitle("Lewisport Lions Club secure Zeffy dues checkout")).toBeNull();
    const details = screen.getByText("Prefer to pay on this page?").parentElement as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(screen.getByTitle("Lewisport Lions Club secure Zeffy dues checkout")).toHaveAttribute("src", "https://www.zeffy.com/embed/ticketing/club-dues"));
  });
  it("retains form details after a server failure and keeps a signed-in email read-only", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Please try again shortly." }), { status: 502 })));
    render(<ZeffyDuesForm amount="$55.00" email="member@example.com" />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("readonly"); fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please try again shortly.");
    expect(screen.getByLabelText("Mailing address")).toHaveValue("123 Test Street");
    expect(screen.getByRole("button", { name: "Continue to payment" })).not.toBeDisabled();
  });
});
