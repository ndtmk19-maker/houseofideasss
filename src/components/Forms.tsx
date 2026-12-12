import { ArrowRight, Check, LoaderCircle } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { HEARD, submitApplicant, submitNewsletter, submitReview, type Result } from '../lib/forms'
import { world } from '../world/store'

type State = { status: 'idle' | 'sending' | 'done' | 'error'; message?: string; errors?: Record<string, string> }

function useSubmit(run: (data: Record<string, string>, form: HTMLFormElement) => Promise<Result>) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries([...new FormData(form).entries()].map(([k, v]) => [k, String(v)]))
    setState({ status: 'sending' })
    const r = await run(data, form)
    if (r.ok) {
      form.reset()
      // the confirmation runs through the field as a ring of light (VIC ENP's Apply wave)
      world.wave = performance.now()
      setState({ status: 'done' })
    } else setState({ status: 'error', message: r.message, errors: r.errors })
  }
  return { state, onSubmit }
}

function Field({ name, label, errors, children }: { name: string; label: string; errors?: Record<string, string>; children: (id: string) => ReactNode }) {
  const id = useId()
  const err = errors?.[name]
  return (
    <div className="field" data-error={err ? '' : undefined}>
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {err && (
        <p className="err" id={`${id}-err`}>
          {err}
        </p>
      )}
    </div>
  )
}

function Status({ state, done }: { state: State; done: string }) {
  return (
    <p role="status" aria-live="polite" className={cn('min-h-6 text-sm', state.status === 'error' ? 'text-[#ff8aa3]' : 'text-gold')}>
      {state.status === 'done' && (
        <span className="inline-flex items-center gap-2">
          <Check size={16} /> {done}
        </span>
      )}
      {state.status === 'error' && state.message}
    </p>
  )
}

function Submit({ state, children, className }: { state: State; children: ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={state.status === 'sending'} className={cn('btn btn-gold disabled:opacity-60', className)}>
      {children}
      {state.status === 'sending' ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowRight size={18} />}
    </button>
  )
}

/** The event and workshop registration forms of the original site, same fields, same tables. */
export function ApplicantForm({ kind, id }: { kind: 'event' | 'workshop'; id: number }) {
  const { state, onSubmit } = useSubmit((d) => submitApplicant(kind, id, d, d.newsletter === 'on'))
  const e = state.errors
  const input = (name: string, type = 'text', auto?: string) => (fid: string) => <input id={fid} name={name} type={type} autoComplete={auto} aria-invalid={!!e?.[name]} required />
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-7">
      <div>
        <h3 className="font-display text-2xl font-semibold">Personal information</h3>
        <p className="mt-1 text-sm text-mute">This information is only seen by the club's organisers. Please make sure it is correct so we can contact you.</p>
      </div>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field name="nom" label="First name" errors={e}>
          {input('nom', 'text', 'given-name')}
        </Field>
        <Field name="prenom" label="Last name" errors={e}>
          {input('prenom', 'text', 'family-name')}
        </Field>
        <Field name="university" label="University" errors={e}>
          {input('university', 'text', 'organization')}
        </Field>
        <Field name="field" label="Field of study" errors={e}>
          {input('field')}
        </Field>
      </div>
      <Field name="email" label="Email address" errors={e}>
        {input('email', 'email', 'email')}
      </Field>
      <Field name="phonenumber" label="Phone number (10 digits)" errors={e}>
        {(fid) => <input id={fid} name="phonenumber" type="tel" inputMode="numeric" autoComplete="tel" pattern="[0-9]{10}" aria-invalid={!!e?.phonenumber} required />}
      </Field>
      {kind === 'event' && (
        <Field name="howdiduhearaboutus" label="How did you hear about us" errors={e}>
          {(fid) => (
            <select id={fid} name="howdiduhearaboutus" defaultValue="" required>
              <option value="" disabled>
                Select an option
              </option>
              {HEARD.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      <Field name={kind === 'event' ? 'whyjoinus' : 'whyjoin'} label={`Why do you want to join this ${kind}`} errors={e}>
        {(fid) => <textarea id={fid} name={kind === 'event' ? 'whyjoinus' : 'whyjoin'} rows={3} required />}
      </Field>
      <label className="flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" name="newsletter" className="size-4 accent-[var(--color-gold)]" /> Subscribe to our newsletter
      </label>
      <div className="flex flex-wrap items-center gap-5">
        <Submit state={state}>Register</Submit>
        <Status state={state} done="Thank you for enlisting. We will contact you soon." />
      </div>
    </form>
  )
}

export function NewsletterForm() {
  const { state, onSubmit } = useSubmit((d) => submitNewsletter(d))
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="field flex-1" data-error={state.errors?.email ? '' : undefined}>
          <label htmlFor="nl-email">Email address</label>
          <input id="nl-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required className="!text-2xl placeholder:text-mute/50" />
        </div>
        <Submit state={state}>Subscribe</Submit>
      </div>
      <Status state={state} done="You're subscribed. See you at the next event." />
    </form>
  )
}

export function ReviewForm() {
  const { state, onSubmit } = useSubmit((d) => submitReview(d))
  const e = state.errors
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-7">
      <Field name="reviewer" label="Your name" errors={e}>
        {(id) => <input id={id} name="reviewer" autoComplete="name" required />}
      </Field>
      <Field name="review" label="Your review" errors={e}>
        {(id) => <textarea id={id} name="review" rows={3} required minLength={10} />}
      </Field>
      <div className="flex flex-wrap items-center gap-5">
        <Submit state={state}>Send review</Submit>
        <Status state={state} done="Thank you for your review. It appears once the club accepts it." />
      </div>
    </form>
  )
}
