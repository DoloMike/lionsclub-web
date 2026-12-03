// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
import { AnnouncementBanner } from "@/components/AnnouncementBanner";

afterEach(() => { cleanup(); route.pathname = "/"; });
describe("shared announcement banner", () => {
  it("renders campaign-specific copy, details and actions", () => {
    render(<AnnouncementBanner label="Membership dues" headline="2027 membership dues are open"
      summary="$55.00 per member." details={<p>Contact the treasurer for help.</p>}
      actions={<a href="/dues">Pay dues</a>} />);
    expect(screen.getByRole("region", { name: "Membership dues" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pay dues" })).toHaveAttribute("href", "/dues");
    expect(screen.getByText("Contact the treasurer for help.")).toBeInTheDocument();
  });
  it.each(["/dues", "/dues/receipt", "/thank-you", "/admin/users", "/auth/complete"])(
    "omits the announcement on excluded route %s", pathname => {
      route.pathname = pathname;
      const { container } = render(<AnnouncementBanner label="Membership dues" headline="Pay dues"
        hideOnPaths={["/dues", "/thank-you", "/admin", "/auth"]} />);
      expect(container.firstChild).toBeNull();
    });
  it("restores the announcement after navigating away from an excluded route", () => {
    route.pathname = "/dues";
    const props = { label: "Membership dues", headline: "Pay dues", hideOnPaths: ["/dues"] };
    const { rerender } = render(<AnnouncementBanner {...props} />);
    expect(screen.queryByRole("region")).toBeNull();
    route.pathname = "/events";
    rerender(<AnnouncementBanner {...props} />);
    expect(screen.getByRole("region")).toBeInTheDocument();
  });
});
