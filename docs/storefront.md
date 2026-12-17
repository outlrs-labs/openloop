# openloop storefront preview

The frontend uses nine sample products and a browser-local guest session. Alder Row, Nila Studio and Still Form are example labels. The imagery, collections, measurements and [About page](../app/editorial.jsx) copy are for review before launch. Use fictional contact details. No payments, messages or shipments leave the browser. See the [backend plan](backend-flow.md) for the proposed transition to Medusa.

## Run and check

Use Node 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run build
npm start
```

The production script uses Webpack because the original workspace had a Turbopack cache write failure. For local development run `npm run dev`. To exercise the running site, install Python Playwright and Chromium in your development environment, then run the browser suite in a second terminal.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/storefront.py
```

The suite uses localhost on port 3000 by default. Set `BASE_URL` to check another instance. It exercises the sticky header, brand and department menus, About page, inline search, hero, horizontal products, full-fit galleries, zoom gestures, size selection, quick add, guest checkout and returns at desktop and mobile widths. It also checks every forward and backward step in the product row at six intermediate widths where grid columns can have fractional pixel sizes.

On `PrikshitSharmaCS/openloop`, pushes to `storefront-refresh` trigger [Storefront preview checks](../.github/workflows/storefront-refresh.yml) when GitHub Actions is enabled. The workflow runs the logic tests, production build and Chromium suite with read-only repository access. It does not deploy the store.

## Interaction notes

- The lowercase openloop logo returns to the home page. The entire store uses Manrope. On desktop, the sticky header shows Shop all, Men, Women, Accessories, Brands and About under the logo, with My profile, search and Shopping Cart on the right. On phones, My Account is first in the hamburger menu. Search and Shopping Cart stay on the right.
- Hover over Men, Women or Brands to see categories, outerwear, collections and featured items. On a touchscreen, tap the adjacent arrow. Keyboard users can open a group with Arrow Down, move through links with Tab and close it with Escape. Each name and its View all link lead to the full selection. A category with one piece shows its details and quick add directly. The [menu definitions](../app/discovery.js) also supply the listing pages.
- Open `/brands` for the label directory or `/about` for the story behind the store.
- Search opens below the header with a small movement of the icon. An underline appears from the left page margin as the field takes focus. Type “sage”, “Nila Studio” or “men's knit”, use the arrow keys to focus a match, and press Escape to dismiss. Reduced motion is respected. The old `/search` address still works.
- The campaign extends beyond the first screen. It rotates every six seconds while in view and pauses while shoppers use the shopping links. Use the counter to pause or resume, swipe across the hero, or press the left and right arrow keys inside it. With reduced motion enabled, the slideshow starts paused. Shop the look opens the visible piece, Explore collection opens all products and Scroll takes you straight to The edit.
- The homepage keeps its horizontal product row. Swipe, drag, use a trackpad or choose previous and next. Homepage cards show the piece, colour and price. Label names are available through Brands, search, listings and product pages. Multi-piece listings open in grid view with a horizontal option. Related products use a grid.
- The footer keeps the logo, Orders & returns, Customer care, Privacy and Terms. Use the header for About, Brands and account access.
- Each product has front, back, detail and on-model views. Select a thumbnail, use the arrows, swipe or turn the mouse wheel over the gallery. On phones, a swipe up from the last view scrolls to the purchase controls.
- The full-screen viewer opens with the selected photo fitted at 1× every time. Double-click or double-tap to zoom around a point, pinch to adjust up to 4×, or use the magnifier. Drag slowly to pan, flick horizontally to switch photos, or use the arrows or wheel. Magnification persists between photos. Fit image restores 1×. Escape closes the viewer and preserves the selected photo.
- Select size opens all available options and the size guide. Fabric weight in grams per square metre (GSM) appears only for pieces that supply it. The studio images are generated examples. Replace them and the sample weights with supplier data before launch.
- Quick add uses the same controls as the product page. The number above Add to Cart counts that piece across all sizes. The cart keeps sizes separate, merges matching variants and supports undo. OPEN10 discounts the items by 10% before express delivery is added. The review step precedes simulated order placement.
- Cart and checkout totals are illustrative. A live backend must validate stock, discounts, pricing, shipping and payment before accepting orders.

## Design references

The [11.11 shirt page](https://11-11.in/products/purple-red-brelove-shirt-men) informed the vertical thumbnail strip, compact product information and full-screen image controls. The navigation and [About Us page](https://11-11.in/pages/about-us) inspired the grouped menus and single-column brand story.

[W3C carousel controls](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/), [disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) and [modal dialog behaviour](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) informed the navigation and cart interactions. [MDN scroll snapping](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap/Basic_concepts) guided the horizontal product rows. The [GOV.UK review pattern](https://design-system.service.gov.uk/patterns/check-answers/) informed the editable order review. [Next.js image guidance](https://nextjs.org/docs/app/api-reference/components/image) informed responsive image sizing and lazy loading.
