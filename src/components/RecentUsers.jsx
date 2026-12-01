import { Link } from "react-router-dom";
import { ArrowRight, User, Users } from "lucide-react";
const recentUsers = { title: "Recent Users", viewAllTo: "/customers", items: [] };

export default function RecentUsers() {
  return (
    <article className="rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-brand text-white">
            <Users size={17} strokeWidth={2} />
          </span>
          <h3 className="truncate text-[16px] font-bold tracking-tight text-ink">
            {recentUsers.title}
          </h3>
        </div>

        <Link
          to={recentUsers.viewAllTo}
          className="group inline-flex flex-none items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-brand transition hover:border-brand/40 hover:bg-brand-soft"
        >
          View all
          <ArrowRight
            size={13}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <ul className="mt-3">
        {recentUsers.items.map((user) => (
          <li
            key={user.id}
            className="flex items-center gap-3.5 rounded-xl border-b border-line-soft px-1 py-3.5 transition-colors duration-200 last:border-0 hover:bg-hover"
          >
            <span className="grid size-12 flex-none place-items-center rounded-full bg-avatar text-ink-muted transition-transform duration-200 group-hover:scale-105">
              <User size={22} />
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-[15px] font-semibold text-ink">
                {user.name}
              </strong>
              <p className="mt-1 truncate text-[13px] text-ink-muted">
                {user.time} <span className="mx-0.5 text-line">|</span> {user.date}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
