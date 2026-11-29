import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StorefrontHome, type StorefrontProduct } from "@/components/storefront/StorefrontHome";
import { LAYOUTS } from "@/lib/store-layouts";

const store = { name: "Ada", slug: "ada", tagline: null, about: null, featured_product_id: null };
const product = (id: string, isAi: boolean): StorefrontProduct => ({
  id, name: `Dress ${id}`, description: null, price: 1000, currency: "NGN",
  product_images: [{ url: `https://img/${id}.jpg`, position: 0, is_ai: isAi }],
});

describe("AI photo label in the storefront", () => {
  for (const { id: layout } of LAYOUTS) {
    it(`labels AI cover photos and only those (${layout})`, () => {
      render(<StorefrontHome store={store} products={[product("a", true), product("b", false), product("c", false)]} layout={layout} preview />);
      expect(screen.getAllByRole("img", { name: "AI-generated photo" })).toHaveLength(1);
    });
  }

  it("shows no label when no photo is AI", () => {
    render(<StorefrontHome store={store} products={[product("a", false)]} layout="grid" preview />);
    expect(screen.queryByRole("img", { name: "AI-generated photo" })).toBeNull();
  });
});
