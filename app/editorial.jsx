import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { brands, brandPath, find } from "./catalog";
import { Photo } from "./photo";

export function About() {
  return (
    <article className="story">
      <h1>About openloop</h1>
      <p className="intro">
        Think of the shirt you reach for straight off the washing line. You know
        exactly how it falls, which trousers go with it and how far to roll the
        sleeves. How did you find it in the first place?
      </p>
      <p>
        That question is where openloop began. A favourite piece often comes
        with a story about a small shop on a side street, a label glimpsed on a
        friend’s jacket or a designer you came across by chance. We wanted to
        keep the pleasure of that discovery and make it easier to find your
        way back.
      </p>
      <p>
        openloop brings independent fashion labels into one place. Each has its
        own way of looking at clothes. One might start with the weight of a canvas
        jacket, another with the way a dress moves in the wind. We put their work
        side by side and keep the name of each label with the piece.
      </p>
      <p>
        We look closely at the details you live with. Is the pocket deep enough?
        Where does the shoulder seam sit? Can you wash it at home? A close view of
        the cloth, a sense of its weight and a clear care label can tell you as
        much about a garment as a photograph of it being worn.
      </p>
      <p>
        For us, the best part of finding a new piece comes later, when it starts
        to feel like an old favourite. That’s the wardrobe we want to help you
        build, one discovery at a time.
      </p>
    </article>
  );
}

export function BrandDirectory() {
  return (
    <section className="wrap brandDirectory">
      <h1>Brands</h1>
      <div className="grid">
        {brands.map((brand) => (
          <Link key={brand.slug} href={brandPath(brand.name)}>
            <Photo p={find(brand.cover)} />
            <h2>{brand.name} <ArrowUpRight aria-hidden="true" size={22} /></h2>
            <p>{brand.line}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
