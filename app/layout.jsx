import { Store } from "./store";
import { Header, StoreFooter } from "./navigation";
import { CartPanel } from "./purchase";
import "@fontsource-variable/manrope";
import "./style.css";
import "./menu.css";
import "./shop.css";
import "./purchase.css";
import "./product.css";

export const metadata = {
  title: "openloop — The Collection",
  description: "Explore the openloop fashion edit.",
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <Store>
          <a className="skip" href="#content">Skip to content</a>
          <Header />
          <main id="content" tabIndex={-1}>{children}</main>
          <StoreFooter />
          <CartPanel />
        </Store>
      </body>
    </html>
  );
}
