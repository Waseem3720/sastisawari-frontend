import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Coins, TrendingUp, Trophy } from "lucide-react";
const monthlyEarnings = { title: "Monthly Earnings", subtitle: "", data: [] };

const WIDTH = 760;
const HEIGHT = 250;
const PAD_TOP = 64;
const PAD_BOTTOM = 26;
const RANGES = ["3M", "6M", "1Y", "All"];

const money = (value) => `Rs ${Math.round(value).toLocaleString("en-PK")}`;
const axisLabel = (value) =>
  value >= 1000 ? `${Number((value / 1000).toFixed(1))}K` : String(value);

const smoothPath = (points) =>
  points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const midX = (previous.x + point.x) / 2;
    return `${path} C ${midX} ${previous.y}, ${midX} ${point.y}, ${point.x} ${point.y}`;
  }, "");

export default function MonthlyEarningsChart({
  data = monthlyEarnings.data,
  title = monthlyEarnings.title,
  subtitle = monthlyEarnings.subtitle,
}) {
  const [range, setRange] = useState("1Y");
  const [hovered, setHovered] = useState(null);

  const visible = useMemo(() => {
    if (range === "3M") return data.slice(-3);
    if (range === "6M") return data.slice(-6);
    return data;
  }, [data, range]);

  const values = visible.map((item) => item.value);

  if (values.length === 0) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5 text-[13px] text-ink-soft">
        <h3 className="font-bold text-ink">{title}</h3>
        <p className="mt-2">No earnings data yet.</p>
      </section>
    );
  }
  const max = Math.max(...values, 1);
  const step = Math.ceil(max / 4 / 500) * 500 || 1;
  const niceMax = step * 4;
  const ticks = [0, step, step * 2, step * 3, niceMax];
  const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const points = values.map((value, index) => ({
    x: (index / Math.max(values.length - 1, 1)) * (WIDTH - 30) + 15,
    y: PAD_TOP + innerHeight - (value / niceMax) * innerHeight,
  }));

  const linePath = smoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${HEIGHT - PAD_BOTTOM} L ${
    points[0].x
  } ${HEIGHT - PAD_BOTTOM} Z`;

  const total = values.reduce((sum, value) => sum + value, 0);
  const average = Math.round(total / values.length);
  const highestValue = Math.max(...values);
  const highestIndex = values.indexOf(highestValue);
  const highest = visible[highestIndex] ?? visible[0];

  const activeIndex = Math.min(hovered ?? highestIndex, points.length - 1);
  const activePoint = points[activeIndex] ?? points[0];
  const activeValue = values[activeIndex] ?? 0;
  const previousValue = values[activeIndex - 1] ?? activeValue;
  const activeDelta = previousValue
    ? Math.round(((activeValue - previousValue) / previousValue) * 100)
    : 0;

  const half = Math.max(1, Math.floor(values.length / 2));
  const firstHalf = values.slice(0, half);
  const secondHalf = values.slice(half);
  const before = firstHalf.reduce((sum, value) => sum + value, 0) / firstHalf.length;
  const now = secondHalf.reduce((sum, value) => sum + value, 0) / Math.max(secondHalf.length, 1);
  const growth = before ? Math.round(((now - before) / before) * 100) : 0;

  const stats = [
    {
      label: "Total Earnings",
      value: money(total),
      note: `${growth >= 0 ? "↑" : "↓"} ${Math.abs(growth)}%`,
      Icon: Coins,
    },
    {
      label: "Average Monthly",
      value: money(average),
      note: `${growth >= 0 ? "↑" : "↓"} ${Math.abs(Math.round(growth * 0.7))}%`,
      Icon: CalendarDays,
    },
    {
      label: "Highest Earning",
      value: money(highestValue),
      note: `in ${highest.month}`,
      Icon: Trophy,
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-[24px] p-4 sm:p-5">
      <span className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-brand/10 blur-2xl" />
      <span className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-brand/5 blur-2xl" />

      <svg
        aria-hidden="true"
        viewBox="0 0 150 90"
        className="pointer-events-none absolute -bottom-1 right-0 h-[92px] w-[150px] opacity-30"
        fill="none"
      >
        <rect x="62" y="62" width="11" height="20" rx="3" fill="currentColor" />
        <rect x="78" y="52" width="11" height="30" rx="3" fill="currentColor" opacity="0.8" />
        <rect x="94" y="42" width="11" height="40" rx="3" fill="currentColor" opacity="0.6" />
        <rect x="110" y="30" width="11" height="52" rx="3" fill="currentColor" opacity="0.4" />
        <path
          d="M118 34c6-4 12-10 16-18l4 6"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.55"
        />
      </svg>

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 flex-none place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_26px_-16px_rgba(212,13,22,0.9)]">
            <TrendingUp size={22} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[18px] font-extrabold tracking-tight text-ink sm:text-[20px]">
              {title}
            </h3>
            <p className="mt-0.5 truncate text-[12px] text-ink-muted">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 rounded-full bg-input p-1">
          {RANGES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setRange(option);
                setHovered(null);
              }}
              aria-pressed={range === option}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-all duration-200 ${
                range === option
                  ? "bg-brand text-white shadow-sm shadow-brand/40"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-5 pl-8">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between pb-[24px] pt-[59px] text-[10.5px] font-medium text-ink-muted">
          {[...ticks].reverse().map((tick) => (
            <span key={tick} className="leading-none">
              {axisLabel(tick)}
            </span>
          ))}
        </div>

        <div className="relative h-[230px] w-full">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="size-full text-brand"
            role="img"
            aria-label={`${title} trend`}
          >
            <defs>
              <linearGradient id="monthlyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
                <stop offset="60%" stopColor="currentColor" stopOpacity="0.1" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {ticks.map((tick) => {
              const y = PAD_TOP + innerHeight - (tick / niceMax) * innerHeight;
              return (
                <line
                  key={tick}
                  x1="0"
                  x2={WIDTH}
                  y1={y}
                  y2={y}
                  stroke="var(--line)"
                  strokeDasharray={tick === 0 ? "0" : "4 7"}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            <path d={areaPath} fill="url(#monthlyArea)" />
            <path
              d={linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />

            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={activePoint.y + 6}
              y2={HEIGHT - PAD_BOTTOM}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
              opacity="0.55"
            />

          </svg>

          {points.map((point, index) => (
            <button
              key={visible[index].month}
              type="button"
              aria-label={`${visible[index].month}: ${money(values[index])}`}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered(index)}
              className="absolute grid size-4 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              style={{ left: `${(point.x / WIDTH) * 100}%`, top: `${(point.y / HEIGHT) * 100}%` }}
            >
              <span
                className={`rounded-full border-2 border-brand bg-surface transition-all duration-200 ${
                  index === activeIndex ? "size-[11px]" : "size-[8px]"
                }`}
              />
            </button>
          ))}

          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[118%] whitespace-nowrap rounded-xl bg-gradient-to-br from-brand to-brand-dark px-3 py-2 text-center text-white shadow-lg shadow-brand/30"
            style={{
              left: `${Math.min(Math.max((activePoint.x / WIDTH) * 100, 12), 88)}%`,
              top: `${(activePoint.y / HEIGHT) * 100}%`,
            }}
          >
            <p className="text-[10.5px] font-semibold text-white/85">{visible[activeIndex]?.month}</p>
            <p className="text-[12.5px] font-bold leading-tight">{money(activeValue)}</p>
            <p className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] font-semibold text-white/90">
              <ArrowUpRight size={10} />
              {Math.abs(activeDelta)}%
            </p>
          </div>
        </div>

        <div className="mt-1.5 flex">
          {visible.map((item, index) => (
            <button
              key={item.month}
              type="button"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(index)}
              className={`flex-1 rounded-full px-1 py-0.5 text-center text-[10.5px] font-semibold transition-colors ${
                index === activeIndex ? "bg-brand text-white" : "text-ink-muted hover:text-ink"
              }`}
            >
              {item.month}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-4 grid gap-2.5 border-t border-line pt-4 sm:grid-cols-3">
        {stats.map(({ label, value, note, Icon }) => (
          <div key={label} className="flex items-center gap-2.5 rounded-2xl bg-hover/80 px-3 py-2.5">
            <span className="grid size-10 flex-none place-items-center rounded-full bg-brand-soft text-brand">
              <Icon size={17} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-ink-muted">{label}</p>
              <p className="truncate text-[15px] font-extrabold tracking-tight text-ink">{value}</p>
              <p className="text-[10px] font-semibold text-green-text">{note}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
