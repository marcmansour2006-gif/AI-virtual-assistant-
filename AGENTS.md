<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## App rules
- This manual GitHub export does not sync back to Lovable. The user explicitly authorized replacing Lovable's gateway with direct Claude API calls. Patient text now uses Sonnet 5.5 in src/lib/sim.server.ts; secrets stay server-only in the ignored .env.local file. Do not reintroduce gateway dependencies into the patient flow.
- Case definitions (meter name, start/goal, direction, expected_actions, mistakes) live in src/lib/cases.ts; the AI scores only against those, so new cases need no code changes.
- Meter colour/goal logic is direction-aware in src/lib/meter.ts (tested in src/test/meter.test.ts); never hard-code "lower is better".
- AI turns go through src/lib/sim.functions.ts with a strict JSON schema {reply, meter_delta, reason, mistake, vitals}; vitals only for ER cases.
- Pages are real routes (/, /practice, /practice/$category, /how-it-works, /about, /faq, /session/$caseId, /report/$caseId); shared header/footer live in __root.tsx. Why: links, refresh and Back/Forward must work.
- Active session state lives in SessionProvider (src/components/bedside/session-store.tsx) above the outlet and is in-memory only; session/report URLs without it show a return-to-library screen. Why: no database, and the session must survive page navigation.
