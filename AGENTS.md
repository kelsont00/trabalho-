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
 
## Application structure
- Keep the imported workspace screens under the existing TanStack index and preserve Cloud bearer middleware to maintain the original app workflows.
- Keep photo attachments in owner-scoped private Cloud Storage and sign URLs for authorized reads; chat image creation/editing runs server-side via the Lovable AI Gateway (bossImage) because Puter required end-user balance.
- Preserve the imported text and billing providers; missing credentials block live verification, not provider selection.
- Keep billing return URLs on an explicit allowlist of this project's app and preview origins; never redirect buyers to an imported project's host or arbitrary client input.
- Resolve administrator-assigned plans independently of Stripe availability, report paid-status lookup failures, and refresh shared billing state after a confirmed admin update so screens agree.
- Compose the chat message and input surfaces with installed AI Elements while retaining the existing transport and private attachments.
- Restrict published-site table reads to owners; public shared links use an exact-UUID lookup returning only HTML, so visitors cannot enumerate records or read owner metadata.
- Send owner-authorized photo bytes to the visual chat provider rather than temporary storage URLs; remote URL downloads are unreliable.
- Keep browser voice lifecycle in useChatVoice; submit each utterance once through the latest chat handler and cancel recording/playback on close or unmount.
