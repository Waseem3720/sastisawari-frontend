/** KPI card ki decoration — red stacked coins (user-provided SVG). */
export default function CoinsArt({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="250 30 160 88"
      preserveAspectRatio="xMaxYMax meet"
      className={`text-brand ${className ?? ""}`}
    >
      <g fill="currentColor">
        <g fillOpacity=".14">
          <ellipse cx="300" cy="104" rx="34" ry="10" />
          <rect x="266" y="92" width="68" height="12" />
          <ellipse cx="300" cy="92" rx="34" ry="10" fillOpacity=".6" />
        </g>
        <g fillOpacity=".18">
          <ellipse cx="300" cy="82" rx="34" ry="10" />
          <rect x="266" y="70" width="68" height="12" />
          <ellipse cx="300" cy="70" rx="34" ry="10" fillOpacity=".6" />
        </g>
        <g fillOpacity=".22">
          <ellipse cx="300" cy="60" rx="34" ry="10" />
          <rect x="266" y="48" width="68" height="12" />
          <ellipse cx="300" cy="48" rx="34" ry="10" fillOpacity=".6" />
        </g>
        <g fillOpacity=".14">
          <ellipse cx="370" cy="104" rx="26" ry="8" />
          <rect x="344" y="94" width="52" height="10" />
          <ellipse cx="370" cy="94" rx="26" ry="8" fillOpacity=".6" />
        </g>
        <g fillOpacity=".2">
          <ellipse cx="370" cy="84" rx="26" ry="8" />
          <rect x="344" y="74" width="52" height="10" />
          <ellipse cx="370" cy="74" rx="26" ry="8" fillOpacity=".6" />
        </g>
      </g>
    </svg>
  );
}
