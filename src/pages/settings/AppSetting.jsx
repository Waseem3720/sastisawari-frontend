import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Gift,
  Globe,
  MapPin,
  Trophy,
  Wallet,
} from "lucide-react";
import {
  CollapsibleSection,
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { saveSettings } from "../../api/settings.js";
import { showToast } from "../../store/toastStore.js";
import countries from "../../data/countries.js";

const STORAGE_KEY = "sasti-sawari-app-settings";

const defaults = {
  country: "",
  referCredit: 0,
  minDeposit: 0,
  minWithdrawal: 0,
  driverNegativeThreshold: 1000,
  passengerNegativeThreshold: 0,
  pointPerRide: 0,
  conversionRate: 0,
  minRedeemable: 0,
  cityRadius: 0,
  nightStart: "",
  nightEnd: "",
};

function CountryPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef(null);

  const selected = useMemo(
    () => countries.find((country) => country.name === value) || countries[0],
    [value]
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return countries;
    return countries.filter((country) =>
      `${country.name} ${country.code}`.toLowerCase().includes(search)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`mt-2 flex h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 text-[14.5px] text-ink transition-colors duration-200 ${
          open ? "border-brand" : "border-line bg-input hover:border-ink-muted/40"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex-none text-lg leading-none">{selected.flag}</span>
          <span className="truncate font-medium">{selected.name}</span>
          <span className="flex-none text-sm text-ink-soft">({selected.code})</span>
        </span>
        <ChevronDown
          size={18}
          className={`flex-none text-ink-soft transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-full animate-pop overflow-hidden rounded-2xl border border-line bg-surface shadow-xl shadow-black/10">
          <div className="border-b border-line-soft p-3.5">
            <p className="text-[14.5px] font-bold text-ink">Select Region</p>
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search country"
              className="mt-2.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none transition focus:border-brand"
            />
          </div>

          <ul role="listbox" className="max-h-64 overflow-y-auto p-1.5">
            {filtered.map((country) => {
              const active = country.name === selected.name;
              return (
                <li key={`${country.name}-${country.code}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(country.name);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[14.5px] transition-colors duration-150 hover:bg-hover ${
                      active ? "font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    <span className="flex-none text-lg leading-none">{country.flag}</span>
                    <span className="flex-1 truncate">{country.name}</span>
                    <span className="flex-none text-[13px] text-ink-soft">{country.code}</span>
                    {active && <Check size={15} className="flex-none text-brand" />}
                  </button>
                </li>
              );
            })}

            {filtered.length === 0 && (
              <li className="px-3 py-3 text-sm text-ink-muted">No country found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AppSetting() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/financial")
      .then((data) => {
        const fin = data && data.settings;
        if (!alive || !fin) return;
        setValues((current) => ({
          ...current,
          ...(fin.min_deposit_amount != null && { minDeposit: Number(fin.min_deposit_amount) }),
          ...(fin.min_withdrawal_amount != null && { minWithdrawal: Number(fin.min_withdrawal_amount) }),
          ...(fin.driver_negative_threshold != null && {
            driverNegativeThreshold: Number(fin.driver_negative_threshold),
          }),
          ...(fin.passenger_negative_threshold != null && {
            passengerNegativeThreshold: Number(fin.passenger_negative_threshold),
          }),
          ...(fin.loyalty_points_per_ride != null && { pointPerRide: Number(fin.loyalty_points_per_ride) }),
          ...(fin.loyalty_conversion_rate != null && { conversionRate: Number(fin.loyalty_conversion_rate) }),
          ...(fin.min_redeemable_points != null && { minRedeemable: Number(fin.min_redeemable_points) }),
        }));
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [setValues]);

  const handleSave = async () => {
    const isValidNonNeg = (raw) =>
      raw !== "" && raw !== null && raw !== undefined && Number.isFinite(Number(raw)) && Number(raw) >= 0;

    if (!isValidNonNeg(values.driverNegativeThreshold)) {
      showToast("Driver Negative Wallet Threshold must be a finite non-negative number.", "error");
      return;
    }
    if (!isValidNonNeg(values.passengerNegativeThreshold)) {
      showToast("Passenger Negative Wallet Threshold must be a finite non-negative number.", "error");
      return;
    }

    try {
      await Promise.all([
        saveSettings(STORAGE_KEY, values),
        api.put("/admin/settings/financial", {
          min_deposit_amount: Number(values.minDeposit),
          min_withdrawal_amount: Number(values.minWithdrawal),
          driver_negative_threshold: Number(values.driverNegativeThreshold),
          passenger_negative_threshold: Number(values.passengerNegativeThreshold),
          loyalty_points_per_ride: Number(values.pointPerRide),
          loyalty_conversion_rate: Number(values.conversionRate),
          min_redeemable_points: Number(values.minRedeemable),
        }),
      ]);
      showToast("App & financial settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const money = (amount) => `Rs ${Number(amount || 0).toLocaleString()}`;
  const selectedCountry = countries.find((country) => country.name === values.country) || countries[0];

  const overview = [
    {
      label: "Region",
      value: (
        <span className="flex items-center gap-2">
          <span className="text-lg leading-none">{selectedCountry.flag}</span>
          <span className="truncate">{values.country || selectedCountry.name}</span>
        </span>
      ),
      hint: selectedCountry.code,
    },
    {
      label: "Min Deposit / Withdrawal",
      value: money(values.minDeposit),
      hint: `Withdrawal ${money(values.minWithdrawal)}`,
    },
    {
      label: "Loyalty",
      value: `${values.pointPerRide || 0} pts / ride`,
      hint: `${values.conversionRate || 0} conversion rate`,
    },
    {
      label: "Night Window",
      value:
        values.nightStart || values.nightEnd
          ? `${values.nightStart || "—"} – ${values.nightEnd || "—"}`
          : "Not set",
      hint: "Applies to night pricing",
    },
  ];

  return (
    <SettingsShell
      title="App Setting"
      description="Region, wallet, loyalty and night timing for the apps."
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {overview.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
              {item.label}
            </p>
            <p className="mt-1.5 truncate text-[16px] font-extrabold tracking-tight text-ink">
              {item.value}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">{item.hint}</p>
          </div>
        ))}
      </div>

      <CollapsibleSection
        icon={Globe}
        title="Region & Country"
        summary={values.country || "Country is not selected yet"}
        defaultOpen
      >
        <div className="max-w-xl">
          <FieldLabel>Country Code</FieldLabel>
          <CountryPicker value={values.country} onChange={update("country")} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        icon={Gift}
        title="Refer & Earn"
        summary={`Signup credit ${money(values.referCredit)}`}
      >
        <p className="max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">
          Optional flat signup credit. Passenger primary reward is one-time sum of Driver Incentive
          levels on referred driver's first subscription recharge.
        </p>
        <div className="mt-4 max-w-md">
          <FieldLabel>Refer Credit</FieldLabel>
          <SettingInput
            prefix="Rs"
            type="number"
            min="0"
            value={values.referCredit}
            onChange={update("referCredit")}
            ariaLabel="Refer Credit"
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        icon={Wallet}
        title="Wallet Settings"
        summary={`Deposit ${money(values.minDeposit)} · Withdrawal ${money(values.minWithdrawal)} · Driver Overdraft ${money(values.driverNegativeThreshold)} · Passenger Overdraft ${money(values.passengerNegativeThreshold)}`}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Minimum wallet amount to deposit</FieldLabel>
            <SettingInput
              prefix="Rs"
              type="number"
              min="0"
              value={values.minDeposit}
              onChange={update("minDeposit")}
              ariaLabel="Minimum wallet amount to deposit"
            />
          </div>
          <div>
            <FieldLabel>Minimum wallet amount to withdrawal</FieldLabel>
            <SettingInput
              prefix="Rs"
              type="number"
              min="0"
              value={values.minWithdrawal}
              onChange={update("minWithdrawal")}
              ariaLabel="Minimum wallet amount to withdrawal"
            />
          </div>
          <div>
            <FieldLabel info="Maximum allowed negative wallet balance for approved drivers.">
              Driver Negative Wallet Threshold
            </FieldLabel>
            <SettingInput
              prefix="Rs"
              type="number"
              min="0"
              step="0.01"
              value={values.driverNegativeThreshold}
              onChange={update("driverNegativeThreshold")}
              ariaLabel="Driver Negative Wallet Threshold"
            />
          </div>
          <div>
            <FieldLabel info="Maximum allowed negative wallet balance for passengers and unverified drivers.">
              Passenger Negative Wallet Threshold
            </FieldLabel>
            <SettingInput
              prefix="Rs"
              type="number"
              min="0"
              step="0.01"
              value={values.passengerNegativeThreshold}
              onChange={update("passengerNegativeThreshold")}
              ariaLabel="Passenger Negative Wallet Threshold"
            />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        icon={Trophy}
        title="Loyalty Program"
        summary={`${values.pointPerRide || 0} points per ride · ${values.conversionRate || 0} conversion rate`}
      >
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <div>
            <FieldLabel info="Points the customer earns after every completed ride.">
              Point Per Ride
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              value={values.pointPerRide}
              onChange={update("pointPerRide")}
              ariaLabel="Point Per Ride"
            />
          </div>
          <div>
            <FieldLabel info="How many points equal one currency unit at redemption.">
              Conversion Rate
            </FieldLabel>
            <SettingInput
              icon={ArrowLeftRight}
              type="number"
              min="0"
              value={values.conversionRate}
              onChange={update("conversionRate")}
              ariaLabel="Conversion Rate"
            />
          </div>
          <div>
            <FieldLabel info="Customer can redeem points only after reaching this limit.">
              Minimum Redeemable Points
            </FieldLabel>
            <SettingInput
              icon={CircleCheck}
              type="number"
              min="0"
              value={values.minRedeemable}
              onChange={update("minRedeemable")}
              ariaLabel="Minimum Redeemable Points"
            />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        icon={MapPin}
        title="City To City Settings"
        summary={`Radius ${values.cityRadius || 0} km around the pickup city`}
      >
        <p className="max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">
          City to City: customers pick Pickup City, Destination City, date &amp; time (no vehicle
          type). Requests are shown to all drivers within this radius of the pickup city — any
          vehicle can accept. Driver vehicle details appear to the customer after bid/accept.
        </p>
        <div className="mt-4 max-w-[420px]">
          <FieldLabel info="Drivers inside this radius of the pickup city can see the request.">
            City to City Radius (km)
          </FieldLabel>
          <SettingInput
            icon={MapPin}
            type="number"
            min="0"
            value={values.cityRadius}
            onChange={update("cityRadius")}
            ariaLabel="City to City Radius (km)"
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        icon={Clock}
        title="Night Timing"
        summary={
          values.nightStart || values.nightEnd
            ? `${values.nightStart || "—"} to ${values.nightEnd || "—"}`
            : "Night start and end time are not set"
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Start Time</FieldLabel>
            <SettingInput
              icon={Clock}
              value={values.nightStart}
              onChange={update("nightStart")}
              ariaLabel="Start Time"
            />
          </div>
          <div>
            <FieldLabel>End Time</FieldLabel>
            <SettingInput
              icon={Clock}
              value={values.nightEnd}
              onChange={update("nightEnd")}
              ariaLabel="End Time"
            />
          </div>
        </div>
      </CollapsibleSection>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
