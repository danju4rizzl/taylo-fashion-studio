import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CartItem = {
  productId: string;
  storeSlug: string;
  name: string;
  price: number;
  currency: string;
  size: string;
  quantity: number;
  image?: string | undefined;
};

type Cart = {
  items: CartItem[];
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (item: CartItem) => void;
  update: (i: number, qty: number) => void;
  remove: (i: number) => void;
  clear: (slug: string) => void;
};

const CartCtx = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("taylo-bag") || "[]"));
    } catch {}
  }, []);
  const save = (next: CartItem[]) => {
    setItems(next);
    localStorage.setItem("taylo-bag", JSON.stringify(next));
  };
  return (
    <CartCtx.Provider
      value={{
        items,
        open,
        setOpen,
        add: (item) => {
          const i = items.findIndex((x) => x.productId === item.productId && x.size === item.size);
          if (i >= 0) {
            const next = [...items];
            next[i] = { ...next[i]!, quantity: next[i]!.quantity + item.quantity };
            save(next);
          } else save([...items, item]);
          setOpen(true);
        },
        update: (i, qty) => save(items.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, qty) } : x))),
        remove: (i) => save(items.filter((_, j) => j !== i)),
        clear: (slug) => save(items.filter((x) => x.storeSlug !== slug)),
      }}
    >
      {children}
    </CartCtx.Provider>
  );
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
