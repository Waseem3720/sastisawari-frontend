import { useEffect, useState } from "react";
import { Car, Clock, FileCheck, MapPin, Timer, UserCheck } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  FieldLabel,
  RadioGroup,
  SaveBar,
  SettingInput,
  SettingsCard,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { saveSettings } from "../../api/settings.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-driver-ride-settings";

const defaults = {
  documentVerification: "",
  autoApprove: "",
  distanceType: "",
  locationUpdate: 0,
  radius: 0,
  minAcceptAmount: 0,
  minBidBelowZone: 0,
  cancellationSeconds: 0,
};

const distanceTypes = ["Km", "Miles"];

export default function DriverRideSetting() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const [rideTiming, setRideTiming] = useState({
    offerTimeoutSeconds: "",
    searchTimerSeconds: "",
  });

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/settings/ride")
      .then((data) => {
        if (!alive || !data) return;
        setRideTiming({
          offerTimeoutSeconds: data.offer_timeout_seconds || "",
          searchTimerSeconds: data.search_timer_seconds || "",
        });
        setValues((current) => ({
          ...current,
          ...(data.driver_search_radius_km != null && { radius: Number(data.driver_search_radius_km) }),
          ...(data.min_accept_amount != null && { minAcceptAmount: Number(data.min_accept_amount) }),
          ...(data.min_bid_below_zone_percent != null && {
            minBidBelowZone: Number(data.min_bid_below_zone_percent),
          }),
          ...(typeof data.require_document_verification === "boolean" && {
            documentVerification: data.require_document_verification ? "Yes" : "No",
          }),
          ...(typeof data.auto_approve_drivers === "boolean" && {
            autoApprove: data.auto_approve_drivers ? "Yes" : "No",
          }),
        }));
      })
      .catch((error) => alive && showToast(error.message, "error"));
    return () => {
      alive = false;
    };
  }, [setValues]);

  const handleSave = async () => {
    try {
      const tasks = [saveSettings(STORAGE_KEY, values)];
      const hasTimers =
        String(rideTiming.offerTimeoutSeconds).trim() !== "" ||
        String(rideTiming.searchTimerSeconds).trim() !== "";
      if (hasTimers) {
        tasks.push(
          api.put("/admin/settings/ride", {
            offer_timeout_seconds: Number(rideTiming.offerTimeoutSeconds),
            search_timer_seconds: Number(rideTiming.searchTimerSeconds),
            driver_search_radius_km: Number(values.radius || 0),
            min_accept_amount: Number(values.minAcceptAmount || 0),
            min_bid_below_zone_percent: Number(values.minBidBelowZone || 0),
            require_document_verification: values.documentVerification !== "No",
            auto_approve_drivers: values.autoApprove === "Yes",
          })
        );
      }
      await Promise.all(tasks);
      showToast("Driver & ride settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <SettingsShell
      plain
      title="Driver & Ride Setting"
      description="Driver verification, limits and ride timers."
    >
      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <SettingsCard icon={FileCheck} title="Document Verification">
          <div>
            <p className="text-[13.5px] font-semibold text-ink">
              Do you Want to Enable Document Verification?
            </p>
            <RadioGroup
              name="documentVerification"
              value={values.documentVerification}
              onChange={update("documentVerification")}
              className="mt-3"
              options={["Yes", "No"]}
            />
          </div>
        </SettingsCard>

        <SettingsCard icon={UserCheck} title="Driver Approved">
          <div>
            <p className="text-[13.5px] font-semibold text-ink">
              Do you want to enable Driver Auto Approver?
            </p>
            <RadioGroup
              name="autoApprove"
              value={values.autoApprove}
              onChange={update("autoApprove")}
              className="mt-3"
              options={["Yes", "No"]}
            />
          </div>
        </SettingsCard>

        <SettingsCard icon={Car} title="Driver Settings">
          <div>
            <FieldLabel info="Distance unit used across the driver app and bookings.">
              Global Distance Type
            </FieldLabel>
            <Dropdown
              value={values.distanceType}
              options={distanceTypes}
              onChange={update("distanceType")}
              variant="input"
              className="mt-2"
            />
          </div>

          <div>
            <FieldLabel info="How often the driver location is sent to the server (in km).">
              Driver Location Update
            </FieldLabel>
            <SettingInput
              icon={MapPin}
              type="number"
              min="0"
              value={values.locationUpdate}
              onChange={update("locationUpdate")}
              ariaLabel="Driver Location Update"
            />
          </div>

          <div>
            <FieldLabel info="Radius in which drivers receive ride requests.">Radius</FieldLabel>
            <SettingInput
              icon={MapPin}
              type="number"
              min="0"
              value={values.radius}
              onChange={update("radius")}
              ariaLabel="Radius"
            />
          </div>

          <div>
            <FieldLabel info="Minimum ride amount a driver is allowed to accept.">
              Minimum amount to accept ride
            </FieldLabel>
            <SettingInput
              prefix="Rs"
              type="number"
              min="0"
              value={values.minAcceptAmount}
              onChange={update("minAcceptAmount")}
              ariaLabel="Minimum amount to accept ride"
            />
          </div>

          <div>
            <FieldLabel info="Lowest bid a driver can place compared to the zone price.">
              Minimum Bid Below Zone %
            </FieldLabel>
            <SettingInput
              type="number"
              min="0"
              value={values.minBidBelowZone}
              onChange={update("minBidBelowZone")}
              ariaLabel="Minimum Bid Below Zone %"
            />
          </div>
        </SettingsCard>

        <SettingsCard icon={Timer} title="Ride & Offer Timing">
          <div>
            <FieldLabel>Cancellation Seconds</FieldLabel>
            <SettingInput
              icon={Clock}
              type="number"
              min="0"
              value={values.cancellationSeconds}
              onChange={update("cancellationSeconds")}
              ariaLabel="Seconds"
            />
          </div>

          <div>
            <FieldLabel info="Seconds before a driver's counter-offer expires.">
              Offer Timeout (Seconds)
            </FieldLabel>
            <SettingInput
              icon={Clock}
              type="number"
              min="1"
              value={rideTiming.offerTimeoutSeconds}
              onChange={(event) =>
                setRideTiming((current) => ({ ...current, offerTimeoutSeconds: event.target.value }))
              }
              placeholder="30"
              ariaLabel="Offer Timeout (Seconds)"
            />
          </div>

          <div>
            <FieldLabel info="Seconds a ride search remains active while finding nearby drivers.">
              Search Timer (Seconds)
            </FieldLabel>
            <SettingInput
              icon={Clock}
              type="number"
              min="1"
              value={rideTiming.searchTimerSeconds}
              onChange={(event) =>
                setRideTiming((current) => ({ ...current, searchTimerSeconds: event.target.value }))
              }
              placeholder="120"
              ariaLabel="Search Timer (Seconds)"
            />
          </div>
        </SettingsCard>
      </div>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
