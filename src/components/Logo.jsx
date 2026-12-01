/**
 * Brand logo (poori image, kuch cut nahi).
 * tone="light" -> dark surfaces ke liye white wordmark wala version.
 * tone="dark"  -> naya glow logo; black background screen blend se gayab ho jata hai.
 */
const SOURCES = {
  default: "/images/sasti-logo.png",
  light: "/images/sasti-logo-light.png",
  dark: "/images/sasti-logo-dark.png",
};

export default function Logo({ className = "h-9", tone = "default" }) {
  return (
    <img
      className={`${className} max-w-full object-contain`}
      src={SOURCES[tone] || SOURCES.default}
      alt="Sasti Sawari"
    />
  );
}
