import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "./store";
import { money } from "./catalog";
import { quoteOrder } from "./commerce.mjs";
import { Lines, Empty } from "./purchase";

function Address({ profile }) {
  return (
    <div className="fields">
      <label>
        Full name
        <input
          required
          name="name"
          pattern=".*\S.*"
          defaultValue={profile.name}
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          defaultValue={profile.email}
        />
      </label>
      <label>
        Mobile number
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          pattern="[0-9]{10}"
          title="10 digits"
          required
          defaultValue={profile.phone}
        />
      </label>
      <label>
        Street address
        <input
          required
          name="address"
          pattern=".*\S.*"
          defaultValue={profile.address}
        />
      </label>
      <label>
        City
        <input
          required
          name="city"
          pattern=".*\S.*"
          defaultValue={profile.city}
        />
      </label>
      <label>
        State
        <input
          required
          name="state"
          pattern=".*\S.*"
          defaultValue={profile.state}
        />
      </label>
      <label>
        PIN code
        <input
          required
          inputMode="numeric"
          name="pin"
          pattern="[1-9][0-9]{5}"
          title="6-digit Indian PIN code"
          defaultValue={profile.pin}
        />
      </label>
    </div>
  );
}
export function Account() {
  const { profile, update } = useStore();
  const [message, set] = useState("");
  return (
    <div className="pair">
      <form
        key={JSON.stringify(profile)}
        onChange={() => set("")}
        onSubmit={(e) => {
          e.preventDefault();
          update({ profile: Object.fromEntries(new FormData(e.target)) });
          set("Details saved on this device.");
        }}
      >
        <h3>Delivery details</h3>
        <p>Guest preview. Use fictional details only. Saved in this browser.</p>
        <Address profile={profile} />
        <button className="solid">Save details</button>
        {profile.name && (
          <button
            type="button"
            onClick={() => {
              update({ profile: {} });
              set("Details cleared.");
            }}
          >
            Clear saved details
          </button>
        )}
        <p role="status">{message}</p>
      </form>
      <aside>
        <h3>Guest account</h3>
        <Link className="link" href="/orders">
          Orders & returns →
        </Link>
        <Link className="link" href="/help">
          Customer care →
        </Link>
      </aside>
    </div>
  );
}
export function Checkout() {
  const { profile, bag, orders, update } = useStore();
  const [shipping, ship] = useState(0);
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);
  const step = useRef(null);
  const [review, setReview] = useState(null);
  const [placed, confirm] = useState("");
  const { subtotal, amount, savings } = quoteOrder(bag, shipping, code);
  useEffect(() => {
    if (review || placed) step.current?.focus({ preventScroll: true });
  }, [review, placed]);
  if (placed)
    return (
      <div className="empty">
        <h2 tabIndex={-1} ref={step}>Demo order confirmed</h2>
        <p>{placed} · No payment or shipment was made.</p>
        <Link className="solid" href="/orders">
          View orders
        </Link>
      </div>
    );
  if (!bag.length) return <Empty>Your cart is empty</Empty>;
  return (
    <div className="pair">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setReview(Object.fromEntries(new FormData(e.target)));
          window.scrollTo(0, 0);
        }}
      >
        <ol className="steps" aria-label="Checkout progress">
          <li aria-current={!review ? "step" : undefined}>1. Delivery & payment</li>
          <li aria-current={review ? "step" : undefined}>2. Review</li>
        </ol>
        <p className="notice">
          Demo checkout · Use fictional details. No real purchases.
        </p>
        <div hidden={!!review}>
          <h3>Delivery in India</h3>
          <Address profile={profile} />
          <h3>Shipping</h3>
          <select
            aria-label="Shipping"
            value={shipping}
            onChange={(e) => ship(+e.target.value)}
          >
            <option value="0">Standard · 4–7 days · Free</option>
            <option value="199">Express · 1–2 days · ₹199</option>
          </select>
          <h3>Payment</h3>
          <select name="payment" aria-label="Payment">
            <option>Cash on delivery</option>
            <option>UPI simulation</option>
            <option>Card simulation</option>
          </select>
          <h3>Promo code</h3>
          <input
            aria-label="Promo code"
            placeholder="Try OPEN10 for 10% off"
            autoComplete="off"
            value={code}
            onBlur={() => setTouched(true)}
            onChange={(e) => { setCode(e.target.value); setTouched(false); }}
          />
          {code.trim() && (savings > 0 || touched) && (
            <p role="status">
              {savings ? "10% applied" : "Check the promo code. Try OPEN10."}
            </p>
          )}
          <button className="solid">Review order · {money(amount)}</button>
        </div>
        {review && (
          <>
            <h3 tabIndex={-1} ref={step}>Review order</h3>
            <p>
              {review.name} · {review.phone}
            </p>
            <p>{review.email}</p>
            <p>
              {review.address}, {review.city}, {review.state} {review.pin}
            </p>
            <p>
              {shipping ? "Express" : "Standard"} · {review.payment}
            </p>
            <button type="button" className="underline" onClick={() => setReview(null)}>
              Edit details
            </button>
          </>
        )}
      </form>
      <aside>
        <h3>Order summary</h3>
        <Lines items={bag} />
        <p className="between">Subtotal <span>{money(subtotal)}</span></p>
        <p className="between">Delivery <span>{shipping ? money(shipping) : "Free"}</span></p>
        {savings > 0 && <p className="between">Discount <span>−{money(savings)}</span></p>}
        {review && code.trim() && !savings && (
          <p className="warning">No discount applied. Edit details to change the code.</p>
        )}
        <strong className="between checkoutTotal" aria-live="polite">Total <span>{money(amount)}</span></strong>
        {review && (
          <button
            className="solid"
            onClick={() => {
              const id = "OL-" + Date.now().toString(36).toUpperCase();
              update({
                bag: [],
                orders: [
                  {
                    id,
                    items: bag,
                    amount,
                    delivery: shipping ? "Express" : "Standard",
                    date: new Date().toLocaleDateString("en-IN"),
                    status: "Confirmed",
                  },
                  ...orders,
                ],
              });
              confirm(id);
              window.scrollTo(0, 0);
            }}
          >
            Place demo order
          </button>
        )}
      </aside>
    </div>
  );
}
export function Orders() {
  const { orders, update } = useStore();
  if (!orders.length) return <Empty>No orders yet</Empty>;
  function change(id, status, reason) {
    update({
      orders: orders.map((o) => (o.id === id ? { ...o, status, reason } : o)),
    });
  }
  return (
    <div className="narrow">
      <p>Demo orders on this device. Simulate delivery to try a return.</p>
      {orders.map((o) => (
        <article className="order" key={o.id}>
          <strong>
            {o.id} · {o.date}
          </strong>
          <h3>{o.status}</h3>
          <p>
            {o.delivery} · {money(o.amount)} {o.reason && " · " + o.reason}
          </p>
          <Lines items={o.items} />
          {o.status === "Confirmed" && (
            <>
              <button className="solid" onClick={() => change(o.id, "Shipped")}>
                Simulate shipment
              </button>
              <button onClick={() => change(o.id, "Cancelled")}>
                Cancel demo order
              </button>
            </>
          )}
          {o.status === "Shipped" && (
            <button className="solid" onClick={() => change(o.id, "Delivered")}>
              Simulate delivery
            </button>
          )}
          {o.status === "Delivered" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                change(
                  o.id,
                  "Return requested",
                  e.target.elements.reason.value,
                );
              }}
            >
              <select
                name="reason"
                required
                aria-label="Return reason"
                defaultValue=""
              >
                <option value="" disabled>
                  Return reason
                </option>
                <option>Fit</option>
                <option>Damaged</option>
                <option>Changed my mind</option>
              </select>
              <button className="solid">Return entire order</button>
            </form>
          )}
        </article>
      ))}
    </div>
  );
}
export function Info({ page }) {
  if (page === "privacy")
    return (
      <div className="narrow">
        <p>
          This preview stores the cart, demo orders and any saved
          delivery profile in this browser. Clear the profile in My Account or
          remove this site's browser data to reset everything.
        </p>
        <p>
          Use fictional data. Guest checkout details stay in memory unless saved
          through My Account.
        </p>
      </div>
    );
  if (page === "terms")
    return (
      <div className="narrow">
        <p>
          This is a storefront prototype. Images, sizes, fabric weights, offers, prices and
          delivery times are illustrative. Demo orders do not create a purchase,
          payment, shipment or refund.
        </p>
      </div>
    );
  return (
    <div className="narrow">
      <p>Sample store policies for the preview</p>
      <details open>
        <summary>How do I track my order?</summary>Open{" "}
        <Link href="/orders">Orders & returns</Link> in the same browser.
        Standard delivery takes 4–7 days and express takes 1–2 days in the demo.
      </details>
      <details>
        <summary>Can I cancel or return an item?</summary>Cancel before shipment
        or request a full return after simulated delivery in Orders & returns.
      </details>
      <details>
        <summary>How do I choose a size?</summary>On a clothing page, choose
        <strong> Select size</strong>, then open the <strong>Size guide</strong> to
        compare your chest or waist measurement with the listed ranges.
      </details>
      <details>
        <summary>How can I get help?</summary>Live support is unavailable in the
        preview. Check your saved contact details in{" "}
        <Link href="/account">My Account</Link> and your order number in{" "}
        <Link href="/orders">Orders & returns</Link>.
      </details>
    </div>
  );
}
