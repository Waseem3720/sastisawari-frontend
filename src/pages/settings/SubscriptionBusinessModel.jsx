import { useEffect } from "react";
import { CircleCheck } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  FieldLabel,
  RadioGroup,
  SaveBar,
  Section,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { saveSettings } from "../../api/settings.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-subscription-business";

const defaults = {
  chargeType: "Fix",
  charge: 0,
  chargeStatus: "Inactive",
  otpStatus: "Inactive",
};

const chargeTypes = ["Fix", "Percentage"];

export default function SubscriptionBusinessModel() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const isPercentage = values.chargeType === "Percentage";

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/financial")
      .then((data) => {
        const fin = data && data.settings;
        if (!alive || !fin) return;
        setValues((current) => ({
          ...current,
          ...(fin.cancellation_charge_type && {
            chargeType: fin.cancellation_charge_type === "percentage" ? "Percentage" : "Fix",
          }),
          ...(fin.cancellation_charge_value != null && { charge: Number(fin.cancellation_charge_value) }),
          ...(typeof fin.cancellation_charge_status === "boolean" && {
            chargeStatus: fin.cancellation_charge_status ? "Active" : "Inactive",
          }),
        }));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [setValues]);

  const handleSave = async () => {
    try {
      await Promise.all([
        saveSettings(STORAGE_KEY, values),
        api.put("/admin/settings/financial", {
          business_model: "subscription_only",
          cancellation_charge_type: values.chargeType === "Percentage" ? "percentage" : "fix",
          cancellation_charge_value: Number(values.charge),
          cancellation_charge_status: values.chargeStatus === "Active",
        }),
      ]);
      showToast("Subscription settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <SettingsShell title="Subscription Business Model">
      <div className="rounded-2xl bg-input p-4 sm:p-5">
        <p className="text-[15px] font-bold text-ink">Subscription-only business model</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
          Per-ride admin commission is disabled. Drivers earn through subscription plans only —
          configure plans under Subscription Plans.
        </p>
      </div>

      <Section title="Ride Cancellation Charge">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <div>
            <FieldLabel>Cancellation Charge Type</FieldLabel>
            <Dropdown
              value={values.chargeType}
              options={chargeTypes}
              onChange={update("chargeType")}
              variant="filled"
              className="mt-2"
            />
          </div>
          <div>
            <FieldLabel>Cancellation Charge</FieldLabel>
            <SettingInput
              prefix={isPercentage ? "%" : "Rs"}
              type="number"
              min="0"
              value={values.charge}
              onChange={update("charge")}
              ariaLabel="Cancellation Charge"
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="chargeStatus"
              value={values.chargeStatus}
              onChange={update("chargeStatus")}
              className="mt-2.5"
            />
          </div>
        </div>
      </Section>

      <Section title="Booking Detail">
        <div>
          <FieldLabel>OTP</FieldLabel>
          <div className="mt-2">
            <FieldLabel>Status</FieldLabel>
            <RadioGroup
              name="otpStatus"
              value={values.otpStatus}
              onChange={update("otpStatus")}
              className="mt-2.5"
            />
          </div>
        </div>
      </Section>

      <Section title="Subscription Plan">
        <p className="max-w-3xl text-[13px] leading-relaxed text-ink-soft">
          Drivers must purchase a subscription plan to accept rides. Manage plans under
          Subscription Plans.
        </p>

        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-brand/25 bg-brand-soft/70 px-4 py-3">
          <CircleCheck size={19} className="flex-none text-brand" />
          <p className="text-[14px] font-semibold text-brand">Subscription Plan is always enabled</p>
        </div>
      </Section>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
