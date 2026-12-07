import { Link } from "react-router-dom";
import HeroArtwork from "./HeroArtwork.jsx";

/**
 * List / data pages ka top banner — title + breadcrumb + car artwork.
 * title ka aakhri lafz red highlight hota hai (jaise "Cab Bookings").
 */
export default function PageHero({ title, crumb, icon: Icon, carHeight }) {
  const words = String(title).split(" ");
  const hasHead = words.length > 1;
  const last = hasHead ? words.pop() : String(title);
  const head = hasHead ? words.join(" ") : "";

  return (
    <section className="relative min-h-[134px] overflow-hidden rounded-[24px] bg-gradient-to-r from-brand-soft via-brand-soft to-surface px-5 py-5 sm:min-h-[158px] sm:px-7 sm:py-6">
      <HeroArtwork carHeight={carHeight} />

      <div className="relative z-10 flex max-w-[62%] items-center gap-4">
        {Icon && (
          <span className="hidden size-14 flex-none place-items-center rounded-2xl bg-brand text-white shadow-[0_14px_28px_-16px_rgba(212,13,22,0.9)] sm:grid">
            <Icon size={26} strokeWidth={1.9} />
          </span>
        )}

        <div className="min-w-0">
          <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {head && `${head} `}
            <span className="text-brand">{last}</span>
          </h1>

          <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] font-medium">
            <Link to="/" className="text-ink-soft transition hover:text-brand">
              Dashboard
            </Link>
            <span className="text-ink-muted">/</span>
            <span className="font-semibold text-brand">{crumb || title}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
