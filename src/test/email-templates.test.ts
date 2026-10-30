import { describe, expect, it } from "vitest";
import { esc, isDeliverable, isStatusEmail, orderStatusEmail } from "@/lib/email/templates";

const info = { storeName: "Adire", customerName: "Ada", total: 5000, currency: "NGN", items: [{ name: "Gown", size: "M", quantity: 1, price: 5000 }], shortId: "AB12CD34" };

describe("email rules", () => {
  it("never emails sample example.com customers", () => {
    expect(isDeliverable("amaka@example.com")).toBe(false);
    expect(isDeliverable("ada@gmail.com")).toBe(true);
  });
  it("only making, shipped and delivered trigger customer status emails", () => {
    expect(isStatusEmail("new")).toBe(false);
    expect(["making", "shipped", "delivered"].every(isStatusEmail)).toBe(true);
  });
  it("delivered email says thank you", () => {
    expect(orderStatusEmail("delivered", info).subject).toContain("Thank you");
  });
  it("escapes customer-entered text", () => {
    expect(esc("<script>")).toBe("&lt;script&gt;");
  });
});
