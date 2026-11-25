import Link from "next/link";
import { ArrowLeft, ChevronLeft, Leaf } from "lucide-react";
import type { ReactNode } from "react";

export function Crumbs({ trail }: { trail: [string, string?][] }) {
  return <nav aria-label="مسیر راهنما" className="crumbs"><Link href="/">خانه</Link>{trail.map(([label, href], index) => <span key={index}><ChevronLeft size={13}/>{href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}</span>)}</nav>;
}
export function LinkButton({ href, children, secondary = false }: { href: string; children: ReactNode; secondary?: boolean }) {
  return <Link href={href} className={secondary ? "button button-secondary" : "button"}>{children}<ArrowLeft size={17}/></Link>;
}
export function Picture({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  return src ? <img className={"picture " + className} src={src} alt={alt} loading="lazy" decoding="async"/> : <div className={"picture absent " + className} role={alt ? "img" : undefined} aria-label={alt || undefined}><Leaf size={30} aria-hidden="true"/></div>;
}
export function Heading({ kicker, title, text, children }: { kicker?: string; title: string; text?: string; children?: ReactNode }) {
  return <div className="section-heading"><div>{kicker && <span className="eyebrow">{kicker}</span>}<h2>{title}</h2>{text && <p>{text}</p>}</div>{children}</div>;
}
