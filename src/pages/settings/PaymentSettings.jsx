import { useEffect, useState } from "react";
import { Banknote, CreditCard, PlugZap, Wallet } from "lucide-react";
import {
  ConnectionStatusBadge,
  FieldLabel,
  RadioGroup,
  SaveBar,
  SettingsCard,
  SettingInput,
  SettingsShell,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { showToast } from "../../store/toastStore.js";

const defaults = {
  easypaisa: {
    name: "EasyPaisa",
    storeId: "",
    username: "",
    password: "",
    hasPassword: false,
    integritySalt: "",
    hasIntegritySalt: false,
    accountNumber: "",
    disbursementUrl: "",
    status: "Inactive",
    sandbox: "Inactive",
    lastTestStatus: null,
    lastTestedAt: null,
    lastTestError: null,
  },
  jazzcash: {
    name: "JazzCash",
    merchantId: "",
    password: "",
    hasPassword: false,
    integritySalt: "",
    hasIntegritySalt: false,
    disbursementUrl: "",
    status: "Inactive",
    sandbox: "Inactive",
    lastTestStatus: null,
    lastTestedAt: null,
    lastTestError: null,
  },
  cash: { name: "Cash", status: "Active" },
  wallet: { name: "Wallet", status: "Active" },
};

const toStatus = (value) => (value ? "Active" : "Inactive");
const toBool = (value) => value === "Active";

function rowsToValues(rows) {
  const values = JSON.parse(JSON.stringify(defaults));
  (rows || []).forEach((row) => {
    const gateway = row.gateway;
    if (!values[gateway]) return;
    values[gateway].status = toStatus(row.is_active);
    if (gateway === "easypaisa") {
      values.easypaisa.storeId = row.store_id || "";
      values.easypaisa.username = row.username || "";
      values.easypaisa.hasPassword = Boolean(row.has_password);
      values.easypaisa.hasIntegritySalt = Boolean(row.has_integrity_salt);
      values.easypaisa.accountNumber = row.account_number || "";
      values.easypaisa.disbursementUrl = row.disbursement_url || "";
      values.easypaisa.sandbox = toStatus(row.is_sandbox);
      values.easypaisa.lastTestStatus = row.last_test_status || null;
      values.easypaisa.lastTestedAt = row.last_tested_at || null;
      values.easypaisa.lastTestError = row.last_test_error || null;
    } else if (gateway === "jazzcash") {
      values.jazzcash.merchantId = row.store_id || "";
      values.jazzcash.hasPassword = Boolean(row.has_password);
      values.jazzcash.hasIntegritySalt = Boolean(row.has_integrity_salt);
      values.jazzcash.disbursementUrl = row.disbursement_url || "";
      values.jazzcash.sandbox = toStatus(row.is_sandbox);
      values.jazzcash.lastTestStatus = row.last_test_status || null;
      values.jazzcash.lastTestedAt = row.last_tested_at || null;
      values.jazzcash.lastTestError = row.last_test_error || null;
    }
  });
  return values;
}

function Field({ label, value, onChange, type = "text", placeholder, ariaLabel }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <SettingInput
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        ariaLabel={ariaLabel || label}
      />
    </div>
  );
}

export default function PaymentSettings() {
  const [values, setValues] = useState(defaults);
  const [saving, setSaving] = useState(false);
  const [testingGw, setTestingGw] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/gateways")
      .then((rows) => alive && setValues(rowsToValues(rows)))
      .catch((error) => alive && showToast(error.message, "error"));
    return () => {
      alive = false;
    };
  }, []);

  const update = (gateway, key) => (event) =>
    setValues((current) => ({
      ...current,
      [gateway]: { ...current[gateway], [key]: event.target.value },
    }));

  const updateStatus = (gateway, status) =>
    setValues((current) => ({ ...current, [gateway]: { ...current[gateway], status } }));

  const save = async () => {
    setSaving(true);
    try {
      const [epSaved, jcSaved] = await Promise.all([
        api.put("/admin/settings/gateways/easypaisa", {
          store_id: values.easypaisa.storeId,
          username: values.easypaisa.username,
          ...(values.easypaisa.password ? { password: values.easypaisa.password } : {}),
          ...(values.easypaisa.integritySalt ? { integrity_salt: values.easypaisa.integritySalt } : {}),
          account_number: values.easypaisa.accountNumber,
          disbursement_url: values.easypaisa.disbursementUrl,
          is_active: toBool(values.easypaisa.status),
          is_sandbox: toBool(values.easypaisa.sandbox),
        }),
        api.put("/admin/settings/gateways/jazzcash", {
          merchant_id: values.jazzcash.merchantId,
          ...(values.jazzcash.password ? { password: values.jazzcash.password } : {}),
          ...(values.jazzcash.integritySalt ? { integrity_salt: values.jazzcash.integritySalt } : {}),
          disbursement_url: values.jazzcash.disbursementUrl,
          is_active: toBool(values.jazzcash.status),
          is_sandbox: toBool(values.jazzcash.sandbox),
        }),
        api.put("/admin/settings/gateways/cash", { is_active: toBool(values.cash.status) }),
        api.put("/admin/settings/gateways/wallet", { is_active: toBool(values.wallet.status) }),
      ]);

      setValues((current) => ({
        ...current,
        easypaisa: {
          ...current.easypaisa,
          password: "",
          integritySalt: "",
          hasPassword: Boolean(epSaved?.has_password ?? current.easypaisa.hasPassword),
          hasIntegritySalt: Boolean(epSaved?.has_integrity_salt ?? current.easypaisa.hasIntegritySalt),
        },
        jazzcash: {
          ...current.jazzcash,
          password: "",
          integritySalt: "",
          hasPassword: Boolean(jcSaved?.has_password ?? current.jazzcash.hasPassword),
          hasIntegritySalt: Boolean(jcSaved?.has_integrity_salt ?? current.jazzcash.hasIntegritySalt),
        },
      }));
      showToast("Payment settings saved");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const testGateway = async (gw) => {
    setTestingGw(gw);
    try {
      const g = values[gw];
      const payload = gw === "easypaisa"
        ? {
            store_id: g.storeId,
            username: g.username,
            account_number: g.accountNumber,
            is_sandbox: toBool(g.sandbox),
            ...(g.password ? { password: g.password } : {}),
            ...(g.integritySalt ? { integrity_salt: g.integritySalt } : {}),
          }
        : {
            merchant_id: g.merchantId,
            is_sandbox: toBool(g.sandbox),
            ...(g.password ? { password: g.password } : {}),
            ...(g.integritySalt ? { integrity_salt: g.integritySalt } : {}),
          };

      const res = await api.post(`/admin/settings/gateways/${gw}/test`, payload);
      setValues((current) => ({
        ...current,
        [gw]: {
          ...current[gw],
          lastTestStatus: res?.last_test_status || "connected",
          lastTestedAt: res?.last_tested_at || new Date().toISOString(),
          lastTestError: null,
        },
      }));
      showToast(`${gw.toUpperCase()} merchant API reachable (${res?.mode || ""})`);
    } catch (error) {
      setValues((current) => ({
        ...current,
        [gw]: {
          ...current[gw],
          lastTestStatus: "failed",
          lastTestedAt: new Date().toISOString(),
          lastTestError: error.message,
        },
      }));
      showToast(error.message, "error");
    } finally {
      setTestingGw("");
    }
  };

  return (
    <SettingsShell
      plain
      title="Payment"
      description="Enable EasyPaisa, JazzCash, Cash and Wallet and keep their merchant credentials."
    >
      <div className="grid items-stretch gap-5 lg:grid-cols-2">
      <SettingsCard
        icon={Wallet}
        title="Easypaisa"
        footer={
          <>
            <ConnectionStatusBadge
              status={values.easypaisa.lastTestStatus}
              testedAt={values.easypaisa.lastTestedAt}
              errorMessage={values.easypaisa.lastTestError}
            />
            <button
              type="button"
              onClick={() => testGateway("easypaisa")}
              disabled={testingGw === "easypaisa"}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingGw === "easypaisa" ? "Testing…" : "Test EasyPaisa"}
            </button>
          </>
        }
      >
        <div className="grid gap-4 rounded-xl border border-line-soft bg-page/50 p-3.5 sm:grid-cols-2">
          <div>
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="easypaisaStatus"
              value={values.easypaisa.status}
              onChange={(status) => updateStatus("easypaisa", status)}
              className="mt-2"
            />
          </div>
          <div>
            <FieldLabel>Sandbox</FieldLabel>
            <RadioGroup
              name="easypaisaSandbox"
              value={values.easypaisa.sandbox}
              onChange={(sandbox) => setValues((c) => ({ ...c, easypaisa: { ...c.easypaisa, sandbox } }))}
              className="mt-2"
            />
          </div>
        </div>

        <div className="space-y-4">
          <Field label="Store ID" value={values.easypaisa.storeId} onChange={update("easypaisa", "storeId")} />
          <Field label="Username" value={values.easypaisa.username} onChange={update("easypaisa", "username")} />
          <Field
            label="Password"
            type="password"
            value={values.easypaisa.password}
            onChange={update("easypaisa", "password")}
            placeholder={values.easypaisa.hasPassword ? "Configured (hidden — leave blank to keep existing)" : "Enter merchant password"}
          />
          <Field
            label="Integrity Salt / Checksum Key"
            type="password"
            value={values.easypaisa.integritySalt}
            onChange={update("easypaisa", "integritySalt")}
            placeholder={values.easypaisa.hasIntegritySalt ? "Configured (hidden — leave blank to keep existing)" : "Enter integrity salt / checksum key"}
          />
          <Field label="Account Number" value={values.easypaisa.accountNumber} onChange={update("easypaisa", "accountNumber")} />
          <Field
            label="Payout Disbursement Base URL (Optional)"
            value={values.easypaisa.disbursementUrl}
            onChange={update("easypaisa", "disbursementUrl")}
            placeholder="Optional custom payout disbursement API base URL"
          />
        </div>
      </SettingsCard>

      <SettingsCard
        icon={CreditCard}
        title="Jazzcash"
        footer={
          <>
            <ConnectionStatusBadge
              status={values.jazzcash.lastTestStatus}
              testedAt={values.jazzcash.lastTestedAt}
              errorMessage={values.jazzcash.lastTestError}
            />
            <button
              type="button"
              onClick={() => testGateway("jazzcash")}
              disabled={testingGw === "jazzcash"}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-50"
            >
              <PlugZap size={15} />
              {testingGw === "jazzcash" ? "Testing…" : "Test JazzCash"}
            </button>
          </>
        }
      >
        <div className="grid gap-4 rounded-xl border border-line-soft bg-page/50 p-3.5 sm:grid-cols-2">
          <div>
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="jazzcashStatus"
              value={values.jazzcash.status}
              onChange={(status) => updateStatus("jazzcash", status)}
              className="mt-2"
            />
          </div>
          <div>
            <FieldLabel>Sandbox</FieldLabel>
            <RadioGroup
              name="jazzcashSandbox"
              value={values.jazzcash.sandbox}
              onChange={(sandbox) => setValues((c) => ({ ...c, jazzcash: { ...c.jazzcash, sandbox } }))}
              className="mt-2"
            />
          </div>
        </div>

        <div className="space-y-4">
          <Field
            label="Merchant ID"
            value={values.jazzcash.merchantId}
            onChange={update("jazzcash", "merchantId")}
            placeholder="Merchant ID"
          />
          <Field
            label="Password"
            type="password"
            value={values.jazzcash.password}
            onChange={update("jazzcash", "password")}
            placeholder={values.jazzcash.hasPassword ? "Configured (hidden — leave blank to keep existing)" : "Enter merchant password"}
          />
          <Field
            label="Integrity Salt"
            type="password"
            value={values.jazzcash.integritySalt}
            onChange={update("jazzcash", "integritySalt")}
            placeholder={values.jazzcash.hasIntegritySalt ? "Configured (hidden — leave blank to keep existing)" : "Integrity salt"}
          />
          <Field
            label="Payout Disbursement Base URL (Optional)"
            value={values.jazzcash.disbursementUrl}
            onChange={update("jazzcash", "disbursementUrl")}
            placeholder="Optional custom payout disbursement API base URL"
          />
        </div>
      </SettingsCard>

      <SettingsCard icon={Banknote} title="Cash & Wallet" className="lg:col-span-2">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <FieldLabel>Cash Payment Status</FieldLabel>
            <RadioGroup
              name="cashStatus"
              value={values.cash.status}
              onChange={(status) => updateStatus("cash", status)}
              className="mt-2"
            />
          </div>
          <div>
            <FieldLabel>Digital Wallet Payment Status</FieldLabel>
            <RadioGroup
              name="walletStatus"
              value={values.wallet.status}
              onChange={(status) => updateStatus("wallet", status)}
              className="mt-2"
            />
          </div>
        </div>
      </SettingsCard>
      </div>

      <SaveBar onSave={saving ? () => {} : save} label={saving ? "Saving…" : "Save"} />
    </SettingsShell>
  );
}
