"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Layers, Minus, Plus, X, Truck } from "lucide-react";
import { money, sizes } from "./catalog";
import { addItems, grouped, quoteOrder, removeOne, resizeLine, variant } from "./commerce.mjs";
import { useStore } from "./store";
import { Photo } from "./photo";

export function Empty({ children }) {
  return (
    <div className="empty">
      <h2>{children}</h2>
      <Link className="solid" href="/collection">Explore collection <ArrowRight size={18} /></Link>
    </div>
  );
}

function Quantity({ count, change, name }) {
  return (
    <div className="qty" role="group" aria-label={"Quantity for " + name}>
      <button type="button" aria-label="Decrease quantity" disabled={count <= 1}
        onClick={() => change(-1)}><Minus size={15} /></button>
      <output>{count}</output>
      <button type="button" aria-label="Increase quantity" onClick={() => change(1)}><Plus size={15} /></button>
    </div>
  );
}

function SizeGuide({ options, bottoms }) {
  return (
    <details className="guide">
      <summary>Size guide</summary>
      <p>{bottoms ? "Measure around your natural waist in centimetres." : "Measure around the fullest part of your chest in centimetres."}</p>
      <div>{options.map((s) => {
        const min = (bottoms ? 66 : 80) + sizes.indexOf(s) * 6;
        return <span key={s}><b>{s}</b>{min}–{min + 5}</span>;
      })}</div>
    </details>
  );
}

export function Purchase({ p }) {
  const { ready, add, bag } = useStore();
  const single = p.sizes.length === 1;
  const [size, select] = useState(single ? p.sizes[0] : "");
  const [quantity, setQuantity] = useState(1);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState(false);
  const sizeTrigger = useRef(null);
  const fabricTrigger = useRef(null);
  const id = useId();
  const count = bag.filter((item) => item.image === p.image).length;

  function toggle(key) {
    setOpen(open === key ? null : key);
  }
  function submit(event) {
    event.preventDefault();
    if (!size) {
      setError(true);
      setOpen("size");
      sizeTrigger.current.focus();
      return;
    }
    setOpen(null);
    add(p, size, quantity);
  }

  return (
    <form className="purchase" onSubmit={submit} onKeyDown={(event) => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      (open === "size" ? sizeTrigger : fabricTrigger).current.focus();
      setOpen(null);
    }}>
      <div className="options">
        {single ? <span className="oneSize">{size}</span> : (
          <button type="button" ref={sizeTrigger} aria-expanded={open === "size"}
            aria-controls={id + "-sizes"} aria-describedby={error ? id + "-error" : undefined}
            onClick={() => toggle("size")}>
            {size ? "Size " + size : "Select size"}<ChevronDown size={17} />
          </button>
        )}
        {p.gsm != null && (
          <button type="button" ref={fabricTrigger} aria-expanded={open === "fabric"}
            aria-controls={id + "-fabric"} onClick={() => toggle("fabric")}>
            <Layers size={16} />{p.gsm} GSM<ChevronDown size={17} />
          </button>
        )}
      </div>
      {!single && (
        <div className="sizePicker" hidden={open !== "size"} id={id + "-sizes"}>
          <div className="sizes" role="group" aria-label="Choose size">
            {p.sizes.map((s) => (
              <button type="button" key={s} aria-pressed={s === size}
                onClick={() => {
                  select(s);
                  setError(false);
                  setOpen(null);
                  sizeTrigger.current.focus({ preventScroll: true });
                }}>{s}</button>
            ))}
          </div>
          <SizeGuide options={p.sizes} bottoms={p.type === "Bottoms"} />
        </div>
      )}
      {p.gsm != null && (
        <div className="fabricWeight" hidden={open !== "fabric"} id={id + "-fabric"}>
          <strong>Fabric weight</strong>
          <p>This fabric weighs {p.gsm} grams per square metre (GSM). Higher GSM means heavier fabric.</p>
          <small>Sample specification for this preview.</small>
        </div>
      )}
      {error && <p role="alert" className="warning" id={id + "-error"}>Choose a size to add this piece.</p>}
      <div className="inCart" role="status">
        {count > 0 && <><Check size={15} />{count} {count === 1 ? "item" : "items"} already in your cart</>}
      </div>
      <div className="buy">
        <Quantity count={quantity} change={(delta) => setQuantity((q) => Math.max(1, q + delta))} name={p.name} />
        <button type="submit" className="solid" disabled={!ready}>
          Add to Cart{quantity > 1 && <span>· {money(p.price * quantity)}</span>}
        </button>
      </div>
      <div className="delivery"><Truck size={18} />Free standard delivery · 4–7 days</div>
    </form>
  );
}

export function Lines({ items, edit = false }) {
  const { update, setPanel } = useStore();
  const [removed, setRemoved] = useState(null);

  function remove(group) {
    setRemoved(group);
    update(({ bag }) => ({ bag: bag.filter((item) => variant(item) !== group.key) }));
  }

  return (
    <div className="lines">
      {grouped(items).map((group) => {
        const { key, item: p, count } = group;
        return (
          <div className="line" key={key}>
            <Link href={"/product/" + p.image} aria-label={p.name} onClick={() => setPanel(null)}>
              <Photo p={p} variant="thumbnail" />
            </Link>
            <div>
              <div className="between">
                <strong>{p.name}</strong>
                <span className="price">{money(count * p.price)}</span>
              </div>
              <div className="variant">
                <span>{p.color}</span>
                {edit && p.sizes.length > 1 ? (
                  <select aria-label={"Size for " + p.name} value={p.size} onChange={(event) => {
                    const size = event.target.value;
                    update(({ bag }) => ({ bag: resizeLine(bag, key, size) }));
                  }}>
                    {p.sizes.map((s) => <option key={s} value={s}>Size {s}</option>)}
                  </select>
                ) : <span>{p.size}</span>}
                {!edit && <span>Qty {count}</span>}
              </div>
              {edit && (
                <div className="between lineControls">
                  <Quantity name={p.name} count={count} change={(delta) => {
                    update(({ bag }) => ({
                      bag: delta > 0 ? addItems(bag, p, p.size, 1) : removeOne(bag, key),
                    }));
                  }} />
                  <button type="button" className="underline" aria-label={"Remove " + p.name}
                    onClick={() => remove(group)}>Remove</button>
                </div>
              )}
            </div>
          </div>
        );
      })}
      {edit && removed && (
        <div className="between undo" role="status">
          <span>{removed.item.name} removed</span>
          <button className="underline" onClick={() => {
            const { item, count } = removed;
            update(({ bag }) => ({ bag: addItems(bag, item, item.size, count) }));
            setRemoved(null);
          }}>Undo</button>
        </div>
      )}
    </div>
  );
}

function Summary({ compact = false }) {
  const { bag, setPanel } = useStore();
  const { subtotal } = quoteOrder(bag);
  return (
    <div className="summary">
      {!compact && <h2>Order summary</h2>}
      <div className="between"><span>{bag.length} {bag.length === 1 ? "item" : "items"}</span><span>{money(subtotal)}</span></div>
      <div className="between"><span>Standard delivery</span><span>Free</span></div>
      <strong aria-live="polite" className="between"><span>Subtotal</span><span>{money(subtotal)}</span></strong>
      <Link href="/checkout" className="solid" onClick={() => setPanel(null)}>
        Checkout <ArrowRight size={18} />
      </Link>
      {compact && <Link className="viewBag underline" href="/bag" onClick={() => setPanel(null)}>View Cart</Link>}
    </div>
  );
}

export function Bag() {
  const { bag } = useStore();
  // Keep Lines mounted so the last removal can still be undone.
  return (
    <div className={bag.length ? "pair bagPage" : "narrow"}>
      <div>
        <Lines items={bag} edit />
        {bag.length ? (
          <Link className="back" href="/collection">← Continue shopping</Link>
        ) : <Empty>Your cart is empty</Empty>}
      </div>
      {!!bag.length && <aside><Summary /></aside>}
    </div>
  );
}

function Drawer({ panel, close }) {
  const ref = useRef(null);
  const title = useRef(null);
  const { bag } = useStore();
  const p = panel.product;
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useLayoutEffect(() => {
    ref.current.scrollTop = 0;
    title.current.focus({ preventScroll: true });
  }, [panel.view]);

  return (
    <dialog
      className="drawer" ref={ref} aria-labelledby="panel-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === ref.current) close(); }}
    >
      <div className="drawerBody">
        <div className="between drawerTop">
          <h2 id="panel-title" ref={title} tabIndex={-1}>
            {p ? "Quick add" : bag.length ? "Shopping Cart" : "Your cart is empty"}
          </h2>
          <button aria-label="Close" onClick={close}><X /></button>
        </div>
        {p ? (
          <>
            <div className="quickInfo">
              <Photo p={p} variant="thumbnail" />
              <div>
                <strong>{p.name}</strong>
                <p>{p.color} · {money(p.price)}</p>
                <Link className="underline" href={"/product/" + p.image} onClick={close}>View details</Link>
              </div>
            </div>
            <Purchase p={p} />
          </>
        ) : (
          <>
            {bag.some((item) => item.name === panel.added) && (
              <div role="status" className="added"><Check size={18} /> {panel.added} added to cart</div>
            )}
            <Lines items={bag} edit />
            {!!bag.length && <Summary compact />}
            <button className="continue" onClick={close}>Continue shopping</button>
          </>
        )}
      </div>
    </dialog>
  );
}

export function CartPanel() {
  const { panel, setPanel } = useStore();
  const path = usePathname();
  useEffect(() => { setPanel(null); }, [path, setPanel]);
  return panel ? <Drawer panel={panel} close={() => setPanel(null)} /> : null;
}
