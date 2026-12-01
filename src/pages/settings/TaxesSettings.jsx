import { useState } from "react";
import { confirmDelete } from "../../store/confirmStore.js";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  Dialog,
  FieldLabel,
  SettingInput,
  SettingsShell,
  Switch,
} from "../../components/SettingsUI.jsx";
import countries from "../../data/countries.js";
import { showToast } from "../../store/toastStore.js";
import { useRemoteRows } from "../../hooks/useRemoteRows.js";



const taxTypes = ["Fix", "Percentage"];
const countryNames = countries.map((country) => country.name);

const REMOTE_KEY = "sasti-sawari-taxes";

const emptyDraft = {
  id: null,
  title: "",
  amount: "",
  type: "Percentage",
  country: "Pakistan",
  status: false,
};

export default function TaxesSettings() {
  const { rows, setRows, save } = useRemoteRows(REMOTE_KEY);
  const [draft, setDraft] = useState(null);

  const persist = (next) => {
    setRows(next);
    save(next);
  };

  const toggleStatus = (id) =>
    persist(rows.map((row) => (row.id === id ? { ...row, status: !row.status } : row)));

  const remove = (id) => {
    persist(rows.filter((row) => row.id !== id));
    showToast("Tax deleted");
  };

  const setDraftField = (key) => (value) =>
    setDraft((current) => ({
      ...current,
      [key]: value && value.target ? value.target.value : value,
    }));

  const submit = () => {
    if (!draft.title.trim() || !String(draft.amount).trim()) {
      showToast("All required fields (*) must be filled.", "error");
      return;
    }

    const item = {
      ...draft,
      title: draft.title.trim(),
      amount: String(draft.amount).trim(),
      id: draft.id || `tax-${Date.now()}`,
    };

    persist(draft.id ? rows.map((row) => (row.id === draft.id ? item : row)) : [...rows, item]);
    showToast(draft.id ? "Tax updated" : "Tax added");
    setDraft(null);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1100px]"
      title="Tax"
      action={
        <button
          type="button"
          onClick={() => setDraft({ ...emptyDraft })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
        >
          <Plus size={16} />
          Add Tax
        </button>
      }
    >
      <div className="overflow-x-auto rounded-2xl ring-1 ring-line/70">
        <table className="w-full min-w-[780px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {["Name", "Tax Amount", "Country", "Type", "Status", "Actions"].map((label) => (
                <th
                  key={label}
                  className="whitespace-nowrap border-b border-line bg-table-head px-5 py-4 text-left font-semibold text-ink"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-hover">
                <td className="border-b border-line-soft px-5 py-4 font-medium text-ink">
                  {row.title}
                </td>
                <td className="border-b border-line-soft px-5 py-4 text-ink">
                  Rs {Number(row.amount || 0).toFixed(2)}
                </td>
                <td className="border-b border-line-soft px-5 py-4 text-ink">{row.country}</td>
                <td className="border-b border-line-soft px-5 py-4 text-ink">{row.type}</td>
                <td className="border-b border-line-soft px-5 py-4">
                  <Switch
                    size="sm"
                    checked={row.status}
                    onChange={() => toggleStatus(row.id)}
                    label={`Toggle status for ${row.title}`}
                  />
                </td>
                <td className="border-b border-line-soft px-5 py-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...row })}
                      aria-label={`Edit ${row.title}`}
                      className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-brand-soft hover:text-brand"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDelete(() => remove(row.id), "Delete this tax rule?")}
                      aria-label={`Delete ${row.title}`}
                      className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-brand-soft hover:text-brand"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-14 text-center text-sm text-ink-muted">
                  No Data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title="Tax"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
            >
              Close
            </button>
            <button
              type="button"
              onClick={submit}
              className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              Save
            </button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <div>
              <FieldLabel>
                Title <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                value={draft.title}
                onChange={setDraftField("title")}
                placeholder="GST"
                ariaLabel="Title"
              />
            </div>

            <div>
              <FieldLabel>
                Amount <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                type="number"
                min="0"
                step="0.01"
                value={draft.amount}
                onChange={setDraftField("amount")}
                placeholder="18"
                ariaLabel="Amount"
              />
            </div>

            <div>
              <FieldLabel>
                Tax Type <span className="text-brand">*</span>
              </FieldLabel>
              <Dropdown
                value={draft.type}
                options={taxTypes}
                onChange={setDraftField("type")}
                variant="filled"
                className="mt-2"
              />
            </div>

            <div>
              <FieldLabel>
                Country <span className="text-brand">*</span>
              </FieldLabel>
              <Dropdown
                value={draft.country}
                options={countryNames}
                onChange={setDraftField("country")}
                variant="filled"
                searchable
                searchPlaceholder="Search country"
                className="mt-2"
                panelClassName="w-full"
              />
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Status</FieldLabel>
              <div className="mt-2">
                <Switch
                  checked={draft.status}
                  onChange={setDraftField("status")}
                  label="Status"
                />
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </SettingsShell>
  );
}
