import { useState } from "react";
import {
  CloudFog,
  CloudLightning,
  CloudRain,
  Droplets,
  Gauge,
  Lightbulb,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
const STORAGE_KEY = "sasti-sawari-surge-settings";

const defaults = {
  enabled: true,
  minRides: 2,
  demandRatio: 1.1,
  minMultiplier: 1.1,
  maxMultiplier: 2.5,
  bonusShare: 100,
  detectionRadius: 6,
  initialRadius: 0.1,
  maxRadius: 5,
  radiusGrowth: 0.3,
  cooldown: 100,
  mediumTierRatio: 1.5,
  criticalTierRatio: 3,
  /* Weather surge — driver can raise charges in rain, fog or storm */
  weatherSurgeEnabled: true,
  weatherDriverIncrease: true,
  weatherRain: true,
  weatherFog: true,
  weatherStorm: true,
  weatherChargeType: "percentage",
  weatherChargeValue: 20,
  weatherMaxCharge: 50,
  weatherCity: true,
  weatherMotorway: true,
};

const weatherConditions = [
  { key: "weatherRain", label: "Heavy Rain", icon: CloudRain },
  { key: "weatherFog", label: "Fog", icon: CloudFog },
  { key: "weatherStorm", label: "Storm / Burst", icon: CloudLightning },
];

const weatherAreas = [
  { key: "weatherCity", label: "City" },
  { key: "weatherMotorway", label: "Motorway" },
];

const BASE_FARE = 10;

const tierBadgeClass = {
  "No Surge": "bg-table-head text-ink-soft",
  Low: "bg-amber-bg text-amber-text",
  Medium: "bg-orange-bg text-orange-text",
  High: "bg-red-bg text-red-text",
  Critical: "bg-brand text-white",
};

const trim = (value) => String(Number(value.toFixed(2)));

const num = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

function Toggle({ label, checked, onChange, id }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 flex-none items-center rounded-full px-1 transition-colors duration-300 ${
        checked ? "bg-brand" : "bg-line"
      }`}
    >
      <span
        className={`block size-6 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
          checked ? "translate-x-6" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function Card({ icon: Icon, title, description, children, className = "" }) {
  return (
    <section
      className={`flex h-full flex-col rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300 sm:p-5 ${className}`}
    >
      <div className="flex items-start gap-3.5">
        <span
          className={`grid size-12 flex-none place-items-center rounded-2xl bg-brand text-white shadow-[0_12px_24px_-16px_rgba(212,13,22,0.95)]`}
        >
          <Icon size={21} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <h3 className="text-[16px] font-bold tracking-tight text-ink">{title}</h3>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
        </div>
      </div>
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}

export default function SurgePricingSettings() {
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);
  const [saved, setSaved] = useState(false);

  const onSave = () => {
    save("Surge settings saved");
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  const surgeRatio = 4 / 1;
  const normalRatio = 1 / 3;

  const demandRatio = num(values.demandRatio, 1.1);
  const criticalRatio = num(values.criticalTierRatio, 3);
  const mediumRatio = num(values.mediumTierRatio, 1.5);
  const highRatio = 2;
  const minMultiplier = num(values.minMultiplier, 1.1);
  const maxMultiplier = num(values.maxMultiplier, 2.5);

  const tiers = [
    { label: "No Surge", min: 0, multiplier: 1 },
    { label: "Low", min: demandRatio, multiplier: minMultiplier },
    {
      label: "Medium",
      min: mediumRatio,
      multiplier: minMultiplier + (maxMultiplier - minMultiplier) * 0.35,
    },
    {
      label: "High",
      min: highRatio,
      multiplier: minMultiplier + (maxMultiplier - minMultiplier) * 0.65,
    },
    { label: "Critical", min: criticalRatio, multiplier: maxMultiplier },
  ];

  const activeTier = tiers.reduce(
    (active, item) => (surgeRatio >= item.min ? item : active),
    tiers[0]
  );
  const tier = activeTier.label;
  const multiplier = activeTier.multiplier;

  const premium = BASE_FARE * (multiplier - 1);
  const bonusShare = num(values.bonusShare, 0);
  const driverBonus = (premium * bonusShare) / 100;
  const adminRevenue = premium - driverBonus;
  const customerTotal = BASE_FARE + premium;
  const driverEarns = BASE_FARE + driverBonus;

  const initialRadius = num(values.initialRadius, 0);
  const radiusGrowth = num(values.radiusGrowth, 0);
  const maxRadius = num(values.maxRadius, 0);
  const radiusAfterRides = Math.min(initialRadius + radiusGrowth * 4, maxRadius);

  const weatherChargeType = values.weatherChargeType || "percentage";
  const weatherChargeValue = num(values.weatherChargeValue, 20);
  const weatherMaxCharge = num(values.weatherMaxCharge, 50);
  const weatherPremium =
    weatherChargeType === "percentage"
      ? (BASE_FARE * Math.min(weatherChargeValue, weatherMaxCharge)) / 100
      : Math.min(weatherChargeValue, (BASE_FARE * weatherMaxCharge) / 100);
  const weatherTotal = BASE_FARE + weatherPremium;

  return (
    <SettingsShell
      title="Surge Pricing Settings"
      description="How surge pricing reacts to demand."
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
            Surge Status
          </p>
          <p
            className={`mt-1.5 flex items-center gap-2 text-[16px] font-extrabold tracking-tight ${
              values.enabled ? "text-green-text" : "text-ink-muted"
            }`}
          >
            <span
              className={`size-2 rounded-full ${values.enabled ? "bg-green-text" : "bg-ink-muted/60"}`}
            />
            {values.enabled ? "Enabled" : "Disabled"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">Master switch</p>
        </div>

        <div className="rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
            Current Tier
          </p>
          <p className="mt-1.5 text-[16px] font-extrabold tracking-tight text-brand">{tier}</p>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">At {surgeRatio.toFixed(2)} demand ratio</p>
        </div>

        <div className="rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
            Multiplier
          </p>
          <p className="mt-1.5 text-[16px] font-extrabold tracking-tight text-ink">
            ×{multiplier.toFixed(1)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">
            Range ×{num(values.minMultiplier, 1.1).toFixed(1)} – ×{num(values.maxMultiplier, 2.5).toFixed(1)}
          </p>
        </div>

        <div className="rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
            Example Customer Fare
          </p>
          <p className="mt-1.5 text-[16px] font-extrabold tracking-tight text-ink">
            ${customerTotal.toFixed(2)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">From ${BASE_FARE.toFixed(2)} base fare</p>
        </div>
      </div>

      <Card
        className="mt-4"
        icon={Zap}
        title="Surge Pricing"
        description="Turn surge pricing on or off."
      >
        <div className="flex items-center justify-between gap-4">
          <FieldLabel info="Turning this off disables surge pricing for every zone.">
            Enable Surge Pricing
          </FieldLabel>
          <Toggle
            label="Enable Surge Pricing"
            checked={values.enabled}
            onChange={update("enabled")}
          />
        </div>
      </Card>

      <Card
        className="mt-4"
        icon={TrendingUp}
        title="Demand & Pricing"
        description="When surge starts and how much it adds."
      >
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <div>
            <FieldLabel info="Minimum live ride requests in a zone before surge can start.">
              Minimum Rides to Trigger
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              value={values.minRides}
              onChange={update("minRides")}
              ariaLabel="Minimum Rides to Trigger"
            />
          </div>

          <div>
            <FieldLabel info="Requests divided by free drivers — above this ratio surge activates.">
              Demand vs Drivers Ratio
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="0"
              value={values.demandRatio}
              onChange={update("demandRatio")}
              ariaLabel="Demand vs Drivers Ratio"
            />
          </div>

          <div>
            <FieldLabel info="Lowest multiplier surge can apply when it first triggers.">
              Minimum Surge Multiplier
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="1"
              value={values.minMultiplier}
              onChange={update("minMultiplier")}
              ariaLabel="Minimum Surge Multiplier"
            />
          </div>

          <div>
            <FieldLabel info="Hard cap — surge can never go above this multiplier.">
              Maximum Surge Multiplier
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="1"
              value={values.maxMultiplier}
              onChange={update("maxMultiplier")}
              ariaLabel="Maximum Surge Multiplier"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel info="Share of the surge premium that goes to the driver.">
                Driver Bonus Share
              </FieldLabel>
              <span className="rounded-full bg-brand-soft px-3 py-1 text-[12.5px] font-bold text-brand">
                {values.bonusShare}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={values.bonusShare}
              onChange={update("bonusShare")}
              aria-label="Driver Bonus Share"
              className="mt-3 h-2.5 w-full cursor-pointer accent-brand"
            />
          </div>

          <div>
            <FieldLabel info="Radius around hot pickups where surge is detected.">
              Surge Detection Radius (km)
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.5"
              min="0"
              value={values.detectionRadius}
              onChange={update("detectionRadius")}
              ariaLabel="Surge Detection Radius (km)"
            />
          </div>
        </div>
      </Card>

      <div className="mt-4 grid items-stretch gap-5 lg:grid-cols-2">
      <Card
        icon={Droplets}
        title="Bubble Surge"
        description="How surge bubbles grow and cool down."
      >
        <div className="space-y-4">
          <div>
            <FieldLabel info="Radius of a new surge bubble when it first appears.">
              Initial Radius (km)
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="0"
              value={values.initialRadius}
              onChange={update("initialRadius")}
              ariaLabel="Initial Radius (km)"
            />
          </div>
          <div>
            <FieldLabel info="A bubble stops growing once it reaches this radius.">
              Max Radius (km)
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.5"
              min="0"
              value={values.maxRadius}
              onChange={update("maxRadius")}
              ariaLabel="Max Radius (km)"
            />
          </div>
          <div>
            <FieldLabel info="How much the bubble expands with every extra ride request.">
              Radius Growth per Ride (km)
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="0"
              value={values.radiusGrowth}
              onChange={update("radiusGrowth")}
              ariaLabel="Radius Growth per Ride (km)"
            />
          </div>
          <div>
            <FieldLabel info="Minutes without demand before the bubble starts shrinking.">
              Cooldown (minutes)
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              value={values.cooldown}
              onChange={update("cooldown")}
              ariaLabel="Cooldown (minutes)"
            />
          </div>
          <div>
            <FieldLabel info="Demand ratio at which the medium surge tier starts.">
              Medium Tier Ratio
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="0"
              value={values.mediumTierRatio}
              onChange={update("mediumTierRatio")}
              ariaLabel="Medium Tier Ratio"
            />
          </div>
          <div>
            <FieldLabel info="Demand ratio at which the critical surge tier starts.">
              Critical Tier Ratio
            </FieldLabel>
            <SettingInput
              type="number"
              step="0.1"
              min="0"
              value={values.criticalTierRatio}
              onChange={update("criticalTierRatio")}
              ariaLabel="Critical Tier Ratio"
            />
          </div>
        </div>
      </Card>

      <Card
        icon={CloudRain}
        title="Weather Surge"
        description="Extra charge in rain, fog or storm."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <FieldLabel info="Turns weather surge on or off for the whole platform.">
              Enable Weather Surge
            </FieldLabel>
            <Toggle
              label="Enable Weather Surge"
              checked={Boolean(values.weatherSurgeEnabled)}
              onChange={update("weatherSurgeEnabled")}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <FieldLabel info="When enabled, the driver can increase the fare during bad weather.">
              Driver Can Increase Charges
            </FieldLabel>
            <Toggle
              label="Driver Can Increase Charges"
              checked={Boolean(values.weatherDriverIncrease)}
              onChange={update("weatherDriverIncrease")}
            />
          </div>

          <div className="min-w-0">
            <FieldLabel info="Weather conditions that trigger the extra charge.">
              Weather Conditions
            </FieldLabel>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {weatherConditions.map((condition) => {
                const active = Boolean(values[condition.key]);
                return (
                  <button
                    key={condition.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update(condition.key)(!active)}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                      active
                        ? "bg-brand text-white shadow-md shadow-brand/25"
                        : "bg-input text-ink-soft hover:bg-hover hover:text-ink"
                    }`}
                  >
                    <condition.icon size={16} />
                    {condition.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-w-0">
            <FieldLabel info="Choose whether the extra charge is a percentage or a fixed amount.">
              Charge Type
            </FieldLabel>
            <select
              value={weatherChargeType}
              onChange={update("weatherChargeType")}
              aria-label="Weather Charge Type"
              className="mt-2 h-12 w-full rounded-xl border border-line bg-input px-3.5 text-sm font-semibold text-ink outline-none transition focus:border-brand"
            >
              <option value="percentage">Percentage of Fare (%)</option>
              <option value="fixed">Fixed Amount (PKR)</option>
            </select>
          </div>

          <div>
            <FieldLabel info="How much extra is charged on the fare in rain, fog or storm.">
              {weatherChargeType === "percentage"
                ? "Extra Charge Percentage"
                : "Extra Charge Amount (PKR)"}
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              step="1"
              value={values.weatherChargeValue}
              onChange={update("weatherChargeValue")}
              suffix={
                <span className="flex-none text-sm font-bold text-ink-soft">
                  {weatherChargeType === "percentage" ? "%" : "PKR"}
                </span>
              }
              ariaLabel="Extra Weather Charge"
            />
          </div>

          <div>
            <FieldLabel info="Maximum extra charge cap (%) — the driver cannot go above this.">
              Maximum Extra Charge Cap (%)
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              max="100"
              step="1"
              value={values.weatherMaxCharge}
              onChange={update("weatherMaxCharge")}
              suffix={<span className="flex-none text-sm font-bold text-ink-soft">%</span>}
              ariaLabel="Maximum Extra Charge Cap"
            />
          </div>

          <div>
            <FieldLabel info="Where weather surge applies — city roads, motorway or both.">
              Apply On
            </FieldLabel>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {weatherAreas.map((area) => {
                const active = Boolean(values[area.key]);
                return (
                  <button
                    key={area.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update(area.key)(!active)}
                    className={`rounded-xl px-4 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                      active
                        ? "bg-green-bg text-green-text ring-1 ring-green-text/30"
                        : "bg-input text-ink-soft hover:bg-hover hover:text-ink"
                    }`}
                  >
                    {area.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-brand-soft/50 p-4 ring-1 ring-brand/20">
            <p className="text-[12.5px] font-semibold text-ink-soft">
              Example on a Rs {BASE_FARE.toFixed(2)} base fare
            </p>
            <div className="mt-2 space-y-1.5 text-[13px]">
              <div className="flex items-center justify-between gap-3 text-ink-soft">
                <span>Weather extra</span>
                <span className="font-bold text-amber-text">+ Rs {weatherPremium.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-brand/20 pt-1.5 text-ink-soft">
                <span>Customer Total</span>
                <span className="font-bold text-brand">Rs {weatherTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
      </div>

      <section className="mt-5 rounded-2xl border border-brand/20 bg-brand-soft/40 p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-[16px] font-bold text-brand">
          <Lightbulb size={19} />
          Live Example
          <span className="text-[12.5px] font-medium text-ink-soft">(updates as you type)</span>
        </h3>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-[12.5px] text-ink-soft ring-1 ring-line/70">
          <Gauge size={15} className="mt-0.5 flex-none" />
          <p>Using $10.00 as example base fare. Your actual base fares come from the vehicle-type pricing configuration.</p>
        </div>

        <div className="mt-5 flex items-center gap-2 border-l-4 border-brand pl-2.5">
          <span className="grid size-5 place-items-center rounded-full border border-brand text-[11px] font-bold text-brand">
            1
          </span>
          <h4 className="text-[14.5px] font-bold text-brand">Fare Comparison</h4>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl bg-surface/85 p-4 ring-1 ring-line/70">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
              <span className="grid size-6 place-items-center rounded-full bg-table-head text-ink-soft">
                ☺
              </span>
              Normal Ride
            </p>

            <div className="mt-3 space-y-2 text-[13.5px]">
              {[
                ["Ride requests", "1"],
                ["Free drivers", "3"],
                ["Demand ratio", normalRatio.toFixed(2)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>{label}</span>
                  <span className="font-semibold text-ink">{value}</span>
                </div>
              ))}

              <span className="inline-flex items-center gap-1.5 rounded-md bg-table-head px-2.5 py-1 text-[12px] font-bold text-ink-soft">
                No Surge
                <span className="text-[11px] font-semibold">×1.0</span>
              </span>

              <div className="space-y-2 border-t border-line-soft pt-2">
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Base Fare</span>
                  <span className="font-semibold text-ink">${BASE_FARE.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Surge Premium</span>
                  <span className="font-semibold text-ink">$0.00</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-2 text-ink-soft">
                  <span>Customer Total</span>
                  <span className="font-bold text-ink">${BASE_FARE.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Driver earns</span>
                  <span className="font-bold text-ink">${BASE_FARE.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-brand-soft/70 p-4 ring-1 ring-brand/25">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold text-brand">
              <Zap size={15} />
              Surge Applied
            </p>

            <div className="mt-3 space-y-2 text-[13.5px]">
              {[
                ["Ride requests", "4"],
                ["Free drivers", "1"],
                ["Demand ratio", surgeRatio.toFixed(2)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>{label}</span>
                  <span className="font-semibold text-ink">{value}</span>
                </div>
              ))}

              <span className="inline-flex items-center gap-1.5 rounded-md border border-brand/40 bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand">
                {tier}
                <span className="size-1.5 rounded-full bg-brand" />×{multiplier.toFixed(1)}
              </span>

              <div className="space-y-2 border-t border-brand/20 pt-2">
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Base Fare</span>
                  <span className="font-semibold text-ink">${BASE_FARE.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Surge Premium ×{multiplier.toFixed(1)}</span>
                  <span className="font-bold text-amber-text">+ ${premium.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-brand/20 pt-2 text-ink-soft">
                  <span>Customer Total</span>
                  <span className="font-bold text-brand">${customerTotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Driver Bonus ({bonusShare}%)</span>
                  <span className="font-semibold text-green-text">+ ${driverBonus.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Admin Revenue ({100 - bonusShare}%)</span>
                  <span className="font-semibold text-violet-text">+ ${adminRevenue.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-ink-soft">
                  <span>Driver earns</span>
                  <span className="font-bold text-green-text">${driverEarns.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-7 flex items-center gap-2 border-l-4 border-amber-text pl-2.5">
          <span className="grid size-5 place-items-center rounded-full border border-amber-text text-[11px] font-bold text-amber-text">
            2
          </span>
          <h4 className="text-[14.5px] font-bold text-amber-text">Surge Zone Bubble</h4>
        </div>

        <div className="mt-3 rounded-xl bg-surface/85 p-4 ring-1 ring-line/70">
          <div className="space-y-2 text-[13.5px]">
            {[
              ["Spawns when minimum rides within area", "— threshold met"],
              ["Initial radius when spawned", `${initialRadius.toFixed(1)} km`],
              ["Grows per ride joined", `+ ${radiusGrowth.toFixed(2)} km`],
              ["Maximum radius cap", `${maxRadius.toFixed(1)} km`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 text-ink-soft">
                <span>{label}</span>
                <span className="font-semibold text-ink">{value}</span>
              </div>
            ))}

            <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-2 text-ink-soft">
              <span>Radius after 4 rides join</span>
              <span className="font-bold text-amber-text">{radiusAfterRides.toFixed(2)} km</span>
            </div>
          </div>
        </div>

        <div className="mt-7 flex items-center gap-2 border-l-4 border-ink-muted pl-2.5">
          <span className="grid size-5 place-items-center rounded-full border border-ink-muted text-[11px] font-bold text-ink-soft">
            3
          </span>
          <h4 className="text-[14.5px] font-bold text-ink">Tier Reference</h4>
        </div>

        <div className="mt-3 rounded-xl bg-surface/85 p-4 ring-1 ring-line/70">
          <div className="grid grid-cols-[1.4fr_1fr_auto] items-center gap-3 border-b border-line-soft pb-2 text-[12.5px] font-semibold text-ink-soft">
            <span>Ratio Range</span>
            <span>Tier</span>
            <span className="text-right">Multiplier</span>
          </div>

          <div className="mt-1 space-y-1.5">
            {tiers.map((item, index) => {
              const next = tiers[index + 1];
              const range =
                index === 0 ? `< ${trim(next.min)}` : next ? `${trim(item.min)} – ${trim(next.min)}` : `≥ ${trim(item.min)}`;

              return (
                <div
                  key={item.label}
                  className="grid grid-cols-[1.4fr_1fr_auto] items-center gap-3 rounded-lg px-1 py-1.5 text-[13px] transition-colors hover:bg-hover"
                >
                  <span className="text-ink-soft">{range}</span>
                  <span>
                    <span
                      className={`inline-flex rounded-md px-2.5 py-1 text-[12px] font-bold ${tierBadgeClass[item.label]}`}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {trim(Number(item.multiplier.toFixed(1)))}×
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <SaveBar onSave={onSave} label={saved ? "Saved" : "Save Settings"} />
    </SettingsShell>
  );
}
