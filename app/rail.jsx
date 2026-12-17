"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { money } from "./catalog";
import { Photo } from "./photo";
import { useStore } from "./store";

function Card({ product, showBrand = true }) {
  const { setPanel } = useStore();
  return (
    <article className="card">
      <Link className="cardLink" href={"/product/" + product.image}>
        <Photo p={product} />
        <div className="caption">
          <strong>{product.name}</strong>
          <span className="price">{money(product.price)}</span>
          <span className="tone">{showBrand && product.brand + " · "}{product.color}</span>
        </div>
      </Link>
      <button
        className="quick" title="Quick add"
        aria-label={"Quick add " + product.name} aria-haspopup="dialog"
        onClick={() => setPanel({ view: "quick", product })}
      >
        <span>Quick add</span><Plus size={20} />
      </button>
    </article>
  );
}

export function Grid({ items }) {
  return <div className="grid">{items.map((p) => <Card product={p} key={p.image} />)}</div>;
}

// Use native touch and trackpad scrolling. On a mouse, start a drag only after
// horizontal movement so a normal product click still follows its link.
function useMouseDrag(track) {
  const drag = useRef(null);
  const suppress = useRef(false);
  function release() {
    const el = track.current;
    if (el) el.classList.remove("dragging");
    drag.current = null;
  }
  return {
    onDragStart: (e) => e.preventDefault(),
    onPointerDown(e) {
      suppress.current = false;
      const el = track.current;
      if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("button") ||
          el.scrollWidth <= el.clientWidth || e.ctrlKey || e.metaKey || e.shiftKey) return;
      drag.current = { x: e.clientX, start: el.scrollLeft, pointerId: e.pointerId };
    },
    onPointerMove(e) {
      const state = drag.current;
      if (!state || state.pointerId !== e.pointerId) return;
      if (!e.buttons) return release();
      const delta = state.x - e.clientX;
      if (!suppress.current && Math.abs(delta) < 7) return;
      const el = track.current;
      if (!suppress.current) {
        el.setPointerCapture(e.pointerId);
        el.classList.add("dragging");
        suppress.current = true;
      }
      el.scrollLeft = state.start + delta;
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onPointerLeave() { if (!suppress.current) release(); },
    onClickCapture(e) {
      if (suppress.current && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppress.current = false;
      }
    },
  };
}

export function Rail({ title, items, shopAll = false, compact = false, showBrand = true }) {
  const id = useId();
  const track = useRef(null);
  const mouse = useMouseDrag(track);
  const [edges, setEdges] = useState({ first: true, last: false });

  useEffect(() => {
    const el = track.current;
    function measure() {
      const first = el.scrollLeft <= 1;
      const last = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      setEdges((prev) => prev.first === first && prev.last === last ? prev : { first, last });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [items.length]);

  function step(direction) {
    const el = track.current;
    const [first, second] = el.children;
    if (!second) return;
    // offsetLeft rounds each edge separately. Accumulated error can keep
    // the fourth or fifth card on the same snap point when moving back.
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (stride <= 0) return;
    const target = direction > 0
      ? Math.floor((el.scrollLeft + 1) / stride) + 1
      : Math.ceil((el.scrollLeft - 1) / stride) - 1;
    el.scrollTo({ left: target * stride });
  }

  return (
    <section className={compact ? "rail compact" : "rail"} aria-label={title}>
      <div className="railTop">
        <h2 className={compact ? "srOnly" : undefined}>{title}</h2>
        {shopAll && <Link className="underline" href="/collection">Shop all</Link>}
        {!(edges.first && edges.last) && (
          <div className="direction">
            <button aria-label="Previous products" aria-controls={id}
              disabled={edges.first} onClick={() => step(-1)}><ArrowLeft size={20} /></button>
            <button aria-label="Next products" aria-controls={id}
              disabled={edges.last} onClick={() => step(1)}><ArrowRight size={20} /></button>
          </div>
        )}
      </div>
      <div
        id={id} className="track" ref={track} tabIndex={0} role="group"
        aria-label="Products, scroll horizontally"
        {...mouse}
        onKeyDown={(event) => {
          if (event.target !== track.current) return;
          if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
          event.preventDefault();
          step(event.key === "ArrowRight" ? 1 : -1);
        }}
      >
        {items.map((p) => <Card product={p} key={p.image} showBrand={showBrand} />)}
      </div>
    </section>
  );
}
