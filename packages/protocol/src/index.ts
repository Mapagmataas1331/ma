import { z } from 'zod'

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
})

/*
 * Unused — nothing imports these. The account and device shapes live here so the API contract has
 * one definition, but the chat app reads those fields from typed responses instead of parsing
 * them. Kept rather than deleted because the server already returns exactly these fields, and
 * validating them at the boundary is the safer default.
 * Before deleting: confirm the server's user and device payloads have not grown a field that
 * nothing parses.
 */
// export type ApiErrorBody = z.infer<typeof apiErrorSchema>
//
// export const userSchema = z.object({
//   id: z.string().uuid(),
//   username: z.string(),
//   display_name: z.string(),
//   email: z.string().nullable().optional(),
//   totp_enabled: z.boolean().optional(),
// })
//
// export const deviceSchema = z.object({
//   id: z.string().uuid(),
//   name: z.string(),
//   platform: z.string(),
//   trust_state: z.enum(['pending', 'trusted', 'revoked']),
//   last_seen_at: z.string().nullable().optional(),
//   current: z.boolean().optional(),
// })

export const signalFrameSchema = z.object({
  v: z.literal(1),
  t: z.string(),
  id: z.string(),
  to: z.object({ user: z.string(), device: z.string().optional() }).optional(),
  from: z.object({ user: z.string(), device: z.string() }).optional(),
  p: z.record(z.unknown()).default({}),
})

export type SignalFrame = z.infer<typeof signalFrameSchema>

export const envelopeSchema = z.object({
  v: z.literal(1),
  alg: z.literal('x25519-xchacha20poly1305'),
  sender_identity_pk: z.string(),
  nonce: z.string(),
  ciphertext: z.string(),
})

export type Envelope = z.infer<typeof envelopeSchema>

export const plaintextMessageSchema = z.object({
  message_id: z.string(),
  conversation_id: z.string(),
  sent_at: z.string(),
  kind: z.enum(['text', 'file_offer', 'receipt', 'edit', 'delete']),
  body: z.string().default(''),
  attachments: z
    .array(
      z.object({
        file_id: z.string(),
        name: z.string(),
        mime: z.string(),
        size: z.number(),
        key: z.string().optional(),
        header: z.string().optional(),
        lengths: z.array(z.number().int().positive()).optional(),
        /** Plaintext bytes per secretstream chunk. Sent instead of `lengths` when every chunk but the last is full. */
        chunk: z.number().int().positive().optional(),
      }),
    )
    .default([]),
  sender_id: z.string().optional(),
})

/*
 * Unused — the chat app parses incoming plaintext with plaintextMessageSchema and infers the
 * type from it. Kept rather than deleted because the inferred type is what most callers will
 * want, and re-declaring it elsewhere would drift.
 * Before deleting: check that no caller re-declares the same shape.
 */
// export type PlaintextMessage = z.infer<typeof plaintextMessageSchema>

export {
  canonicalDisplayName,
  canonicalUsername,
  deviceNameError,
  displayNameError,
  graphemeLength,
  groupNameError,
  passwordError,
  usernameError,
  vaultPasswordError,
} from './limits'

/**
 * Fallback mailbox limits, used until `/v1/capabilities` answers. The server is the source of truth.
 * One queued file may use the whole cloud budget. The budget itself is what stops the next file.
 * Direct (peer-to-peer) transfers have no size cap.
 */
export const MAILBOX_MAX_FILE_BYTES = 5 * 1024 * 1024 * 1024
export const MAILBOX_USER_QUOTA_BYTES = MAILBOX_MAX_FILE_BYTES

/*
 * Unused — the API is the source of truth for this one (/v1/capabilities), and the Go side
 * defaults it to the same 64 KiB. Kept rather than deleted because a client that cannot reach
 * /v1/capabilities still needs a limit to enforce before the server answers.
 * Before deleting: confirm every client-side message size check reads a value from the server.
 */
// export const MAILBOX_MAX_MESSAGE_BYTES = 65_536

export function newFrame(t: string, p: Record<string, unknown> = {}, to?: SignalFrame['to']): SignalFrame {
  return { v: 1, t, id: crypto.randomUUID(), to, p }
}
