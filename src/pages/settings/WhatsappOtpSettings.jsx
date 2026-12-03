import { useState } from "react";
import { Building2, Clock, Eye, EyeOff, FileText, Globe, Grid2x2, KeyRound, PlugZap, Smartphone } from "lucide-react";
import {
  ConnectionStatusBadge,
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-whatsapp-otp";

const defaults = {
  enabled: false,
  accessToken: "",
  hasAccessToken: false,
  businessAccountId: "",
  phoneNumberId: "",
  templateName: "",
  templateLanguage: "",
  graphVersion: "",
  otpExpiryMinutes: "",
  last_test_status: null,
  last_tested_at: null,
  last_test_error: null,
};

function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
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

export default function WhatsappOtpSettings() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleSave = async () => {
    try {
      const saved = await api.put(`/admin/settings/${encodeURIComponent(STORAGE_KEY)}`, values);
      setValues((current) => ({ ...current, ...(saved || {}), accessToken: "" }));
      showToast("WhatsApp OTP settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await api.post("/admin/settings/whatsapp-otp/test", values);
      setValues((current) => ({
        ...current,
        last_test_status: res?.last_test_status || "connected",
        last_tested_at: res?.last_tested_at || new Date().toISOString(),
        last_test_error: null,
      }));
      showToast(`WhatsApp connected (${res?.display_phone_number || values.phoneNumberId})`);
    } catch (error) {
      setValues((current) => ({
        ...current,
        last_test_status: "failed",
        last_tested_at: new Date().toISOString(),
        last_test_error: error.message,
      }));
      showToast(error.message, "error");
    } finally {
      setTesting(false);
    }
  };

  return (
    <SettingsShell
      title="WhatsApp OTP Settings"
      description="Used for customer & driver login OTP and emergency SOS alerts via Meta WhatsApp Cloud API. Credentials are encrypted in the database and loaded live by backend services."
      action={
        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition hover:bg-brand-soft active:scale-95 disabled:opacity-50"
        >
          <PlugZap size={16} />
          {testing ? "Testing…" : "Test Connection"}
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <p className="text-[14.5px] font-semibold text-ink">Enable WhatsApp OTP</p>
          <Toggle
            label="Enable WhatsApp OTP"
            checked={Boolean(values.enabled)}
            onChange={update("enabled")}
          />
        </div>
        <ConnectionStatusBadge
          status={values.last_test_status}
          testedAt={values.last_tested_at}
          errorMessage={values.last_test_error}
        />
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <FieldLabel>WhatsApp Access Token</FieldLabel>
          <SettingInput
            icon={KeyRound}
            type={showToken ? "text" : "password"}
            value={values.accessToken || ""}
            onChange={update("accessToken")}
            placeholder={values.hasAccessToken ? "Configured (hidden — leave blank to keep existing)" : "Enter Meta permanent access token"}
            inputClassName={showToken ? "" : "tracking-[0.12em]"}
            ariaLabel="WhatsApp Access Token"
            suffix={
              <button
                type="button"
                onClick={() => setShowToken((current) => !current)}
                aria-label={showToken ? "Hide token" : "Show token"}
                className="grid size-8 flex-none place-items-center rounded-full text-ink-soft transition hover:bg-hover hover:text-ink"
              >
                {showToken ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            }
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Phone Number ID</FieldLabel>
            <SettingInput
              icon={Smartphone}
              value={values.phoneNumberId || ""}
              onChange={update("phoneNumberId")}
              ariaLabel="Phone Number ID"
            />
          </div>

          <div>
            <FieldLabel info="Meta WhatsApp Business Account ID (WABA ID).">
              Business Account ID
            </FieldLabel>
            <SettingInput
              icon={Building2}
              value={values.businessAccountId || ""}
              onChange={update("businessAccountId")}
              placeholder="Optional WABA ID"
              ariaLabel="Business Account ID"
            />
          </div>
        </div>

        <div>
          <FieldLabel>Authentication Template Name</FieldLabel>
          <SettingInput
            icon={FileText}
            value={values.templateName || ""}
            onChange={update("templateName")}
            ariaLabel="Authentication Template Name"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <FieldLabel>Template Language</FieldLabel>
            <SettingInput
              icon={Globe}
              value={values.templateLanguage || ""}
              onChange={update("templateLanguage")}
              placeholder="en_US"
              ariaLabel="Template Language"
            />
          </div>

          <div>
            <FieldLabel>Graph API Version</FieldLabel>
            <SettingInput
              icon={Grid2x2}
              value={values.graphVersion || ""}
              onChange={update("graphVersion")}
              placeholder="v19.0"
              ariaLabel="Graph API Version"
            />
          </div>

          <div>
            <FieldLabel>OTP Expiry (Minutes)</FieldLabel>
            <SettingInput
              icon={Clock}
              type="number"
              min="1"
              value={values.otpExpiryMinutes || ""}
              onChange={update("otpExpiryMinutes")}
              placeholder="5"
              ariaLabel="OTP Expiry (Minutes)"
            />
          </div>
        </div>
      </div>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
