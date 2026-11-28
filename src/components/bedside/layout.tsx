import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { DISCIPLINES, SLUG } from "./kit";

const NAV = [{ to: "/practice", label: "Practise" }, { to: "/how-it-works", label: "How it works" }, { to: "/about", label: "Responsible AI" }, { to: "/faq", label: "FAQ" }] as const;
export function TraceBrand() {
  return <span className="trace-brand"><svg className="trace-mark" viewBox="0 0 122 56" aria-hidden="true"><path d="M6 30H26l6-12 9 26L51 6l10 46 9-36 8 24 5-10h14" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><path d="M98 17l20 13-20 13z" fill="var(--trace-teal)" /></svg>TRACE</span>;
}
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return <header className="trace-header" data-scrolled={scrolled || open ? "true" : undefined}><div className="trace-wrap">
    <div className="trace-nav">
      <Link to="/" aria-label="TRACE home" onClick={() => setOpen(false)}><TraceBrand /></Link>
      <nav aria-label="Main">{NAV.map((n) => <Link key={n.to} to={n.to} activeProps={{ "aria-current": "page" }}>{n.label}</Link>)}</nav>
      <Link to="/practice" className="trace-btn trace-primary trace-small">Choose a patient</Link>
      <button className="trace-nav-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
    {open && <nav className="trace-mobile-nav" aria-label="Mobile">{[{ to: "/", label: "Home" } as const, ...NAV].map((n) => <Link key={n.to} to={n.to} onClick={() => setOpen(false)}>{n.label}</Link>)}<Link to="/practice" className="trace-btn trace-primary" onClick={() => setOpen(false)}>Choose a patient</Link></nav>}
  </div></header>;
}
export function SiteFooter() {
  return <div className="trace-wrap"><footer className="trace-foot">
    <div><Link to="/" aria-label="TRACE home"><TraceBrand /></Link><p>Practise the conversation before the real one.</p><p className="trace-small">An educational prototype built for the AI Educathon 2026 at Antonine University.</p></div>
    <div><h4>Product</h4><Link to="/practice">Practise</Link><Link to="/how-it-works">How it works</Link><Link to="/how-it-works">Scoring</Link></div>
    <div><h4>Rooms</h4>{DISCIPLINES.map((d) => <Link key={d} to="/practice/$category" params={{ category: SLUG[d] }}>{d}</Link>)}</div>
    <div><h4>About</h4><Link to="/about">For instructors</Link><Link to="/about">Responsible AI</Link><Link to="/faq">FAQ</Link><p className="trace-small">Clinical content is a draft requiring expert review.</p></div>
  </footer></div>;
}
export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return <div className="trace-lib-head">{eyebrow && <p className="trace-kicker">{eyebrow}</p>}<h1>{title}</h1>{children && <div className="mt-3 max-w-2xl text-muted-foreground">{children}</div>}</div>;
}
