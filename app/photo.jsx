import Image from "next/image";

// Some campaign photos share a strip, others share a file with their detail view.
// Cover-cropping the landscape campaigns into portraits also needs pixels outside the frame.
const widths = {
  thumbnail: ["210px", "288px"],
  menu: ["(max-width: 1100px) 360px, 520px", "(max-width: 1100px) 480px, 760px"],
  zoom: ["1700px", "1536px"],
  detail: ["(max-width: 850px) 188vw, 100vw", "(max-width: 850px) 282vw, 144vw"],
  card: ["(max-width: 650px) 140vw, (max-width: 980px) 90vw, 64vw",
    "(max-width: 650px) 198vw, (max-width: 980px) 132vw, 93vw"],
};

// Keep the entire original shot in view when opening the full-screen gallery.
// The model images are a panel of a triptych, half a studio sheet, or a campaign.
export function modelAspect(p) {
  if (Number.isInteger(p.panel)) return 512 / 1024;
  return p.paired ? 768 / 1024 : 1672 / 941;
}

export function Photo({ p, variant = "card" }) {
  const strip = Number.isInteger(p.panel);
  const panels = strip ? 3 : p.paired ? 2 : 1;
  const focalPoint = strip ? (p.panel === 1 ? "center 75%" : "center top")
    : p.paired ? "left top" : "20% center";
  const src = p.paired ? "/products/" + p.image + "-detail.png" : strip ? "/edit.png" : "/" + p.image + ".png";
  return (
    <span className="art">
      <span className="artFrame" style={panels > 1 ? { width: panels * 100 + "%", left: -100 * (p.panel ?? 0) + "%" } : undefined}>
        <Image
          fill
          src={src}
          sizes={widths[variant][strip ? 1 : 0]}
          draggable={false}
          quality={variant === "zoom" ? 90 : 75}
          loading={variant === "detail" || variant === "zoom" || variant === "menu" ? "eager" : "lazy"}
          alt={variant === "detail" || variant === "zoom" ? p.name + " in " + p.color + " on model" : ""}
          style={{ objectFit: "cover", objectPosition: focalPoint }}
        />
      </span>
    </span>
  );
}
