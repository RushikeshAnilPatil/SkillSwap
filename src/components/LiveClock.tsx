import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export const LiveClock: React.FC = () => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div
      title={dateStr}
      aria-label={`Current time: ${timeStr}`}
      className="tabular-nums hidden sm:flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121417] px-2.5 py-1.5 text-xs font-mono font-medium text-[#F4F5F7] hover:border-white/[0.16] transition-colors"
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
      <Clock className="h-3.5 w-3.5 text-[#8A8F98]" />
      <span>{timeStr}</span>
    </div>
  );
};
