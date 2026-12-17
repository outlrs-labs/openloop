# OpenLoop backend plan

**Status** — Proposed sequence for review. The [storefront](storefront.md) still runs on sample data. No backend or live provider is connected.

## First decision

Who owns the products and fulfils the orders at launch?

- **OpenLoop only.** Start with Medusa's catalogue, inventory, cart, order and admin features. This is the shortest path to a test order if OpenLoop controls stock and shipments.
- **Independent sellers.** Evaluate Mercur with Medusa before choosing the data model. Use two test sellers to prove that each sees only its own products, inventory and order lines. Agree on split shipments, commissions, returns and payout reversals before building checkout.

For either path, check the upstream repositories for licence terms, paid features, maintenance, security advisories and compatible versions. Record which modules we can reuse. Confirm launch region, tax treatment, guest checkout and payment methods before integrating providers. INR and Indian delivery addresses are the current demo defaults.

## First working flow

**Open Leather Bomber → select M → add one → reload the cart → see the same size, quantity and current price.**

1. Run Medusa locally with a test database. Create one product with distinct size variants, stable IDs, prices and stock. Keep the existing `/product/leather` address.
2. Load the product through Next.js. Show loading, unavailable and retry states. Read available sizes from Medusa.
3. Send the variant ID and quantity when the shopper taps **Add to Cart**. Medusa validates availability, calculates totals and returns the cart. Keep the guest session in a secure, HTTP-only cookie. Check ownership on every cart request.
4. Reload the page and fetch that cart again. Try a second browser session, an invalid size, a changed price and a sold-out size. Confirm that another shopper cannot open the cart and that errors preserve the shopper's selections.

Only expand to the rest of the sample catalogue when this works on desktop and mobile.

## Build order and checks

| Step | Connect | Evidence before moving on |
| --- | --- | --- |
| 1. Catalogue and cart | Complete the first flow. Map all sample items to product handles and variant IDs. Replace image-based lookups and the static product route list. | A newly published product opens without a frontend rebuild. Sizes stay separate, identical variants merge and a stale price is corrected. |
| 2. Accounts | Add sign-in, guest cart transfer and saved addresses. Define how to resolve duplicates when a guest signs in. | Signing in twice never doubles a quantity. After logout, a second account cannot see the first account's data. |
| 3. Search and collections | Sync catalogue changes to a search index. Preserve category, size, colour and sort choices. Fall back to catalogue browsing during an outage. | A renamed or withdrawn item updates in search. Rebuilding the index restores results. The cart always rechecks price and stock with Medusa. |
| 4. Checkout and payments | Validate address, tax, promotion, delivery price and inventory on the server. Use sandbox payments first. Verify signed provider events and reconcile delayed or failed attempts. | Two buyers racing for the last unit cannot both buy it. Retrying checkout or replaying a webhook creates no duplicate order or charge. A browser redirect alone cannot mark an order paid. |
| 5. Orders and returns | Replace simulated actions with authorised admin, carrier and payment events. Add tracking, cancellations, return approval, refunds and stock adjustments. | A test order can be shipped, delivered, returned and refunded once. A shopper cannot mark an order delivered. If sellers participate, reconcile per-seller balances after refunds. |
| 6. Launch checks | Verify role permissions, rate limits, private data handling, backups, monitoring, support, policies and rollback. Run the full shopping flow in staging. | Restore a backup, exercise payment failure recovery and verify alerts with sample data before accepting real orders. |

Razorpay, Shiprocket and Meilisearch are candidates. Check sandbox access, costs and compatibility before committing to any provider. Confirm whether cash on delivery is required and track its collection separately.

## Keep the storefront usable throughout

- **Next.js** owns the interface and session handling. Replace one demo flow at a time. Keep sample data isolated from real sessions. Never import browser-stored demo profiles, orders or payment states as real transactions.
- **Medusa** owns products, price, stock, promotions, carts, orders and payment records. Keep database credentials, provider secrets and admin keys on the server. Exclude customer details and secrets from logs.
- **Search and AI** can suggest products. Add the Rust AI service after ordinary shopping works. Validate filters and product IDs against the catalogue, then fetch current prices and stock. Test checkout with AI unavailable.

For each step, agree on example requests, responses and failures, connect one screen, add backend integration tests, and run the existing [storefront browser checks](../tests/storefront.py). Review the result before replacing the next demo flow.
