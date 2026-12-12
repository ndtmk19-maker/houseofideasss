import { useSyncExternalStore } from 'react'
import { EVENTS, FORMATIONS, REVIEWS, SPONSORS, WORKSHOPS, type ClubEvent, type Formation, type Review, type Sponsor, type Workshop } from '../content/snapshot'
import { getSupabase } from './supabase'

// The content the pages read: the snapshot first (instant, works offline and without keys), then, when the backend
// is configured, the same queries the original site ran (src: House-of-Ideas-Club app/(main)/sections/actions/*),
// joined the way its get_event_details procedure joins guests and sponsors.

type Data = { events: ClubEvent[]; workshops: Workshop[]; formations: Formation[]; reviews: Review[]; sponsors: Sponsor[]; live: boolean }

let data: Data = { events: EVENTS, workshops: WORKSHOPS, formations: FORMATIONS, reviews: REVIEWS, sponsors: SPONSORS, live: false }
const subs = new Set<() => void>()
let started = false

type Row = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')

async function refresh() {
  const supabase = await getSupabase()
  if (!supabase) return
  try {
    const q = (t: string) => supabase.from(t).select('*').then((r) => (r.error ? Promise.reject(r.error) : (r.data as Row[])))
    const [ev, ws, fm, rv, tu, gu, sp, eg, es] = await Promise.all(
      ['events', 'workshops', 'formations', 'reviews', 'tutors', 'guests', 'sponsors', 'event_guest', 'event_sponsors'].map(q),
    )
    const tutor = (id: unknown) => {
      const t = tu.find((x) => x.tutorid === id)
      return t ? { name: str(t.tutorname), role: str(t.tutoroccupation), image: (t.tutorpic as string) || null } : null
    }
    const events: ClubEvent[] = ev
      .map((e) => ({
        id: e.eventid as number,
        name: str(e.eventname),
        description: String(e.eventdescription ?? '').trim(),
        image: e.eventpic as string,
        location: str(e.eventlocation),
        date: e.date as string,
        start: String(e.eventstarthour ?? '').slice(0, 5),
        end: String(e.eventendhour ?? '').slice(0, 5),
        available: !!e.isavailable,
        instagram: (e.instagramlink as string) ?? '',
        visitors: (e.visitorsnum as number) ?? null,
        guests: eg
          .filter((x) => x.eventid === e.eventid)
          .map((x) => gu.find((g) => g.guestid === x.guestid))
          .filter(Boolean)
          .map((g) => ({ name: str(g!.guestname), image: (g!.guestpic as string) || null, roles: ((g!.guestoccupation as string[]) ?? []).map(str) })),
        sponsors: es
          .filter((x) => x.eventid === e.eventid)
          .map((x) => sp.find((s) => s.sponsorid === x.sponsorid))
          .filter(Boolean)
          .map((s) => ({ name: str(s!.sponsorname), image: (s!.sponsorpic as string) || null })),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
    const workshops: Workshop[] = ws
      .map((w) => ({
        id: w.workshopid as number,
        name: str(w.workshopname),
        description: String(w.workshopdescription ?? '').trim(),
        date: w.date as string,
        start: String(w.starthour ?? '').slice(0, 5),
        end: String(w.endhour ?? '').slice(0, 5),
        available: !!w.isavailable,
        tutor: tutor(w.tutor),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
    const formations: Formation[] = fm
      .map((f) => ({
        id: f.id as number,
        name: str(f.formationname),
        description: String(f.description ?? '').trim(),
        date: f.Date as string,
        location: str(f.Location),
        start: String(f.starthour ?? '').slice(0, 5),
        end: String(f.endhour ?? '').slice(0, 5),
        image: f.formationpic as string,
        tutor: tutor(f.tutorid),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
    const reviews: Review[] = rv.filter((r) => r.isaccepted).map((r) => ({ id: r.reviewid as number, author: str(r.reviewer), text: String(r.review ?? '').trim() }))
    data = { events, workshops, formations, reviews, sponsors: data.sponsors, live: true }
    subs.forEach((f) => f())
  } catch (e) {
    console.warn('House of Ideas: live content unavailable, showing the snapshot.', e)
  }
}

export function useClubData() {
  if (!started) {
    started = true
    void refresh()
  }
  return useSyncExternalStore(
    (cb) => (subs.add(cb), () => void subs.delete(cb)),
    () => data,
    () => data,
  )
}
