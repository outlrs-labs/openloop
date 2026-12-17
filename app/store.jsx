"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { find } from "./catalog";
import { addItems } from "./commerce.mjs";

const Context = createContext(null);
export const useStore = () => useContext(Context);
const empty = { bag: [], orders: [], profile: {} };

function restore() {
  const raw = localStorage.getItem("openloop-store");
  const saved = raw ? JSON.parse(raw) : { ...empty, bag: JSON.parse(localStorage.getItem("openloop-bag") || "[]") };
  return {
    profile: saved.profile ?? {},
    orders: saved.orders ?? [],
    // Preserve existing preferences while the rating feature is hidden.
    ...(saved.ratings && { ratings: saved.ratings }),
    bag: (saved.bag ?? [])
      .filter((p) => find(p?.image)?.sizes.includes(p.size))
      .map((p) => ({ ...find(p.image), size: p.size })),
  };
}

export function Store({ children }) {
  const [data, setData] = useState(empty);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    try {
      setData(restore());
    } catch {
      setError(true);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || error) return;
    try {
      localStorage.setItem("openloop-store", JSON.stringify(data));
    } catch {
      setError(true);
    }
  }, [data, ready, error]);

  function update(changes) {
    setData((prev) => ({
      ...prev,
      ...(typeof changes === "function" ? changes(prev) : changes),
    }));
  }

  function add(product, size, quantity) {
    if (!ready || !product.sizes.includes(size)) return;
    update(({ bag }) => ({ bag: addItems(bag, product, size, quantity) }));
    setPanel({ view: "bag", added: product.name });
  }

  return (
    <Context.Provider value={{ ...data, ready, error, update, add, panel, setPanel }}>
      {children}
    </Context.Provider>
  );
}
