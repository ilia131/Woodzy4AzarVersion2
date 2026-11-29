import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Leaf } from "lucide-react";
import type { ReactNode } from "react";

export function Crumbs({ trail }: { trail: [string, string?][] }) {
  return <nav aria-label="مسیر راهنما" className="crumbs"><Link href="/">خانه</Link>{trail.map(([label, href], index) => <span key={index}><ChevronLeft size={13}/>{href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}</span>)}</nav>;
}
export function LinkButton({ href, children, secondary = false }: { href: string; children: ReactNode; secondary?: boolean }) {
  return <Link href={href} className={secondary ? "button button-secondary" : "button"}>{children}<ArrowLeft size={17}/></Link>;
}
const localImages: Record<string, readonly [number, number]> = {
  "/images/chair.jpg": [850, 1274],
  "/images/console.jpg": [850, 567],
  "/images/decor.jpg": [850, 569],
  "/images/interior.jpg": [850, 478],
  "/images/room.jpg": [1600, 1200],
  "/images/sofa.jpg": [850, 567],
  "/images/table.jpg": [850, 1273],
  "/images/vase.jpg": [850, 567],
};

export function Picture({ src, alt, className = "", sizes = "(max-width: 760px) 50vw, 33vw", priority = false }: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const dimensions = src ? localImages[src] : undefined;
  const classes = "picture " + className;
  const loading = priority ? "eager" : "lazy";
  if (src && dimensions) return <Image className={classes} src={src} alt={alt} width={dimensions[0]} height={dimensions[1]} sizes={sizes} loading={loading} fetchPriority={priority ? "high" : undefined}/>;
  if (src) return <img className={classes} src={src} alt={alt} loading={loading} fetchPriority={priority ? "high" : undefined} decoding="async"/>;
  return <div className={"picture absent " + className} role={alt ? "img" : undefined} aria-label={alt || undefined}><Leaf size={30} aria-hidden="true"/></div>;
}

export function Heading({ kicker, title, text, children }: { kicker?: string; title: string; text?: string; children?: ReactNode }) {
  return <div className="section-heading"><div>{kicker && <span className="eyebrow">{kicker}</span>}<h2>{title}</h2>{text && <p>{text}</p>}</div>{children}</div>;
}
