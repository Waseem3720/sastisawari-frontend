import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-contact-settings";

const defaults = {
  subject: "",
  email: "",
  phone: "",
  address: "",
};

function Required() {
  return <span className="text-brand">*</span>;
}

export default function ContactUs() {
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);

  const onSave = () => {
    const missing = Object.values(values).some((value) => !String(value).trim());
    if (missing) {
      showToast("All required fields (*) must be filled.", "error");
      return;
    }
    save("Contact details saved");
  };

  return (
    <SettingsShell title="Contact Us">
      <div className="space-y-5">
        <div>
          <FieldLabel>
            Email Subject <Required />
          </FieldLabel>
          <SettingInput
            value={values.subject}
            onChange={update("subject")}
            placeholder="Enter email subject"
            ariaLabel="Email Subject"
          />
        </div>

        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <div>
            <FieldLabel>
              Email <Required />
            </FieldLabel>
            <SettingInput
              type="email"
              value={values.email}
              onChange={update("email")}
              placeholder="Enter email"
              ariaLabel="Email"
            />
          </div>
          <div>
            <FieldLabel>
              Phone Number <Required />
            </FieldLabel>
            <SettingInput
              value={values.phone}
              onChange={update("phone")}
              placeholder="Enter phone number"
              ariaLabel="Phone Number"
            />
          </div>
        </div>

        <div>
          <FieldLabel>
            Address <Required />
          </FieldLabel>
          <SettingInput
            value={values.address}
            onChange={update("address")}
            placeholder="Enter address"
            ariaLabel="Address"
          />
        </div>
      </div>

      <SaveBar onSave={onSave} />
    </SettingsShell>
  );
}
