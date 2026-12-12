import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

export default function NotFound() {
  return (
    <section data-act="page" className="shell flex min-h-[100svh] flex-col justify-center">
      <p className="t-mono text-lilac">
        <span className="text-mute">user@houseofideas:~$</span> cd this-page
      </p>
      <p className="t-mono mt-1 text-[#ff8aa3]">No such file or directory</p>
      <h1 className="t-mega mt-8 text-white">404</h1>
      <p className="t-lead mt-6 max-w-[28rem] text-bone/80">This idea hasn't been built yet. The rest of the house is still here.</p>
      <Link to="/" className="btn btn-gold mt-10 self-start">
        Back home <ArrowRight size={18} />
      </Link>
    </section>
  )
}
