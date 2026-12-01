import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  MapPin,
  Phone,
  Trophy,
} from "lucide-react";
import {
  FieldLabel,
  RadioGroup,
  SaveBar,
  Section,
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
  dynamicMap: "",
  country: "",
  referCredit: 0,
  emergencyNumber: "",
  minDeposit: 0,
  minWithdrawal: 0,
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
        className={`mt-2 flex h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 text-[15px] text-ink transition-all duration-200 ${
          open ? "border-brand ring-2 ring-brand/15" : "border-line bg-input hover:border-brand/40"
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
            <p className="text-[15px] font-bold text-ink">Select Region</p>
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
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors duration-150 hover:bg-hover ${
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
  const [virtualProxyPhone, setVirtualProxyPhone] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/telephony")
      .then((data) => {
        if (alive && data && typeof data.virtual_proxy_phone === "string") {
          setVirtualProxyPhone(data.virtual_proxy_phone);
        }
      })
      .catch((error) => alive && showToast(error.message, "error"));

    api
      .get("/admin/settings/financial")
      .then((data) => {
        const fin = data && data.settings;
        if (!alive || !fin) return;
        setValues((current) => ({
          ...current,
          ...(fin.min_deposit_amount != null && { minDeposit: Number(fin.min_deposit_amount) }),
          ...(fin.min_withdrawal_amount != null && { minWithdrawal: Number(fin.min_withdrawal_amount) }),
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
    try {
      await Promise.all([
        saveSettings(STORAGE_KEY, values),
        api.put("/admin/settings/telephony", { virtual_proxy_phone: virtualProxyPhone }),
        api.put("/admin/settings/financial", {
          min_deposit_amount: Number(values.minDeposit),
          min_withdrawal_amount: Number(values.minWithdrawal),
          loyalty_points_per_ride: Number(values.pointPerRide),
          loyalty_conversion_rate: Number(values.conversionRate),
          min_redeemable_points: Number(values.minRedeemable),
        }),
      ]);
      showToast("App settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <SettingsShell title="App Setting">
      <Section first title="Enable Dynamic Map Interface" info="Turn the live map interface on or off inside the apps.">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <div>
            <RadioGroup
              name="dynamicMap"
              value={values.dynamicMap}
              onChange={update("dynamicMap")}
              className="pt-1"
            />
          </div>

          <div>
            <FieldLabel>Country Code</FieldLabel>
            <CountryPicker value={values.country} onChange={update("country")} />
          </div>
        </div>
      </Section>

      <Section title="Refer & Earn">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <div>
            <p className="max-w-md text-[13px] leading-relaxed text-ink-soft">
              Optional flat signup credit. Passenger primary reward is one-time sum of Driver
              Incentive levels on referred driver's first subscription recharge.
            </p>
            <div className="mt-4">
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
          </div>

          <div>
            <h4 className="text-[15px] font-extrabold uppercase tracking-wide text-ink">
              Emergency SOS
            </h4>
            <div className="mt-4 space-y-4">
              <div>
                <FieldLabel>Emergency Phone Number</FieldLabel>
                <SettingInput
                  icon={Phone}
                  value={values.emergencyNumber}
                  onChange={update("emergencyNumber")}
                  ariaLabel="Emergency Phone Number"
                />
              </div>
              <div>
                <FieldLabel info="Virtual DID phone number used for masked in-app calling between customer and driver.">
                  Virtual Proxy Phone Number
                </FieldLabel>
                <SettingInput
                  icon={Phone}
                  value={virtualProxyPhone}
                  onChange={(event) => setVirtualProxyPhone(event.target.value)}
                  placeholder="+9251000111"
                  ariaLabel="Virtual Proxy Phone Number"
                />
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Wallet Settings">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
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
        </div>
      </Section>

      <Section title="Loyalty Program">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <div>
            <FieldLabel info="Points the customer earns after every completed ride.">
              Point Per Ride
            </FieldLabel>
            <SettingInput
              icon={Trophy}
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
      </Section>

      <Section title="City To City Settings">
        <p className="max-w-3xl text-[13px] leading-relaxed text-ink-soft">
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
      </Section>

      <Section title="Night Timing">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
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
      </Section>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
