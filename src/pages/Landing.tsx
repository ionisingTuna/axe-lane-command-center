import { Link } from 'react-router-dom';
import { version } from '../../package.json';

const exampleLanes = [
  { name: 'Lane 01', status: 'Available', icon: '○', colors: 'border-[#87e1b6]/35 bg-[#153329] text-[#b0f0cf]' },
  { name: 'Lane 02', status: 'In use', icon: '●', colors: 'border-[#91bdf7]/35 bg-[#23324e] text-[#c3daff]' },
  { name: 'Lane 03', status: 'Ending soon', icon: '◔', colors: 'border-[#f2d591]/35 bg-[#3b3120] text-[#f9dfa9]' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#121922] text-[#eff3fa]">
      <header className="mx-auto flex min-h-16 max-w-[1200px] items-center justify-between gap-3 border-b border-[#344457] px-5 py-3 sm:px-9">
        <b className="flex items-center gap-2 text-sm sm:text-base"><span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded bg-[#24364b] text-[#93bcfc]">▥</span>Axe Lane Command Center</b>
        <span className="shrink-0 font-mono text-xs tracking-wide text-[#b6c8e5]">v{version}</span>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 pb-12 pt-9 sm:px-9 lg:pt-20">
        <section className="grid items-center gap-8 md:grid-cols-2 lg:gap-16" aria-labelledby="venue-title">
          <div>
            <p className="mb-3 font-mono text-xs font-bold uppercase tracking-[.15em] text-[#a4c7ff]">Venue staff dashboard</p>
            <h1 id="venue-title" className="text-[clamp(2.8rem,5.05vw,4.65rem)] font-bold leading-[.95] tracking-[-.065em]">See every lane <span className="block text-[#a4c7ff]">at a glance.</span></h1>
            <p className="my-5 max-w-[38ch] text-base leading-relaxed text-[#c3d0e4]">One place for venue staff to see lane status, keep track of groups, and view session timers.</p>
            <Link to="/app" className="inline-flex min-h-[46px] items-center gap-4 rounded-md bg-[#a4c7ff] px-4 py-2.5 font-bold text-[#131d2e] hover:bg-[#c3d8fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a4c7ff]">Open staff dashboard <span aria-hidden="true">→</span></Link>
          </div>
          <figure className="min-w-0 rounded-xl border border-[#3d5069] bg-[#1a2637] p-4 sm:p-6">
            <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#40516a] pb-3"><b>Lane status</b><span className="font-mono text-[11px] uppercase tracking-wider text-[#b6c8e5]">Example only</span></figcaption>
            <ul className="space-y-2">
              {exampleLanes.map(lane => <li key={lane.name} className="flex min-h-12 items-center justify-between gap-2 rounded-md bg-[#24334a] px-3 text-sm"><b>{lane.name}</b><span className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-medium ${lane.colors}`}><span aria-hidden="true">{lane.icon}</span>{lane.status}</span></li>)}
            </ul>
            <p className="mt-3 font-mono text-xs text-[#b6c8e5]">Illustration, not live venue data.</p>
          </figure>
        </section>
        <section className="mt-9 grid gap-4 border-t border-[#344457] pt-5 sm:grid-cols-3 lg:mt-16" aria-label="What's in the dashboard">
          <div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#a4c7ff]">01 / Lanes</h2><p className="mt-1 text-sm text-[#c3d0e4]">See which lanes are available or in use.</p></div>
          <div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#a4c7ff]">02 / Groups</h2><p className="mt-1 text-sm text-[#c3d0e4]">Find group details in the staff dashboard.</p></div>
          <div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#a4c7ff]">03 / Timers</h2><p className="mt-1 text-sm text-[#c3d0e4]">See which sessions are ending soon.</p></div>
        </section>
      </main>
    </div>
  );
}
