import { useState } from "react";
import { confirmDelete } from "../../store/confirmStore.js";
import { Plus, Star, Trash2 } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";

const STORAGE_KEY = "sasti-sawari-landing-settings";

const iconOptions = ["car", "map-pin", "clock", "package", "bike", "van"];

const defaults = {
  brandName: "",
  tagline: "",
  primaryColor: "#000000",
  seoTitle: "",
  seoDescription: "",
  logo: "",
  favicon: "",
  heroBadge: "",
  heroTitle: "",
  heroSubtitle: "",
  heroCta: "",
  heroImage: "",
  stats: { customers: "", drivers: "", cities: "", rides: "" },
  servicesTitle: "",
  servicesSubtitle: "",
  services: [],
  howTitle: "",
  howSubtitle: "",
  steps: [],
  testimonialsTitle: "",
  testimonials: [],
  downloadTitle: "",
  downloadSubtitle: "",
  playCustomer: "",
  appStoreCustomer: "",
  playDriver: "",
  appStoreDriver: "",
  phoneMockup: "",
  footerAbout: "",
  footerEmail: "",
  footerPhone: "",
  facebook: "",
  instagram: "",
  twitter: "",
  linkedin: "",
};

function Chip({ children }) {
  return (
    <span className="inline-flex rounded-lg bg-brand-soft px-3.5 py-1.5 text-[14px] font-bold text-brand">
      {children}
    </span>
  );
}

function TextArea({ value, onChange, ariaLabel }) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      aria-label={ariaLabel}
      rows={2}
      className="mt-2 w-full resize-none rounded-xl border border-line bg-input px-3.5 py-3 text-sm text-ink outline-none transition-all duration-200 focus:border-brand focus:ring-2 focus:ring-brand/15"
    />
  );
}

function ImageField({ label, src, onChange, onRemove }) {
  const [busy, setBusy] = useState(false);

  const pick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const reader = new FileReader();
    reader.onload = () => {
      onChange(String(reader.result));
      setBusy(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="mt-2 grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-xl bg-input p-2 ring-1 ring-line">
        {src ? (
          <img src={src} alt={label} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-[12.5px] text-ink-muted">{busy ? "Loading…" : "No image"}</span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-95">
          Change
          <input type="file" accept="image/*" className="sr-only" onChange={pick} />
        </label>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand transition hover:bg-brand hover:text-white"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

export default function LandingPageSettings() {
  const { values, setValues, save } = useSettingsStore(STORAGE_KEY, defaults);
  const [saved, setSaved] = useState(false);

  const update = (key) => (event) =>
    setValues((current) => ({
      ...current,
      [key]: event && event.target ? event.target.value : event,
    }));

  const updateStat = (key) => (event) =>
    setValues((current) => ({
      ...current,
      stats: { ...current.stats, [key]: event.target.value },
    }));

  const updateService = (id, key) => (event) =>
    setValues((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.id === id
          ? { ...service, [key]: event && event.target ? event.target.value : event }
          : service
      ),
    }));

  const addService = () =>
    setValues((current) => ({
      ...current,
      services: [
        ...current.services,
        {
          id: `svc-${Date.now()}`,
          title: "",
          description: "",
          icon: "car",
          color: "#C70E10",
        },
      ],
    }));

  const removeService = (id) =>
    setValues((current) => ({
      ...current,
      services: current.services.filter((service) => service.id !== id),
    }));

  const updateStep = (id, key) => (event) =>
    setValues((current) => ({
      ...current,
      steps: current.steps.map((step) =>
        step.id === id ? { ...step, [key]: event.target.value } : step
      ),
    }));

  const removeStep = (id) =>
    setValues((current) => ({
      ...current,
      steps: current.steps.filter((step) => step.id !== id),
    }));

  const addStep = () =>
    setValues((current) => ({
      ...current,
      steps: [...current.steps, { id: `step-${Date.now()}`, title: "", description: "" }],
    }));

  const updateTestimonial = (id, key) => (event) =>
    setValues((current) => ({
      ...current,
      testimonials: current.testimonials.map((item) =>
        item.id === id ? { ...item, [key]: event.target.value } : item
      ),
    }));

  const addTestimonial = () =>
    setValues((current) => ({
      ...current,
      testimonials: [
        ...current.testimonials,
        { id: `review-${Date.now()}`, name: "", role: "", rating: "5", text: "" },
      ],
    }));

  const removeTestimonial = (id) =>
    setValues((current) => ({
      ...current,
      testimonials: current.testimonials.filter((item) => item.id !== id),
    }));

  const onSave = () => {
    save("Landing page saved");
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1080px]"
      title="Landing Page"
      description="Manage every section of your public website."
    >
      {/* Branding & SEO */}
      <div>
        <Chip>Branding &amp; SEO</Chip>

        <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-[1fr_240px]">
          <div className="space-y-5">
            <div>
              <FieldLabel>Brand Name</FieldLabel>
              <SettingInput value={values.brandName} onChange={update("brandName")} ariaLabel="Brand Name" />
            </div>
            <div>
              <FieldLabel>Tagline</FieldLabel>
              <SettingInput value={values.tagline} onChange={update("tagline")} ariaLabel="Tagline" />
            </div>
            <div>
              <FieldLabel>Primary Color (HEX)</FieldLabel>
              <SettingInput
                value={values.primaryColor}
                onChange={update("primaryColor")}
                ariaLabel="Primary Color (HEX)"
              />
            </div>
            <div>
              <FieldLabel>SEO Title</FieldLabel>
              <SettingInput value={values.seoTitle} onChange={update("seoTitle")} ariaLabel="SEO Title" />
            </div>
            <div>
              <FieldLabel>SEO Description</FieldLabel>
              <TextArea
                value={values.seoDescription}
                onChange={update("seoDescription")}
                ariaLabel="SEO Description"
              />
            </div>
          </div>

          <div className="space-y-6">
            <ImageField
              label="Logo"
              src={values.logo}
              onChange={update("logo")}
              onRemove={() => update("logo")("")}
            />
            <ImageField
              label="Favicon"
              src={values.favicon}
              onChange={update("favicon")}
              onRemove={() => update("favicon")("")}
            />
          </div>
        </div>
      </div>

      {/* Hero */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Hero Section</Chip>

        <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-[1fr_240px]">
          <div className="space-y-5">
            <div>
              <FieldLabel>Badge Text</FieldLabel>
              <SettingInput
                value={values.heroBadge}
                onChange={update("heroBadge")}
                ariaLabel="Badge Text"
              />
            </div>
            <div>
              <FieldLabel>Title (use &lt;br&gt; for line break)</FieldLabel>
              <SettingInput
                value={values.heroTitle}
                onChange={update("heroTitle")}
                ariaLabel="Hero Title"
              />
            </div>
            <div>
              <FieldLabel>Subtitle</FieldLabel>
              <TextArea
                value={values.heroSubtitle}
                onChange={update("heroSubtitle")}
                ariaLabel="Subtitle"
              />
            </div>
            <div>
              <FieldLabel>CTA Button Text</FieldLabel>
              <SettingInput
                value={values.heroCta}
                onChange={update("heroCta")}
                ariaLabel="CTA Button Text"
              />
            </div>
          </div>

          <ImageField
            label="Hero Image"
            src={values.heroImage}
            onChange={update("heroImage")}
            onRemove={() => update("heroImage")("")}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Stats</Chip>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["customers", "Customers"],
            ["drivers", "Drivers"],
            ["cities", "Cities"],
            ["rides", "Rides"],
          ].map(([key, label]) => (
            <div key={key}>
              <FieldLabel>{label}</FieldLabel>
              <SettingInput
                value={values.stats[key]}
                onChange={updateStat(key)}
                ariaLabel={label}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Services */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Services (Ride Types)</Chip>

        <div className="mt-5 space-y-5">
          <div>
            <FieldLabel>Section Title</FieldLabel>
            <SettingInput
              value={values.servicesTitle}
              onChange={update("servicesTitle")}
              ariaLabel="Section Title"
            />
          </div>
          <div>
            <FieldLabel>Section Subtitle</FieldLabel>
            <TextArea
              value={values.servicesSubtitle}
              onChange={update("servicesSubtitle")}
              ariaLabel="Section Subtitle"
            />
          </div>

          <div className="space-y-4">
            {values.services.map((service, index) => (
              <div
                key={service.id}
                className="relative rounded-xl bg-input/60 p-4 ring-1 ring-line/70 transition-colors hover:ring-brand/25"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-9 flex-none place-items-center rounded-lg bg-brand-soft text-[13px] font-bold text-brand">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <FieldLabel>Title</FieldLabel>
                      <SettingInput
                        value={service.title}
                        onChange={updateService(service.id, "title")}
                        className="mt-1.5 bg-surface"
                        ariaLabel={`Service ${index + 1} title`}
                      />
                    </div>
                    <div>
                      <FieldLabel>Description</FieldLabel>
                      <SettingInput
                        value={service.description}
                        onChange={updateService(service.id, "description")}
                        className="mt-1.5 bg-surface"
                        ariaLabel={`Service ${index + 1} description`}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                      <div>
                        <Dropdown
                          value={service.icon}
                          options={iconOptions}
                          onChange={updateService(service.id, "icon")}
                          variant="filled"
                          className="mt-1.5"
                        />
                      </div>
                      <div>
                        <FieldLabel>HEX Color</FieldLabel>
                        <SettingInput
                          value={service.color}
                          onChange={updateService(service.id, "color")}
                          className="mt-1.5 bg-surface"
                          ariaLabel={`Service ${index + 1} color`}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => confirmDelete(() => removeService(service.id), "Delete this service?")}
                    aria-label={`Delete service ${index + 1}`}
                    className="grid size-9 flex-none place-items-center rounded-lg bg-brand-soft text-brand transition hover:bg-brand hover:text-white"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addService}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/45 text-[14px] font-semibold text-brand transition-all duration-200 hover:bg-brand-soft/50 active:scale-[0.995]"
          >
            <Plus size={18} />
            Add Service
          </button>
        </div>
      </div>

      {/* How it works */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>How It Works</Chip>

        <div className="mt-5 space-y-5">
          <div>
            <FieldLabel>Section Title</FieldLabel>
            <SettingInput
              value={values.howTitle}
              onChange={update("howTitle")}
              ariaLabel="Section Title"
            />
          </div>
          <div>
            <FieldLabel>Section Subtitle</FieldLabel>
            <TextArea
              value={values.howSubtitle}
              onChange={update("howSubtitle")}
              ariaLabel="Section Subtitle"
            />
          </div>

          <div className="space-y-4">
            {values.steps.map((step, index) => (
              <div
                key={step.id}
                className="flex items-start gap-3 rounded-xl bg-input/60 p-4 ring-1 ring-line/70 transition-colors hover:ring-brand/25"
              >
                <span className="grid size-9 flex-none place-items-center rounded-lg bg-brand-soft text-[13px] font-bold text-brand">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <FieldLabel>Title</FieldLabel>
                    <SettingInput
                      value={step.title}
                      onChange={updateStep(step.id, "title")}
                      className="mt-1.5 bg-surface"
                      ariaLabel={`Step ${index + 1} title`}
                    />
                  </div>
                  <div>
                    <FieldLabel>Description</FieldLabel>
                    <SettingInput
                      value={step.description}
                      onChange={updateStep(step.id, "description")}
                      className="mt-1.5 bg-surface"
                      ariaLabel={`Step ${index + 1} description`}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => confirmDelete(() => removeStep(step.id), "Delete this step?")}
                  aria-label={`Delete step ${index + 1}`}
                  className="grid size-9 flex-none place-items-center rounded-lg bg-brand-soft text-brand transition hover:bg-brand hover:text-white"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addStep}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/45 text-[14px] font-semibold text-brand transition-all duration-200 hover:bg-brand-soft/50 active:scale-[0.995]"
          >
            <Plus size={18} />
            Add Step
          </button>
        </div>
      </div>

      {/* Testimonials */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Testimonials</Chip>

        <div className="mt-5 space-y-5">
          <div>
            <FieldLabel>Section Title</FieldLabel>
            <SettingInput
              value={values.testimonialsTitle}
              onChange={update("testimonialsTitle")}
              ariaLabel="Section Title"
            />
          </div>

          <div className="space-y-4">
            {values.testimonials.map((item, index) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl bg-input/60 p-4 ring-1 ring-line/70 transition-colors hover:ring-brand/25"
              >
                <span className="grid size-9 flex-none place-items-center rounded-lg bg-amber-bg text-amber-text">
                  <Star size={16} className="fill-current" />
                </span>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_110px]">
                    <div>
                      <FieldLabel>Name</FieldLabel>
                      <SettingInput
                        value={item.name}
                        onChange={updateTestimonial(item.id, "name")}
                        className="mt-1.5 bg-surface"
                        ariaLabel={`Testimonial ${index + 1} name`}
                      />
                    </div>
                    <div>
                      <FieldLabel>Role</FieldLabel>
                      <SettingInput
                        value={item.role}
                        onChange={updateTestimonial(item.id, "role")}
                        className="mt-1.5 bg-surface"
                        ariaLabel={`Testimonial ${index + 1} role`}
                      />
                    </div>
                    <div>
                      <FieldLabel>
                        <Star size={12} className="fill-current" />
                      </FieldLabel>
                      <SettingInput
                        type="number"
                        min="1"
                        max="5"
                        value={item.rating}
                        onChange={updateTestimonial(item.id, "rating")}
                        className="mt-1.5 bg-surface"
                        ariaLabel={`Testimonial ${index + 1} rating`}
                      />
                    </div>
                  </div>

                  <div>
                    <FieldLabel>Testimonial text</FieldLabel>
                    <TextArea
                      value={item.text}
                      onChange={updateTestimonial(item.id, "text")}
                      ariaLabel={`Testimonial ${index + 1} text`}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => confirmDelete(() => removeTestimonial(item.id), "Delete this testimonial?")}
                  aria-label={`Delete testimonial ${index + 1}`}
                  className="grid size-9 flex-none place-items-center rounded-lg bg-brand-soft text-brand transition hover:bg-brand hover:text-white"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addTestimonial}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/45 text-[14px] font-semibold text-brand transition-all duration-200 hover:bg-brand-soft/50 active:scale-[0.995]"
          >
            <Plus size={18} />
            Add Testimonial
          </button>
        </div>
      </div>

      {/* Download */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Download Section</Chip>

        <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-[1fr_240px]">
          <div className="space-y-5">
            <div>
              <FieldLabel>Title</FieldLabel>
              <SettingInput
                value={values.downloadTitle}
                onChange={update("downloadTitle")}
                ariaLabel="Download Title"
              />
            </div>
            <div>
              <FieldLabel>Subtitle</FieldLabel>
              <TextArea
                value={values.downloadSubtitle}
                onChange={update("downloadSubtitle")}
                ariaLabel="Download Subtitle"
              />
            </div>
            <div>
              <FieldLabel>Customer App - Google Play</FieldLabel>
              <SettingInput
                value={values.playCustomer}
                onChange={update("playCustomer")}
                placeholder="https://play.google.com/..."
                ariaLabel="Customer App - Google Play"
              />
            </div>
            <div>
              <FieldLabel>Customer App - App Store</FieldLabel>
              <SettingInput
                value={values.appStoreCustomer}
                onChange={update("appStoreCustomer")}
                placeholder="https://apps.apple.com/..."
                ariaLabel="Customer App - App Store"
              />
            </div>
            <div>
              <FieldLabel>Driver App - Google Play</FieldLabel>
              <SettingInput
                value={values.playDriver}
                onChange={update("playDriver")}
                placeholder="https://play.google.com/..."
                ariaLabel="Driver App - Google Play"
              />
            </div>
            <div>
              <FieldLabel>Driver App - App Store</FieldLabel>
              <SettingInput
                value={values.appStoreDriver}
                onChange={update("appStoreDriver")}
                placeholder="https://apps.apple.com/..."
                ariaLabel="Driver App - App Store"
              />
            </div>
          </div>

          <ImageField
            label="Phone Mockup"
            src={values.phoneMockup}
            onChange={update("phoneMockup")}
            onRemove={() => update("phoneMockup")("")}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-9 border-t border-line-soft pt-8">
        <Chip>Footer</Chip>

        <div className="mt-5 space-y-5">
          <div>
            <FieldLabel>About Text</FieldLabel>
            <TextArea value={values.footerAbout} onChange={update("footerAbout")} ariaLabel="About Text" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>Contact Email</FieldLabel>
              <SettingInput
                type="email"
                value={values.footerEmail}
                onChange={update("footerEmail")}
                ariaLabel="Contact Email"
              />
            </div>
            <div>
              <FieldLabel>Contact Phone</FieldLabel>
              <SettingInput
                value={values.footerPhone}
                onChange={update("footerPhone")}
                ariaLabel="Contact Phone"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <FieldLabel>Facebook URL</FieldLabel>
              <SettingInput value={values.facebook} onChange={update("facebook")} ariaLabel="Facebook URL" />
            </div>
            <div>
              <FieldLabel>Instagram URL</FieldLabel>
              <SettingInput value={values.instagram} onChange={update("instagram")} ariaLabel="Instagram URL" />
            </div>
            <div>
              <FieldLabel>Twitter / X URL</FieldLabel>
              <SettingInput value={values.twitter} onChange={update("twitter")} ariaLabel="Twitter / X URL" />
            </div>
            <div>
              <FieldLabel>LinkedIn URL</FieldLabel>
              <SettingInput value={values.linkedin} onChange={update("linkedin")} ariaLabel="LinkedIn URL" />
            </div>
          </div>
        </div>
      </div>

      <SaveBar onSave={onSave} label={saved ? "Saved" : "Save"} />
    </SettingsShell>
  );
}
