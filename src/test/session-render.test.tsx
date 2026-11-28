import { StrictMode, type ComponentType } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "../routes/session.$caseId";
import { getCase } from "../lib/cases";

vi.mock("@tanstack/react-router", async (original) => ({
  ...await original<typeof import("@tanstack/react-router")>(),
  useNavigate: () => vi.fn(), useBlocker: vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/lib/speech.functions", () => ({ patientSpeech: vi.fn(), transcribeSpeech: vi.fn() }));
vi.mock("@/components/bedside/session-store", () => ({
  useSession: () => ({
    session: { caseId: "physio-knee", msgs: [{ role: "ai", text: "Hello." }], meter: 70, vitals: null, notes: [], assistant: null, history: [70], error: null },
    pending: false, send: vi.fn(), start: vi.fn(), dismissAssistant: vi.fn(),
  }),
}));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("renders a session and cleans up safely when scrollIntoView returns a promise", () => {
  vi.spyOn(Route, "useParams").mockReturnValue({ caseId: getCase("physio-knee")!.id });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn().mockResolvedValue(undefined) });
  const Component = Route.options.component as ComponentType;
  const view = render(<StrictMode><Component /></StrictMode>);
  expect(screen.getByText("Matches the patient in this case.")).toBeInTheDocument(); // the voice is fixed by the case
  expect(screen.getByRole("textbox", { name: "Your message" })).toBeInTheDocument();
  expect(() => view.unmount()).not.toThrow();
});
