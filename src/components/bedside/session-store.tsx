import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { getCase, type Vitals } from "@/lib/cases";
import { clampMeter } from "@/lib/meter";
import { takeTurn } from "@/lib/sim.functions";
import type { MistakeFeedback } from "@/lib/sim.schema";

export interface Msg { role: "student" | "ai"; text: string }
export interface Note { text: string; delta: number; mistake: MistakeFeedback | null }
export interface SessionState {
  caseId: string; msgs: Msg[]; meter: number; vitals: Vitals | null; notes: Note[];
  assistant: MistakeFeedback | null; history: number[]; lastSaid: string; error: string | null;
}

interface Ctx {
  session: SessionState | null;
  pending: boolean;
  start: (caseId: string) => void;
  send: (message: string, onFail: (m: string) => void, language?: "en" | "fr") => void;
  dismissAssistant: () => void;
  clear: () => void;
}
const SessionCtx = createContext<Ctx | null>(null);

function fresh(caseId: string): SessionState | null {
  const c = getCase(caseId);
  if (!c) return null;
  return { caseId, msgs: [{ role: "ai", text: c.opening }], meter: c.start_value, vitals: c.start_vitals ?? null, notes: [], assistant: null, history: [c.start_value], lastSaid: "", error: null };
}

/** Lives above the router outlet so an active session survives page navigation. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState | null>(null);
  const turn = useServerFn(takeTurn);
  const m = useMutation({
    mutationFn: (v: { s: SessionState; message: string; onFail: (m: string) => void; language: "en" | "fr" }) =>
      turn({ data: { caseId: v.s.caseId, meter: v.s.meter, history: v.s.msgs, message: v.message, language: v.language } }),
    onSuccess: (r, { s, message, onFail }) => {
      if ("error" in r) { setSession((p) => (p && p.caseId === s.caseId ? { ...p, error: r.error } : p)); onFail(message); return; }
      const isER = getCase(s.caseId)?.discipline === "ER";
      setSession((p) => {
        if (!p || p.caseId !== s.caseId) return p;
        const meter = clampMeter(p.meter + r.meter_delta);
        return {
          ...p, error: null,
          msgs: [...p.msgs, { role: "student", text: message }, { role: "ai", text: r.reply }],
          meter, history: [...p.history, meter],
          vitals: r.vitals && isER ? r.vitals : p.vitals,
          notes: [...p.notes, { text: r.reason, delta: r.meter_delta, mistake: r.mistake }],
          assistant: r.mistake, lastSaid: message,
        };
      });
    },
    onError: (_e, { s, message, onFail }) => {
      setSession((p) => (p && p.caseId === s.caseId ? { ...p, error: "Something went wrong. Please try again." } : p));
      onFail(message);
    },
  });
  const start = useCallback((caseId: string) => setSession(fresh(caseId)), []);
  const send = (message: string, onFail: (m: string) => void, language: "en" | "fr" = "en") => { if (session && !m.isPending) m.mutate({ s: session, message, onFail, language }); };
  return (
    <SessionCtx.Provider value={{ session, pending: m.isPending, start, send, dismissAssistant: () => setSession((p) => (p ? { ...p, assistant: null } : p)), clear: () => setSession(null) }}>
      {children}
    </SessionCtx.Provider>
  );
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("useSession must be used inside SessionProvider");
  return c;
}
