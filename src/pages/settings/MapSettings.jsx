import { KeyRound, Map } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";

const STORAGE_KEY = "sasti-sawari-map-settings";

const defaults = {
  mapboxToken: "",
  googleKey: "",
  mapType: "Mapbox",
};

const mapTypes = ["Mapbox", "OSM Map", "Google Map"];

export default function MapSettings() {
  const { values, update, save } = useSettingsStore(STORAGE_KEY, defaults);

  return (
    <SettingsShell title="Map Settings">
      <div className="space-y-5">
        <div>
          <FieldLabel info="Used by the customer and driver apps for Mapbox maps.">
            Mapbox Access Token
          </FieldLabel>
          <SettingInput
            icon={Map}
            value={values.mapboxToken}
            onChange={update("mapboxToken")}
            ariaLabel="Mapbox Access Token"
          />
        </div>

        <div>
          <FieldLabel info="Required when Google Map is selected as the map type.">
            Google Map Key
          </FieldLabel>
          <SettingInput
            icon={KeyRound}
            value={values.googleKey}
            onChange={update("googleKey")}
            ariaLabel="Google Map Key"
          />
        </div>

        <div>
          <FieldLabel>Type</FieldLabel>
          <Dropdown
            value={values.mapType}
            options={mapTypes}
            onChange={update("mapType")}
            variant="filled"
            className="mt-2"
          />
        </div>
      </div>

      <SaveBar onSave={() => save("Map settings saved")} />
    </SettingsShell>
  );
}
