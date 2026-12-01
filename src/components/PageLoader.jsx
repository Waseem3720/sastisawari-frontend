/** Har page open hone se pehle chhota preloader overlay — sirf logo. */
export default function PageLoader({ show }) {
  if (!show) return null;

  return (
    <div className="animate-fade-in fixed inset-0 z-40 grid place-items-center bg-page/80 backdrop-blur-[3px]">
      <span className="absolute inset-x-0 top-0 h-[3px] overflow-hidden bg-line/70">
        <span className="block h-full w-1/3 rounded-full bg-gradient-to-r from-brand/40 via-brand to-brand/40 shadow-[0_0_12px] shadow-brand/50 animate-[progress-sweep_1s_ease-in-out_infinite]" />
      </span>

      <div className="relative grid size-20 place-items-center">
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-line border-t-brand" />
        <span className="absolute inset-2 rounded-full bg-brand/5 blur-md" />
        <img
          src="/logo.png"
          alt="Sasti Sawari"
          className="size-14 animate-pop object-contain"
        />
      </div>
    </div>
  );
}
