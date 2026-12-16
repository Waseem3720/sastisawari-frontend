import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { Link } from "react-router-dom";
import { Check, Info, Layers, Pencil, Plus, X } from "lucide-react";
import PageHero from "../components/PageHero.jsx";

/* Service -> booking history route mapping */
const serviceHistoryPath = {
  "svc-cab": "/booking-history/cab",
  "svc-rental": "/booking-history/rental",
  "svc-parcel": "/booking-history/parcel",
  "svc-city-to-city": "/booking-history/city-to-city",
  "svc-freight": "/booking-history/freight",
};
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

const numberValue = (value) => (value === null || value === undefined ? "" : String(value));

function Toggle({ checked, label, onChange }) {
  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
          checked ? "bg-brand" : "bg-line"
        }`}
      >
        <span
          className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
      <span className="whitespace-nowrap text-[13px] font-semibold text-ink">{label}</span>
    </div>
  );
}

function ZoneField({ label, value, onChange, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <input
        type="number"
        min="0"
        step="any"
        value={numberValue(value)}
        onChange={onChange}
        className={`mt-1.5 ${inputClass}`}
      />
    </label>
  );
}

function ServiceSettingsModal({ service, onClose, onSave }) {
  const [draft, setDraft] = useState(() => ({
    ...JSON.parse(JSON.stringify(service)),
    zones: Array.isArray(service?.zones) ? JSON.parse(JSON.stringify(service.zones)) : [],
  }));
  const [showFareInfo, setShowFareInfo] = useState(false);
  const [error, setError] = useState("");

  const hasHoldCharge = (service?.zones || []).some((zone) => zone.holdCharge !== null);
  const hasNightCharge = (service?.zones || []).some((zone) => zone.nightCharge !== null);

  const setZone = (zoneId, key, value) =>
    setDraft((current) => ({
      ...current,
      zones: current.zones.map((zone) => (zone.id === zoneId ? { ...zone, [key]: value } : zone)),
    }));

  const addZone = () => {
    const last = draft.zones[draft.zones.length - 1];
    setDraft((current) => ({
      ...current,
      zones: [
        ...current.zones,
        {
          id: `zone-${Date.now().toString(36)}`,
          name: "",
          minDistance: last ? last.minDistance : 0,
          minFare: last ? last.minFare : 0,
          extraKmRate: last ? last.extraKmRate : 0,
          holdCharge: hasHoldCharge ? (last ? last.holdCharge : 0) : null,
          nightCharge: hasNightCharge ? (last ? last.nightCharge : 0) : null,
        },
      ],
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (draft.zones.some((zone) => !zone.name.trim())) {
      setError("Please enter a city or area name for every zone.");
      return;
    }

    onSave({
      ...draft,
      title: draft.title.trim(),
      timeout: Number(draft.timeout) || 0,
      zones: draft.zones.map((zone) => ({
        ...zone,
        name: zone.name.trim(),
        minDistance: Number(zone.minDistance) || 0,
        minFare: Number(zone.minFare) || 0,
        extraKmRate: Number(zone.extraKmRate) || 0,
        holdCharge: zone.holdCharge === null ? null : Number(zone.holdCharge) || 0,
        nightCharge: zone.nightCharge === null ? null : Number(zone.nightCharge) || 0,
      })),
    });

    showToast(`${draft.title} settings saved`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[92vh] w-full max-w-[700px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{draft.title} Settings</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {draft.rideTimeout && (
            <label className="block">
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                Ride Request Timeout (in minutes)
                <Info size={14} className="text-ink-muted" />
              </span>
              <input
                type="number"
                min="0"
                value={numberValue(draft.timeout)}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, timeout: event.target.value }))
                }
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          )}

          {draft.freightFields && (
            <div className="mt-6 rounded-xl bg-input p-4">
              <h4 className="text-[15px] font-bold text-ink">Freight Booking Fields</h4>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {draft.freightFields.map((field) => (
                  <li key={field} className="flex items-start gap-2 text-[12.5px] text-ink-soft">
                    <Check size={14} className="mt-0.5 flex-none text-green-text" />
                    {field}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={`flex flex-wrap items-center justify-between gap-3 ${draft.rideTimeout ? "mt-6" : ""}`}>
            <h4 className="text-[16px] font-bold text-ink">Zone Charges</h4>
            <button
              type="button"
              onClick={() => setShowFareInfo((current) => !current)}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-brand transition hover:text-brand-dark"
            >
              <Info size={15} />
              Fare Calculation Info
            </button>
          </div>

          {showFareInfo && (
            <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-ink">
              Total Fare = Minimum Distance Fare + (Extra Km × Rate per Extra Km)
              {hasHoldCharge ? " + Hold Charge" : ""}
              {hasNightCharge ? " + Night Charges Increment" : ""}. Minimum distance fare covers
              the included initial kilometres first.
            </p>
          )}

          <div className="mt-2">
            {draft.zones.map((zone, index) => (
              <div
                key={zone.id}
                className={`${index === 0 ? "pt-3" : "mt-5 border-t border-line pt-5"}`}
              >
                <input
                  type="text"
                  value={zone.name}
                  onChange={(event) => setZone(zone.id, "name", event.target.value)}
                  placeholder="City / Area name"
                  aria-label={`City / Area ${index + 1} name`}
                  className="w-full border-b border-transparent bg-transparent pb-1 text-[17px] font-bold text-brand outline-none transition placeholder:font-semibold placeholder:text-brand/40 focus:border-brand/40"
                />

                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <ZoneField
                    label="Minimum Distance (in Km)"
                    value={zone.minDistance}
                    onChange={(event) => setZone(zone.id, "minDistance", event.target.value)}
                  />
                  <ZoneField
                    label="Minimum Distance Fare"
                    value={zone.minFare}
                    onChange={(event) => setZone(zone.id, "minFare", event.target.value)}
                  />
                  <ZoneField
                    label="Rate per Extra Km"
                    value={zone.extraKmRate}
                    onChange={(event) => setZone(zone.id, "extraKmRate", event.target.value)}
                  />
                </div>

                {(hasHoldCharge || hasNightCharge) && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    {hasHoldCharge && (
                      <ZoneField
                        label="Hold Charge"
                        value={zone.holdCharge}
                        onChange={(event) => setZone(zone.id, "holdCharge", event.target.value)}
                      />
                    )}
                    {hasNightCharge && (
                      <ZoneField
                        label="Increment for Night Charges"
                        value={zone.nightCharge}
                        onChange={(event) => setZone(zone.id, "nightCharge", event.target.value)}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addZone}
            className="mt-6 flex items-center gap-2 rounded-xl border border-dashed border-brand/50 px-4 py-2.5 text-[13px] font-semibold text-brand transition hover:bg-brand-soft active:scale-95"
          >
            <Plus size={16} />
            Add City / Area
          </button>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-none items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Services() {
  const [services, setServices, listStatus] = useRemoteList("/admin/services");
  const [editingId, setEditingId] = useState(null);

  const editingService = services.find((service) => service.id === editingId);

  const toggle = (id, key) =>
    setServices((current) =>
      current.map((service) => {
        const currentKey = service.service_key || service.id;
        return currentKey === id ? { ...service, [key]: !service[key] } : service;
      })
    );

  const saveService = (values) =>
    setServices((current) =>
      current.map((service) => (service.id === editingId ? { ...service, ...values } : service))
    );

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Services" icon={Layers} />

      {services.length === 0 ? (
        <div className="animate-rise flex flex-col items-center gap-2 px-4 py-12 text-center">
          <p className="text-[13.5px] font-semibold text-ink-soft">
            {listStatus.loading
              ? "Loading services…"
              : listStatus.error
                ? "Services could not be loaded."
                : "No services available"}
          </p>
          {listStatus.error && (
            <>
              <p className="max-w-lg text-[12.5px] leading-relaxed text-ink-muted">
                {listStatus.error}
              </p>
              <button
                type="button"
                onClick={listStatus.reload}
                className="mt-1 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
              >
                Retry
              </button>
            </>
          )}
        </div>
      ) : (
      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="space-y-3">
          {services.map((service) => (
            <div
              key={service.id}
              className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-xl bg-input px-5 py-4 transition-colors duration-200"
            >
              <div className="min-w-[200px] flex-1">
                <p className="font-semibold text-ink">{service.title}</p>
                {service.description && (
                  <p className="mt-1 max-w-[600px] text-[12.5px] leading-relaxed text-ink-muted">
                    {service.description}
                  </p>
                )}
                {service.categories && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {service.categories.map((category) => (
                      <span
                        key={category}
                        className="rounded-full bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft ring-1 ring-line"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <Toggle
                checked={service.bidStatus}
                label="Bid Status"
                onChange={() => toggle(service.id, "bidStatus")}
              />

              <Toggle
                checked={service.status}
                label="Status"
                onChange={() => toggle(service.id, "status")}
              />

              {(service.id === "svc-cab" || service.service_key === "svc-cab") && (
                <Link
                  to="/services/cab"
                  className="rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand/15"
                >
                  Cab Config
                </Link>
              )}

              {(service.id === "svc-city-to-city" || service.service_key === "svc-city-to-city") && (
                <Link
                  to="/services/intercity"
                  className="rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand/15"
                >
                  Intercity Config
                </Link>
              )}

              {(service.id === "svc-parcel" || service.service_key === "svc-parcel") && (
                <Link
                  to="/services/parcel"
                  className="rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand/15"
                >
                  Parcel Config
                </Link>
              )}

              {(service.id === "svc-rental" || service.service_key === "svc-rental") && (
                <Link
                  to="/services/rental"
                  className="rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand/15"
                >
                  Rental Config
                </Link>
              )}

              {(service.id === "svc-freight" || service.service_key === "svc-freight") && (
                <Link
                  to="/services/freight"
                  className="rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand/15"
                >
                  Freight Config
                </Link>
              )}

              {serviceHistoryPath[service.id] && (
                <Link
                  to={serviceHistoryPath[service.id]}
                  className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
                >
                  History
                </Link>
              )}

              <button
                type="button"
                onClick={() => setEditingId(service.id)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand-soft active:scale-95"
              >
                <Pencil size={16} />
                Edit
              </button>
            </div>
          ))}
        </div>
      </section>
      )}

      {editingService && (
        <ServiceSettingsModal
          service={editingService}
          onClose={() => setEditingId(null)}
          onSave={saveService}
        />
      )}
    </div>
  );
}
