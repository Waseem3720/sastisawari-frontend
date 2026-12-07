import { useEffect, useState } from "react";
import {
  BellRing,
  Globe,
  KeyRound,
  Link2,
  PlugZap,
  ShieldCheck,
  Smartphone,
  Upload,
} from "lucide-react";
import {
  ConnectionStatusBadge,
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  Switch,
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

/** Ek integration ka card — left/right column dono isi shape par bante hain. */
function IntegrationCard({
  icon: Icon,
  title,
  description,
  enableLabel,
  enabled,
  onToggle,
  status,
  testedAt,
  error,
  onTest,
  testing,
  testLabel,
  children,
}) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[22px] bg-surface shadow-[0_14px_34px_-28px_rgba(20,22,28,0.7)] ring-1 ring-line/70">
      <div className="flex items-start gap-3.5 border-b border-line-soft p-5">
        <span className="grid size-12 flex-none place-items-center rounded-2xl bg-brand text-white shadow-[0_12px_24px_-16px_rgba(212,13,22,0.95)]">
          <Icon size={22} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold tracking-tight text-ink">{title}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-b border-line-soft bg-page/60 px-5 py-3.5">
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-ink">{enableLabel}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-ink-soft">
            <span
              className={`size-1.5 rounded-full ${enabled ? "bg-green-text" : "bg-ink-muted/60"}`}
            />
            {enabled ? "Active" : "Disabled"}
          </p>
        </div>
        <Switch checked={Boolean(enabled)} onChange={onToggle} label={enableLabel} />
      </div>

      <div className={`flex-1 space-y-5 p-5 ${enabled ? "" : "opacity-70"}`}>{children}</div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft bg-page/40 px-5 py-3.5">
        <ConnectionStatusBadge status={status} testedAt={testedAt} errorMessage={error} />
        <button
          type="button"
          onClick={onTest}
          disabled={testing}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-50"
        >
          <PlugZap size={15} />
          {testing ? "Testing…" : testLabel}
        </button>
      </div>
    </section>
  );
}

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
        showToast(
          "Invalid Firebase service account JSON (missing project_id, client_email, or private_key)",
          "error"
        );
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

      showToast("Push & sign-in settings saved");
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

  const storedJson = fcm.jsonFile || (fcm.hasServiceAccount ? "Encrypted JSON stored" : "");

  return (
    <SettingsShell
      plain
     
      title="Push & Sign-In"
      description="Firebase push notifications and Google Sign-In for the passenger and driver apps."
    >
      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <IntegrationCard
          icon={BellRing}
          title="Firebase Push Notifications"
          enableLabel="Enable Push Notifications"
          enabled={fcm.isActive}
          onToggle={(next) => setFcm((current) => ({ ...current, isActive: next }))}
          status={fcm.lastTestStatus}
          testedAt={fcm.lastTestedAt}
          error={fcm.lastTestError}
          onTest={testFcm}
          testing={testingFcm}
          testLabel="Test FCM"
        >
          <div>
            <FieldLabel>Notification Sender Key</FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={fcm.senderKey}
              onChange={(event) =>
                setFcm((current) => ({ ...current, senderKey: event.target.value }))
              }
              placeholder={
                fcm.hasSenderKey
                  ? "Configured (hidden — leave blank to keep existing)"
                  : "Optional FCM Sender Key"
              }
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
              placeholder={
                fcm.hasWebKey
                  ? "Configured (hidden — leave blank to keep existing)"
                  : "Optional Web Push Key"
              }
              ariaLabel="Web Notification Key"
            />
          </div>

          <div>
            <FieldLabel>
              Firebase Service Account JSON{" "}
              {fcm.projectId && (
                <span className="font-medium text-ink-soft">({fcm.projectId})</span>
              )}
            </FieldLabel>
            <label className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-input px-4 py-6 text-center transition-all duration-200 hover:border-brand hover:bg-brand-soft/40">
              <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
                <Upload size={18} strokeWidth={1.9} />
              </span>
              <span className="mt-1 text-[13.5px] font-semibold text-ink">
                {fcm.jsonFile || (fcm.hasServiceAccount ? "Encrypted service account JSON stored" : "Upload Service Account JSON File")}
              </span>
              <span className="max-w-full truncate text-[11.5px] text-ink-soft">
                {fcm.jsonFile || fcm.hasServiceAccount
                  ? "Click to replace private key credentials"
                  : "Choose a .json file exported from Firebase"}
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={onFilePick}
                className="sr-only"
              />
            </label>
          </div>
        </IntegrationCard>

        <IntegrationCard
          icon={ShieldCheck}
          title="Google Sign-In / OAuth"
          enableLabel="Enable Google Sign-In"
          enabled={values.googleEnabled}
          onToggle={update("googleEnabled")}
          status={values.last_test_status}
          testedAt={values.last_tested_at}
          error={values.last_test_error}
          onTest={testGoogleOAuth}
          testing={testingGoogle}
          testLabel="Test Google OAuth"
        >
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
            <FieldLabel>Google Client Secret</FieldLabel>
            <SettingInput
              icon={KeyRound}
              type="password"
              value={values.clientSecret || ""}
              onChange={update("clientSecret")}
              placeholder={
                values.hasClientSecret
                  ? "Configured (hidden — leave blank to keep existing)"
                  : "GOCSPX-..."
              }
              ariaLabel="Google Client Secret"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel>Android Client ID (Optional)</FieldLabel>
              <SettingInput
                icon={Smartphone}
                value={values.androidClientId || ""}
                onChange={update("androidClientId")}
                placeholder="Android client ID"
                ariaLabel="Android OAuth Client ID"
              />
            </div>

            <div>
              <FieldLabel>iOS Client ID (Optional)</FieldLabel>
              <SettingInput
                icon={Smartphone}
                value={values.iosClientId || ""}
                onChange={update("iosClientId")}
                placeholder="iOS client ID"
                ariaLabel="iOS OAuth Client ID"
              />
            </div>
          </div>

          <div>
            <FieldLabel>Authorized Redirect URI</FieldLabel>
            <SettingInput
              icon={Link2}
              value={values.redirectUri || ""}
              onChange={update("redirectUri")}
              placeholder="https://admin.sastisawari.pk/auth/google/callback"
              ariaLabel="Authorized Redirect URI"
            />
          </div>
        </IntegrationCard>
      </div>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
