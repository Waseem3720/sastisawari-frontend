import { useState } from "react";
import { Send } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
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
  host: "",
  port: "",
  userName: "",
  password: "",
  encryption: "",
};

const encryptions = ["SSL", "TLS"];

export default function SmtpSettings() {
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recipient, setRecipient] = useState("");

  const sendTest = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.trim())) {
      showToast("Enter a valid email address", "error");
      return;
    }
    try {
      await api.post("/admin/settings/smtp/test", { ...values, recipient: recipient.trim() });
      setDialogOpen(false);
      showToast("Test email sent");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <SettingsShell
      title="SMTP Settings"
      action={
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition-all duration-200 hover:bg-brand-soft active:scale-95"
        >
          <Send size={16} />
          Send Test Email
        </button>
      }
    >
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div>
          <FieldLabel>SMTP Host</FieldLabel>
          <SettingInput
            value={values.host}
            onChange={update("host")}
            placeholder="smtp.gmail.com"
            ariaLabel="SMTP Host"
          />
        </div>
        <div>
          <FieldLabel>SMTP Port</FieldLabel>
          <SettingInput
            value={values.port}
            onChange={update("port")}
            inputMode="numeric"
            placeholder="465"
            ariaLabel="SMTP Port"
          />
        </div>
        <div>
          <FieldLabel>User Name</FieldLabel>
          <SettingInput
            value={values.userName}
            onChange={update("userName")}
            placeholder="Enter User Name"
            ariaLabel="User Name"
          />
        </div>
        <div>
          <FieldLabel>Password</FieldLabel>
          <SettingInput
            type="password"
            value={values.password}
            onChange={update("password")}
            placeholder="Enter Password"
            ariaLabel="Password"
          />
        </div>
        <div>
          <FieldLabel>Encryption Type</FieldLabel>
          <Dropdown
            value={values.encryption}
            options={encryptions}
            onChange={update("encryption")}
            variant="filled"
            className="mt-2"
          />
        </div>
      </div>

      <SaveBar onSave={() => save("SMTP settings saved")} />

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Send Test Email"
        description="A test email will be sent using the SMTP details currently entered in the form (no save required)."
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
              className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              Send Test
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
