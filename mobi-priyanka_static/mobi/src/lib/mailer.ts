/**
 * Sends email through the viewer's own Gmail connector (claude.ai "mcp" capability, tool
 * Gmail.send_message). There is no simulated path: a send counts as accepted only when Gmail
 * returns a message id. Anywhere the capability is missing (a plain browser tab, a viewer
 * without Gmail connected) the mailer reports "unavailable" with the reason.
 */

export const MAIL_SERVER = 'Gmail'
export const MAIL_TOOL = 'send_message'

type McpError = { code?: string; message?: string; retryable?: boolean; result?: unknown }
type CallResult = { payload?: unknown; structuredContent?: unknown; content?: Array<{ type: string; text?: string }> }
type McpApi = {
  callTool: (server: string, tool: string, input?: unknown, options?: unknown) => Promise<CallResult>
  listTools: (server?: string) => Promise<{ servers: Array<{ server: string; authStatus: string; tools: Array<{ name: string }> }> }>
}

let mcpPromise: Promise<McpApi | null> | null = null
function getMcp(): Promise<McpApi | null> {
  if (!mcpPromise) {
    const host = (window as unknown as { claude?: { use?: (name: string) => Promise<McpApi | null> } }).claude
    mcpPromise = host?.use ? host.use('mcp').catch(() => null) : Promise.resolve(null)
  }
  return mcpPromise
}
// Resolve early so the first Send click does not wait for it.
if (typeof window !== 'undefined') setTimeout(() => void getMcp(), 0)

export type MailerState =
  | { ready: true; provider: string; note?: string }
  | { ready: false; reason: string; fix?: string }

/** Whether email can be sent from this view, and why not. Never asks the viewer anything. */
export async function mailerState(): Promise<MailerState> {
  const mcp = await getMcp()
  if (!mcp) {
    return {
      ready: false,
      reason: 'Email is not configured in this view. Sending needs the Mobi page opened on claude.ai by someone signed in with Gmail connected.',
      fix: 'Open the Mobi link on claude.ai while signed in, and connect Gmail in Settings → Connectors.',
    }
  }
  try {
    const { servers } = await mcp.listTools(MAIL_SERVER)
    const gmail = servers.find((s) => s.server === MAIL_SERVER)
    if (!gmail) return { ready: false, reason: 'Gmail is not connected for your account, so the order cannot be emailed.', fix: 'Add Gmail in claude.ai Settings → Connectors, then try again.' }
    if (gmail.authStatus === 'needs_reauth') return { ready: false, reason: 'Your Gmail connection has expired.', fix: 'Reconnect Gmail in claude.ai Settings → Connectors, then try again.' }
    if (gmail.authStatus === 'unknown' && gmail.tools.length === 0) return { ready: false, reason: 'Gmail is not available for this page yet.', fix: 'Connect Gmail in claude.ai Settings → Connectors.' }
    return { ready: true, provider: 'Gmail', note: gmail.authStatus === 'unknown' ? 'Claude will ask you once to allow Mobi to send email with your Gmail.' : undefined }
  } catch (error) {
    return { ready: false, reason: `Email is unavailable right now (${(error as McpError)?.code ?? 'error'}).`, fix: 'Reload the page and try again.' }
  }
}

export interface MailInput {
  to: string
  subject: string
  body: string
  htmlBody?: string
  attachment: { filename: string; base64: string; mimeType: string }
}

export type MailResult =
  | { ok: true; messageId: string; threadId?: string; provider: string }
  | { ok: false; error: string; code: string; outcomeUnknown: boolean; fix?: string }

const readId = (r: CallResult): { id?: string; threadId?: string } => {
  const p = r.payload ?? r.structuredContent
  if (p && typeof p === 'object') {
    const o = p as Record<string, unknown>
    const inner = (o.message && typeof o.message === 'object' ? o.message : o) as Record<string, unknown>
    return { id: typeof inner.id === 'string' ? inner.id : undefined, threadId: typeof inner.threadId === 'string' ? inner.threadId : undefined }
  }
  const text = r.content?.find((c) => c.type === 'text')?.text ?? (typeof p === 'string' ? p : '')
  const m = text.match(/"id"\s*:\s*"([^"]+)"/)
  const t = text.match(/"threadId"\s*:\s*"([^"]+)"/)
  return { id: m?.[1], threadId: t?.[1] }
}

/** Send one email with one attachment. Resolves ok only when the provider returned a message id. */
export async function sendMail(input: MailInput): Promise<MailResult> {
  const mcp = await getMcp()
  if (!mcp) return { ok: false, code: 'unavailable', outcomeUnknown: false, error: 'Email is not configured in this view.', fix: 'Open the Mobi link on claude.ai with Gmail connected.' }
  try {
    const result = await mcp.callTool(MAIL_SERVER, MAIL_TOOL, {
      to: [input.to],
      subject: input.subject,
      body: input.body,
      ...(input.htmlBody ? { htmlBody: input.htmlBody } : {}),
      attachments: [{ content: input.attachment.base64, filename: input.attachment.filename, mimeType: input.attachment.mimeType }],
    }, { cache: false })
    const { id, threadId } = readId(result)
    if (!id) {
      return { ok: false, code: 'no_confirmation', outcomeUnknown: true, error: 'Gmail answered without a message id, so delivery is not confirmed.', fix: 'Check your Gmail Sent folder before sending again.' }
    }
    return { ok: true, messageId: id, threadId, provider: 'Gmail' }
  } catch (raw) {
    const e = (raw ?? {}) as McpError
    const code = e.code ?? 'upstream_error'
    const detail = typeof e.message === 'string' && e.message.length < 300 ? e.message : ''
    switch (code) {
      case 'approval_required':
      case 'not_in_manifest':
      case 'consent_required':
        return { ok: false, code, outcomeUnknown: false, error: 'Permission to send email with your Gmail was not given.', fix: 'Click Send again and choose Allow when Claude asks.' }
      case 'server_not_connected':
      case 'server_not_found':
        return { ok: false, code, outcomeUnknown: false, error: 'Gmail is not connected for your account.', fix: 'Add Gmail in claude.ai Settings → Connectors.' }
      case 'needs_reauth':
        return { ok: false, code, outcomeUnknown: false, error: 'Your Gmail connection has expired.', fix: 'Reconnect Gmail in claude.ai Settings → Connectors.' }
      case 'selection_required':
        return { ok: false, code, outcomeUnknown: false, error: 'More than one Gmail account is connected and none is chosen for this page.', fix: 'Choose the Gmail account when Claude asks, then send again.' }
      case 'blocked_by_policy':
        return { ok: false, code, outcomeUnknown: false, error: 'Your organisation does not allow sending email from this page.' }
      case 'tool_error':
        return { ok: false, code, outcomeUnknown: false, error: `Gmail refused the message${detail ? `: ${detail}` : '.'}`, fix: 'Check the supplier email address and try again.' }
      case 'not_granted':
      case 'capability_disabled':
      case 'capability_removed':
        return { ok: false, code, outcomeUnknown: false, error: 'Email is not available in this view.', fix: 'Open the Mobi link on claude.ai with Gmail connected.' }
      default:
        // server_unavailable / upstream_error / cancelled: the email may or may not have gone out.
        return { ok: false, code, outcomeUnknown: true, error: 'No confirmation came back from Gmail. The email may or may not have been sent.', fix: 'Check your Gmail Sent folder before sending again.' }
    }
  }
}
