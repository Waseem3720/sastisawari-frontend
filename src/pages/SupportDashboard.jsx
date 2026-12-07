import { Link } from "react-router-dom";
import {
  BadgeCheck,
  ChevronRight,
  CircleCheckBig,
  CircleX,
  Headphones,
  Hourglass,
  MessageCircleMore,
} from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import { useSupportStore } from "../store/supportStore";

function Wave({ tone }) {
  return (
    <svg
      viewBox="0 0 220 90"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute -bottom-px left-0 h-[58%] w-[86%] ${tone}`}
    >
      <path
        d="M0 90 L0 52 C 34 16 80 8 126 28 C 160 43 188 64 220 82 L220 90 Z"
        fill="currentColor"
        opacity="0.32"
      />
      <path
        d="M0 90 L0 70 C 46 46 92 44 138 62 C 170 74 196 84 220 90 Z"
        fill="currentColor"
        opacity="0.42"
      />
    </svg>
  );
}

function StatCard({ card, className = "" }) {
  const Icon = card.icon;

  return (
    <Link
      to="/support/tickets"
      className={`group relative flex min-h-[168px] flex-col overflow-hidden rounded-[20px] bg-gradient-to-br from-surface via-surface ${card.grad} px-6 py-7 ring-1 ring-line/60 shadow-[0_16px_30px_-26px_rgba(15,23,42,0.55)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_44px_-28px_rgba(15,23,42,0.42)] ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-[4px] rounded-full ${card.bar}`}
      />

      <Wave tone={card.wave} />

      <div className="relative z-10 flex items-center gap-4">
        <span
          className={`grid size-[74px] flex-none place-items-center rounded-full ${card.tone} ring-4 ring-white/60 transition-transform duration-300 group-hover:scale-105 dark:ring-white/5`}
        >
          <Icon size={33} strokeWidth={2.1} />
        </span>

        <div className="min-w-0">
          <p className="text-[34px] font-extrabold leading-none tracking-tight text-ink">
            {card.value}
          </p>
          <p className="mt-2 truncate text-[15px] font-bold text-ink">{card.label}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
            <span className={`size-1.5 flex-none rounded-full ${card.dot}`} />
            <span className="truncate">{card.sub}</span>
          </p>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`absolute bottom-4 right-4 z-10 grid size-9 place-items-center rounded-full bg-white/70 ring-1 backdrop-blur transition-all duration-300 group-hover:text-white dark:bg-white/10 ${card.chev}`}
      >
        <ChevronRight size={16} strokeWidth={2.4} />
      </span>
    </Link>
  );
}

export default function SupportDashboard() {
  const { tickets } = useSupportStore();

  const pending = tickets.filter((ticket) => ticket.status === "Pending");
  const active = tickets.filter((ticket) => ticket.status === "Active");
  const completed = tickets.filter((ticket) => ticket.status === "Completed");
  const approved = tickets.filter((ticket) => ticket.status === "Approved");
  const rejected = tickets.filter((ticket) => ticket.status === "Rejected");

  const cards = [
    {
      label: "Pending",
      value: pending.length,
      sub: "Awaiting agent",
      icon: Hourglass,
      grad: "to-amber-bg",
      tone: "bg-amber-bg text-amber-text",
      bar: "bg-amber-text",
      dot: "bg-amber-text",
      wave: "text-amber-text",
      chev: "text-amber-text ring-amber-text/25 group-hover:bg-amber-text group-hover:ring-amber-text",
    },
    {
      label: "Active",
      value: active.length,
      sub: "Live conversations",
      icon: MessageCircleMore,
      grad: "to-orange-bg",
      tone: "bg-orange-bg text-orange-text",
      bar: "bg-orange-text",
      dot: "bg-orange-text",
      wave: "text-orange-text",
      chev: "text-orange-text ring-orange-text/25 group-hover:bg-orange-text group-hover:ring-orange-text",
    },
    {
      label: "Approved",
      value: approved.length,
      sub: "Approved tickets",
      icon: BadgeCheck,
      grad: "to-blue-bg",
      tone: "bg-blue-bg text-blue-text",
      bar: "bg-blue-text",
      dot: "bg-blue-text",
      wave: "text-blue-text",
      chev: "text-blue-text ring-blue-text/25 group-hover:bg-blue-text group-hover:ring-blue-text",
    },
    {
      label: "Rejected",
      value: rejected.length,
      sub: "Rejected tickets",
      icon: CircleX,
      grad: "to-red-bg",
      tone: "bg-red-bg text-red-text",
      bar: "bg-red-text",
      dot: "bg-red-text",
      wave: "text-red-text",
      chev: "text-red-text ring-red-text/25 group-hover:bg-red-text group-hover:ring-red-text",
    },
    {
      label: "Completed",
      value: completed.length,
      sub: "Resolved tickets",
      icon: CircleCheckBig,
      grad: "to-green-bg",
      tone: "bg-green-bg text-green-text",
      bar: "bg-green-text",
      dot: "bg-green-text",
      wave: "text-green-text",
      chev: "text-green-text ring-green-text/25 group-hover:bg-green-text group-hover:ring-green-text",
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Support Dashboard" icon={Headphones} />

      <div className="animate-rise grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {cards.map((card, index) => (
          <StatCard
            key={card.label}
            card={card}
            className={index < 3 ? "lg:col-span-2" : "lg:col-span-3"}
          />
        ))}
      </div>
    </div>
  );
}
