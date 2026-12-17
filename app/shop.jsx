"use client";

import Link from "next/link";
import { useState } from "react";
import { LayoutGrid, Columns3, Plus, ArrowUpRight } from "lucide-react";
import { useStore } from "./store";
import { find, products, pages, sizes, money, brandPath } from "./catalog";
import { listProducts } from "./commerce.mjs";
import { Account, Checkout, Orders, Info } from "./service";
import { Gallery } from "./gallery";
import { Photo } from "./photo";
import { Rail, Grid } from "./rail";
import { Bag, Purchase } from "./purchase";

function SinglePiece({ product }) {
  const { setPanel } = useStore();
  const href = "/product/" + product.image;
  return (
    <article className="card singlePiece">
      <Link className="cardLink" href={href} aria-label={"View " + product.name}>
        <Photo p={product} variant="detail" />
      </Link>
      <div>
        <Link className="eyebrow" href={brandPath(product.brand)}>{product.brand}</Link>
        <h2><Link href={href}>{product.name}</Link></h2>
        <span className="price">{money(product.price)} · {product.color}</span>
        <p>{product.description}</p>
        <div className="pieceActions">
          <Link className="solid" href={href}>View product <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <button className="underline" aria-haspopup="dialog" aria-label={"Quick add " + product.name}
            onClick={() => setPanel({ view: "quick", product })}>Quick add <Plus size={16} /></button>
        </div>
      </div>
    </article>
  );
}

function Listing({ category, source = products }) {
  const [sort, order] = useState("");
  const [size, select] = useState("");
  const [rail, setRail] = useState(false);
  const selection = category ? listProducts(source, { category }) : source;
  // A single-piece category needs no sort or layout switch. Keep the filters
  // available when a larger selection has been narrowed by the shopper.
  if (selection.length === 1) return <SinglePiece product={selection[0]} />;
  const items = listProducts(selection, { size, sort });

  return (
    <>
      <div className="filters">
        <span role="status">{items.length} {items.length === 1 ? "piece" : "pieces"}</span>
        <select aria-label="Size filter" value={size} onChange={(e) => select(e.target.value)}>
          <option value="">All sizes</option>
          {[...sizes, "One size"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => order(e.target.value)}>
          <option value="">Featured</option>
          <option value="low">Price ↑</option>
          <option value="high">Price ↓</option>
        </select>
        <div className="switch" role="group" aria-label="Layout">
          <button type="button" title="Horizontal view" aria-label="Horizontal view" aria-pressed={rail}
            onClick={() => setRail(true)}><Columns3 size={18} /></button>
          <button type="button" title="Grid view" aria-label="Grid view" aria-pressed={!rail}
            onClick={() => setRail(false)}><LayoutGrid size={18} /></button>
        </div>
      </div>
      {!items.length ? (
        <div className="empty">
          <h2>No pieces match this size</h2>
          <button className="solid" onClick={() => select("")}>Clear size filter</button>
        </div>
      ) : rail ? (
        <Rail key={sort + "/" + size} title="Browse pieces" items={items} compact />
      ) : <Grid items={items} />}
    </>
  );
}

function Product({ p }) {
  return (
    <>
      <div className="product">
        <div className="productVisual">
          <Gallery p={p} />
        </div>
        <div className="productInfo">
          <div className="productPath">
            <Link href="/collection">Collection</Link><span>/</span>
            {p.category !== "Unisex" && (
              <><Link href={"/collection/" + p.category.toLowerCase()}>{p.category}</Link><span>/</span></>
            )}
            <Link href={brandPath(p.brand)}>{p.brand}</Link>
          </div>
          <Link className="mobileLabel" href={brandPath(p.brand)}>{p.brand}</Link>
          <h1>{p.name}</h1>
          <div className="productMeta">
            <span className="price">{money(p.price)}</span>
            <span className="shade"><i style={{ background: p.swatch }} />{p.color}</span>
          </div>
          <p>{p.description}</p>
          <Purchase p={p} />
          <details>
            <summary>Care instructions<Plus size={18} /></summary>
            {p.care}
          </details>
          <details>
            <summary>Delivery &amp; returns<Plus size={18} /></summary>
            Express delivery takes 1–2 days for ₹199. Request a return from your orders after delivery.{" "}
            <Link href="/help">View sample policies</Link>
          </details>
        </div>
      </div>
      <section className="recommendations" aria-label="More to explore">
        <div className="railTop">
          <h2>More to explore</h2>
          <Link className="underline" href="/collection">Shop all</Link>
        </div>
        <Grid items={products.filter((other) => other !== p)} />
      </section>
    </>
  );
}

export default function Shop({ page, id, category, listing }) {
  const { ready } = useStore();
  const personal = ["account", "orders", "checkout", "bag"].includes(page);
  const content = {
    product: <Product p={find(id)} />,
    bag: <Bag />,
    checkout: <Checkout />,
    orders: <Orders />,
    account: <Account />,
  };

  return (
    <div className={"wrap route-" + page}>
      {listing && (
        <Link className="listingParent" href={listing.department ? "/collection/" + listing.department.toLowerCase()
          : page === "brands" ? "/brands" : "/collection"}>
          ← {listing.department || (page === "brands" ? "Brands" : "Shop all")}
        </Link>
      )}
      {page !== "product" && <h1>{listing?.label || category || pages[page]}</h1>}
      {personal && !ready ? <p role="status">Loading…</p> : (
        content[page] || (listing || ["collection", "search"].includes(page)
          ? <Listing category={category} source={listing?.items} />
          : <Info page={page} />)
      )}
    </div>
  );
}
