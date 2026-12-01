import { useState } from "react";
import { confirmDelete } from "../../store/confirmStore.js";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  FieldLabel,
  RadioGroup,
  SettingInput,
  SettingsShell,
  Switch,
} from "../../components/SettingsUI.jsx";
import { showToast } from "../../store/toastStore.js";
import { useRemoteRows } from "../../hooks/useRemoteRows.js";



const REMOTE_KEY = "sasti-sawari-currency";

const emptyDraft = {
  id: null,
  name: "",
  symbol: "",
  side: "Left",
  decimal: "2",
  code: "",
  status: true,
};

export default function CurrencySettings() {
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
    showToast("Currency deleted");
  };

  const setDraftField = (key) => (value) =>
    setDraft((current) => ({
      ...current,
      [key]: value && value.target ? value.target.value : value,
    }));

  const submit = () => {
    if (!draft.name.trim() || !draft.symbol.trim() || !draft.code.trim()) {
      showToast("All required fields (*) must be filled.", "error");
      return;
    }

    const item = {
      ...draft,
      name: draft.name.trim(),
      symbol: draft.symbol.trim(),
      code: draft.code.trim().toUpperCase(),
      id: draft.id || `cur-${Date.now()}`,
    };

    persist(draft.id ? rows.map((row) => (row.id === draft.id ? item : row)) : [...rows, item]);
    showToast(draft.id ? "Currency updated" : "Currency added");
    setDraft(null);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1100px]"
      title="Currency"
      action={
        <button
          type="button"
          onClick={() => setDraft({ ...emptyDraft })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
        >
          <Plus size={16} />
          Add Currency
        </button>
      }
    >
      <div className="overflow-x-auto rounded-2xl ring-1 ring-line/70">
        <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {["Name", "Symbol", "Symbol Side", "Status", "Actions"].map((label) => (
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
                  {row.name}
                </td>
                <td className="border-b border-line-soft px-5 py-4 text-ink">{row.symbol}</td>
                <td className="border-b border-line-soft px-5 py-4 text-ink">{row.side}</td>
                <td className="border-b border-line-soft px-5 py-4">
                  <Switch
                    size="sm"
                    checked={row.status}
                    onChange={() => toggleStatus(row.id)}
                    label={`Toggle status for ${row.name}`}
                  />
                </td>
                <td className="border-b border-line-soft px-5 py-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...row })}
                      aria-label={`Edit ${row.name}`}
                      className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-brand-soft hover:text-brand"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDelete(() => remove(row.id), "Delete this currency?")}
                      aria-label={`Delete ${row.name}`}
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
                <td colSpan={5} className="px-5 py-14 text-center text-sm text-ink-muted">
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
        title="Currency"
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
              {draft?.id ? "Edit" : "Save"}
            </button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <div>
              <FieldLabel>
                Currency Name <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                value={draft.name}
                onChange={setDraftField("name")}
                placeholder="Pakistani Rupee"
                ariaLabel="Currency Name"
              />
            </div>

            <div>
              <FieldLabel>
                Decimal Point <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                type="number"
                min="0"
                value={draft.decimal}
                onChange={setDraftField("decimal")}
                placeholder="2"
                ariaLabel="Decimal Point"
              />
            </div>

            <div>
              <FieldLabel>
                Currency Symbol <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                value={draft.symbol}
                onChange={setDraftField("symbol")}
                placeholder="Rs"
                ariaLabel="Currency Symbol"
              />
            </div>

            <div>
              <FieldLabel>
                Code <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                value={draft.code}
                onChange={setDraftField("code")}
                placeholder="PKR"
                ariaLabel="Code"
              />
            </div>

            <div>
              <FieldLabel>Status</FieldLabel>
              <div className="mt-2">
                <Switch
                  checked={draft.status}
                  onChange={setDraftField("status")}
                  label="Status"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Symbol At</FieldLabel>
              <RadioGroup
                name="currencySide"
                value={draft.side}
                onChange={setDraftField("side")}
                options={["Left", "Right"]}
                className="mt-3"
              />
            </div>
          </div>
        )}
      </Dialog>
    </SettingsShell>
  );
}
