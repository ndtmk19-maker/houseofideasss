import { useClubData } from '../lib/data'
import { WorkshopTable } from '../sections/WorkshopsHall'
import { PageHead } from './PageHead'

export default function WorkshopsPage() {
  const { workshops } = useClubData()
  const open = workshops.filter((w) => w.available).length
  return (
    <>
      <PageHead eyebrow="House of Ideas · Workshops" title="All workshops">
        <p className="max-w-[30rem] text-mute">Free workshops led by practitioners, from project management and branding to photography, accounting software and web development.</p>
        <p className="t-mono text-bone">
          {workshops.length} workshops · {open ? `${open} open for registration` : 'none open right now'}
        </p>
      </PageHead>
      <section data-act="page" className="shell pb-[16vh]" aria-label="Workshops">
        <WorkshopTable items={workshops} light={false} />
      </section>
    </>
  )
}
