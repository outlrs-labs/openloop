"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Menu, Search, ShoppingCart, UserRound, X, ChevronDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { pages, sections, products, find, money } from "./catalog";
import { menus } from "./discovery";
import { listProducts } from "./commerce.mjs";
import { Photo } from "./photo";
import { useStore } from "./store";

function SearchBar({ open, close }) {
  const [query, setQuery] = useState("");
  const input = useRef(null);
  const results = useRef(null);
  const term = query.trim();
  const matches = term ? listProducts(products, { query }) : [];

  // Complete the reset before the first keystroke, even on a rapid reopen.
  useLayoutEffect(() => {
    if (!open) return;
    setQuery("");
    results.current.scrollTop = 0;
    input.current.focus({ preventScroll: true });
  }, [open]);

  function move(event) {
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key) || event.nativeEvent.isComposing) return;
    const links = Array.from(results.current.querySelectorAll("a"));
    const current = links.indexOf(event.target);
    if (event.target !== input.current && (current === -1 || event.key === "Enter")) return;
    event.preventDefault();
    const index = event.key === "ArrowUp" ? current - 1 : current + 1;
    (links[index] || input.current).focus();
  }

  return (
    <div className="searchBar" role="search" onKeyDown={move}>
      <div className="searchLine">
        <input
          ref={input} type="search" autoComplete="off" aria-label="Search products"
          value={query} placeholder="Search brands, styles or colours"
          onChange={(event) => {
            setQuery(event.target.value);
            results.current.scrollTop = 0;
          }}
        />
        <button aria-label="Close search" onClick={close}><X size={20} /></button>
      </div>
      <div ref={results} className="searchHits">
        <div role="status" className={term && !matches.length ? "noMatches" : "srOnly"}>
          {term && (matches.length ? matches.length + " results" : "No matches. Try linen, leather or ivory.")}
        </div>
        {matches.map((p) => (
          <Link key={p.image} href={"/product/" + p.image} onClick={close}>
            <Photo p={p} variant="thumbnail" />
            <span>{p.name} <small>{p.brand} · {p.color}</small></span>
            <span>{money(p.price)}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function Brand() {
  const path = usePathname();
  return (
    <Link className="brand" href="/" onClick={() => {
      if (path === "/") window.scrollTo({ top: 0, behavior: "instant" });
    }}>
      openloop
    </Link>
  );
}

function Department({ menu, expanded, onClose }) {
  return (
    <div className="mega" id={"browse-" + menu.label} hidden={!expanded}>
      {expanded && (
        <div className="megaInner">
          <div className="menuLinks">
            <div className="menuGroups">
              {menu.groups.map(({ title, links }) => (
                <div className="menuGroup" key={title}>
                  <h2>{title}</h2>
                  {links.map(({ label, href }) => (
                    <Link key={href} href={href} onClick={onClose} prefetch={false}>{label}</Link>
                  ))}
                </div>
              ))}
            </div>
            <Link className="menuAll" href={menu.href} onClick={onClose}>
              View all {menu.label.toLowerCase()}<ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="menuFeatures">
            {menu.features.map((id) => {
              const product = find(id);
              return (
                <Link key={id} href={"/product/" + id} onClick={onClose}>
                  <Photo p={product} variant="menu" />
                  <span>{product.name}<ArrowUpRight size={15} aria-hidden="true" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Categories({ mobileOpen, close, searchOpen, path }) {
  const [expanded, expand] = useState(null);
  const nav = useRef(null);
  const hoverTimer = useRef(null);
  const mobile = useRef(false);

  function dismiss() {
    clearTimeout(hoverTimer.current);
    expand(null);
  }

  function follow() {
    dismiss();
    close();
  }

  useLayoutEffect(() => {
    dismiss();
    if (mobileOpen) {
      nav.current.scrollTop = 0;
      nav.current.querySelector("a").focus({ preventScroll: true });
    }
  }, [path, mobileOpen]);

  useLayoutEffect(() => {
    if (searchOpen) dismiss();
  }, [searchOpen]);

  useEffect(() => {
    const breakpoint = window.matchMedia("(max-width: 767px), (max-width: 960px) and (max-height: 535px)");
    function resize() {
      mobile.current = breakpoint.matches;
      follow();
    }
    mobile.current = breakpoint.matches;
    breakpoint.addEventListener("change", resize);
    return () => {
      clearTimeout(hoverTimer.current);
      breakpoint.removeEventListener("change", resize);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    function outside(event) {
      if (!nav.current.contains(event.target)) dismiss();
    }
    function escape(event) {
      if (event.key !== "Escape") return;
      dismiss();
      nav.current.querySelector('[aria-controls="browse-' + expanded + '"]')?.focus({ preventScroll: true });
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  return (
    <nav ref={nav} id="store-menu" className="categories" aria-label="Collections" data-open={mobileOpen}>
      <Link className="menuAccount" href="/account" onClick={follow}
        aria-current={path === "/account" ? "page" : undefined}>
        <UserRound size={17} aria-hidden="true" />My Account
      </Link>
      {sections.map(({ label, href }) => {
        const menu = menus.find((item) => item.label === label);
        const active = expanded === label;
        return (
          <div key={href} className="navItem" data-expanded={active}
            onPointerEnter={(event) => {
              if (event.pointerType !== "mouse" || mobile.current || searchOpen) return;
              clearTimeout(hoverTimer.current);
              // Let the pointer cross neighbouring labels on its way to a
              // link on the opposite side of the open panel.
              if (expanded && !active) {
                hoverTimer.current = setTimeout(() => expand(menu ? label : null), 150);
              } else {
                expand(menu ? label : null);
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && !mobile.current) {
                clearTimeout(hoverTimer.current);
                hoverTimer.current = setTimeout(() => expand(null), 160);
              }
            }}
            onFocus={() => {
              clearTimeout(hoverTimer.current);
              if (!active) expand(null);
            }}
            onKeyDown={(event) => {
              if (!menu || event.key !== "ArrowDown" || event.target.closest(".mega")) return;
              event.preventDefault();
              if (searchOpen) close();
              expand(label);
              const item = event.currentTarget;
              requestAnimationFrame(() => item.querySelector(".mega a")?.focus());
            }}>
            <div className="navLabel">
              <Link href={href} onClick={follow} aria-current={path === href ? "page" : undefined}>
                {label}
              </Link>
              {menu && (
                <button aria-label={label + " menu"} aria-expanded={active}
                  aria-controls={"browse-" + label} onClick={() => {
                    if (searchOpen) close();
                    if (active) dismiss();
                    else expand(label);
                  }}>
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
              )}
            </div>
            {menu && <Department menu={menu} expanded={active} onClose={follow} />}
          </div>
        );
      })}
    </nav>
  );
}

export function Header() {
  const { bag, error, panel } = useStore();
  const path = usePathname();
  const [active, setActive] = useState(null);
  const searchOpen = active === "search";
  const menuOpen = active === "menu";
  const searchButton = useRef(null);
  const menuButton = useRef(null);
  const header = useRef(null);

  // Keep old /search bookmarks usable, without navigating there from the store.
  useEffect(() => { setActive(path === "/search" ? "search" : null); }, [path]);
  useEffect(() => { if (panel) setActive(null); }, [panel]);
  useEffect(() => {
    if (!active) return;
    function outside(event) {
      if (!header.current?.contains(event.target)) setActive(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [active]);

  function close() {
    setActive(null);
    const trigger = menuOpen ? menuButton : searchButton;
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <header ref={header} className="masthead" onKeyDown={(event) => {
        if (active && event.key === "Escape" && !header.current.querySelector(".navItem[data-expanded=true]")) {
          event.preventDefault();
          close();
        }
      }}>
        <div className="bar">
          <nav aria-label="Shopping" className="tools" onClick={(e) => { if (e.target.closest("a")) setActive(null); }}>
            <div className="toolGroup">
              <button className="menuToggle" ref={menuButton} aria-label="Menu" aria-controls="store-menu"
                aria-expanded={menuOpen} onClick={() => setActive(menuOpen ? null : "menu")}>
                {menuOpen ? <X /> : <Menu />}
              </button>
            </div>
            <Brand />
            <div className="toolGroup">
              <Link className="desktopAccount" href="/account" aria-label="My profile" title="My profile">
                <UserRound />
              </Link>
              <button className="searchToggle" ref={searchButton} aria-label="Search" title="Search" aria-controls="store-search"
                aria-expanded={searchOpen} onClick={() => setActive(searchOpen ? null : "search")}>
                <Search />
              </button>
              <Link href="/bag" title="Shopping Cart"
                aria-label={"Shopping Cart, " + bag.length + (bag.length === 1 ? " item" : " items")}>
                <ShoppingCart />{bag.length > 0 && <span className="badge">{bag.length}</span>}
              </Link>
            </div>
          </nav>
          <Categories path={path} mobileOpen={menuOpen} searchOpen={searchOpen} close={() => setActive(null)} />
        </div>
        <div id="store-search" inert={!searchOpen}>
          <SearchBar open={searchOpen} close={close} />
        </div>
      </header>
      {error && <p className="warning" role="alert">Browser storage unavailable. Changes may be lost on refresh.</p>}
    </>
  );
}

export function StoreFooter() {
  return (
    <footer className="bottom">
      <Brand />
      {["orders", "help", "privacy", "terms"].map((key) => (
        <Link key={key} href={"/" + key}>{pages[key]}</Link>
      ))}
    </footer>
  );
}
