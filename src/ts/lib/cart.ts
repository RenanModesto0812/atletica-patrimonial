export type CartLine = {
  productId: string;
  nome: string;
  preco: number;
  tamanho: string;
  cor: string;
  qty: number;
  imagem: string;
};

const KEY = "patrimonial-cart-v1";

export function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartLine[];
  } catch {
    return [];
  }
}

export function saveCart(lines: CartLine[]): void {
  localStorage.setItem(KEY, JSON.stringify(lines));
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.preco * l.qty, 0);
}

export function addToCart(line: Omit<CartLine, "qty"> & { qty?: number }): CartLine[] {
  const lines = loadCart();
  const qty = line.qty ?? 1;
  const idx = lines.findIndex(
    (l) =>
      l.productId === line.productId &&
      l.tamanho === line.tamanho &&
      l.cor === line.cor,
  );
  if (idx >= 0) {
    lines[idx] = { ...lines[idx], qty: lines[idx].qty + qty };
  } else {
    lines.push({ ...line, qty });
  }
  saveCart(lines);
  return lines;
}

export function updateQty(productId: string, tamanho: string, cor: string, qty: number): CartLine[] {
  let lines = loadCart();
  if (qty <= 0) {
    lines = lines.filter(
      (l) => !(l.productId === productId && l.tamanho === tamanho && l.cor === cor),
    );
  } else {
    lines = lines.map((l) =>
      l.productId === productId && l.tamanho === tamanho && l.cor === cor
        ? { ...l, qty }
        : l,
    );
  }
  saveCart(lines);
  return lines;
}

export function clearCart(): void {
  saveCart([]);
}
