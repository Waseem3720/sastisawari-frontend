import { useState } from "react";
import { Clock, Eye, EyeOff, FileText, Globe, Grid2x2, KeyRound, Smartphone } from "lucide-react";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";

const STORAGE_KEY = "sasti-sawari-whatsapp-otp";

const defaults = {
  enabled: false,
  accessToken: "",
  phoneNumberId: "",
  templateName: "",
  templateLanguage: "",
  graphVersion: "",
  otpExpiryMinutes: "",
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
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);
  const [showToken, setShowToken] = useState(false);

  return (
    <SettingsShell
      title="WhatsApp OTP Settings"
      description="Used for customer & driver login OTP via Meta WhatsApp Cloud API. Values are saved to Firestore and synced with the apps."
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-[14.5px] font-semibold text-ink">Enable WhatsApp OTP</p>
        <Toggle
          label="Enable WhatsApp OTP"
          checked={values.enabled}
          onChange={update("enabled")}
        />
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <FieldLabel>WhatsApp Access Token</FieldLabel>
          <SettingInput
            icon={KeyRound}
            type={showToken ? "text" : "password"}
            value={values.accessToken}
            onChange={update("accessToken")}
            inputClassName={showToken ? "" : "tracking-[0.18em]"}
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

        <div>
          <FieldLabel>Phone Number ID</FieldLabel>
          <SettingInput
            icon={Smartphone}
            value={values.phoneNumberId}
            onChange={update("phoneNumberId")}
            ariaLabel="Phone Number ID"
          />
        </div>

        <div>
          <FieldLabel>Authentication Template Name</FieldLabel>
          <SettingInput
            icon={FileText}
            value={values.templateName}
            onChange={update("templateName")}
            ariaLabel="Authentication Template Name"
          />
        </div>

        <div>
          <FieldLabel>Template Language</FieldLabel>
          <SettingInput
            icon={Globe}
            value={values.templateLanguage}
            onChange={update("templateLanguage")}
            ariaLabel="Template Language"
          />
        </div>

        <div>
          <FieldLabel>Graph API Version</FieldLabel>
          <SettingInput
            icon={Grid2x2}
            value={values.graphVersion}
            onChange={update("graphVersion")}
            ariaLabel="Graph API Version"
          />
        </div>

        <div>
          <FieldLabel>OTP Expiry (Minutes)</FieldLabel>
          <SettingInput
            icon={Clock}
            type="number"
            min="1"
            value={values.otpExpiryMinutes}
            onChange={update("otpExpiryMinutes")}
            placeholder="5"
            ariaLabel="OTP Expiry (Minutes)"
          />
        </div>
      </div>

      <SaveBar onSave={() => save("WhatsApp OTP settings saved")} />
    </SettingsShell>
  );
}
