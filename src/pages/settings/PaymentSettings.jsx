import { useEffect, useState } from "react";
import {
  FieldLabel,
  RadioGroup,
  SaveBar,
  Section,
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
    accountNumber: "",
    status: "Inactive",
    sandbox: "Inactive",
  },
  jazzcash: {
    name: "JazzCash",
    merchantId: "",
    password: "",
    integritySalt: "",
    status: "Inactive",
    sandbox: "Inactive",
  },
  cash: { name: "Cash", status: "Active" },
  wallet: { name: "Wallet", status: "Active" },
};

const PATHS = { easypaisa: "easypaisa", jazzcash: "jazzcash", cash: "cash", wallet: "wallet" };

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
      values.easypaisa.accountNumber = row.account_number || "";
      values.easypaisa.sandbox = toStatus(row.is_sandbox);
    } else if (gateway === "jazzcash") {
      values.jazzcash.merchantId = row.store_id || "";
      values.jazzcash.integritySalt = row.integrity_salt || "";
      values.jazzcash.sandbox = toStatus(row.is_sandbox);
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
      await api.put("/admin/settings/gateways/easypaisa", {
        store_id: values.easypaisa.storeId,
        username: values.easypaisa.username,
        password: values.easypaisa.password,
        account_number: values.easypaisa.accountNumber,
        is_active: toBool(values.easypaisa.status),
        is_sandbox: toBool(values.easypaisa.sandbox),
      });
      await api.put("/admin/settings/gateways/jazzcash", {
        merchant_id: values.jazzcash.merchantId,
        password: values.jazzcash.password,
        integrity_salt: values.jazzcash.integritySalt,
        is_active: toBool(values.jazzcash.status),
        is_sandbox: toBool(values.jazzcash.sandbox),
      });
      await api.put("/admin/settings/gateways/cash", { is_active: toBool(values.cash.status) });
      await api.put("/admin/settings/gateways/wallet", { is_active: toBool(values.wallet.status) });
      setValues((current) => ({
        ...current,
        easypaisa: { ...current.easypaisa, password: "" },
        jazzcash: { ...current.jazzcash, password: "" },
      }));
      showToast("Payment settings saved");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsShell
      title="Payment"
      description="Only EasyPaisa, JazzCash (Mobile Wallet OTP), Cash and Wallet are supported. Credentials are used by the payment service to create payment requests."
    >
      <Section first title="Easypaisa">
        <div className="space-y-4">
          <Field label="Name" value={values.easypaisa.name} onChange={update("easypaisa", "name")} />
          <Field
            label="Store ID"
            value={values.easypaisa.storeId}
            onChange={update("easypaisa", "storeId")}
          />
          <Field
            label="Username"
            value={values.easypaisa.username}
            onChange={update("easypaisa", "username")}
          />
          <Field
            label="Password"
            type="password"
            value={values.easypaisa.password}
            onChange={update("easypaisa", "password")}
            placeholder="Leave blank to keep current password"
          />
          <Field
            label="Account Number"
            value={values.easypaisa.accountNumber}
            onChange={update("easypaisa", "accountNumber")}
          />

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
              onChange={update("easypaisa", "sandbox")}
              className="mt-2"
            />
          </div>
        </div>
      </Section>

      <Section title="Jazzcash">
        <div className="space-y-4">
          <Field label="Name" value={values.jazzcash.name} onChange={update("jazzcash", "name")} />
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
            placeholder="Leave blank to keep current password"
          />
          <Field
            label="Integrity Salt"
            value={values.jazzcash.integritySalt}
            onChange={update("jazzcash", "integritySalt")}
            placeholder="HMAC Integrity Salt"
          />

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
              onChange={update("jazzcash", "sandbox")}
              className="mt-2"
            />
          </div>
        </div>
      </Section>

      <Section title="Cash">
        <div className="space-y-4">
          <Field label="Name" value={values.cash.name} onChange={update("cash", "name")} />
          <div>
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="cashStatus"
              value={values.cash.status}
              onChange={(status) => updateStatus("cash", status)}
              className="mt-2"
            />
          </div>
        </div>
      </Section>

      <Section title="Wallet">
        <div className="space-y-4">
          <Field label="Name" value={values.wallet.name} onChange={update("wallet", "name")} />
          <div>
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="walletStatus"
              value={values.wallet.status}
              onChange={(status) => updateStatus("wallet", status)}
              className="mt-2"
            />
          </div>
        </div>
      </Section>

      <SaveBar onSave={saving ? () => {} : save} label={saving ? "Saving…" : "Save"} />
    </SettingsShell>
  );
}
