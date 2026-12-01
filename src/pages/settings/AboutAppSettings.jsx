import { useState } from "react";
import RichTextEditor from "../../components/RichTextEditor.jsx";
import { SaveBar, SettingsShell, useSettingsStore } from "../../components/SettingsUI.jsx";

const STORAGE_KEY = "sasti-sawari-about-app";

const defaults = {
  content: "",
};

export default function AboutAppSettings() {
  const { values, setValues, save } = useSettingsStore(STORAGE_KEY, defaults);
  const [saved, setSaved] = useState(false);

  const onSave = () => {
    save("About app saved");
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <SettingsShell maxWidth="max-w-[1180px]" title="About App">
      <RichTextEditor
        value={values.content}
        onChange={(html) => setValues((current) => ({ ...current, content: html }))}
      />

      <SaveBar onSave={onSave} label={saved ? "Saved" : "Save"} />
    </SettingsShell>
  );
}
