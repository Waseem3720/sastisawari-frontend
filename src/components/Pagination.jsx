import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MAX_BUTTONS = 5;

export default function Pagination({ page, totalPages, onChange }) {
  const [goto, setGoto] = useState("");

  let start = Math.max(1, page - Math.floor(MAX_BUTTONS / 2));
  const end = Math.min(totalPages, start + MAX_BUTTONS - 1);
  start = Math.max(1, end - MAX_BUTTONS + 1);

  const pages = [];
  for (let index = start; index <= end; index += 1) pages.push(index);

  const submitGoto = (event) => {
    event.preventDefault();
    /* khaali box par GO dabane se page 1 par jump nahi hona chahiye (BUG-20) */
    if (!goto.trim()) return;
    const target = Number(goto);
    if (!Number.isFinite(target)) return;
    onChange(Math.min(Math.max(1, Math.floor(target)), totalPages));
    setGoto("");
  };

  return (
    <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
          className="grid size-9 place-items-center rounded-xl bg-input text-ink transition-all duration-200 hover:bg-line disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>

        {pages.map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            className={`size-9 rounded-xl text-[15px] font-semibold transition-all duration-200 ${
              number === page
                ? "bg-brand text-white shadow-[0_8px_18px_-10px_rgba(212,13,22,0.9)]"
                : "bg-input text-ink hover:-translate-y-0.5 hover:bg-line"
            }`}
          >
            {number}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
          className="grid size-9 place-items-center rounded-xl bg-input text-ink transition-all duration-200 hover:bg-line disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <form className="flex items-center gap-2" onSubmit={submitGoto}>
        <input
          type="number"
          min="1"
          max={totalPages}
          placeholder={String(totalPages)}
          value={goto}
          onChange={(event) => setGoto(event.target.value)}
          aria-label="Go to page"
          className="h-9 w-16 rounded-xl border border-line bg-surface text-center text-sm text-ink outline-none transition focus:border-brand"
        />
        <button
          type="submit"
          className="h-9 rounded-xl bg-input px-3.5 text-sm font-semibold text-ink transition hover:bg-line"
        >
          GO
        </button>
      </form>
    </div>
  );
}
