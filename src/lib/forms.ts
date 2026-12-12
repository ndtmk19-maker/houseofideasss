import type { ZodError } from 'zod'
import { getSupabase } from './supabase'

// The registration rules of the original site (House-of-Ideas-Club components/fragmenets/forms/validateform-action.ts),
// ported field for field, and the same inserts into the same tables.
// Zod is dynamically imported on form submission so initial page load avoids parsing ~55 KiB of validation code.

export const HEARD = [
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['friend', 'A friend'],
  ['Tiktok', 'TikTok'],
  ['search', 'Search'],
] as const

async function getSchemas() {
  const { z } = await import('zod')
  const person = {
    nom: z.string().trim().min(1, 'First name is required'),
    prenom: z.string().trim().min(1, 'Last name is required'),
    university: z.string().trim().min(1, 'University is required'),
    field: z.string().trim().min(1, 'Field is required'),
    email: z.string().trim().email('Please enter a valid email address'),
    phonenumber: z.string().trim().regex(/^[0-9]{10}$/, 'Invalid phone number, it should be 10 digits'),
  }
  const EventApplicant = z.object({
    ...person,
    howdiduhearaboutus: z.enum(['facebook', 'instagram', 'friend', 'Tiktok', 'search'], { message: 'Please select an option' }),
    whyjoinus: z.string().trim().min(1, 'This question is required'),
  })
  const WorkshopApplicant = z.object({ ...person, whyjoin: z.string().trim().min(1, 'This question is required') })
  const ReviewInput = z.object({
    reviewer: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .regex(/^[\p{L}\s'.-]+$/u, 'Please enter a valid name'),
    review: z.string().trim().min(10, 'Review must be at least 10 characters long'),
  })
  const NewsletterInput = z.object({ email: z.string().trim().email('Please enter a valid email address') })
  return { EventApplicant, WorkshopApplicant, ReviewInput, NewsletterInput }
}

// The original route (app/api/validate-email) also refused disposable inboxes; its domain list is kept here.
const DISPOSABLE = new Set(['mailinator.com', '10minutemail.com', 'guerrillamail.com', 'tempmail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com'])
export const disposable = (email: string) => DISPOSABLE.has(email.split('@')[1]?.toLowerCase() ?? '')

export type Result = { ok: true } | { ok: false; message: string; errors?: Record<string, string> }

export function errorsOf(e: ZodError) {
  const out: Record<string, string> = {}
  for (const i of e.issues) out[String(i.path[0])] ??= i.message
  return out
}

const OFFLINE = "This form isn't connected to the club's database in this build yet. Please reach the club on Instagram or by email."

async function insert(table: string, row: Record<string, unknown>): Promise<Result> {
  const supabase = await getSupabase()
  if (!supabase) return { ok: false, message: OFFLINE }
  const { error } = await supabase.from(table).insert(row)
  return error ? { ok: false, message: 'Something went wrong while sending. Please try again in a moment.' } : { ok: true }
}

export async function submitApplicant(kind: 'event' | 'workshop', id: number, raw: Record<string, string>, newsletter: boolean): Promise<Result> {
  const { EventApplicant, WorkshopApplicant } = await getSchemas()
  const parsed = (kind === 'event' ? EventApplicant : WorkshopApplicant).safeParse(raw)
  if (!parsed.success) return { ok: false, message: 'Please check the highlighted fields.', errors: errorsOf(parsed.error) }
  if (disposable(parsed.data.email)) return { ok: false, message: 'Temporary email addresses are not allowed.', errors: { email: 'Temporary email addresses are not allowed.' } }
  const res = await insert(kind === 'event' ? 'eventapplicants' : 'applicants', { ...parsed.data, ...(kind === 'event' ? { eventid: id } : { workshopid: id }) })
  if (res.ok && newsletter) await insert('newsletter', { email: parsed.data.email })
  return res
}

export async function submitReview(raw: Record<string, string>): Promise<Result> {
  const { ReviewInput } = await getSchemas()
  const parsed = ReviewInput.safeParse(raw)
  if (!parsed.success) return { ok: false, message: 'Please check the highlighted fields.', errors: errorsOf(parsed.error) }
  return insert('reviews', parsed.data)
}

export async function submitNewsletter(raw: Record<string, string>): Promise<Result> {
  const { NewsletterInput } = await getSchemas()
  const parsed = NewsletterInput.safeParse(raw)
  if (!parsed.success) return { ok: false, message: 'Please enter a valid email address.', errors: errorsOf(parsed.error) }
  if (disposable(parsed.data.email)) return { ok: false, message: 'Temporary email addresses are not allowed.' }
  return insert('newsletter', parsed.data)
}
