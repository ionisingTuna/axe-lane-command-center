import { useState, useEffect } from 'react';
import { useLanes } from '@/context/LaneContext';
import { AlertCircle, Clock, DoorOpen, LayoutGrid, Target } from 'lucide-react';
import { version } from '../../package.json';

const DashboardHeader = () => {
  const { getStatusCounts } = useLanes();
  const counts = getStatusCounts();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const inUse = counts.occupied + counts.ending;
  const occupancyRate = counts.total > 0 ? Math.round((inUse / counts.total) * 100) : 0;
  const stats = [
    { title: 'Total lanes', value: counts.total, icon: LayoutGrid, color: 'bg-[#f9e5b4] text-[#51411e]' },
    { title: 'Available', value: counts.available, icon: DoorOpen, color: 'bg-[#d1ead9] text-[#174b35]' },
    { title: 'In use', value: counts.occupied, icon: Clock, color: 'bg-[#f8d4c1] text-[#7d311d]' },
    { title: 'Ending soon', value: counts.ending, icon: AlertCircle, color: 'bg-[#ffebac] text-[#634409]' },
  ];

  return (
    <header className="mb-6 space-y-4">
      <div className="relative isolate flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-2xl border-2 border-[#33281d] bg-[#fac95e] p-4 shadow-[3px_3px_0_#33281d] sm:p-6">
        <Target className="pointer-events-none absolute -right-14 -top-32 -z-10 size-[24rem] text-[#c56a34]/25" strokeWidth={0.65} aria-hidden="true" />
        <div>
          <p className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#52301c]">Floor crew <span className="rounded-full border border-[#8c5c26] bg-[#fceab3] px-2 py-0.5 normal-case">v{version}</span></p>
          <h1 className="text-3xl font-black leading-none tracking-[-.06em] text-[#292219] sm:text-5xl">Axe Lane Command Center</h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-[#8c5c26] bg-[#fceab3] px-2.5 py-1 font-mono text-xs font-medium text-[#52301c] tabular-nums">
          <Clock size={14} aria-hidden="true" />
          <time dateTime={currentTime.toISOString()}>{currentTime.toLocaleDateString()} · {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div key={title} className={`flex items-center gap-2 rounded-xl border border-[#9d8968]/60 px-2.5 py-2 sm:gap-3 sm:px-4 ${color}`}>
            <Icon size={19} className="shrink-0" aria-hidden="true" />
            <div><p className="text-xs font-bold sm:text-sm">{title}</p><p className="text-2xl font-black tabular-nums leading-tight">{value}</p></div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-3 sm:px-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2">
          <h2 className="text-sm font-bold">Floor occupancy</h2>
          <span className="text-xs font-medium text-muted-foreground">{inUse} of {counts.total} lanes in use · {occupancyRate}%</span>
        </div>
        <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className={`h-full rounded-full ${occupancyRate > 80 ? 'bg-red-600' : occupancyRate > 50 ? 'bg-amber-600' : 'bg-green-700'}`} style={{ width: `${occupancyRate}%` }} />
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
