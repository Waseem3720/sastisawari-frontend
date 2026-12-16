import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Coins,
  Minus,
  TrendingUp,
  Trophy,
} from "lucide-react";
import Dropdown from "./Dropdown.jsx";

const monthlyEarnings = { title: "Monthly Earnings", subtitle: "", data: [] };
const RANGES = ["3M", "6M", "1Y"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAME_TO_NUM = Object.fromEntries(
  SHORT_MONTHS.map((name, idx) => [name.toLowerCase(), idx + 1])
);

const money = (value) => `Rs ${Math.round(Number(value || 0)).toLocaleString("en-PK")}`;

const axisLabel = (value) => {
  const num = Number(value || 0);
  if (num >= 1_000_000) return `${Number((num / 1_000_000).toFixed(1))}M`;
  if (num >= 1_000) return `${Number((num / 1_000).toFixed(1))}K`;
  return String(Math.round(num));
};

function parseMonthItem(item, idx) {
  const monthKey = typeof item?.month_key === "string" ? item.month_key.trim() : "";
  const rawMonth = String(item?.month || "").trim();
  const explicitYear = Number(item?.year);
  const explicitMonthNum = Number(item?.month_number);
  let year = Number.isInteger(explicitYear) && explicitYear >= 2000 ? explicitYear : null;
  let monthNumber =
    Number.isInteger(explicitMonthNum) && explicitMonthNum >= 1 && explicitMonthNum <= 12
      ? explicitMonthNum
      : null;

  if ((!year || !monthNumber) && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [yStr, mStr] = monthKey.split("-");
    year = Number(yStr);
    monthNumber = Number(mStr);
  }
  if ((!year || !monthNumber) && /^([A-Za-z]{3})\s+(\d{2}|\d{4})$/.test(rawMonth)) {
    const [, mAbbr, yPart] = /^([A-Za-z]{3})\s+(\d{2}|\d{4})$/.exec(rawMonth);
    monthNumber = MONTH_NAME_TO_NUM[mAbbr.toLowerCase()] || null;
    year = yPart.length === 2 ? 2000 + Number(yPart) : Number(yPart);
  }

  const label =
    monthNumber && monthNumber >= 1 && monthNumber <= 12
      ? SHORT_MONTHS[monthNumber - 1]
      : rawMonth || `M${idx + 1}`;

  return {
    year,
    monthNumber,
    month: label,
    fullLabel: year && monthNumber ? `${SHORT_MONTHS[monthNumber - 1]} ${year}` : rawMonth || label,
    value: Number.isFinite(Number(item?.value)) ? Math.max(0, Number(item.value)) : 0,
    rides: Number.isFinite(Number(item?.rides)) ? Math.max(0, Number(item.rides)) : null,
  };
}

function computeNiceScale(maxValue, tickCount = 4) {
  const safeMax = maxValue > 0 ? maxValue : 100;
  const roughStep = safeMax / tickCount;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const fraction = roughStep / magnitude;

  let niceFraction = 10;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 2.5) niceFraction = 2.5;
  else if (fraction <= 5) niceFraction = 5;

  const step = niceFraction * magnitude;
  const niceMax = step * tickCount;
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) =>
    Number((index * step).toFixed(6))
  );
  return { niceMax, ticks };
}

function getMomDelta(currentValue, previousValue, previousLabel) {
  if (previousValue === null || previousValue === undefined) {
    return { kind: "baseline", text: "Baseline month" };
  }
  if (previousValue === 0 && currentValue === 0) {
    return { kind: "flat", text: `0% vs ${previousLabel}` };
  }
  if (previousValue === 0 && currentValue > 0) {
    return { kind: "up", text: `Up from Rs 0 (${previousLabel})` };
  }
  const pct = Math.round(((currentValue - previousValue) / previousValue) * 100);
  if (pct > 0) return { kind: "up", text: `+${pct}% vs ${previousLabel}` };
  if (pct < 0) return { kind: "down", text: `-${Math.abs(pct)}% vs ${previousLabel}` };
  return { kind: "flat", text: `0% vs ${previousLabel}` };
}

function getPeriodGrowth(values) {
  if (values.length < 2) {
    return { tone: "text-ink-muted", text: "Single month", Icon: Minus };
  }
  const split = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, split);
  const secondHalf = values.slice(split);
  const prevAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
  const currAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;

  if (prevAvg === 0 && currAvg === 0) {
    return { tone: "text-ink-muted", text: "0% change", Icon: Minus };
  }
  if (prevAvg === 0 && currAvg > 0) {
    return { tone: "text-green-text", text: "Up from Rs 0", Icon: ArrowUpRight };
  }
  const pct = Math.round(((currAvg - prevAvg) / prevAvg) * 100);
  if (pct > 0) {
    return { tone: "text-green-text", text: `+${pct}% period trend`, Icon: ArrowUpRight };
  }
  if (pct < 0) {
    return { tone: "text-red-text", text: `-${Math.abs(pct)}% period trend`, Icon: ArrowDownRight };
  }
  return { tone: "text-ink-muted", text: "0% period trend", Icon: Minus };
}

export default function MonthlyEarningsChart({
  data = monthlyEarnings.data,
  title = monthlyEarnings.title,
  subtitle = monthlyEarnings.subtitle,
}) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthNum = now.getMonth() + 1;

  const [range, setRange] = useState("1Y");
  const [selectedYear, setSelectedYear] = useState(null);
  const [activeIndex, setActiveIndex] = useState(null);

  const parsed = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.map(parseMonthItem).filter((item) => item.month);
  }, [data]);

  const availableYears = useMemo(() => {
    const years = new Set();
    parsed.forEach((item) => {
      if (item.year) years.add(item.year);
    });
    if (years.size === 0 && parsed.length > 0) years.add(currentYear);
    return [...years].sort((a, b) => b - a);
  }, [parsed, currentYear]);

  const effectiveYear =
    selectedYear && availableYears.includes(selectedYear)
      ? selectedYear
      : availableYears[0] ?? currentYear;

  const yearRows = useMemo(() => {
    if (parsed.length === 0) return [];
    const hasYearBuckets = parsed.some((item) => item.year && item.monthNumber);
    if (!hasYearBuckets) return parsed;

    const hasRideCounts = parsed.some((item) => item.rides !== null);
    const byMonth = new Map();
    parsed.forEach((item) => {
      if (item.year === effectiveYear && item.monthNumber) {
        byMonth.set(item.monthNumber, item);
      }
    });

    return SHORT_MONTHS.map((label, idx) => {
      const monthNumber = idx + 1;
      const existing = byMonth.get(monthNumber);
      return {
        key: `${effectiveYear}-${String(monthNumber).padStart(2, "0")}`,
        month: label,
        fullLabel: `${label} ${effectiveYear}`,
        value: existing ? existing.value : 0,
        rides: existing ? existing.rides : hasRideCounts ? 0 : null,
      };
    });
  }, [parsed, effectiveYear]);

  const visible = useMemo(() => {
    if (yearRows.length === 0) return [];
    if (range === "1Y") return yearRows;
    const count = range === "3M" ? 3 : 6;
    const anchorMonth =
      effectiveYear === currentYear
        ? Math.max(currentMonthNum, count)
        : yearRows.length;
    const start = Math.max(0, anchorMonth - count);
    return yearRows.slice(start, start + count);
  }, [yearRows, range, effectiveYear, currentYear, currentMonthNum]);

  const values = useMemo(() => visible.map((item) => item.value), [visible]);

  if (visible.length === 0) {
    return (
      <section className="rounded-[24px] p-5 text-[13px] text-ink-soft">
        <div className="flex items-center gap-3">
          <span className="grid size-11 flex-none place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_26px_-16px_rgba(212,13,22,0.9)]">
            <TrendingUp size={20} />
          </span>
          <div>
            <h3 className="text-[18px] font-extrabold tracking-tight text-ink">{title}</h3>
            {subtitle && <p className="text-[12px] text-ink-muted">{subtitle}</p>}
          </div>
        </div>
        <p className="mt-4">No earnings data yet.</p>
      </section>
    );
  }

  const maxValue = Math.max(...values, 0);
  const { niceMax, ticks } = computeNiceScale(maxValue, 4);

  const total = values.reduce((sum, value) => sum + value, 0);
  const average = Math.round(total / values.length);
  const highestValue = Math.max(...values);
  const highestIndex = values.indexOf(highestValue);
  const highest = visible[highestIndex] ?? visible[0];
  const hasRideCounts = visible.every((item) => item.rides !== null);
  const totalRides = hasRideCounts
    ? visible.reduce((sum, item) => sum + (item.rides || 0), 0)
    : null;
  const activeMonths = visible.filter((item) => item.value > 0).length;
  const periodGrowth = getPeriodGrowth(values);

  const trendPoints = visible.map((item, index) => {
    const xPct = ((index + 0.5) / visible.length) * 100;
    const yPct = 100 - (item.value / niceMax) * 100;
    return { xPct, yPct };
  });

  const linePath =
    trendPoints.length >= 2
      ? trendPoints.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.xPct} ${pt.yPct}`).join(" ")
      : "";

  const hoveredItem = activeIndex !== null ? visible[activeIndex] ?? null : null;
  const hoveredPoint = activeIndex !== null ? trendPoints[activeIndex] ?? null : null;
  const hoveredDelta =
    activeIndex !== null && hoveredItem
      ? getMomDelta(
          hoveredItem.value,
          activeIndex > 0 ? visible[activeIndex - 1].value : null,
          activeIndex > 0 ? visible[activeIndex - 1].month : ""
        )
      : null;

  const stats = [
    {
      label: "Total Earnings",
      value: money(total),
      note: periodGrowth.text,
      tone: periodGrowth.tone,
      NoteIcon: periodGrowth.Icon,
      Icon: Coins,
    },
    {
      label: "Average Monthly",
      value: money(average),
      note:
        totalRides !== null
          ? `${totalRides.toLocaleString("en-PK")} completed ${totalRides === 1 ? "ride" : "rides"}`
          : `${activeMonths} of ${visible.length} active ${visible.length === 1 ? "month" : "months"}`,
      tone: "text-ink-muted",
      NoteIcon: null,
      Icon: CalendarDays,
    },
    {
      label: "Highest Earning",
      value: money(highestValue),
      note: `in ${highest.fullLabel}${
        highest.rides !== null ? ` (${highest.rides} ${highest.rides === 1 ? "ride" : "rides"})` : ""
      }`,
      tone: highestValue > 0 ? "text-green-text" : "text-ink-muted",
      NoteIcon: null,
      Icon: Trophy,
    },
  ];

  const yearOptions = availableYears.map((y) => String(y));

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[24px] p-4 sm:p-5">
      <span className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-brand/10 blur-2xl" />
      <span className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-brand/5 blur-2xl" />

      <div className="relative z-20 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 flex-none place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_26px_-16px_rgba(212,13,22,0.9)]">
            <TrendingUp size={22} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[18px] font-extrabold tracking-tight text-ink sm:text-[20px]">
              {title}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-muted">
              {subtitle && <span className="truncate">{subtitle}</span>}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" />
                Earnings
              </span>
              {visible.length >= 2 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3.5 rounded-full bg-ink/60" />
                  Trend
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {yearOptions.length > 0 && (
            <Dropdown
              value={String(effectiveYear)}
              options={yearOptions}
              onChange={(val) => {
                setSelectedYear(Number(val));
                setActiveIndex(null);
              }}
              size="sm"
              variant="outline"
              icon={<CalendarDays size={14} />}
              className="w-[104px]"
              placeholder="Year"
            />
          )}

          <div className="flex items-center gap-0.5 rounded-full bg-input p-1">
            {RANGES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setRange(option);
                  setActiveIndex(null);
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
      </div>

      <div className="relative z-10 mt-5 flex gap-2 pt-1 sm:gap-3">
        {/* Y-axis title */}
        <div
          aria-hidden="true"
          className="mt-2 flex h-[220px] w-4 flex-none select-none items-center justify-center"
        >
          <span className="-rotate-90 whitespace-nowrap text-[10.5px] font-semibold tracking-wide text-ink-muted">
            Monthly Revenue (PKR)
          </span>
        </div>

        {/* Exact Y-axis ticks */}
        <div className="relative mt-2 h-[220px] w-10 flex-none select-none sm:w-12">
          {ticks.map((tick) => {
            const bottomPct = (tick / niceMax) * 100;
            return (
              <span
                key={tick}
                className="absolute right-0 translate-y-1/2 text-right text-[10.5px] font-medium leading-none text-ink-muted"
                style={{ bottom: `${bottomPct}%` }}
              >
                {axisLabel(tick)}
              </span>
            );
          })}
        </div>

        {/* Plot column + X-axis */}
        <div className="min-w-0 flex-1">
          <div className="overflow-x-auto pb-1 pt-2">
            <div className="relative min-w-[360px] sm:min-w-0">
              <div className="relative h-[220px] w-full">
                {/* Horizontal gridlines aligned with Y-axis ticks */}
                {ticks.map((tick) => {
                  const bottomPct = (tick / niceMax) * 100;
                  return (
                    <div
                      key={tick}
                      className={`pointer-events-none absolute inset-x-0 border-b ${
                        tick === 0 ? "border-line" : "border-dashed border-line/80"
                      }`}
                      style={{ bottom: `${bottomPct}%` }}
                    />
                  );
                })}

                {/* Rounded bars */}
                <div
                  className="relative z-10 flex h-full w-full items-end"
                  role="list"
                  aria-label={`${title} bars`}
                >
                  {visible.map((item, index) => {
                    const rawHeightPct = (item.value / niceMax) * 100;
                    const barHeightPct = item.value > 0 ? Math.max(rawHeightPct, 2) : 0;
                    const isActive = activeIndex === index;

                    return (
                      <div
                        key={item.key}
                        role="listitem"
                        className="flex h-full flex-1 items-end justify-center px-0.5 sm:px-1"
                      >
                        <button
                          type="button"
                          aria-label={`${item.fullLabel}: ${money(item.value)}${
                            item.rides !== null ? `, ${item.rides} rides` : ""
                          }`}
                          onMouseEnter={() => setActiveIndex(index)}
                          onMouseLeave={() => setActiveIndex((prev) => (prev === index ? null : prev))}
                          onFocus={() => setActiveIndex(index)}
                          onBlur={() => setActiveIndex((prev) => (prev === index ? null : prev))}
                          onClick={() =>
                            setActiveIndex((prev) => (prev === index ? null : index))
                          }
                          className="group relative flex h-full w-full items-end justify-center focus:outline-none"
                        >
                          {item.value > 0 && (
                            <span
                              className={`block w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${
                                isActive
                                  ? "bg-gradient-to-t from-brand-dark to-brand shadow-[0_8px_20px_-8px_rgba(212,13,22,0.75)]"
                                  : "bg-gradient-to-t from-brand/85 to-brand/60 group-hover:from-brand-dark group-hover:to-brand"
                              }`}
                              style={{ height: `${barHeightPct}%` }}
                            />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Subtle trend line aligned to exact bar centers and tops */}
                {linePath && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d={linePath}
                      fill="none"
                      stroke="var(--color-ink)"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                )}

                {/* Crisp circular trend markers */}
                {trendPoints.map((pt, index) => {
                  const isActive = activeIndex === index;
                  return (
                    <span
                      key={visible[index].key}
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-150 ${
                        isActive
                          ? "size-3 border-brand bg-surface ring-4 ring-brand/20"
                          : "size-2 border-ink/55 bg-surface"
                      }`}
                      style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                    />
                  );
                })}

                {/* Tooltip shown only on hover, tap, or keyboard focus */}
                {hoveredItem && hoveredPoint && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute z-30 min-w-[156px] whitespace-nowrap rounded-xl bg-surface px-3 py-2 text-ink shadow-xl ring-1 ring-line"
                    style={{
                      left: `${Math.min(Math.max(hoveredPoint.xPct, 16), 84)}%`,
                      top:
                        hoveredPoint.yPct < 32
                          ? `${Math.min(hoveredPoint.yPct + 10, 72)}%`
                          : `${Math.max(hoveredPoint.yPct - 6, 4)}%`,
                      transform:
                        hoveredPoint.yPct < 32
                          ? "translate(-50%, 0)"
                          : "translate(-50%, -100%)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-bold text-ink-soft">
                        {hoveredItem.fullLabel}
                      </span>
                      {hoveredItem.rides !== null && (
                        <span className="rounded bg-input px-1.5 py-0.5 text-[10px] font-semibold text-ink-soft">
                          {hoveredItem.rides} {hoveredItem.rides === 1 ? "ride" : "rides"}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] font-extrabold tracking-tight text-ink">
                      {money(hoveredItem.value)}
                    </p>
                    {hoveredDelta && (
                      <p
                        className={`mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold ${
                          hoveredDelta.kind === "up"
                            ? "text-green-text"
                            : hoveredDelta.kind === "down"
                              ? "text-red-text"
                              : "text-ink-muted"
                        }`}
                      >
                        {hoveredDelta.kind === "up" && <ArrowUpRight size={11} />}
                        {hoveredDelta.kind === "down" && <ArrowDownRight size={11} />}
                        {hoveredDelta.kind === "flat" && <Minus size={11} />}
                        <span>{hoveredDelta.text}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Aligned X-axis month labels matching exact column centers */}
              <div className="mt-2 flex w-full">
                {visible.map((item, index) => {
                  const isActive = activeIndex === index;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex((prev) => (prev === index ? null : prev))}
                      onFocus={() => setActiveIndex(index)}
                      onBlur={() => setActiveIndex((prev) => (prev === index ? null : prev))}
                      onClick={() => setActiveIndex((prev) => (prev === index ? null : index))}
                      className="group flex flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-0.5 text-center focus:outline-none"
                    >
                      <span
                        className={`truncate text-[10.5px] transition-colors ${
                          isActive
                            ? "font-bold text-brand"
                            : "font-semibold text-ink-muted group-hover:text-ink"
                        }`}
                      >
                        {item.month}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-0.5 w-3.5 rounded-full transition-opacity ${
                          isActive ? "bg-brand opacity-100" : "opacity-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-1 select-none text-center text-[10.5px] font-semibold tracking-wide text-ink-muted">
            Calendar Month
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-auto grid gap-2.5 border-t border-line pt-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const StatIcon = stat.Icon;
          const NoteIcon = stat.NoteIcon;
          return (
            <div key={stat.label} className="flex items-center gap-2.5 rounded-2xl bg-hover/80 px-3 py-2.5">
              <span className="grid size-10 flex-none place-items-center rounded-full bg-brand-soft text-brand">
                <StatIcon size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-ink-muted">{stat.label}</p>
                <p className="truncate text-[15px] font-extrabold tracking-tight text-ink">{stat.value}</p>
                <p className={`flex items-center gap-1 truncate text-[10px] font-semibold ${stat.tone}`}>
                  {NoteIcon && <NoteIcon size={11} className="flex-none" />}
                  <span className="truncate">{stat.note}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
