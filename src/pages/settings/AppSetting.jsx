import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  MapPin,
  Phone,
  PlugZap,
  Trophy,
} from "lucide-react";
import {
  ConnectionStatusBadge,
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
  const [telephonyActive, setTelephonyActive] = useState(true);
  const [telephonyProvider, setTelephonyProvider] = useState("proxy_did");
  const [telephonyAccountSid, setTelephonyAccountSid] = useState("");
  const [telephonyServiceSid, setTelephonyServiceSid] = useState("");
  const [telephonyWebhookUrl, setTelephonyWebhookUrl] = useState("");
  const [telephonyAuthToken, setTelephonyAuthToken] = useState("");
  const [hasTelephonyToken, setHasTelephonyToken] = useState(false);
  const [telephonyDiag, setTelephonyDiag] = useState({ status: null, testedAt: null, error: null });
  const [testingTelephony, setTestingTelephony] = useState(false);

  const [sosCfg, setSosCfg] = useState({
    isActive: true,
    channel: "auto",
    webhookUrl: "",
    webhookSecret: "",
    hasWebhookSecret: false,
    twilioFromNumber: "",
    lastTestStatus: null,
    lastTestedAt: null,
    lastTestError: null,
  });
  const [testingSos, setTestingSos] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/telephony")
      .then((data) => {
        if (!alive || !data) return;
        if (typeof data.virtual_proxy_phone === "string") setVirtualProxyPhone(data.virtual_proxy_phone);
        setTelephonyActive(data.is_active !== false);
        if (data.provider) setTelephonyProvider(data.provider);
        if (data.provider_account_sid) setTelephonyAccountSid(data.provider_account_sid);
        if (data.provider_service_sid) setTelephonyServiceSid(data.provider_service_sid);
        if (data.provider_webhook_url) setTelephonyWebhookUrl(data.provider_webhook_url);
        setHasTelephonyToken(Boolean(data.has_provider_auth_token));
        setTelephonyDiag({
          status: data.last_test_status || null,
          testedAt: data.last_tested_at || null,
          error: data.last_test_error || null,
        });
      })
      .catch((error) => alive && showToast(error.message, "error"));

    api
      .get("/admin/settings/sos")
      .then((data) => {
        if (!alive || !data) return;
        setSosCfg((current) => ({
          ...current,
          isActive: data.is_active !== false,
          channel: data.channel || "auto",
          webhookUrl: data.webhook_url || "",
          hasWebhookSecret: Boolean(data.has_webhook_secret),
          twilioFromNumber: data.twilio_from_number || "",
          lastTestStatus: data.last_test_status || null,
          lastTestedAt: data.last_tested_at || null,
          lastTestError: data.last_test_error || null,
        }));
      })
      .catch(() => {});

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
      const [, telSaved, sosSaved] = await Promise.all([
        saveSettings(STORAGE_KEY, values),
        api.put("/admin/settings/telephony", {
          virtual_proxy_phone: virtualProxyPhone,
          is_active: telephonyActive,
          provider: telephonyProvider,
          provider_account_sid: telephonyAccountSid,
          provider_service_sid: telephonyServiceSid,
          provider_webhook_url: telephonyWebhookUrl,
          ...(telephonyAuthToken ? { provider_auth_token: telephonyAuthToken } : {}),
        }),
        api.put("/admin/settings/sos", {
          is_active: sosCfg.isActive,
          channel: sosCfg.channel,
          emergency_number: values.emergencyNumber || "",
          webhook_url: sosCfg.webhookUrl,
          twilio_from_number: sosCfg.twilioFromNumber,
          ...(sosCfg.webhookSecret ? { webhook_secret: sosCfg.webhookSecret } : {}),
        }),
        api.put("/admin/settings/financial", {
          min_deposit_amount: Number(values.minDeposit),
          min_withdrawal_amount: Number(values.minWithdrawal),
          loyalty_points_per_ride: Number(values.pointPerRide),
          loyalty_conversion_rate: Number(values.conversionRate),
          min_redeemable_points: Number(values.minRedeemable),
        }),
      ]);
      if (telSaved) {
        setTelephonyAuthToken("");
        setHasTelephonyToken(Boolean(telSaved.has_provider_auth_token));
      }
      if (sosSaved) {
        setSosCfg((current) => ({
          ...current,
          webhookSecret: "",
          hasWebhookSecret: Boolean(sosSaved.has_webhook_secret),
        }));
      }
      showToast("App, Telephony & SOS settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const testTelephony = async () => {
    setTestingTelephony(true);
    try {
      const res = await api.post("/admin/settings/telephony/test", {
        virtual_proxy_phone: virtualProxyPhone,
        provider: telephonyProvider,
        provider_account_sid: telephonyAccountSid,
        provider_service_sid: telephonyServiceSid,
        provider_webhook_url: telephonyWebhookUrl,
        ...(telephonyAuthToken ? { provider_auth_token: telephonyAuthToken } : {}),
      });
      setTelephonyDiag({ status: res?.last_test_status || "connected", testedAt: new Date().toISOString(), error: null });
      showToast(`Telephony (${telephonyProvider}) verified`);
    } catch (error) {
      setTelephonyDiag({ status: "failed", testedAt: new Date().toISOString(), error: error.message });
      showToast(error.message, "error");
    } finally {
      setTestingTelephony(false);
    }
  };

  const testSos = async () => {
    setTestingSos(true);
    try {
      const res = await api.post("/admin/settings/sos/test", {
        channel: sosCfg.channel,
        webhook_url: sosCfg.webhookUrl,
        ...(sosCfg.webhookSecret ? { webhook_secret: sosCfg.webhookSecret } : {}),
      });
      setSosCfg((c) => ({ ...c, lastTestStatus: res?.last_test_status || "connected", lastTestedAt: new Date().toISOString(), lastTestError: null }));
      showToast(`SOS channel (${res?.channel || sosCfg.channel}) verified`);
    } catch (error) {
      setSosCfg((c) => ({ ...c, lastTestStatus: "failed", lastTestedAt: new Date().toISOString(), lastTestError: error.message }));
      showToast(error.message, "error");
    } finally {
      setTestingSos(false);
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
              Emergency SOS &amp; Masked Calling
            </h4>
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={sosCfg.isActive}
                    onChange={(e) => setSosCfg((c) => ({ ...c, isActive: e.target.checked }))}
                    className="size-4 accent-brand"
                  />
                  Enable SOS Emergency Contact Dispatch
                </label>
                <button
                  type="button"
                  onClick={testSos}
                  disabled={testingSos}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand px-3 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
                >
                  <PlugZap size={13} />
                  {testingSos ? "Testing…" : "Test SOS"}
                </button>
              </div>
              <ConnectionStatusBadge
                status={sosCfg.lastTestStatus}
                testedAt={sosCfg.lastTestedAt}
                errorMessage={sosCfg.lastTestError}
              />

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
                <FieldLabel info="Channel used to alert user emergency contacts during SOS.">
                  SOS Alert Channel
                </FieldLabel>
                <select
                  value={sosCfg.channel}
                  onChange={(e) => setSosCfg((c) => ({ ...c, channel: e.target.value }))}
                  aria-label="SOS Alert Channel"
                  className="mt-2 h-12 w-full rounded-xl border border-line bg-input px-4 text-[15px] text-ink outline-none transition focus:border-brand"
                >
                  <option value="auto">Auto (Webhook → WhatsApp → Twilio SMS)</option>
                  <option value="whatsapp">WhatsApp Cloud API</option>
                  <option value="webhook">Custom SMS / Alert Webhook</option>
                  <option value="twilio_sms">Twilio SMS</option>
                </select>
              </div>

              {(sosCfg.channel === "webhook" || sosCfg.channel === "auto") && (
                <>
                  <div>
                    <FieldLabel>SOS Webhook URL (Optional)</FieldLabel>
                    <SettingInput
                      value={sosCfg.webhookUrl}
                      onChange={(e) => setSosCfg((c) => ({ ...c, webhookUrl: e.target.value }))}
                      placeholder="https://sms.example.com/sos-dispatch"
                      ariaLabel="SOS Webhook URL"
                    />
                  </div>
                  <div>
                    <FieldLabel>SOS Webhook Signing Secret (Optional)</FieldLabel>
                    <SettingInput
                      type="password"
                      value={sosCfg.webhookSecret}
                      onChange={(e) => setSosCfg((c) => ({ ...c, webhookSecret: e.target.value }))}
                      placeholder={sosCfg.hasWebhookSecret ? "Configured (hidden — leave blank to keep existing)" : "HMAC secret"}
                      ariaLabel="SOS Webhook Secret"
                    />
                  </div>
                </>
              )}

              {sosCfg.channel === "twilio_sms" && (
                <div>
                  <FieldLabel>Twilio SMS Sender Number</FieldLabel>
                  <SettingInput
                    icon={Phone}
                    value={sosCfg.twilioFromNumber}
                    onChange={(e) => setSosCfg((c) => ({ ...c, twilioFromNumber: e.target.value }))}
                    placeholder="+1555..."
                    ariaLabel="Twilio SMS Sender Number"
                  />
                </div>
              )}

              <div className="border-t border-line-soft pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={telephonyActive}
                      onChange={(e) => setTelephonyActive(e.target.checked)}
                      className="size-4 accent-brand"
                    />
                    Enable Masked Calling Telephony
                  </label>
                  <button
                    type="button"
                    onClick={testTelephony}
                    disabled={testingTelephony}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand px-3 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
                  >
                    <PlugZap size={13} />
                    {testingTelephony ? "Testing…" : "Test Telephony"}
                  </button>
                </div>
                <ConnectionStatusBadge
                  status={telephonyDiag.status}
                  testedAt={telephonyDiag.testedAt}
                  errorMessage={telephonyDiag.error}
                />
                <p className="mt-1 text-[11.5px] text-ink-muted">
                  Inbound carrier voice webhook: POST /api/v1/telephony/voice-webhook
                </p>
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
              <div>
                <FieldLabel info="Masked call bridge mode: proxy_did (static DID), twilio (Twilio Proxy), or webhook (custom SIP bridge).">
                  Masked Call Provider
                </FieldLabel>
                <select
                  value={telephonyProvider}
                  onChange={(event) => setTelephonyProvider(event.target.value)}
                  aria-label="Masked Call Provider"
                  className="mt-2 h-12 w-full rounded-xl border border-line bg-input px-4 text-[15px] text-ink outline-none transition focus:border-brand"
                >
                  <option value="proxy_did">Virtual Proxy DID</option>
                  <option value="twilio">Twilio Proxy</option>
                  <option value="webhook">Carrier SIP Webhook</option>
                </select>
              </div>
              {telephonyProvider === "twilio" && (
                <>
                  <div>
                    <FieldLabel>Twilio Account SID</FieldLabel>
                    <SettingInput
                      value={telephonyAccountSid}
                      onChange={(event) => setTelephonyAccountSid(event.target.value)}
                      placeholder="AC..."
                      ariaLabel="Twilio Account SID"
                    />
                  </div>
                  <div>
                    <FieldLabel>Twilio Proxy Service SID</FieldLabel>
                    <SettingInput
                      value={telephonyServiceSid}
                      onChange={(event) => setTelephonyServiceSid(event.target.value)}
                      placeholder="KS..."
                      ariaLabel="Twilio Proxy Service SID"
                    />
                  </div>
                </>
              )}
              {telephonyProvider === "webhook" && (
                <div>
                  <FieldLabel>Carrier Provisioning Webhook URL</FieldLabel>
                  <SettingInput
                    value={telephonyWebhookUrl}
                    onChange={(event) => setTelephonyWebhookUrl(event.target.value)}
                    placeholder="https://sip.example.com/masked-session"
                    ariaLabel="Carrier Provisioning Webhook URL"
                  />
                </div>
              )}
              {(telephonyProvider === "twilio" || telephonyProvider === "webhook") && (
                <div>
                  <FieldLabel>{telephonyProvider === "twilio" ? "Twilio Auth Token" : "Carrier Auth Token / Webhook Secret"}</FieldLabel>
                  <SettingInput
                    type="password"
                    value={telephonyAuthToken}
                    onChange={(event) => setTelephonyAuthToken(event.target.value)}
                    placeholder={hasTelephonyToken ? "Configured (hidden — leave blank to keep existing)" : "Enter auth token"}
                    ariaLabel="Telephony Auth Token"
                  />
                </div>
              )}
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
