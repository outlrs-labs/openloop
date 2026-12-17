"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from "lucide-react";
import { Photo, modelAspect } from "./photo";
import { TapButton } from "./tap-button";

const views = ["Front", "Back", "Detail", "On model"];

function ProductImage({ p, index, variant }) {
  if (index === 3) return <Photo p={p} variant={variant} />;
  const detail = index === 2;
  const thumb = variant === "thumbnail";
  const zoom = variant === "zoom";
  // Studio shots share a file. A paired fabric detail occupies the right half.
  const single = detail && !p.paired;
  const sizes = single
    ? thumb ? "90px" : zoom ? "1100px" : "(max-width: 850px) 100vw, 45vw"
    : thumb ? "180px" : zoom ? "1536px" : "(max-width: 850px) 200vw, 90vw";
  return (
    <span className="photoClip">
      <span className="studioPanel" style={single ? undefined : { width: "200%", left: index ? "-100%" : 0 }}>
        <Image fill draggable={false} src={"/products/" + p.image + (detail ? "-detail" : "") + ".png"}
          sizes={sizes} quality={zoom ? 90 : 75} loading={thumb ? "lazy" : "eager"}
          fetchPriority={variant === "detail" && index === 0 ? "high" : "auto"}
          alt={thumb ? "" : p.name + " in " + p.color + ", " + views[index].toLowerCase()} />
      </span>
    </span>
  );
}

// A single trackpad flick can issue dozens of wheel events. Only intercept
// them inside the gallery and leave browser zoom shortcuts intact.
function usePhotoWheel(ref, step) {
  useEffect(() => {
    const region = ref.current;
    let distance = 0;
    let last = 0;
    let moved = false;
    function wheel(event) {
      if (event.ctrlKey || event.metaKey) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      if (event.timeStamp - last > 140 || distance * delta < 0) {
        distance = 0;
        moved = false;
      }
      last = event.timeStamp;
      distance += delta * (event.deltaMode ? 40 : 1);
      if (!moved && Math.abs(distance) >= 24) {
        moved = true;
        step(Math.sign(distance));
      }
    }
    region.addEventListener("wheel", wheel, { passive: false });
    return () => region.removeEventListener("wheel", wheel);
  }, [ref, step]);
}

const fit = { scale: 1, x: 0, y: 0 };
const clamp = (value, max) => Math.min(max, Math.max(-max, value));

// Coordinates are relative to the centre of the fitted image. Zoom around
// the selected point and constrain panning to the visible image edges.
function transform(surface, base, start, end, scale) {
  if (scale <= 1) return fit;
  scale = Math.min(4, scale);
  const frame = surface.querySelector(".slide");
  const ratio = scale / base.scale;
  const offset = (before, after, previous, imageSize, viewportSize) => {
    const limit = Math.max(0, (imageSize * scale - viewportSize) / 2);
    const anchor = before - viewportSize / 2;
    return clamp(anchor + after - before - (anchor - previous) * ratio, limit);
  };
  return {
    scale,
    x: offset(start.x, end.x, base.x, frame.clientWidth, surface.clientWidth),
    y: offset(start.y, end.y, base.y, frame.clientHeight, surface.clientHeight),
  };
}

function pinch([a, b]) {
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  };
}

function PhotoSurface({ p, index, step, open, view = fit, changeView }) {
  const fingers = useRef(new Map());
  const drag = useRef(null);
  const lastTap = useRef(null);
  const expanded = !!changeView;
  const zoomed = view.scale > 1;

  function toggle(surface, at) {
    if (!expanded) return open();
    changeView(zoomed ? fit : transform(surface, view, at, at, 2));
  }

  function start(event) {
    if (event.button !== 0 || (!expanded && !event.isPrimary)) return;
    const pointers = fingers.current;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.size === 1) {
      drag.current = { start: point, view, time: event.timeStamp };
    } else if (pointers.size === 2) {
      lastTap.current = null;
      drag.current = { start: pinch([...pointers.values()]), view };
    }
  }

  function move(event) {
    const pointers = fingers.current;
    const gesture = drag.current;
    if (!gesture || !pointers.has(event.pointerId)) return;
    const pos = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, pos);
    const { start, view: base } = gesture;
    if (start.distance) {
      const centre = pinch([...pointers.values()]);
      changeView(transform(event.currentTarget, base, start, centre, base.scale * centre.distance / start.distance));
    } else if (Math.hypot(pos.x - start.x, pos.y - start.y) >= 8) {
      gesture.moved = true;
      if (base.scale > 1) changeView(transform(event.currentTarget, base, start, pos, base.scale));
    }
  }

  function end(event) {
    const gesture = drag.current;
    if (!fingers.current.delete(event.pointerId)) return;
    // A pinch ends as a single gesture. Its remaining finger must never
    // advance the carousel or trigger a double tap on release.
    drag.current = null;
    if (!gesture || gesture.start.distance || event.type === "pointercancel") return;
    const { start } = gesture;
    const dx = start.x - event.clientX;
    const dy = start.y - event.clientY;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const delta = horizontal ? dx : dy;
    if (gesture.moved || Math.abs(delta) > 8) {
      lastTap.current = null;
      // A quick horizontal flick still changes views while magnified.
      // A slow drag is free to pan a detail in either direction.
      const elapsed = event.timeStamp - gesture.time;
      const flick = horizontal && elapsed < 600 && Math.abs(dx) >= elapsed * 0.25;
      if (Math.abs(delta) > 36 && (!zoomed || flick)) {
        step(Math.sign(delta));
      }
      return;
    }
    if (!expanded) return open();
    const last = lastTap.current;
    if (last && last.index === index && event.timeStamp - last.time < 350 &&
        Math.hypot(start.x - last.x, start.y - last.y) < 32) {
      lastTap.current = null;
      toggle(event.currentTarget, start);
    } else {
      lastTap.current = { ...start, time: event.timeStamp, index };
    }
  }

  return (
    <button type="button" className="photoSurface" data-index={index} data-zoom={zoomed}
      aria-label={!expanded ? "Open product gallery" : zoomed ? "Zoom out" : "Zoom in"}
      aria-haspopup={expanded ? undefined : "dialog"}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onClick={(event) => {
        // Pointer gestures are handled above. Keyboard and assistive clicks
        // have no click count or coordinates, so zoom at the centre.
        if (event.detail === 0) {
          const el = event.currentTarget;
          toggle(el, { x: el.clientWidth / 2, y: el.clientHeight / 2 });
        }
      }}>
      <span className="slide" key={index} style={expanded && index === 3 ? { "--image-ratio": modelAspect(p) } : undefined}>
        <span className="magnify" style={zoomed ? {
          transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.scale + ")",
        } : undefined}>
          {/* The strip has already fetched this small image. Keep it visible
              until the larger version arrives. */}
          <ProductImage p={p} index={index} variant="thumbnail" />
          <ProductImage p={p} index={index} variant={expanded ? "zoom" : "detail"} />
        </span>
      </span>
      {!expanded && <span className="zoomHint"><Expand size={18} /></span>}
    </button>
  );
}

function PhotoControls({ index, step, close }) {
  return (
    <div className="photoControls">
      <TapButton aria-label="Previous image" onClick={() => step(-1)}><ChevronLeft size={20} /></TapButton>
      {close && <TapButton className="closePhoto" aria-label="Close gallery" onClick={close}><X /></TapButton>}
      <span className="imageCount" role="status" aria-atomic="true">
        <span className="srOnly">{views[index]}, image </span>{index + 1} / {views.length}
      </span>
      <TapButton aria-label="Next image" onClick={() => step(1)}><ChevronRight size={20} /></TapButton>
    </div>
  );
}

function Lightbox({ p, index, step, close }) {
  const dialog = useRef(null);
  const [view, setView] = useState(fit);
  const zoomed = view.scale > 1;
  usePhotoWheel(dialog, step);
  // Shots may have different aspect ratios. Retain zoom but centre each new photo.
  useLayoutEffect(() => {
    setView((previous) => previous.x || previous.y ? { ...fit, scale: previous.scale } : previous);
  }, [index]);
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    el.querySelector(".closePhoto").focus({ preventScroll: true });
    function refit() { setView(fit); }
    window.addEventListener("resize", refit);
    return () => {
      window.removeEventListener("resize", refit);
      el.close();
    };
  }, []);

  return (
    <dialog className="lightbox" ref={dialog} aria-label={p.name + " gallery"} aria-describedby="gallery-help"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === dialog.current) close(); }}>
      <p id="gallery-help" className="srOnly">
        Use the arrow keys to change photos. Double-tap, pinch or use the magnifier to zoom.
        Press Escape to return to the product.
      </p>
      <PhotoSurface p={p} index={index} step={step} view={view} changeView={setView} />
      <TapButton className="zoomToggle" aria-label={zoomed ? "Fit image" : "Magnify image"}
        onClick={() => setView(zoomed ? fit : { ...fit, scale: 2 })}>
        {zoomed ? <ZoomOut size={21} /> : <ZoomIn size={21} />}
      </TapButton>
      <PhotoControls index={index} step={step} close={close} />
    </dialog>
  );
}

export function Gallery({ p }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const region = useRef(null);
  const step = useCallback((delta) => {
    setIndex((i) => (i + delta + views.length) % views.length);
  }, []);
  usePhotoWheel(region, step);

  function navigate(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const strip = event.target.closest(".thumbnails");
    const keys = strip ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    if (strip) {
      const buttons = Array.from(strip.querySelectorAll("button"));
      const next = (buttons.indexOf(event.target) + delta + buttons.length) % buttons.length;
      setIndex(next);
      buttons[next].focus({ preventScroll: true });
    } else {
      step(delta);
    }
  }

  return (
    <section className="gallery" aria-label={p.name + " photos"} aria-roledescription="carousel"
      onKeyDown={navigate}>
      <div className="galleryFrames" ref={region}>
        <div className="thumbnails">
          {views.map((label, i) => (
            <button key={label} type="button" aria-label={label + " view"}
              aria-pressed={i === index} onClick={() => setIndex(i)}>
              <ProductImage p={p} index={i} variant="thumbnail" />
            </button>
          ))}
        </div>
        <div className="mainPhoto">
          <PhotoSurface p={p} index={index} step={step} open={() => setOpen(true)} />
        </div>
      </div>
      <div className="photoToolbar">
        <PhotoControls index={index} step={step} />
      </div>
      {open && <Lightbox p={p} index={index} step={step} close={() => setOpen(false)} />}
    </section>
  );
}
