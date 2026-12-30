import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, User, Users } from "lucide-react";
import { useRemoteList } from "../api/collection.js";

function formatMemberSince(value) {
  if (!value) return { time: "—", date: "—" };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { time: "—", date: String(value) };
  return {
    time: parsed.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    date: parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
  };
}

export default function RecentUsers() {
  const [customers, , status] = useRemoteList("/admin/customers?limit=5");

  const items = useMemo(() => {
    const list = Array.isArray(customers) ? customers : [];
    return list.slice(0, 5).map((customer) => {
      const stamp = formatMemberSince(customer.createdAt || customer.memberSince || customer.created_at);
      return {
        id: customer.id,
        name: customer.name || customer.full_name || customer.phone || "Customer",
        phone: customer.phone && customer.phone !== "—" ? customer.phone : "",
        image: customer.image || customer.avatar_url || "",
        time: stamp.time,
        date: stamp.date,
      };
    });
  }, [customers]);

  return (
    <article className="rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-brand text-white">
            <Users size={17} strokeWidth={2} />
          </span>
          <h3 className="truncate text-[16px] font-bold tracking-tight text-ink">
            Recent Users
          </h3>
        </div>

        <Link
          to="/customers"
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
        {items.length === 0 ? (
          <li className="px-1 py-6 text-center text-[13px] text-ink-muted">
            {status.loading ? "Loading recent users..." : "No customers registered yet."}
          </li>
        ) : (
          items.map((user) => (
            <li key={user.id} className="border-b border-line-soft last:border-0">
              <Link
                to={`/customers/${user.id}`}
                className="group flex items-center gap-3.5 rounded-xl px-1 py-3.5 transition-colors duration-200 hover:bg-hover"
              >
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name}
                    className="size-12 flex-none rounded-full object-cover ring-1 ring-line"
                  />
                ) : (
                  <span className="grid size-12 flex-none place-items-center rounded-full bg-avatar text-ink-muted transition-transform duration-200 group-hover:scale-105">
                    <User size={22} />
                  </span>
                )}
                <div className="min-w-0">
                  <strong className="block truncate text-[15px] font-semibold text-ink">
                    {user.name}
                  </strong>
                  <p className="mt-1 truncate text-[13px] text-ink-muted">
                    {user.phone ? `${user.phone} | ` : ""}
                    {user.time} <span className="mx-0.5 text-line">|</span> {user.date}
                  </p>
                </div>
              </Link>
            </li>
          ))
        )}
      </ul>
    </article>
  );
}
