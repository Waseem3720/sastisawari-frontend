import { useEffect, useState } from "react";
import { KeyRound, Upload } from "lucide-react";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { saveSettings } from "../../api/settings.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-general-settings";

const defaults = {
  senderKey: "",
  webKey: "",
  clientId: "",
  jsonFile: "",
};

export default function GeneralSetting() {
  const { values, update } = useSettingsStore(STORAGE_KEY, defaults);
  const [fcm, setFcm] = useState({
    senderKey: "",
    webKey: "",
    jsonFile: "",
    hasServiceAccount: false,
    serviceAccountJson: null,
  });

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/fcm")
      .then((data) => {
        if (!alive || !data) return;
        setFcm((current) => ({
          ...current,
          senderKey: data.sender_key || "",
          webKey: data.web_key || "",
          jsonFile: data.json_file_name || "",
          hasServiceAccount: Boolean(data.has_service_account),
        }));
      })
      .catch((error) => alive && showToast(error.message, "error"));
    return () => {
      alive = false;
    };
  }, []);

  const onFilePick = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        showToast("Invalid Firebase service account JSON (missing project_id, client_email, or private_key)", "error");
        return;
      }
      setFcm((current) => ({
        ...current,
        jsonFile: file.name,
        serviceAccountJson: parsed,
      }));
    } catch {
      showToast("Uploaded file is not valid JSON", "error");
    }
  };

  const handleSave = async () => {
    try {
      const fcmPayload = {
        sender_key: fcm.senderKey,
        web_key: fcm.webKey,
        json_file_name: fcm.jsonFile,
        ...(fcm.serviceAccountJson ? { service_account_json: fcm.serviceAccountJson } : {}),
      };

      const tasks = [saveSettings(STORAGE_KEY, { clientId: values.clientId })];
      if (fcm.serviceAccountJson || fcm.hasServiceAccount) {
        tasks.push(
          api.put("/admin/settings/fcm", fcmPayload).then((saved) => {
            if (saved) {
              setFcm((current) => ({
                ...current,
                hasServiceAccount: Boolean(saved.has_service_account),
                serviceAccountJson: null,
              }));
            }
          })
        );
      } else if (fcm.senderKey || fcm.webKey) {
        showToast("Please upload the Firebase service account JSON file", "error");
        return;
      }

      await Promise.all(tasks);
      showToast("General settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <SettingsShell title="General Setting">
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div>
          <FieldLabel>Notification Sender Key</FieldLabel>
          <SettingInput
            icon={KeyRound}
            value={fcm.senderKey}
            onChange={(event) => setFcm((current) => ({ ...current, senderKey: event.target.value }))}
            placeholder="-"
            ariaLabel="Notification Sender Key"
          />
        </div>

        <div>
          <FieldLabel>Web Notification Key</FieldLabel>
          <SettingInput
            icon={KeyRound}
            value={fcm.webKey}
            onChange={(event) => setFcm((current) => ({ ...current, webKey: event.target.value }))}
            placeholder="-"
            ariaLabel="Web Notification Key"
          />
        </div>

        <div>
          <FieldLabel>Client Id For Google Login</FieldLabel>
          <SettingInput
            icon={KeyRound}
            value={values.clientId}
            onChange={update("clientId")}
            placeholder="-"
            ariaLabel="Client Id For Google Login"
          />
        </div>

        <div>
          <FieldLabel>Upload JSON File</FieldLabel>
          <label className="mt-2 flex h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-input px-4 text-center transition-all duration-200 hover:border-brand/50 hover:bg-brand-soft/30">
            <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              {fcm.jsonFile || (fcm.hasServiceAccount ? "Service account JSON uploaded" : "Upload File")}
              <Upload size={19} strokeWidth={1.9} className="flex-none text-ink-soft" />
            </span>
            {(fcm.jsonFile || fcm.hasServiceAccount) && (
              <span className="max-w-full truncate text-[12px] text-ink-soft">
                Click to replace
              </span>
            )}
            <input
              type="file"
              accept=".json,application/json"
              onChange={onFilePick}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
