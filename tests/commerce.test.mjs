import { test } from "node:test";
import assert from "node:assert/strict";
import { products, categoryFor, brands, find } from "../app/catalog.js";
import { menus, listings, listingFor } from "../app/discovery.js";
import { listProducts, grouped, variant, addItems, resizeLine, removeOne, quoteOrder } from "../app/commerce.mjs";

const [bomber, sweater] = products;
const search = (query) => listProducts(products, { query }).map((p) => p.image);

test("search combines colour, material and category without matching women for men", () => {
  assert.deepEqual(search("  MEN  "), ["knit", "linen", "trousers", "chore"]);
  assert.deepEqual(search("Women's jacket"), ["leather", "blazer"]);
  assert.deepEqual(search("  sage shi "), ["linen"]);
  assert.deepEqual(search("brown bag"), ["crescent"]);
  assert.deepEqual(search("sweaters"), ["knit"]);
  assert.deepEqual(search("red dresses"), ["dress"]);
  assert.deepEqual(search("Nila Studio"), ["dress", "linen", "poplin"]);
  assert.deepEqual(search("women bottoms"), ["trousers"]);
  assert.deepEqual(search("not-an-item"), []);
  assert.deepEqual(search(" "), products.map((p) => p.image));
});

test("category, size and sorting preserve the original catalogue", () => {
  const original = products.slice();
  const category = categoryFor("/collection/men");
  assert.equal(category, "Men");
  assert.equal(categoryFor("/collection"), undefined);
  assert.deepEqual(listProducts(products, { category, size: "XS" }).map(p => p.image), ["linen", "trousers", "chore"]);
  assert.equal(listProducts(products, { sort: "low" })[0].image, "linen");
  assert.equal(listProducts(products, { sort: "high" })[0].image, "leather");
  assert.deepEqual(products, original);
});

test("every menu link has a unique route with stock in the selected department", () => {
  assert.equal(new Set(listings.map((l) => l.href)).size, listings.length);
  assert.deepEqual(menus.map((m) => m.label), ["Men", "Women", "Brands"]);
  for (const menu of menus) {
    const category = categoryFor(menu.href);
    const pool = listProducts(products, { category });
    assert.deepEqual(menu.groups.slice(-3).map((g) => g.title), ["Subcategories", "Outerwear", "Collections"]);
    assert.ok(menu.features.every((id) => pool.includes(find(id))));
    for (const { links } of menu.groups) {
      for (const { href, items } of links) {
        assert.deepEqual(listingFor(href).items, items);
        assert.ok(items.length && items.every((p) => pool.includes(p)), href);
      }
    }
    for (const type of ["Shirts", "Bottoms"]) {
      assert.ok(menu.groups.some((g) => g.links.some((l) => l.label === type)));
    }
  }
  assert.deepEqual(listingFor("/collection/women/shirts").items, [find("poplin")]);
  assert.deepEqual(listingFor("/collection/men/shirts").items, [find("linen")]);
  const byBrand = brands.flatMap((b) => listingFor("/brands/" + b.slug).items);
  assert.equal(byBrand.length, products.length);
  assert.deepEqual(new Set(byBrand), new Set(products));
});

test("bag rejects an unavailable size or invalid quantity", () => {
  assert.deepEqual(addItems([], bomber, "", 1), []);
  assert.deepEqual(addItems([], sweater, "XS", 1), []);
  for (const n of [-1, 0, 0.5, NaN]) assert.deepEqual(addItems([], sweater, "S", n), []);
});

test("sizes stay separate and merge when edited, without modifying the old bag", () => {
  const bag = addItems(addItems([], bomber, "S", 2), bomber, "M", 1);
  const key = variant(bag[0]);
  assert.deepEqual(grouped(bag).map((g) => g.count), [2, 1]);
  assert.deepEqual(resizeLine(bag, key, "invalid"), bag);
  const changed = resizeLine(bag, key, "M");
  assert.equal(grouped(changed)[0].count, 3);
  assert.equal(bag[0].size, "S");
  assert.equal(removeOne(bag, key).length, 2);
  assert.equal(removeOne(changed, key).length, 3);
});

test("checkout discounts merchandise only and retains delivery", () => {
  assert.deepEqual(quoteOrder([bomber], 199, " open10 "), {
    subtotal: 8990, shipping: 199, savings: 899, amount: 8290,
  });
  assert.equal(quoteOrder([bomber, sweater], 0, "bad").amount, 12980);
  assert.equal(quoteOrder([]).amount, 0);
});
