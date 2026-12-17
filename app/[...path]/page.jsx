import { products, pages, find, sections, categoryFor } from "../catalog";
import { listings, listingFor } from "../discovery";
import { About, BrandDirectory } from "../editorial";
import Shop from "../shop";

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...Object.keys(pages).map((page) => ({ path: [page] })),
    ...sections.filter(({ href }) => categoryFor(href)).map(({ href }) => ({ path: href.slice(1).split("/") })),
    ...listings.map(({ href }) => ({ path: href.slice(1).split("/") })),
    ...products.map((p) => ({ path: ["product", p.image] })),
  ];
}

export async function generateMetadata({ params }) {
  const { path } = await params;
  const [page, id] = path;
  const route = "/" + path.join("/");
  const listing = listingFor(route);
  const title = page === "product" ? find(id).name
    : listing ? [listing.department, listing.label].filter(Boolean).join(" / ")
    : categoryFor(route) || pages[page];
  return { title: title + " — openloop" };
}

export default async function Page({ params }) {
  const { path } = await params;
  const [page, id] = path;
  if (page === "about") return <About />;
  if (page === "brands" && !id) return <BrandDirectory />;
  const route = "/" + path.join("/");
  return <Shop key={route} page={page} id={id} category={categoryFor(route)} listing={listingFor(route)} />;
}
