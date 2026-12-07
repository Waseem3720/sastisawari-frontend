import { Car, Pencil, Smartphone, Palette, Rocket } from "lucide-react";
import {
  FieldLabel,
  SaveBar,
  SettingsCard,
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
      <label className="mt-2 flex h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-input px-3.5 transition-colors duration-200 hover:border-ink-muted/40 focus-within:border-brand">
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
    <SettingsShell
      plain
      title="App Theme"
      description="App colors, app name and minimum app versions."
    >
      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <SettingsCard icon={Palette} title="App Theme">
          <div className="grid gap-5 sm:grid-cols-2">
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
        </SettingsCard>

        <SettingsCard icon={Rocket} title="App Versions">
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
        </SettingsCard>
      </div>

      <SaveBar onSave={() => save("App theme saved")} />
    </SettingsShell>
  );
}
