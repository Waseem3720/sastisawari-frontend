import { Car, Pencil, Smartphone } from "lucide-react";
import {
  FieldLabel,
  SaveBar,
  Section,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";

const STORAGE_KEY = "sasti-sawari-app-theme";

const defaults = {
  customerColor: "#d40d16",
  driverColor: "#d40d16",
  appName: "",
  customerVersion: "",
  driverVersion: "",
};

function ColorField({ label, value, onChange }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <label className="mt-2 flex h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-input px-3.5 transition-all duration-200 hover:border-brand/40 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        <span
          className="size-7 flex-none rounded-md ring-1 ring-black/10 transition-transform duration-200 hover:scale-105"
          style={{ background: value }}
        />
        <span className="font-semibold uppercase tracking-wide text-ink">{value}</span>
        <input
          type="color"
          value={value}
          onChange={onChange}
          aria-label={label}
          className="sr-only"
        />
      </label>
    </div>
  );
}

export default function AppTheme() {
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);

  return (
    <SettingsShell title="App Theme">
      <Section first title="App Theme">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <ColorField
            label="Customer App Color"
            value={values.customerColor}
            onChange={update("customerColor")}
          />
          <ColorField
            label="Driver App Color"
            value={values.driverColor}
            onChange={update("driverColor")}
          />
          <div className="sm:col-span-2">
            <FieldLabel>App Name</FieldLabel>
            <SettingInput
              icon={Pencil}
              value={values.appName}
              onChange={update("appName")}
              ariaLabel="App Name"
            />
          </div>
        </div>
      </Section>

      <Section title="App Versions">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <div>
            <FieldLabel info="Customers below this version must update the app.">
              Customer App Min Version
            </FieldLabel>
            <SettingInput
              icon={Smartphone}
              value={values.customerVersion}
              onChange={update("customerVersion")}
              ariaLabel="Customer App Min Version"
            />
          </div>
          <div>
            <FieldLabel info="Drivers below this version must update the app.">
              Driver App Min Version
            </FieldLabel>
            <SettingInput
              icon={Car}
              value={values.driverVersion}
              onChange={update("driverVersion")}
              ariaLabel="Driver App Min Version"
            />
          </div>
        </div>

        <SaveBar onSave={() => save("App theme saved")} />
      </Section>
    </SettingsShell>
  );
}
