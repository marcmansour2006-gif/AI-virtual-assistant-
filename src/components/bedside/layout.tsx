import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { HeartPulse, Menu, X } from "lucide-react";

const NAV = [
  { to: "/", label: "Home", exact: true },
  { to: "/practice", label: "Practise", exact: false },
  { to: "/how-it-works", label: "How it works", exact: false },
  { to: "/about", label: "About", exact: false },
] as const;

const linkBase = "rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold" onClick={() => setOpen(false)}>
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary"><HeartPulse className="h-5 w-5 text-primary-foreground" /></span>Bedside
        </Link>
        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.exact }} className={linkBase} activeProps={{ className: "bg-primary/10 text-primary", "aria-current": "page" }} inactiveProps={{ className: "text-muted-foreground hover:text-foreground hover:bg-secondary" }}>{n.label}</Link>
          ))}
        </nav>
        <Link to="/practice" className="hidden h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 md:inline-flex">Start practising</Link>
        <button onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open} className="ml-auto grid h-10 w-10 place-items-center rounded-xl hover:bg-secondary md:hidden">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <nav className="border-t px-4 py-3 md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.exact }} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium" activeProps={{ className: "bg-primary/10 text-primary", "aria-current": "page" }}>{n.label}</Link>
          ))}
          <Link to="/practice" onClick={() => setOpen(false)} className="mt-2 block rounded-xl bg-primary px-4 py-2.5 text-center font-semibold text-primary-foreground">Start practising</Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center">
        <div><div className="font-extrabold">Bedside</div><div className="text-sm text-muted-foreground">Practise the conversation before the real one.</div></div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm md:ml-auto" aria-label="Footer">
          {[...NAV, { to: "/faq", label: "FAQ", exact: false } as const].map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.exact }} className="text-muted-foreground hover:text-foreground" activeProps={{ className: "font-semibold text-foreground" }}>{n.label}</Link>
          ))}
        </nav>
        <span className="self-start rounded-full bg-purple-soft px-3 py-1 text-xs font-semibold text-purple md:self-auto">Educational prototype</span>
      </div>
    </footer>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      {eyebrow && <p className="text-sm font-semibold text-primary">{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 text-muted-foreground">{children}</div>}
    </div>
  );
}
