import type { CaseDef, Discipline, Vitals } from "@/lib/cases";
import { CASES } from "@/lib/cases";
import { meterTone } from "@/lib/meter";
import { Activity, Apple, Siren, Stethoscope, type LucideIcon } from "lucide-react";

export const CAT: Record<Discipline, { icon: LucideIcon; skill: string; text: string; bg: string; soft: string; ring: string }> = {
  Physiotherapy: { icon: Activity, skill: "Explain and reassure", text: "text-cat-physio", bg: "bg-cat-physio", soft: "bg-cat-physio/10", ring: "hover:ring-cat-physio/40" },
  "General Medicine": { icon: Stethoscope, skill: "Break news and diagnose", text: "text-cat-gp", bg: "bg-cat-gp", soft: "bg-cat-gp/10", ring: "hover:ring-cat-gp/40" },
  ER: { icon: Siren, skill: "Decide fast, in the right order", text: "text-cat-er", bg: "bg-cat-er", soft: "bg-cat-er/10", ring: "hover:ring-cat-er/40" },
  Nutrition: { icon: Apple, skill: "Build the right plan", text: "text-cat-nutrition", bg: "bg-cat-nutrition", soft: "bg-cat-nutrition/10", ring: "hover:ring-cat-nutrition/40" },
};
export const DISCIPLINES: Discipline[] = ["Physiotherapy", "General Medicine", "ER", "Nutrition"];
export const SLUG: Record<Discipline, string> = { Physiotherapy: "physiotherapy", "General Medicine": "general-medicine", ER: "er", Nutrition: "nutrition" };
export function disciplineFromSlug(slug: string): Discipline | undefined {
  return DISCIPLINES.find((d) => SLUG[d] === slug);
}
export function casesFor(d: Discipline): CaseDef[] { return CASES.filter((c) => c.discipline === d); }
export function patientOf(c: CaseDef) {
  const m = c.brief.match(/([A-Z][a-z]+),\s*(\d+)/) ?? c.persona.match(/([A-Z][a-z]+),\s*(\d+)/);
  const name = m?.[1] ?? c.title; const age = m?.[2];
  return { name, age, initials: name.slice(0, 2).toUpperCase() };
}

export function Avatar({ text, d, size = "h-11 w-11" }: { text: string; d: Discipline; size?: string }) {
  return <div className={`${size} ${CAT[d].bg} grid shrink-0 place-items-center rounded-full text-sm font-bold text-primary-foreground`}>{text}</div>;
}

export const FAQ: [string, string][] = [
  ["What is Bedside?", "An AI patient simulator where health students practise patient conversations, emergency decisions and nutrition planning, with instant simulated feedback."],
  ["Who is it designed for?", "Health students practising patient encounters, and educators exploring case-based learning."],
  ["How does scoring work?", "Each case has a meter and a list of expected steps in priority order. The AI compares each message only against those steps and the case's listed mistakes, and moves the meter. It is simulation feedback, not a validated clinical assessment."],
  ["What ends a session?", "You end a session yourself by selecting “End & see report”. When the meter reaches its goal, a message tells you that you can finish."],
  ["Do I need an account?", "No. There is no sign-up; just pick a case and start."],
  ["Can I use real patient information?", "No. Use fictional information only. All patients in Bedside are fictional."],
];
export const SKILL: Record<Discipline, string> = {
  Physiotherapy: "Explain and reassure.",
  "General Medicine": "Practise diagnosis conversations and breaking bad news.",
  ER: "Practise emergency actions in priority order.",
  Nutrition: "Gather client information and build a suitable plan.",
};

export const toneBg = { good: "bg-good", warn: "bg-warn", bad: "bg-bad" } as const;
export const toneText = { good: "text-good", warn: "text-warn", bad: "text-bad" } as const;

export function DeltaPop({ delta, k }: { delta: number | null; k: number }) {
  if (delta === null || delta === 0) return null;
  return <span key={k} className={`animate-pop pointer-events-none absolute -top-2 right-0 rounded-full px-2 py-0.5 text-sm font-bold text-primary-foreground ${delta > 0 === true ? "bg-primary" : "bg-purple"}`}>{delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span>;
}

export function Meter({ c, value, delta, k, vertical }: { c: CaseDef; value: number; delta?: number | null | undefined; k?: number; vertical?: boolean }) {
  const tone = meterTone(value, c.goal_value, c.direction);
  const better = c.direction === "lower_is_better" ? "Lower is better" : "Higher is better";
  if (vertical) return (
    <div data-testid="meter" className="relative flex flex-col items-center rounded-2xl bg-card p-5 shadow-soft">
      <DeltaPop delta={delta ?? null} k={k ?? 0} />
      <div className="text-center text-sm font-semibold">{c.meter_name}</div>
      <div className={`mt-1 text-4xl font-extrabold tabular-nums transition-colors ${toneText[tone]}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{better}</div>
      <div className="relative mt-4 h-72 w-10 overflow-hidden rounded-full bg-muted">
        <div className={`absolute bottom-0 w-full rounded-full transition-all duration-700 ease-out ${toneBg[tone]}`} style={{ height: `${value}%` }} />
        <div className="absolute left-0 h-0.5 w-full bg-foreground" style={{ bottom: `${c.goal_value}%` }} />
      </div>
      <div className="mt-2 text-xs font-medium text-muted-foreground">Goal {c.goal_value}</div>
    </div>
  );
  return (
    <div data-testid="meter" className="relative rounded-2xl bg-card p-4 shadow-soft">
      <DeltaPop delta={delta ?? null} k={k ?? 0} />
      <div className="flex justify-between gap-2 text-sm">
        <span className="font-semibold">{c.meter_name}</span>
        <span><b className={toneText[tone]}>{value}</b> <span className="text-muted-foreground">/ goal {c.goal_value} · {better.toLowerCase()}</span></span>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-muted">
        <div className={`h-3 rounded-full transition-all duration-700 ${toneBg[tone]}`} style={{ width: `${value}%` }} />
        <div className="absolute -top-1 h-5 w-0.5 bg-foreground" style={{ left: `${c.goal_value}%` }} title="Goal" />
      </div>
    </div>
  );
}

export function VitalsPanel({ v }: { v: Vitals }) {
  const items: [string, string, string][] = [["Heart rate", `${v.hr}`, "bpm"], ["Blood pressure", v.bp, "mmHg"], ["SpO₂", `${v.spo2}`, "%"]];
  return (
    <div className="grid grid-cols-3 gap-3 rounded-2xl bg-monitor p-4 font-mono shadow-soft" aria-label="Vitals">
      {items.map(([l, val, u]) => (
        <div key={l} className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-monitor-glow/70">{l}</div>
          <div key={val} className="animate-digit glow-text truncate text-2xl font-bold text-monitor-glow sm:text-4xl">{val}<span className="ml-1 text-xs opacity-70">{u}</span></div>
        </div>
      ))}
    </div>
  );
}
