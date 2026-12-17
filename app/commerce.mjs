// Stateless storefront rules shared by cards, detail, bag, search and checkout.
const keywords = {
  leather: "jacket outerwear burgundy maroon",
  knit: "jumper knitwear wool white winter",
  dress: "red occasion evening dresses",
  linen: "green summer shirts",
  crescent: "handbag purse brown accessory bags",
  blazer: "jacket outerwear tailoring beige neutral",
  trousers: "pants slacks unisex men women",
  chore: "outerwear workwear blue",
  poplin: "cotton blouse",
};

export function matches(product, query) {
  const words = query.toLowerCase().replace(/[’\x27]s\b/g, "").trim().split(/\s+/).filter(Boolean);
  const text = [product.name, product.brand, product.type, product.color, product.category, product.description, keywords[product.image]]
    .join(" ").toLowerCase();
  const terms = text.split(/[^a-z0-9]+/);
  return words.every((word) =>
    terms.some((term) => term.startsWith(word) || term + "s" === word),
  );
}

export function listProducts(products, { category, size, sort, query = "" } = {}) {
  const list = products.filter((item) =>
    (!category || item.category === category ||
      (item.category === "Unisex" && ["Men", "Women"].includes(category))) &&
    (!size || item.sizes.includes(size)) &&
    matches(item, query),
  );
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  return list;
}

export const variant = (item) => item.image + "/" + item.size;

export function grouped(items) {
  const groups = new Map();
  for (const item of items) {
    const key = variant(item);
    if (!groups.has(key)) groups.set(key, { key, item, count: 0 });
    groups.get(key).count++;
  }
  return Array.from(groups.values());
}

export function addItems(bag, product, size, quantity) {
  if (!product.sizes.includes(size) || !Number.isSafeInteger(quantity) || quantity < 1) return bag;
  return [...bag, ...Array.from({ length: quantity }, () => ({ ...product, size }))];
}

export function resizeLine(bag, key, size) {
  return bag.map((p) => variant(p) === key && p.sizes.includes(size) ? { ...p, size } : p);
}

export function removeOne(bag, key) {
  const index = bag.findIndex((item) => variant(item) === key);
  return index < 0 ? bag : bag.filter((_, i) => i !== index);
}

export function quoteOrder(bag, shipping = 0, code = "") {
  const subtotal = bag.reduce((sum, p) => sum + p.price, 0);
  const savings = code.trim().toUpperCase() === "OPEN10" ? Math.round(subtotal / 10) : 0;
  return { subtotal, shipping, savings, amount: subtotal + shipping - savings };
}
