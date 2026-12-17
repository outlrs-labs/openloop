import { brands, brandPath, products, sections } from "./catalog.js";
import { listProducts } from "./commerce.mjs";

const collections = [
  { label: "Daily Uniform", slug: "daily-uniform", pieces: ["trousers", "linen", "chore", "poplin", "crescent"] },
  { label: "Soft Layers", slug: "soft-layers", pieces: ["knit", "linen", "blazer", "poplin"] },
  { label: "After Hours", slug: "after-hours", pieces: ["leather", "dress", "crescent", "trousers", "chore"] },
];

const features = {
  Men: ["chore", "linen"],
  Women: ["poplin", "dress"],
  Brands: ["leather", "chore"],
};

const brandLinks = brands.map(({ name }) => ({
  label: name, href: brandPath(name), items: products.filter((product) => product.brand === name),
}));

// The menu and the statically generated collection pages use the same lists.
// Only show groups stocked by the selected department.
function menu({ label, href }) {
  const all = label === "Brands";
  const pool = all ? products : listProducts(products, { category: label });
  const base = all ? "/collection" : href;
  const byType = (types) => types.map((type) => ({
    label: type,
    href: base + "/" + type.toLowerCase(),
    items: pool.filter((p) => p.type === type),
  })).filter((link) => link.items.length);

  const groups = [
    ...(all ? [{ title: "Brands", links: brandLinks }] : []),
    { title: "Subcategories", links: byType(["Shirts", "Bottoms", "Dresses", "Bags"]) },
    { title: "Outerwear", links: byType(["Jackets", "Blazers", "Knitwear"]) },
    {
      title: "Collections",
      links: collections.map(({ label, slug, pieces }) => ({
        label,
        href: base + "/" + slug,
        items: pool.filter((p) => pieces.includes(p.image)),
      })).filter((link) => link.items.length),
    },
  ].filter((group) => group.links.length);
  return { label, href, groups, features: features[label] };
}

export const menus = sections.filter(({ label }) => features[label]).map(menu);

export const listings = menus.flatMap(({ groups, label }) =>
  groups.flatMap((group) => group.links.map((link) => ({
    ...link,
    department: label === "Brands" ? null : label,
  }))),
);
export const listingFor = (path) => listings.find(({ href }) => href === path);
