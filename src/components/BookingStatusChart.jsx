import { useEffect, useState } from "react";
import { CarTaxiFront, Check, Clock, X } from "lucide-react";

const segmentIcons = { completed: Check, ongoing: CarTaxiFront, pending: Clock, cancelled: X };

export default function BookingStatusChart({ segments }) {
  const [mounted, setMounted] = useState(false);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const radius = 68;
  const stroke = 24;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 120);
    return () => window.clearTimeout(timer);
  }, []);

  let offset = 0;

  return (
    <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="group relative aspect-square w-[156px] flex-none transition-transform duration-300 hover:scale-[1.03]">
        <svg viewBox="0 0 200 200" role="img" aria-label="Booking status breakdown">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            className="stroke-[var(--line)]"
            strokeWidth={stroke}
          />
          {segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const dash = `${Math.max(length - 3, 0)} ${circumference - Math.max(length - 3, 0)}`;
            const circle = (
              <circle
                key={segment.id}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={stroke}
                strokeDasharray={mounted ? dash : `0 ${circumference}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
                style={{
                  transition: "stroke-dasharray 900ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            );
            offset += length;
            return circle;
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <CarTaxiFront size={20} className="text-brand" />
          <strong className="text-[24px] font-extrabold leading-none tracking-tight text-ink">
            {segments.reduce((sum, segment) => sum + segment.value, 0)}
          </strong>
          <span className="mt-0.5 text-[10.5px] font-medium text-ink-muted">Total Bookings</span>
        </div>
      </div>

      <ul className="grid w-full flex-1 gap-2">
        {segments.map((segment) => {
          const Icon = segmentIcons[segment.id] || Check;
          const percent = Math.round((segment.value / total) * 100);

          return (
            <li
              key={segment.id}
              className="flex items-center gap-2.5 rounded-xl bg-hover px-2.5 py-2 transition-colors hover:bg-brand-soft/60"
            >
              <span
                className="grid size-7 flex-none place-items-center rounded-full"
                style={{ background: `${segment.color}26`, color: segment.color }}
              >
                <Icon size={14} strokeWidth={2.6} />
              </span>
              <span className="flex-1 truncate text-[12.5px] font-semibold text-ink">
                {segment.label}
              </span>
              <strong className="text-[13px] font-bold text-ink">{segment.value}</strong>
              <span
                className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                style={{ background: `${segment.color}1f`, color: segment.color }}
              >
                ({percent}%)
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
