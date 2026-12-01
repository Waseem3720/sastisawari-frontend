/** Phone input. Country prefix `prefix` prop se aata hai (settings se), default khali. */
export default function PhoneField({
  value,
  onChange,
  placeholder = "Enter Phone number",
  name = "phone",
  className = "",
  prefix = "",
}) {
  return (
    <div
      className={`flex h-12 items-center rounded-xl border border-line bg-input pl-3.5 pr-4 transition focus-within:border-brand ${className}`}
    >
      {prefix && (
        <span className="flex flex-none items-center gap-2 border-r border-line pr-3">
          <span className="text-sm font-semibold text-ink">{prefix}</span>
        </span>
      )}
      <input
        type="tel"
        name={name}
        value={value}
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        pattern="[0-9]{10}"
        title="10 digit phone number"
        onChange={(event) => {
          /* sirf digits, 10 tak (BUG-31) */
          const digits = event.target.value.replace(/\D/g, "").slice(0, 10);
          onChange({ target: { value: digits, name } });
        }}
        placeholder={placeholder}
        className="w-full bg-transparent pl-3 text-sm text-ink outline-none placeholder:text-ink-muted"
      />
    </div>
  );
}
