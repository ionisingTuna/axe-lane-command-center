import { ArrowRight, Clock3, LayoutGrid, Target, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { version } from '../../package.json';

const exampleLanes = [
  { number: '01', status: 'Available', color: 'bg-[#d1ead9] text-[#174b35]' },
  { number: '02', status: 'In use', color: 'bg-[#f8d4c1] text-[#7d311d]' },
  { number: '03', status: 'Ending soon', color: 'bg-[#ffebac] text-[#634409]' },
];

const features = [
  { name: 'Lanes', description: 'Spot an open lane in a second.', icon: LayoutGrid },
  { name: 'Groups', description: 'Find your groups without digging.', icon: Users },
  { name: 'Timers', description: 'See what’s about to wrap up.', icon: Clock3 },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#f9efdb] text-[#292219] selection:bg-[#ffca53]">
      <header className="mx-auto flex min-h-16 max-w-[1232px] items-center justify-between gap-3 border-b-2 border-[#33281d] px-5 py-3 sm:px-9">
        <b className="flex items-center gap-2 text-sm sm:text-base"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e3825d]"><Target size={21} aria-hidden="true" /></span>Axe Lane Command Center</b>
        <span className="shrink-0 rounded-full border border-[#33281d] px-2.5 py-1 font-mono text-xs">v{version}</span>
      </header>
      <main className="mx-auto max-w-[1232px] px-5 pb-10 pt-8 sm:px-9 lg:pt-14">
        <section className="relative isolate overflow-hidden rounded-[1.65rem] border-2 border-[#33281d] bg-[#fac95e] p-5 shadow-[5px_5px_0_#33281d] sm:p-9 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14 lg:p-12" aria-labelledby="venue-title">
          <Target className="pointer-events-none absolute -right-28 -top-44 -z-10 size-[34rem] text-[#c56a34]/25" strokeWidth={0.65} aria-hidden="true" />
          <div>
            <p className="mb-4 inline-block -rotate-2 border border-[#33281d] bg-[#f8e5b4] px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider shadow-[2px_2px_0_#33281d]">For the floor crew</p>
            <h1 id="venue-title" className="text-[clamp(2.65rem,7.65vw,6rem)] font-black leading-[0.9] tracking-[-.075em] lg:text-[clamp(3.2rem,5.3vw,4.75rem)]">Busy night?<br /><span className="text-[#77371f]">You’ve got this.</span></h1>
            <p className="my-5 max-w-[36ch] text-base font-medium leading-relaxed text-[#52301c] sm:text-lg">See what’s open, who’s up, and which sessions are about to wrap.</p>
            <Link to="/app" className="inline-flex min-h-12 items-center gap-3 rounded-lg border-2 border-[#33281d] bg-[#33281d] px-4 py-2.5 font-bold text-[#fff5dc] shadow-[3px_3px_0_#ad6335] hover:bg-[#553825] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#33281d]">Open staff dashboard <ArrowRight size={19} aria-hidden="true" /></Link>
          </div>
          <figure className="mt-8 min-w-0 rounded-2xl border-2 border-[#33281d] bg-[#fff7e6] p-4 shadow-[4px_4px_0_#ad6335] sm:p-5 lg:mt-0">
            <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <b className="text-xl font-black tracking-tight">The lane board</b>
              <span className="rounded bg-[#f4e5c9] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider">Example only</span>
            </figcaption>
            <ul className="space-y-2">
              {exampleLanes.map(lane => (
                <li key={lane.number} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#ac9678] bg-[#f9edd6] px-2.5 text-sm sm:px-3">
                  <b className="flex items-center gap-2"><span className="rounded bg-[#33281d] px-1.5 py-0.5 font-mono text-xs text-[#fff5dc]">{lane.number}</span> Lane {lane.number}</b>
                  <span className={`rounded-full px-2 py-1 text-xs font-bold ${lane.color}`}>{lane.status}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs font-medium text-[#654e37]">Illustration, not live venue data.</p>
          </figure>
        </section>
        <section className="mt-8 grid gap-4 sm:grid-cols-3 lg:mt-10" aria-label="What’s in the dashboard">
          {features.map(({ name, description, icon: Icon }) => (
            <div key={name} className="flex gap-3 rounded-xl border border-[#a99479] bg-[#fff7e6] p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e9d7ac]"><Icon size={19} aria-hidden="true" /></span>
              <div><h2 className="font-black">{name}</h2><p className="mt-0.5 text-sm text-[#654e37]">{description}</p></div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
