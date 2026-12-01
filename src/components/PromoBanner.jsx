import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";

export default function PromoBanner() {
  return (
    <section className="relative overflow-hidden rounded-[20px] bg-ink p-6 text-white shadow-[0_20px_40px_-28px_rgba(0,0,0,0.9)]">
      <span className="pointer-events-none absolute -right-10 -top-16 size-52 rounded-full bg-brand/25 blur-3xl" />
      <MapPin
        aria-hidden="true"
        className="absolute right-6 top-5 size-6 text-brand"
        strokeWidth={2.2}
      />

      <p className="relative text-[21px] font-extrabold leading-none tracking-tight">
        Sasti<span className="text-brand">Sawari</span>
      </p>
      <p className="relative mt-2 text-[13px] text-white/70">Safe. Affordable. Reliable.</p>

      <Link
        to="/booking-history/cab"
        className="relative z-10 mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-[12.5px] font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark"
      >
        View Reports
        <ArrowRight size={14} />
      </Link>

      <img
        src="/images/sasti-car.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 right-1 w-[172px] max-w-[58%] object-contain"
      />
    </section>
  );
}
