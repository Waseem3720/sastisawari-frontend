import { useState } from "react";
import Dropdown from "../../components/Dropdown.jsx";
import RichTextEditor from "../../components/RichTextEditor.jsx";
import { SettingsShell, useSettingsStore } from "../../components/SettingsUI.jsx";
import { privacyDocument, termsDocument } from "../../data/legalDocuments.js";

const USER_TYPES = ["Customer", "Driver"];

/**
 * Privacy Policy aur Terms & Condition dono ke liye shared page —
 * har user type (Customer / Driver) ka content alag save hota hai.
 */
export default function LegalDocumentSettings({ title, storageKey, kind }) {
  const build = kind === "terms" ? termsDocument : privacyDocument;

  const defaults = USER_TYPES.reduce(
    (accumulator, type) => ({ ...accumulator, [type]: build(type) }),
    {}
  );

  const { values, setValues, save } = useSettingsStore(storageKey, defaults);
  const [userType, setUserType] = useState("Customer");
  const [saved, setSaved] = useState(false);

  const onSave = () => {
    save(`${title} saved`);
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1180px]"
      title={title}
      action={
        <div className="flex items-center gap-3">
          <Dropdown
            value={userType}
            options={USER_TYPES}
            onChange={setUserType}
            variant="outline"
            className="w-[170px]"
          />
          <button
            type="button"
            onClick={onSave}
            className="h-12 rounded-xl bg-brand px-7 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      }
    >
      <RichTextEditor
        value={values[userType] ?? ""}
        onChange={(html) => setValues((current) => ({ ...current, [userType]: html }))}
      />
    </SettingsShell>
  );
}
