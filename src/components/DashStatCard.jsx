import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import CoinsArt from "./CoinsArt.jsx";

export default function DashStatCard({
  label,
  value,
  delta,
  deltaLabel = "vs last week",
  trend = "flat",
  Icon,
  to,
  delay = 0,
}) {
  const Wrapper = to ? Link : "article";
  const wrapperProps = to
    ? { to, "aria-label": `${label} page kholo` }
    : { style: { animationDelay: `${delay}ms` } };

  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendTone =
    trend === "up"
      ? "text-teal-text"
      : trend === "down"
        ? "text-red-text"
        : "text-ink-muted";

  return (
    <Wrapper
      style={to ? undefined : { animationDelay: `${delay}ms` }}
      {...wrapperProps}
      className="group relative block animate-rise overflow-hidden rounded-[20px] bg-surface px-4 py-5 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-24px_rgba(212,13,22,0.45)]"
    >
      {/* red coins (decoration) */}
      <CoinsArt className="pointer-events-none absolute bottom-1 right-2 h-[52px] w-[84px] opacity-45 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-65 dark:opacity-25 dark:group-hover:opacity-40" />

      <div className="relative z-10 flex items-start gap-3.5">
        <span className="grid size-12 flex-none place-items-center rounded-full bg-brand text-white shadow-[0_8px_18px_-10px_rgba(212,13,22,0.9)] transition-transform duration-300 group-hover:scale-105">
          <Icon size={22} strokeWidth={2} />
        </span>

        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-ink-soft">{label}</p>
          <p className="mt-1 truncate text-[23px] font-extrabold leading-tight tracking-tight text-ink">
            {value}
          </p>
          {delta ? (
            <p className={`mt-1.5 flex items-center gap-1 text-[12px] font-semibold ${trendTone}`}>
              <TrendIcon size={13} strokeWidth={2.4} />
              {delta}
              {deltaLabel && <span className="font-medium text-ink-muted">{deltaLabel}</span>}
            </p>
          ) : null}
        </div>
      </div>
    </Wrapper>
  );
}
