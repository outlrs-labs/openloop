"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { looks, products } from "./catalog";
import { Rail } from "./rail";
import { TapButton } from "./tap-button";

const rotationDelay = 6000;

function Campaign() {
  const hero = useRef(null);
  const touch = useRef(null);
  const [loaded, setLoaded] = useState({});
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const look = looks[index];

  // Don't change the photo or its shopping link until the next shot is ready.
  const move = useCallback((direction) => {
    setIndex((current) => {
      for (let n = 1; n < looks.length; n++) {
        const next = (current + direction * n + looks.length) % looks.length;
        if (loaded[next]) return next;
      }
      return current;
    });
  }, [loaded]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => setPaused(motion.matches);
    preference();
    motion.addEventListener("change", preference);
    let onScreen = false;
    const visibility = () => setInView(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= 0.3;
      visibility();
    }, { threshold: 0.3 });
    observer.observe(hero.current);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", preference);
    };
  }, []);

  useEffect(() => {
    if (loaded[index] === false) move(1);
    if (paused || !inView || interacting || !loaded[index]) return;
    const timer = setTimeout(() => move(1), rotationDelay);
    return () => clearTimeout(timer);
  }, [index, loaded, move, paused, inView, interacting]);

  function swipe(event) {
    setInteracting(false);
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = start.clientX - end.clientX;
    const dy = start.clientY - end.clientY;
    if (Math.abs(dx) > Math.max(55, 1.5 * Math.abs(dy))) move(Math.sign(dx));
  }

  return (
    <section
      className="hero" ref={hero} aria-label="Featured looks" aria-roledescription="carousel"
      onTouchStart={(event) => {
        setInteracting(true);
        touch.current = event.touches.length === 1 ? event.touches[0] : null;
      }}
      onTouchEnd={swipe}
      onTouchCancel={() => { touch.current = null; setInteracting(false); }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      {looks.map((p, i) => (i === 0 || loaded[0] !== undefined) && (
        <Image
          key={p.image} fill sizes="(max-aspect-ratio: 3/2) 156svh, 100vw" loading="eager"
          fetchPriority={i === 0 ? "high" : "low"} alt="" src={"/" + p.image + ".png"}
          className={i === index ? "campaign current" : "campaign"}
          onLoad={() => setLoaded((prev) => ({ ...prev, [i]: true }))}
          onError={() => setLoaded((prev) => ({ ...prev, [i]: false }))}
        />
      ))}
      <div className="heroContent">
        <div className="quote">
          <h1 aria-live={paused || interacting ? "polite" : "off"} aria-atomic="true">
            <span key={look.image}>{look.quote[0]}<br />{look.quote[1]}</span>
          </h1>
          <div className="heroActions"
            onPointerEnter={(event) => { if (event.pointerType === "mouse") setInteracting(true); }}
            onPointerLeave={(event) => setInteracting(event.currentTarget.matches(":focus-within"))}
            onFocus={() => setInteracting(true)}
            onBlur={(event) => setInteracting(event.currentTarget.matches(":hover"))}>
            <Link className="shopLook" href={"/product/" + look.image}>
              Shop the look <ArrowUpRight size={19} aria-hidden="true" />
            </Link>
            <Link className="explore" href="/collection">Explore collection</Link>
          </div>
        </div>
        <div className="campaignNav">
          <TapButton className="count" aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            aria-describedby="look-position"
            onClick={() => setPaused((value) => !value)}>
            {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            {String(index + 1).padStart(2, "0")}
            <span><i style={{ width: 100 / looks.length + "%", transform: "translateX(" + index * 100 + "%)" }} /></span>
            {String(looks.length).padStart(2, "0")}
          </TapButton>
          <span className="srOnly" id="look-position">Look {index + 1} of {looks.length}</span>
          <a className="scrollCue" href="#edit" aria-label="Scroll to the edit">
            <span>Scroll</span><ArrowDown size={19} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Campaign />
      <div id="edit" tabIndex={-1}>
        <Rail title="The edit" items={products} shopAll showBrand={false} />
      </div>
    </>
  );
}
