import { NavLink } from "react-router-dom";

const tabs = [
  { label: "Settings", to: "/settings/driver-incentive" },
  { label: "Referral Chain Link", to: "/settings/driver-incentive/referral-chain" },
  { label: "Hierarchy Check", to: "/settings/driver-incentive/hierarchy" },
];

export default function IncentiveTabs() {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition ${
              isActive
                ? "bg-brand text-white shadow-md shadow-brand/25"
                : "bg-input text-ink hover:bg-hover"
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
}
