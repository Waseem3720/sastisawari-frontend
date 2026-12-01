const styles = {
  Placed: "bg-red-bg text-red-text",
  Cancelled: "bg-red-bg text-red-text",
  Rejected: "bg-red-bg text-red-text",
  Rejection: "bg-red-bg text-red-text",
  Completed: "bg-green-bg text-green-text",
  Accepted: "bg-blue-bg text-blue-text",
  OnGoing: "bg-violet-bg text-violet-text",
  Ongoing: "bg-violet-bg text-violet-text",
  OnHold: "bg-amber-bg text-amber-text",
};

export default function Badge({ status, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold transition-colors duration-300 ${
        styles[status] || "bg-hover text-ink-soft"
      } ${className}`}
    >
      <span className="size-1.5 flex-none rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}
