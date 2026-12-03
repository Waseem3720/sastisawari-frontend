import { useState } from "react";
import { PlugZap, Send } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  ConnectionStatusBadge,
  Dialog,
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { showToast } from "../../store/toastStore.js";
import { api } from "../../api/client.js";

const STORAGE_KEY = "sasti-sawari-smtp-settings";

const defaults = {
  enabled: true,
  host: "",
  port: "",
  userName: "",
  password: "",
  hasPassword: false,
  encryption: "TLS",
  last_test_status: null,
  last_tested_at: null,
  last_test_error: null,
};

const encryptions = ["SSL", "TLS"];

export default function SmtpSettings() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [testing, setTesting] = useState(false);

  const handleSave = async () => {
    try {
      const saved = await api.put(`/admin/settings/${encodeURIComponent(STORAGE_KEY)}`, values);
      setValues((current) => ({ ...current, ...(saved || {}), password: "" }));
      showToast("SMTP settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const sendTest = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.trim())) {
      showToast("Enter a valid email address", "error");
      return;
    }
    setTesting(true);
    try {
      const res = await api.post("/admin/settings/smtp/test", { ...values, recipient: recipient.trim() });
      setValues((current) => ({
        ...current,
        last_test_status: res?.last_test_status || "connected",
        last_tested_at: res?.last_tested_at || new Date().toISOString(),
        last_test_error: null,
      }));
      setDialogOpen(false);
      showToast("Test email sent");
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
      title="SMTP Settings"
      description="Transactional email server configuration. Password is encrypted at rest and never returned in GET responses."
      action={
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition-all duration-200 hover:bg-brand-soft active:scale-95"
        >
          <PlugZap size={16} />
          Send Test Email
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-[14px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={values.enabled !== false}
            onChange={(e) => update("enabled")(e.target.checked)}
            className="size-4 accent-brand"
          />
          Enable Transactional SMTP Email
        </label>
        <ConnectionStatusBadge
          status={values.last_test_status}
          testedAt={values.last_tested_at}
          errorMessage={values.last_test_error}
        />
      </div>

      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div>
          <FieldLabel>SMTP Host</FieldLabel>
          <SettingInput
            value={values.host || ""}
            onChange={update("host")}
            placeholder="smtp.gmail.com"
            ariaLabel="SMTP Host"
          />
        </div>
        <div>
          <FieldLabel>SMTP Port</FieldLabel>
          <SettingInput
            value={values.port || ""}
            onChange={update("port")}
            inputMode="numeric"
            placeholder="465"
            ariaLabel="SMTP Port"
          />
        </div>
        <div>
          <FieldLabel>User Name</FieldLabel>
          <SettingInput
            value={values.userName || ""}
            onChange={update("userName")}
            placeholder="Enter User Name"
            ariaLabel="User Name"
          />
        </div>
        <div>
          <FieldLabel>Password</FieldLabel>
          <SettingInput
            type="password"
            value={values.password || ""}
            onChange={update("password")}
            placeholder={values.hasPassword ? "Configured (hidden — leave blank to keep existing)" : "Enter Password"}
            ariaLabel="Password"
          />
        </div>
        <div>
          <FieldLabel>Encryption Type</FieldLabel>
          <Dropdown
            value={values.encryption || "TLS"}
            options={encryptions}
            onChange={update("encryption")}
            variant="filled"
            className="mt-2"
          />
        </div>
      </div>

      <SaveBar onSave={handleSave} />

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Send Test Email"
        description="Tests SMTP connectivity using the entered form fields (or stored encrypted password if password field is left blank)."
        icon={Send}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="h-11 rounded-xl border border-line px-5 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={sendTest}
              disabled={testing}
              className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-50"
            >
              {testing ? "Sending…" : "Send Test"}
            </button>
          </>
        }
      >
        <div>
          <FieldLabel>Recipient Email</FieldLabel>
          <SettingInput
            type="email"
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            placeholder="name@example.com"
            ariaLabel="Recipient Email"
          />
        </div>
      </Dialog>
    </SettingsShell>
  );
}
