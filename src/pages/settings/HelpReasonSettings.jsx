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
import { showToast } from "../../store/toastStore.js";
import { useRemoteRows } from "../../hooks/useRemoteRows.js";



const REMOTE_KEY = "sasti-sawari-help-reasons";

const emptyDraft = { id: null, title: "", description: "", type: "Customer", allowImage: true };

export default function HelpReasonSettings() {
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
    if (!draft.title.trim() || !draft.description.trim()) {
      showToast("All required fields (*) must be filled.", "error");
      return;
    }

    const item = {
      id: draft.id || `help-${Date.now()}`,
      title: draft.title.trim(),
      description: draft.description.trim(),
      type: draft.type,
      allowImage: draft.allowImage,
    };

    persist(draft.id ? rows.map((row) => (row.id === draft.id ? item : row)) : [...rows, item]);
    showToast(draft.id ? "Reason updated" : "Reason added");
    setDraft(null);
  };

  return (
    <SettingsShell
      maxWidth="max-w-[1180px]"
      title="Help & Support Reason"
      action={
        <button
          type="button"
          onClick={() => setDraft({ ...emptyDraft })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
        >
          <Plus size={16} />
          Add Reason
        </button>
      }
    >
      <div className="overflow-x-auto rounded-2xl ring-1 ring-line/70">
        <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="w-16 border-b border-line bg-table-head px-4 py-4 text-left font-semibold text-ink">
                Id
              </th>
              <th className="w-[210px] border-b border-line bg-table-head px-4 py-4 text-left font-semibold text-ink">
                Title
              </th>
              <th className="border-b border-line bg-table-head px-4 py-4 text-left font-semibold text-ink">
                Description
              </th>
              <th className="w-[120px] border-b border-line bg-table-head px-4 py-4 text-left font-semibold text-ink">
                Type
              </th>
              <th className="w-[150px] border-b border-line bg-table-head px-4 py-4 text-center font-semibold text-ink">
                Allow Image Upload
              </th>
              <th className="w-[120px] border-b border-line bg-table-head px-4 py-4 text-center font-semibold text-ink">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="transition-colors hover:bg-hover">
                <td className="border-b border-line-soft px-4 py-4 align-top text-ink">
                  {index + 1}
                </td>
                <td className="border-b border-line-soft px-4 py-4 align-top font-medium text-ink">
                  {row.title}
                </td>
                <td className="border-b border-line-soft px-4 py-4 align-top text-ink">
                  <p className="line-clamp-3 max-w-[430px] leading-relaxed" data-no-translate>{row.description}</p>
                </td>
                <td className="border-b border-line-soft px-4 py-4 align-top text-ink">
                  {row.type}
                </td>
                <td className="border-b border-line-soft px-4 py-4 align-top">
                  <div className="flex justify-center pt-0.5">
                    <Switch
                      size="sm"
                      checked={row.allowImage}
                      label={`${row.title} allow image upload`}
                      onChange={(next) =>
                        persist(
                          rows.map((item) =>
                            item.id === row.id ? { ...item, allowImage: next } : item
                          )
                        )
                      }
                    />
                  </div>
                </td>
                <td className="border-b border-line-soft px-4 py-4 align-top">
                  <div className="flex items-center justify-center gap-3 pt-0.5">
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
                      onClick={() => confirmDelete(() => remove(row.id), "Delete this help reason?")}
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
        title="Help & Support Reason"
        widthClass="max-w-[680px]"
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
          <div className="space-y-4">
            <div>
              <FieldLabel>
                Title <span className="text-brand">*</span>
              </FieldLabel>
              <SettingInput
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Rider Misbehaviour"
                ariaLabel="Title"
              />
            </div>

            <div>
              <FieldLabel>
                Description <span className="text-brand">*</span>
              </FieldLabel>
              <textarea
                value={draft.description}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
                aria-label="Description"
                rows={4}
                className="mt-2 w-full resize-none rounded-xl border border-line bg-input px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition-all duration-200 focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div className="grid items-start gap-5 sm:grid-cols-2">
              <div>
                <FieldLabel>User Type</FieldLabel>
                <Dropdown
                  value={draft.type}
                  options={["Customer", "Driver"]}
                  onChange={(value) => setDraft((current) => ({ ...current, type: value }))}
                  variant="filled"
                  className="mt-2"
                />
              </div>

              <div>
                <FieldLabel>Allow Image Upload</FieldLabel>
                <div className="mt-2 flex h-12 items-center">
                  <Switch
                    checked={draft.allowImage}
                    label="Allow Image Upload"
                    onChange={(next) =>
                      setDraft((current) => ({ ...current, allowImage: next }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </SettingsShell>
  );
}
