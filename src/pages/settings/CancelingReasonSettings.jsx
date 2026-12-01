import { useState } from "react";
import { confirmDelete } from "../../store/confirmStore.js";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  FieldLabel,
  SettingInput,
  SettingsShell,
} from "../../components/SettingsUI.jsx";
import { showToast } from "../../store/toastStore.js";
import { useRemoteRows } from "../../hooks/useRemoteRows.js";



const REMOTE_KEY = "sasti-sawari-canceling-reasons";

export default function CancelingReasonSettings() {
  const { rows, setRows, save } = useRemoteRows(REMOTE_KEY);
  const [draft, setDraft] = useState(null);

  const persist = (next) => {
    setRows(next);
    save(next);
  };

  const remove = (id) => {
    persist(rows.filter((row) => row.id !== id));
    showToast("Reason deleted");
  };

  const submit = () => {
    if (!draft.reason.trim()) {
      showToast("All required fields (*) must be filled.", "error");
      return;
    }

    const item = { id: draft.id || `reason-${Date.now()}`, reason: draft.reason.trim() };

    persist(draft.id ? rows.map((row) => (row.id === draft.id ? item : row)) : [...rows, item]);
    showToast(draft.id ? "Reason updated" : "Reason added");
    setDraft(null);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1080px]"
      title="Canceling Reason"
      action={
        <button
          type="button"
          onClick={() => setDraft({ id: null, reason: "" })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
        >
          <Plus size={16} />
          Add Reason
        </button>
      }
    >
      <div className="overflow-x-auto rounded-2xl ring-1 ring-line/70">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {["Reason", "Actions"].map((label) => (
                <th
                  key={label}
                  className={`whitespace-nowrap border-b border-line bg-table-head px-5 py-4 font-semibold text-ink ${
                    label === "Reason" ? "w-full text-left" : "text-center"
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-hover">
                <td className="border-b border-line-soft px-5 py-4 text-ink">{row.reason}</td>
                <td className="border-b border-line-soft px-5 py-4">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...row })}
                      aria-label={`Edit ${row.reason}`}
                      className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-brand-soft hover:text-brand"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDelete(() => remove(row.id), "Delete this canceling reason?")}
                      aria-label={`Delete ${row.reason}`}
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
                <td colSpan={2} className="px-5 py-14 text-center text-sm text-ink-muted">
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
        title="Canceling Reason"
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
          <div>
            <FieldLabel>
              Reason <span className="text-brand">*</span>
            </FieldLabel>
            <SettingInput
              value={draft.reason}
              onChange={(event) =>
                setDraft((current) => ({ ...current, reason: event.target.value }))
              }
              placeholder="Vehicle type or condition not suitable."
              ariaLabel="Reason"
            />
          </div>
        )}
      </Dialog>
    </SettingsShell>
  );
}
