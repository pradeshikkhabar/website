import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  PenSquare,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/apiClient';
import { useAppSelector } from '../../store/hooks';
import type { AdminUserRecord, AdminUserRole } from '../../types/cms';
import { extractErrorMessage } from '../../utils/errorUtils';
import { formatEnglishShortDate, formatNepaliShortDate } from '../../utils/nepaliDate';
import { useDocumentSeo } from '../../utils/seo';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { DataTable } from '../../components/admin/DataTable';
import { FormDialog } from '../../components/admin/FormDialog';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';
import { ActionDropdown } from '../../components/common/ActionDropdown';
import { SearchSelect } from '../../components/common/SearchSelect';

interface UserFormState {
  displayName: string;
  username: string;
  email: string;
  role: AdminUserRole;
  roleLabel: string;
  password: string;
}

const EMPTY_FORM: UserFormState = {
  displayName: '',
  username: '',
  email: '',
  role: 'editor',
  roleLabel: 'Editor',
  password: '',
};

export function AdminUsersPage() {
  const { session } = useAuth();
  const profile = useAppSelector((state) => state.cms.profile);
  const isAdmin = session?.user.role === 'admin';

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<'all' | AdminUserRole>('all');
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUserRecord | null>(null);

  useDocumentSeo({
    title: 'User Management | Admin – Pradeshik Khabar',
    description: 'Manage administrator and editor accounts for the CMS.',
    noIndex: true,
  });

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.listUsers();
      setUsers(res.items);
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to load users.'),
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const counts = useMemo(() => {
    let adminCount = 0;
    let editorCount = 0;
    for (const u of users) {
      if (u.role === 'admin') adminCount += 1;
      else editorCount += 1;
    }
    return { all: users.length, admin: adminCount, editor: editorCount };
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const openCreate = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setShowPassword(false);
    setDialogOpen(true);
  };

  const openEdit = (user: AdminUserRecord) => {
    setEditingUser(user);
    setForm({
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      role: user.role,
      roleLabel: user.roleLabel,
      password: '',
    });
    setShowPassword(false);
    setDialogOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.displayName.trim() || !form.username.trim() || !form.email.trim()) {
      setNotice({
        type: 'error',
        message: 'Display name, username, and email are required.',
      });
      return;
    }
    if (!editingUser && form.password.length < 8) {
      setNotice({
        type: 'error',
        message: 'Password must be at least 8 characters for new users.',
      });
      return;
    }
    if (editingUser && form.password && form.password.length < 8) {
      setNotice({
        type: 'error',
        message: 'New password must be at least 8 characters.',
      });
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const { user } = await adminApi.updateUser(editingUser.id, {
          displayName: form.displayName.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          role: form.role,
          roleLabel: form.roleLabel.trim() || (form.role === 'admin' ? 'Administrator' : 'Editor'),
          ...(form.password ? { password: form.password } : {}),
        });
        setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
        setNotice({ type: 'success', message: `User "${user.displayName}" updated.` });
      } else {
        const { user } = await adminApi.createUser({
          displayName: form.displayName.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          roleLabel: form.roleLabel.trim() || (form.role === 'admin' ? 'Administrator' : 'Editor'),
        });
        setUsers((prev) => [user, ...prev]);
        setNotice({ type: 'success', message: `User "${user.displayName}" created.` });
      }
      setDialogOpen(false);
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to save user.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setNotice({
        type: 'info',
        message: `User "${deleteTarget.displayName}" removed.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to delete user.'),
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="border border-[#E5E5E5] bg-white p-8 text-center">
        <Shield className="mx-auto h-10 w-10 text-[#F4750E]" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-[#061B38]">
          Administrator Access Required
        </h1>
        <p className="mt-1.5 text-sm text-[#555555]">
          Only users with the Administrator role can manage CMS user accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#061B38]">
            Admin User Management
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Manage administrator and editor accounts with access to the CMS console.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add User</span>
        </button>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] pb-3">
        {(
          [
            { key: 'all', label: 'All Users' },
            { key: 'admin', label: 'Administrators' },
            { key: 'editor', label: 'Editors' },
          ] as const
        ).map((tab) => {
          const active = roleFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRoleFilter(tab.key)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[#061B38] bg-[#061B38] text-white'
                  : 'border-[#E5E5E5] bg-white text-[#555555] hover:border-[#061B38] hover:text-[#061B38]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F5F6F7] text-[#061B38]'
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      <DataTable
        data={filteredUsers}
        getRowId={(user) => user.id}
        title="CMS Access Accounts"
        subtitle={loading ? 'Loading users...' : `${filteredUsers.length} accounts`}
        compact={profile.appearance.compactTables}
        searchPlaceholder="Search by name, username, email, or role..."
        searchAccessor={(user) =>
          `${user.displayName} ${user.username} ${user.email} ${user.role} ${user.roleLabel}`
        }
        emptyTitle="No users found"
        emptyDescription="Add an administrator or editor account to grant CMS access."
        columns={[
          {
            id: 'user',
            header: 'User',
            sortValue: (u) => u.displayName,
            cell: (u) => {
              const isSelf = String(session?.user.id) === u.id;
              return (
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#061B38] text-xs font-bold text-white">
                    {u.displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#061B38] truncate flex items-center gap-1.5">
                      <span>{u.displayName}</span>
                      {isSelf && (
                        <span className="bg-[#FFF7ED] border border-[#F4750E]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#D45F00]">
                          You
                        </span>
                      )}
                    </p>
                    <p className="font-[family-name:var(--font-english)] text-xs text-[#666666] truncate">
                      @{u.username} · {u.email}
                    </p>
                  </div>
                </div>
              );
            },
          },
          {
            id: 'role',
            header: 'Access Role',
            sortValue: (u) => u.role,
            cellClassName: 'whitespace-nowrap',
            cell: (u) => (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 border px-2 py-0.5 font-[family-name:var(--font-english)] text-[11px] font-semibold ${
                    u.role === 'admin'
                      ? 'border-[#F4750E]/40 bg-[#FFF7ED] text-[#D45F00]'
                      : 'border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8]'
                  }`}
                >
                  {u.role === 'admin' ? (
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <UserCog className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{u.role === 'admin' ? 'Admin' : 'Editor'}</span>
                </span>
                <span className="text-xs text-[#666666]">{u.roleLabel}</span>
              </div>
            ),
          },
          {
            id: 'created',
            header: 'Created',
            sortValue: (u) => new Date(u.createdAt).getTime(),
            cellClassName: 'whitespace-nowrap text-xs text-[#555555] tabular-nums',
            cell: (u) => formatDate(u.createdAt),
          },
        ]}
        renderActions={(u) => {
          const isSelf = String(session?.user.id) === u.id;
          return (
            <ActionDropdown
              ariaLabel={`Actions for ${u.displayName}`}
              minWidth={176}
              items={[
                {
                  id: 'edit',
                  label: 'Edit User',
                  icon: PenSquare,
                  color: 'default',
                  onClick: () => openEdit(u),
                },
                {
                  id: 'delete',
                  label: 'Delete User',
                  icon: Trash2,
                  color: 'danger',
                  dividerBefore: true,
                  hidden: isSelf,
                  onClick: () => setDeleteTarget(u),
                },
              ]}
            />
          );
        }}
      />

      <FormDialog
        open={dialogOpen}
        title={editingUser ? 'Edit User Account' : 'Add Admin / Editor User'}
        subtitle="Configure login credentials and role permissions for the CMS."
        onClose={() => setDialogOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="min-h-[38px] border border-[#CCCCCC] bg-white px-4 text-xs font-semibold text-[#061B38]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="admin-user-form"
              disabled={saving}
              className="min-h-[38px] bg-[#F4750E] px-5 text-xs font-semibold text-white hover:bg-[#D45F00] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        }
      >
        <form id="admin-user-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Display Name <span className="text-[#F4750E]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                placeholder="e.g. News Desk Editor"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Username <span className="text-[#F4750E]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="e.g. editor_birgunj"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#061B38]">
              Email Address <span className="text-[#F4750E]">*</span>
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="user@pradeshikkhabar.com"
              className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#061B38] focus:border-[#F4750E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Access Role <span className="text-[#F4750E]">*</span>
              </label>
              <SearchSelect
                ariaLabel="Access Role"
                value={form.role}
                onChange={(val) => {
                  const nextRole = val as AdminUserRole;
                  setForm((f) => ({
                    ...f,
                    role: nextRole,
                    roleLabel:
                      f.roleLabel === 'Administrator' || f.roleLabel === 'Editor' || !f.roleLabel
                        ? nextRole === 'admin'
                          ? 'Administrator'
                          : 'Editor'
                        : f.roleLabel,
                  }));
                }}
                searchable={false}
                options={[
                  { value: 'admin', label: 'Administrator (Full Access)' },
                  { value: 'editor', label: 'Editor (Content & Media)' },
                ]}
                size="md"
                className="mt-1 w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Role Label
              </label>
              <input
                type="text"
                value={form.roleLabel}
                onChange={(e) => setForm((f) => ({ ...f, roleLabel: e.target.value }))}
                placeholder="e.g. Managing Editor"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#061B38]">
              {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}{' '}
              {!editingUser && <span className="text-[#F4750E]">*</span>}
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingUser}
                minLength={editingUser ? undefined : 8}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder={editingUser ? '•••••••• (optional)' : 'Minimum 8 characters'}
                className="h-10 w-full border border-[#CCCCCC] pl-3 pr-10 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#777777] hover:text-[#061B38]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        description={`Are you sure you want to permanently remove "${deleteTarget?.displayName ?? ''}" (@${deleteTarget?.username ?? ''}) from CMS access?`}
        confirmLabel="Delete User"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
