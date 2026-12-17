import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { Link } from "react-router-dom";
import { Info, Lock, Plus, ShieldCheck, X } from "lucide-react";
import { showToast } from "../store/toastStore.js";
import { permissionActions, roleModules } from "../config/options.js";

const emptyPermissions = () =>
  roleModules.reduce((acc, module) => {
    acc[module] = permissionActions.reduce((entry, action) => {
      entry[action] = false;
      return entry;
    }, {});
    return acc;
  }, {});

const clonePermissions = (permissions) => {
  const source = permissions && typeof permissions === "object" ? permissions : {};
  return roleModules.reduce((acc, module) => {
    const entry = source[module] && typeof source[module] === "object" ? source[module] : {};
    acc[module] = permissionActions.reduce((actions, action) => {
      actions[action] = Boolean(entry[action]);
      return actions;
    }, {});
    return acc;
  }, {});
};

const countPermissions = (permissions) => {
  const source = permissions && typeof permissions === "object" ? permissions : {};
  return roleModules.reduce(
    (total, module) =>
      total + permissionActions.filter((action) => Boolean(source[module]?.[action])).length,
    0
  );
};

function PermissionCell({ checked, disabled, onChange, label }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      aria-label={label}
      className="size-[19px] cursor-pointer rounded-[3px] accent-brand disabled:cursor-not-allowed disabled:opacity-60"
    />
  );
}

function PermissionsModal({ role, onClose, onSave }) {
  const [draft, setDraft] = useState(() => clonePermissions(role.permissions));

  const locked = Boolean(role.fullAccess ?? role.has_full_access);
  const isProtected = Boolean(role.protected ?? role.is_protected);
  const allChecked = roleModules.every((module) =>
    permissionActions.every((action) => Boolean(draft[module]?.[action]))
  );

  const toggleAll = () => {
    const nextValue = !allChecked;
    setDraft(() =>
      roleModules.reduce((acc, module) => {
        acc[module] = permissionActions.reduce((entry, action) => {
          entry[action] = nextValue;
          return entry;
        }, {});
        return acc;
      }, {})
    );
  };

  const toggle = (module, action) =>
    setDraft((current) => ({
      ...current,
      [module]: { ...current[module], [action]: !current[module][action] },
    }));

  const save = () => {
    onSave(draft);
    showToast(`${role.name} permissions updated`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-[1040px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line bg-input px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-bold text-ink">Permissions — {role.name}</h3>
            {locked ? (
              <span className="flex items-center gap-1.5 rounded-full bg-red-bg px-3 py-1 text-[12px] font-bold text-red-text">
                <ShieldCheck size={14} />
                Full Access
              </span>
            ) : (
              isProtected && (
                <span className="flex items-center gap-1.5 rounded-full bg-blue-bg px-3 py-1 text-[12px] font-bold text-blue-text">
                  <Lock size={13} />
                  Protected
                </span>
              )
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {locked && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-bg bg-red-bg/60 px-4 py-3.5 text-[13.5px] font-medium text-red-text">
              <Info size={18} className="mt-0.5 flex-none" />
              <p>
                Admin has unrestricted access to all modules. Permissions cannot be modified for
                this role.
              </p>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  {["Module", "View", "Create", "Update", "Delete"].map((label, index) => (
                    <th
                      key={label}
                      className={`whitespace-nowrap bg-table-head px-4 py-3.5 font-semibold text-ink ${
                        index === 0 ? "text-left" : "w-[110px] text-center"
                      }`}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr className="bg-brand-soft/60">
                  <td className="border-b border-line px-4 py-3.5">
                    <span className="flex items-center gap-2 font-bold text-brand">
                      <ShieldCheck size={17} />
                      Select All
                    </span>
                  </td>
                  {permissionActions.map((action) => (
                    <td key={action} className="border-b border-line px-4 py-3.5 text-center">
                      <PermissionCell
                        checked={allChecked}
                        disabled={locked}
                        onChange={toggleAll}
                        label={`Select all ${action} permissions`}
                      />
                    </td>
                  ))}
                </tr>

                {roleModules.map((module) => (
                  <tr key={module} className="transition hover:bg-hover">
                    <td className="whitespace-nowrap border-b border-line px-4 py-3 text-ink">
                      {module}
                    </td>
                    {permissionActions.map((action) => (
                      <td
                        key={action}
                        className="border-b border-line px-4 py-3 text-center"
                      >
                        <PermissionCell
                          checked={Boolean(draft[module]?.[action])}
                          disabled={locked}
                          onChange={() => toggle(module, action)}
                          label={`${action} ${module}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-none items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
          {!locked && (
            <button
              type="button"
              onClick={save}
              className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              Save Permissions
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AddRoleModal({ roles, onClose, onAdd }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const value = name.trim();
    if (!value) {
      setError("Role name is required.");
      return;
    }
    if (roles.some((role) => role.name.toLowerCase() === value.toLowerCase())) {
      setError("A role with this name already exists.");
      return;
    }

    onAdd({
      id: `role-${Date.now().toString(36)}`,
      name: value,
      description: "No description added",
      fullAccess: false,
      protected: false,
      permissions: emptyPermissions(),
    });

    showToast("Role added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[520px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Add Role</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Role Name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter role name"
              autoFocus
              className="mt-1.5 h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted"
            />
          </label>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Cancel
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

export default function Roles() {
  const [roles, setRoles, listStatus] = useRemoteList("/admin/roles");
  const [permissionRoleId, setPermissionRoleId] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

  const permissionRole = roles.find((role) => role.id === permissionRoleId);

  const savePermissions = (permissions) =>
    setRoles((current) =>
      current.map((role) =>
        role.id === permissionRoleId ? { ...role, permissions } : role
      )
    );

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="All Roles" icon={ShieldCheck} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Role
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Role Name", "Permissions", "Actions"].map((label) => (
                  <th
                    key={label}
                    className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {roles.map((role) => {
                const isFullAccess = Boolean(role.fullAccess ?? role.has_full_access);
                const isProtected = Boolean(role.protected ?? role.is_protected);
                return (
                <tr key={role.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{role.name}</p>
                      {isFullAccess && (
                        <span className="rounded-full bg-red-bg px-2.5 py-0.5 text-[11px] font-bold text-red-text">
                          Full Access
                        </span>
                      )}
                      {isProtected && !isFullAccess && (
                        <span className="flex items-center gap-1 rounded-full bg-blue-bg px-2.5 py-0.5 text-[11px] font-bold text-blue-text">
                          <Lock size={11} />
                          Protected
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] text-ink-muted">{role.description || "No description added"}</p>
                  </td>

                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink-soft">
                    {isFullAccess
                      ? "All modules"
                      : `${countPermissions(role.permissions)} permissions`}
                  </td>

                  <td className="border-b border-line-soft px-4 py-4">
                    <button
                      type="button"
                      onClick={() => setPermissionRoleId(role.id)}
                      className="flex items-center gap-2 rounded-xl bg-input px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:bg-line hover:text-brand active:scale-95"
                    >
                      <ShieldCheck size={16} />
                      Permissions
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {permissionRole && (
        <PermissionsModal
          role={permissionRole}
          onClose={() => setPermissionRoleId(null)}
          onSave={savePermissions}
        />
      )}

      {addOpen && (
        <AddRoleModal
          roles={roles}
          onClose={() => setAddOpen(false)}
          onAdd={(role) => setRoles((current) => [...current, role])}
        />
      )}
    </div>
  );
}
