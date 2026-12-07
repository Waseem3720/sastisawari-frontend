import { useEffect, useState } from "react";
import { KeyRound, Phone, PlugZap } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  ConnectionStatusBadge,
  FieldLabel,
  SaveBar,
  Section,
  SettingInput,
  SettingsShell,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { showToast } from "../../store/toastStore.js";

const TELEPHONY_PROVIDERS = [
  { value: "webhook", label: "Carrier SIP Webhook" },
  { value: "twilio", label: "Twilio Proxy" },
];
const TELEPHONY_LABELS = TELEPHONY_PROVIDERS.map((p) => p.label);
const providerLabel = (value) =>
  (TELEPHONY_PROVIDERS.find((p) => p.value === value) || TELEPHONY_PROVIDERS[0]).label;
const providerValueFromLabel = (label) =>
  (TELEPHONY_PROVIDERS.find((p) => p.label === label) || TELEPHONY_PROVIDERS[0]).value;

function OptionalTag({ label = "Optional" }) {
  return (
    <span className="rounded-md bg-input px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted ring-1 ring-line">
      {label}
    </span>
  );
}

export default function SosTelephonySettings() {
  const [sosCfg, setSosCfg] = useState({
    isActive: true,
    emergencyNumber: "",
    twilioAccountSid: "",
    twilioAuthToken: "",
    hasTwilioAuthToken: false,
    twilioFromNumber: "",
    lastTestStatus: null,
    lastTestedAt: null,
    lastTestError: null,
  });
  const [testingSos, setTestingSos] = useState(false);

  const [virtualProxyPhone, setVirtualProxyPhone] = useState("");
  const [telephonyActive, setTelephonyActive] = useState(true);
  const [telephonyProvider, setTelephonyProvider] = useState("webhook");
  const [telephonyAccountSid, setTelephonyAccountSid] = useState("");
  const [telephonyServiceSid, setTelephonyServiceSid] = useState("");
  const [telephonyWebhookUrl, setTelephonyWebhookUrl] = useState("");
  const [telephonyAuthToken, setTelephonyAuthToken] = useState("");
  const [hasTelephonyToken, setHasTelephonyToken] = useState(false);
  const [telephonyDiag, setTelephonyDiag] = useState({ status: null, testedAt: null, error: null });
  const [testingTelephony, setTestingTelephony] = useState(false);

  useEffect(() => {
    let alive = true;

    api
      .get("/admin/settings/sos")
      .then((data) => {
        if (!alive || !data) return;
        setSosCfg((current) => ({
          ...current,
          isActive: data.is_active !== false,
          emergencyNumber: data.emergency_number || "",
          twilioAccountSid: data.twilio_account_sid || "",
          hasTwilioAuthToken: Boolean(data.has_twilio_auth_token),
          twilioFromNumber: data.twilio_from_number || "",
          lastTestStatus: data.last_test_status || null,
          lastTestedAt: data.last_tested_at || null,
          lastTestError: data.last_test_error || null,
        }));
      })
      .catch(() => {});

    api
      .get("/admin/settings/telephony")
      .then((data) => {
        if (!alive || !data) return;
        if (typeof data.virtual_proxy_phone === "string") setVirtualProxyPhone(data.virtual_proxy_phone);
        setTelephonyActive(data.is_active !== false);
        setTelephonyProvider(data.provider === "twilio" ? "twilio" : "webhook");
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

    return () => {
      alive = false;
    };
  }, []);

  const handleSave = async () => {
    try {
      const [sosSaved, telSaved] = await Promise.all([
        api.put("/admin/settings/sos", {
          is_active: sosCfg.isActive,
          emergency_number: sosCfg.emergencyNumber || "",
          twilio_account_sid: sosCfg.twilioAccountSid || "",
          twilio_from_number: sosCfg.twilioFromNumber || "",
          ...(sosCfg.twilioAuthToken ? { twilio_auth_token: sosCfg.twilioAuthToken } : {}),
        }),
        api.put("/admin/settings/telephony", {
          virtual_proxy_phone: virtualProxyPhone,
          is_active: telephonyActive,
          provider: telephonyProvider,
          provider_account_sid: telephonyAccountSid,
          provider_service_sid: telephonyServiceSid,
          provider_webhook_url: telephonyWebhookUrl,
          ...(telephonyAuthToken ? { provider_auth_token: telephonyAuthToken } : {}),
        }),
      ]);

      if (sosSaved) {
        setSosCfg((current) => ({
          ...current,
          twilioAuthToken: "",
          hasTwilioAuthToken: Boolean(sosSaved.has_twilio_auth_token),
        }));
      }
      if (telSaved) {
        setTelephonyAuthToken("");
        setHasTelephonyToken(Boolean(telSaved.has_provider_auth_token));
      }
      showToast("SOS & Telephony settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const testSos = async () => {
    setTestingSos(true);
    try {
      const res = await api.post("/admin/settings/sos/test", {
        ...(sosCfg.twilioAccountSid ? { twilio_account_sid: sosCfg.twilioAccountSid } : {}),
        ...(sosCfg.twilioAuthToken ? { twilio_auth_token: sosCfg.twilioAuthToken } : {}),
      });
      setSosCfg((c) => ({
        ...c,
        lastTestStatus: res?.last_test_status || "connected",
        lastTestedAt: new Date().toISOString(),
        lastTestError: null,
      }));
      showToast("Twilio SOS SMS credentials verified");
    } catch (error) {
      setSosCfg((c) => ({
        ...c,
        lastTestStatus: "failed",
        lastTestedAt: new Date().toISOString(),
        lastTestError: error.message,
      }));
      showToast(error.message, "error");
    } finally {
      setTestingSos(false);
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
      setTelephonyDiag({
        status: res?.last_test_status || "connected",
        testedAt: new Date().toISOString(),
        error: null,
      });
      showToast(`Telephony (${telephonyProvider}) verified`);
    } catch (error) {
      setTelephonyDiag({
        status: "failed",
        testedAt: new Date().toISOString(),
        error: error.message,
      });
      showToast(error.message, "error");
    } finally {
      setTestingTelephony(false);
    }
  };

  const reusesTelephonyTwilio = telephonyActive && telephonyProvider === "twilio";

  return (
    <SettingsShell
      title="SOS & Masked Calling"
      description="Configure Emergency SOS SMS dispatch via Twilio and Passenger-to-Captain Masked Calling Telephony. Secrets and auth tokens are encrypted at rest."
    >
      <Section
        first
        title="Emergency SOS Dispatch (Twilio SMS)"
        description="Sends emergency SMS notifications to saved emergency contacts via Twilio SMS when a passenger or captain triggers SOS."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={sosCfg.isActive}
              onChange={(e) => setSosCfg((c) => ({ ...c, isActive: e.target.checked }))}
              className="size-4 accent-brand"
            />
            Enable SOS Emergency Contact Dispatch
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <ConnectionStatusBadge
              status={sosCfg.lastTestStatus}
              testedAt={sosCfg.lastTestedAt}
              errorMessage={sosCfg.lastTestError}
            />
            <button
              type="button"
              onClick={testSos}
              disabled={testingSos}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-brand px-4 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingSos ? "Testing…" : "Test SOS"}
            </button>
          </div>
        </div>

        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <div>
            <FieldLabel info="Optional reference number stored in settings; Twilio SMS alerts are sent to each user's saved emergency contacts.">
              Emergency Phone Number
              <OptionalTag />
            </FieldLabel>
            <SettingInput
              icon={Phone}
              value={sosCfg.emergencyNumber}
              onChange={(e) => setSosCfg((c) => ({ ...c, emergencyNumber: e.target.value }))}
              placeholder="15 (optional reference)"
              ariaLabel="Emergency Phone Number"
            />
          </div>

          <div>
            <FieldLabel info="Twilio phone number used as the SMS 'From' sender for SOS alerts (falls back to Twilio Proxy Voice Number only when Masked Calling uses Twilio Proxy).">
              Twilio SMS Sender Number
              {reusesTelephonyTwilio && virtualProxyPhone.trim() && (
                <OptionalTag label="Optional (uses Telephony)" />
              )}
            </FieldLabel>
            <SettingInput
              icon={Phone}
              value={sosCfg.twilioFromNumber}
              onChange={(e) => setSosCfg((c) => ({ ...c, twilioFromNumber: e.target.value }))}
              placeholder="+15005550006"
              ariaLabel="Twilio SMS Sender Number"
            />
          </div>

          <div>
            <FieldLabel info="Twilio Account SID (AC...) used to send SOS SMS alerts. Reused from Masked Calling Telephony only when Twilio Proxy is active.">
              Twilio Account SID
              {reusesTelephonyTwilio && telephonyAccountSid.trim() && (
                <OptionalTag label="Optional (uses Telephony)" />
              )}
            </FieldLabel>
            <SettingInput
              value={sosCfg.twilioAccountSid}
              onChange={(e) => setSosCfg((c) => ({ ...c, twilioAccountSid: e.target.value }))}
              placeholder={reusesTelephonyTwilio ? "AC... (or leave blank to use Telephony SID)" : "AC..."}
              ariaLabel="SOS Twilio Account SID"
            />
          </div>

          <div>
            <FieldLabel info="Twilio Auth Token used to send SOS SMS alerts. Leave blank once configured, or reuse Masked Calling Telephony when Twilio Proxy is active.">
              Twilio Auth Token
              {sosCfg.hasTwilioAuthToken ? (
                <OptionalTag label="Saved (optional to update)" />
              ) : (
                reusesTelephonyTwilio &&
                (hasTelephonyToken || telephonyAuthToken.trim()) && (
                  <OptionalTag label="Optional (uses Telephony)" />
                )
              )}
            </FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={sosCfg.twilioAuthToken}
              onChange={(e) => setSosCfg((c) => ({ ...c, twilioAuthToken: e.target.value }))}
              placeholder={
                sosCfg.hasTwilioAuthToken
                  ? "Configured (hidden — leave blank to keep existing)"
                  : reusesTelephonyTwilio
                    ? "Enter Twilio Auth Token (or use Telephony Token)"
                    : "Enter Twilio Auth Token"
              }
              ariaLabel="SOS Twilio Auth Token"
            />
          </div>
        </div>
      </Section>

      <Section
        title="Masked Calling Telephony"
        description="Provides privacy-protected virtual numbers so passengers and captains can call without exposing personal mobile numbers."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <label className="flex items-center gap-2.5 text-[14px] font-semibold text-ink">
              <input
                type="checkbox"
                checked={telephonyActive}
                onChange={(e) => setTelephonyActive(e.target.checked)}
                className="size-4 accent-brand"
              />
              Enable Masked Calling Telephony
            </label>
            <p className="mt-1 text-[11.5px] text-ink-muted">
              Inbound carrier voice webhook: POST /api/v1/telephony/voice-webhook
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ConnectionStatusBadge
              status={telephonyDiag.status}
              testedAt={telephonyDiag.testedAt}
              errorMessage={telephonyDiag.error}
            />
            <button
              type="button"
              onClick={testTelephony}
              disabled={testingTelephony}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-brand px-4 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingTelephony ? "Testing…" : "Test Telephony"}
            </button>
          </div>
        </div>

        <div className="mb-5">
          <FieldLabel info="Only one provider is active at a time. Carrier SIP Webhook is default (recommended for local +92 SIP trunks).">
            Masked Call Provider
          </FieldLabel>
          <Dropdown
            value={providerLabel(telephonyProvider)}
            options={TELEPHONY_LABELS}
            onChange={(label) => setTelephonyProvider(providerValueFromLabel(label))}
            variant="input"
            className="mt-2"
          />
        </div>

        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">

          <div>
            <FieldLabel
              info={
                telephonyProvider === "twilio"
                  ? "Twilio voice-capable number attached to your Proxy Service for masked calling."
                  : "Local DID / SIP trunk number dialed by passengers and captains for masked calling."
              }
            >
              {telephonyProvider === "twilio" ? "Twilio Proxy Voice Number" : "Carrier Virtual / SIP Number"}
            </FieldLabel>
            <SettingInput
              icon={Phone}
              value={virtualProxyPhone}
              onChange={(event) => setVirtualProxyPhone(event.target.value)}
              placeholder={telephonyProvider === "twilio" ? "+15005550006" : "+9251000111"}
              ariaLabel={telephonyProvider === "twilio" ? "Twilio Proxy Voice Number" : "Carrier Virtual / SIP Number"}
            />
          </div>

          {telephonyProvider === "twilio" ? (
            <>
              <div>
                <FieldLabel info="Twilio Account SID (AC...) from Twilio Console.">
                  Twilio Account SID
                </FieldLabel>
                <SettingInput
                  value={telephonyAccountSid}
                  onChange={(event) => setTelephonyAccountSid(event.target.value)}
                  placeholder="AC..."
                  ariaLabel="Twilio Account SID"
                />
              </div>
              <div>
                <FieldLabel info="Twilio Proxy Service SID (KS...) from Twilio Console → Proxy Services. Used only for Twilio Proxy masked calling (not SMS SOS).">
                  Twilio Proxy Service SID
                </FieldLabel>
                <SettingInput
                  value={telephonyServiceSid}
                  onChange={(event) => setTelephonyServiceSid(event.target.value)}
                  placeholder="KS..."
                  ariaLabel="Twilio Proxy Service SID"
                />
              </div>
            </>
          ) : (
            <div>
              <FieldLabel info="HTTPS endpoint on your local SIP/PBX server called to register each ride's masked call session.">
                Carrier Provisioning Webhook URL
              </FieldLabel>
              <SettingInput
                value={telephonyWebhookUrl}
                onChange={(event) => setTelephonyWebhookUrl(event.target.value)}
                placeholder="https://sip.example.com/masked-session"
                ariaLabel="Carrier Provisioning Webhook URL"
              />
            </div>
          )}

          <div>
            <FieldLabel
              info={
                telephonyProvider === "twilio"
                  ? "Twilio Auth Token used for Twilio Proxy API calls and webhook signature verification."
                  : "Optional bearer token sent to your provisioning webhook and HMAC-SHA256 secret used to verify /voice-webhook requests."
              }
            >
              {telephonyProvider === "twilio" ? "Twilio Auth Token" : "Carrier Auth Token / Webhook Secret"}
              {telephonyProvider === "webhook" ? (
                <OptionalTag label={hasTelephonyToken ? "Optional (saved)" : "Optional"} />
              ) : (
                hasTelephonyToken && <OptionalTag label="Saved (optional to update)" />
              )}
            </FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={telephonyAuthToken}
              onChange={(event) => setTelephonyAuthToken(event.target.value)}
              placeholder={
                hasTelephonyToken
                  ? "Configured (hidden — leave blank to keep existing)"
                  : telephonyProvider === "twilio"
                    ? "Enter Twilio Auth Token"
                    : "Optional auth token / webhook secret"
              }
              ariaLabel="Telephony Auth Token"
            />
          </div>
        </div>
      </Section>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
