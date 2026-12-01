import { Link } from "react-router-dom";
import { CheckCheck, CheckCircle2, Headphones, Hourglass, XCircle, Zap } from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import { useSupportStore } from "../store/supportStore";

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
      card: "from-violet-bg to-violet-bg",
      iconTone: "bg-line text-violet-text",
      dot: "bg-violet-text",
    },
    {
      label: "Active",
      value: active.length,
      sub: "Live conversations",
      icon: Zap,
      card: "from-orange-bg to-red-bg",
      iconTone: "bg-orange-bg text-orange-text",
      dot: "bg-orange-text",
    },
    {
      label: "Approved",
      value: approved.length,
      sub: "Approved tickets",
      icon: CheckCircle2,
      card: "from-blue-bg to-blue-bg",
      iconTone: "bg-line text-blue-text",
      dot: "bg-blue-text",
    },
    {
      label: "Rejected",
      value: rejected.length,
      sub: "Rejected tickets",
      icon: XCircle,
      card: "from-red-bg to-brand-soft",
      iconTone: "bg-orange-bg text-red-text",
      dot: "bg-red-text",
    },
    {
      label: "Completed",
      value: completed.length,
      sub: "Resolved tickets",
      icon: CheckCheck,
      card: "from-green-bg to-input",
      iconTone: "bg-teal-bg text-teal-text",
      dot: "bg-teal-text",
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Support Dashboard" icon={Headphones} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {cards.map((card) => (
            <div
              key={card.label}
              className={`flex items-center gap-4 rounded-2xl bg-gradient-to-br ${card.card} p-5 ring-1 ring-black/5 transition hover:-translate-y-0.5 dark:ring-white/5`}
            >
              <span className={`grid size-14 flex-none place-items-center rounded-xl ${card.iconTone}`}>
                <card.icon size={22} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                  {card.label}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-ink">{card.value}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-soft">
                  <span className={`size-1.5 flex-none rounded-full ${card.dot}`} /> {card.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
