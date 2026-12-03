import { useEffect, useState } from "react";
import { Globe, KeyRound, Link2, PlugZap, Smartphone, Upload } from "lucide-react";
import {
  ConnectionStatusBadge,
  FieldLabel,
  SaveBar,
  Section,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-general-settings";

const defaults = {
  googleEnabled: false,
  clientId: "",
  androidClientId: "",
  iosClientId: "",
  clientSecret: "",
  hasClientSecret: false,
  redirectUri: "",
  last_test_status: null,
  last_tested_at: null,
  last_test_error: null,
};

export default function GeneralSetting() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const [fcm, setFcm] = useState({
    isActive: true,
    senderKey: "",
    webKey: "",
    hasSenderKey: false,
    hasWebKey: false,
    jsonFile: "",
    projectId: "",
    hasServiceAccount: false,
    serviceAccountJson: null,
    lastTestStatus: null,
    lastTestedAt: null,
    lastTestError: null,
  });
  const [testingFcm, setTestingFcm] = useState(false);
  const [testingGoogle, setTestingGoogle] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/fcm")
      .then((data) => {
        if (!alive || !data) return;
        setFcm((current) => ({
          ...current,
          isActive: data.is_active !== false,
          hasSenderKey: Boolean(data.has_sender_key),
          hasWebKey: Boolean(data.has_web_key),
          jsonFile: data.json_file_name || "",
          projectId: data.project_id || "",
          hasServiceAccount: Boolean(data.has_service_account),
          lastTestStatus: data.last_test_status || null,
          lastTestedAt: data.last_tested_at || null,
          lastTestError: data.last_test_error || null,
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
        projectId: parsed.project_id,
        serviceAccountJson: parsed,
      }));
    } catch {
      showToast("Uploaded file is not valid JSON", "error");
    }
  };

  const handleSave = async () => {
    try {
      const googleSaved = await api.put(`/admin/settings/${encodeURIComponent(STORAGE_KEY)}`, {
        googleEnabled: Boolean(values.googleEnabled),
        clientId: values.clientId || "",
        androidClientId: values.androidClientId || "",
        iosClientId: values.iosClientId || "",
        redirectUri: values.redirectUri || "",
        ...(values.clientSecret ? { clientSecret: values.clientSecret } : {}),
      });
      setValues((current) => ({ ...current, ...(googleSaved || {}), clientSecret: "" }));

      if (fcm.serviceAccountJson || fcm.hasServiceAccount) {
        const fcmPayload = {
          is_active: fcm.isActive,
          sender_key: fcm.senderKey,
          web_key: fcm.webKey,
          json_file_name: fcm.jsonFile,
          ...(fcm.serviceAccountJson ? { service_account_json: fcm.serviceAccountJson } : {}),
        };
        const saved = await api.put("/admin/settings/fcm", fcmPayload);
        if (saved) {
          setFcm((current) => ({
            ...current,
            senderKey: "",
            webKey: "",
            hasSenderKey: Boolean(saved.has_sender_key),
            hasWebKey: Boolean(saved.has_web_key),
            projectId: saved.project_id || current.projectId,
            hasServiceAccount: Boolean(saved.has_service_account),
            serviceAccountJson: null,
          }));
        }
      } else if (fcm.senderKey || fcm.webKey) {
        showToast("Please upload the Firebase service account JSON file", "error");
        return;
      }

      showToast("General & integration settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const testFcm = async () => {
    setTestingFcm(true);
    try {
      const res = await api.post("/admin/settings/fcm/test", {
        ...(fcm.serviceAccountJson ? { service_account_json: fcm.serviceAccountJson } : {}),
      });
      setFcm((current) => ({
        ...current,
        lastTestStatus: res?.last_test_status || "connected",
        lastTestedAt: res?.last_tested_at || new Date().toISOString(),
        lastTestError: null,
      }));
      showToast(`Firebase OAuth2 verified (${res?.project_id || fcm.projectId})`);
    } catch (error) {
      setFcm((current) => ({
        ...current,
        lastTestStatus: "failed",
        lastTestedAt: new Date().toISOString(),
        lastTestError: error.message,
      }));
      showToast(error.message, "error");
    } finally {
      setTestingFcm(false);
    }
  };

  const testGoogleOAuth = async () => {
    setTestingGoogle(true);
    try {
      const res = await api.post("/admin/settings/google-oauth/test", values);
      setValues((current) => ({
        ...current,
        last_test_status: res?.last_test_status || "connected",
        last_tested_at: res?.last_tested_at || new Date().toISOString(),
        last_test_error: null,
      }));
      showToast("Google OAuth configuration verified");
    } catch (error) {
      setValues((current) => ({
        ...current,
        last_test_status: "failed",
        last_tested_at: new Date().toISOString(),
        last_test_error: error.message,
      }));
      showToast(error.message, "error");
    } finally {
      setTestingGoogle(false);
    }
  };

  return (
    <SettingsShell
      title="General Setting"
      description="Configure Google OAuth Sign-In and Firebase Cloud Messaging (FCM). All private keys and client secrets are AES-256-GCM encrypted in PostgreSQL and never exposed to browsers or apps."
    >
      <Section
        first
        title="Firebase Push Notifications (FCM)"
        description="Uploads and encrypts Firebase Service Account JSON (`private_key`) for live OAuth2 + FCM HTTP v1 push dispatch."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-3 text-[14px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={fcm.isActive}
              onChange={(e) => setFcm((current) => ({ ...current, isActive: e.target.checked }))}
              className="size-4 accent-brand"
            />
            Enable Push Notifications
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <ConnectionStatusBadge
              status={fcm.lastTestStatus}
              testedAt={fcm.lastTestedAt}
              errorMessage={fcm.lastTestError}
            />
            <button
              type="button"
              onClick={testFcm}
              disabled={testingFcm}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand px-4 text-xs font-semibold text-brand transition hover:bg-brand-soft disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingFcm ? "Testing…" : "Test FCM"}
            </button>
          </div>
        </div>

        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Notification Sender Key</FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={fcm.senderKey}
              onChange={(event) => setFcm((current) => ({ ...current, senderKey: event.target.value }))}
              placeholder={fcm.hasSenderKey ? "Configured (hidden — leave blank to keep existing)" : "Optional FCM Sender Key"}
              ariaLabel="Notification Sender Key"
            />
          </div>

          <div>
            <FieldLabel>Web Notification Key</FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={fcm.webKey}
              onChange={(event) => setFcm((current) => ({ ...current, webKey: event.target.value }))}
              placeholder={fcm.hasWebKey ? "Configured (hidden — leave blank to keep existing)" : "Optional Web Push Key"}
              ariaLabel="Web Notification Key"
            />
          </div>

          <div className="sm:col-span-2">
            <FieldLabel>Firebase Service Account JSON {fcm.projectId ? `(Project: ${fcm.projectId})` : ""}</FieldLabel>
            <label className="mt-2 flex h-[108px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line bg-input px-4 text-center transition-all duration-200 hover:border-brand/50 hover:bg-brand-soft/30">
              <span className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                {fcm.jsonFile || (fcm.hasServiceAccount ? "Encrypted service account JSON stored" : "Upload Service Account JSON File")}
                <Upload size={18} strokeWidth={1.9} className="flex-none text-ink-soft" />
              </span>
              {(fcm.jsonFile || fcm.hasServiceAccount) && (
                <span className="max-w-full truncate text-[12px] text-ink-soft">
                  Click to replace private key credentials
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
      </Section>

      <Section
        title="Google Sign-In / OAuth"
        description="Controls Google Sign-In strictly for the Passenger and Driver mobile apps (/api/v1/auth/google). Client Secret is AES-256-GCM encrypted in PostgreSQL and never leaves the backend."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-3 text-[14px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={Boolean(values.googleEnabled)}
              onChange={(e) => update("googleEnabled")(e.target.checked)}
              className="size-4 accent-brand"
            />
            Enable Google Sign-In
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <ConnectionStatusBadge
              status={values.last_test_status}
              testedAt={values.last_tested_at}
              errorMessage={values.last_test_error}
            />
            <button
              type="button"
              onClick={testGoogleOAuth}
              disabled={testingGoogle}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand px-4 text-xs font-semibold text-brand transition hover:bg-brand-soft disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingGoogle ? "Testing…" : "Test Google OAuth"}
            </button>
          </div>
        </div>

        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Web OAuth Client ID (Primary)</FieldLabel>
            <SettingInput
              icon={Globe}
              value={values.clientId || ""}
              onChange={update("clientId")}
              placeholder="1234567890-xxxx.apps.googleusercontent.com"
              ariaLabel="Client Id For Google Login"
            />
          </div>

          <div>
            <FieldLabel info="Kept strictly server-side (AES-256-GCM encrypted) for OAuth authorization code exchange.">
              Google Client Secret (Server-Only)
            </FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={values.clientSecret || ""}
              onChange={update("clientSecret")}
              placeholder={values.hasClientSecret ? "Configured (hidden — leave blank to keep existing)" : "GOCSPX-..."}
              ariaLabel="Google Client Secret"
            />
          </div>

          <div>
            <FieldLabel>Android OAuth Client ID (Optional)</FieldLabel>
            <SettingInput
              icon={Smartphone}
              value={values.androidClientId || ""}
              onChange={update("androidClientId")}
              placeholder="Android Client ID for mobile audience verification"
              ariaLabel="Android OAuth Client ID"
            />
          </div>

          <div>
            <FieldLabel>iOS OAuth Client ID (Optional)</FieldLabel>
            <SettingInput
              icon={Smartphone}
              value={values.iosClientId || ""}
              onChange={update("iosClientId")}
              placeholder="iOS Client ID for mobile audience verification"
              ariaLabel="iOS OAuth Client ID"
            />
          </div>

          <div className="sm:col-span-2">
            <FieldLabel>Authorized Redirect URI</FieldLabel>
            <SettingInput
              icon={Link2}
              value={values.redirectUri || ""}
              onChange={update("redirectUri")}
              placeholder="https://admin.sastisawari.pk/auth/google/callback"
              ariaLabel="Authorized Redirect URI"
            />
          </div>
        </div>
      </Section>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
