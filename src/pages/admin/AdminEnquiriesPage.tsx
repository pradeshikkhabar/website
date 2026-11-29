import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MessageSquare,
  PenSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../services/apiClient';
import { useAppSelector } from '../../store/hooks';
import type { EnquiryRecord, EnquiryStatus } from '../../types/cms';
import { extractErrorMessage } from '../../utils/errorUtils';
import { formatEnglishShortDate, formatNepaliShortDate } from '../../utils/nepaliDate';
import { useDocumentSeo } from '../../utils/seo';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { DataTable } from '../../components/admin/DataTable';
import { FormDialog } from '../../components/admin/FormDialog';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';
import { ActionDropdown } from '../../components/common/ActionDropdown';
import { SearchSelect } from '../../components/common/SearchSelect';

const DEPARTMENT_LABELS: Record<string, string> = {
  editorial: 'Editorial Desk',
  'news-tip': 'News Tips & Press',
  advertising: 'Advertising',
  technical: 'Technical Support',
  general: 'General Inquiry',
};

const STATUS_META: Record<
  EnquiryStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'New',
    badgeClass: 'bg-[#FFF7ED] text-[#D45F00] border-[#F4750E]/40',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]',
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]',
  },
  archived: {
    label: 'Archived',
    badgeClass: 'bg-[#F5F6F7] text-[#555555] border-[#CCCCCC]',
  },
};

interface EnquiryFormState {
  name: string;
  email: string;
  department: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  adminNotes: string;
}

const EMPTY_FORM: EnquiryFormState = {
  name: '',
  email: '',
  department: 'general',
  subject: '',
  message: '',
  status: 'new',
  adminNotes: '',
};

export function AdminEnquiriesPage() {
  const profile = useAppSelector((state) => state.cms.profile);

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState<EnquiryRecord | null>(null);
  const [form, setForm] = useState<EnquiryFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [viewTarget, setViewTarget] = useState<EnquiryRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnquiryRecord | null>(null);

  useDocumentSeo({
    title: 'Enquiries | Admin – Pradeshik Khabar',
    description: 'Manage contact form enquiries and reader messages.',
    noIndex: true,
  });

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listEnquiries();
      setEnquiries(res.items);
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to load enquiries.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      all: enquiries.length,
      new: 0,
      in_progress: 0,
      resolved: 0,
      archived: 0,
    };
    for (const item of enquiries) {
      map[item.status] = (map[item.status] ?? 0) + 1;
    }
    return map;
  }, [enquiries]);

  const filteredEnquiries = useMemo(() => {
    if (statusFilter === 'all') return enquiries;
    return enquiries.filter((item) => item.status === statusFilter);
  }, [enquiries, statusFilter]);

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const openCreate = () => {
    setEditingEnquiry(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (enquiry: EnquiryRecord) => {
    setEditingEnquiry(enquiry);
    setForm({
      name: enquiry.name,
      email: enquiry.email,
      department: enquiry.department,
      subject: enquiry.subject,
      message: enquiry.message,
      status: enquiry.status,
      adminNotes: enquiry.adminNotes,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setNotice({
        type: 'error',
        message: 'Name, email, subject, and message are required.',
      });
      return;
    }

    setSaving(true);
    try {
      if (editingEnquiry) {
        const { enquiry } = await adminApi.updateEnquiry(editingEnquiry.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department,
          subject: form.subject.trim(),
          message: form.message.trim(),
          status: form.status,
          adminNotes: form.adminNotes.trim(),
        });
        setEnquiries((prev) =>
          prev.map((item) => (item.id === enquiry.id ? enquiry : item)),
        );
        setNotice({ type: 'success', message: 'Enquiry updated.' });
      } else {
        const { enquiry } = await adminApi.createEnquiry({
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department,
          subject: form.subject.trim(),
          message: form.message.trim(),
          status: form.status,
          adminNotes: form.adminNotes.trim(),
        });
        setEnquiries((prev) => [enquiry, ...prev]);
        setNotice({ type: 'success', message: 'Enquiry created.' });
      }
      setDialogOpen(false);
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to save enquiry.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (enquiry: EnquiryRecord, status: EnquiryStatus) => {
    try {
      const { enquiry: updated } = await adminApi.updateEnquiryStatus(enquiry.id, status);
      setEnquiries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      if (viewTarget?.id === updated.id) {
        setViewTarget(updated);
      }
      setNotice({
        type: 'success',
        message: `Enquiry marked as ${STATUS_META[status].label}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to update status.'),
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteEnquiry(deleteTarget.id);
      setEnquiries((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (viewTarget?.id === deleteTarget.id) {
        setViewTarget(null);
      }
      setNotice({
        type: 'info',
        message: `Enquiry from "${deleteTarget.name}" deleted.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Failed to delete enquiry.'),
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#061B38]">
            Enquiries &amp; Contact Messages
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Review, respond to, and manage submissions from the website Contact Us form.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Enquiry</span>
        </button>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] pb-3">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'new', label: 'New' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'resolved', label: 'Resolved' },
            { key: 'archived', label: 'Archived' },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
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
                {counts[tab.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      <DataTable
        data={filteredEnquiries}
        getRowId={(item) => item.id}
        title="Contact Enquiries"
        subtitle={loading ? 'Loading enquiries...' : `${filteredEnquiries.length} enquiries`}
        compact={profile.appearance.compactTables}
        searchPlaceholder="Search by sender, email, subject, or message..."
        searchAccessor={(item) =>
          [
            item.name,
            item.email,
            item.subject,
            item.message,
            DEPARTMENT_LABELS[item.department] ?? item.department,
          ].join(' ')
        }
        emptyTitle="No enquiries found"
        emptyDescription="Submissions from the website Contact Us page will appear here."
        columns={[
          {
            id: 'sender',
            header: 'Sender',
            sortValue: (item) => item.name,
            cell: (item) => (
              <div className="min-w-0">
                <p className="font-semibold text-[#061B38] truncate max-w-[180px]">
                  {item.name}
                </p>
                <a
                  href={`mailto:${item.email}`}
                  className="font-[family-name:var(--font-english)] text-xs text-[#F4750E] hover:underline truncate block max-w-[200px]"
                >
                  {item.email}
                </a>
              </div>
            ),
          },
          {
            id: 'subject',
            header: 'Subject & Message',
            sortValue: (item) => item.subject,
            cell: (item) => (
              <div className="min-w-0 max-w-[320px]">
                <button
                  type="button"
                  onClick={() => setViewTarget(item)}
                  className="text-left font-semibold text-[#061B38] hover:text-[#F4750E] line-clamp-1 cursor-pointer"
                >
                  {item.subject}
                </button>
                <p className="mt-0.5 text-xs text-[#666666] line-clamp-1">
                  {item.message}
                </p>
              </div>
            ),
          },
          {
            id: 'department',
            header: 'Department',
            sortValue: (item) => item.department,
            cellClassName: 'whitespace-nowrap text-xs font-medium text-[#555555]',
            cell: (item) => DEPARTMENT_LABELS[item.department] ?? item.department,
          },
          {
            id: 'status',
            header: 'Status',
            sortValue: (item) => item.status,
            cellClassName: 'whitespace-nowrap',
            cell: (item) => {
              const meta = STATUS_META[item.status] ?? STATUS_META.new;
              return (
                <span
                  className={`inline-flex items-center border px-2 py-0.5 font-[family-name:var(--font-english)] text-[11px] font-semibold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              );
            },
          },
          {
            id: 'date',
            header: 'Received',
            sortValue: (item) => new Date(item.createdAt).getTime(),
            cellClassName: 'whitespace-nowrap text-xs text-[#555555] tabular-nums',
            cell: (item) => formatDate(item.createdAt),
          },
        ]}
        renderActions={(item) => (
          <ActionDropdown
            ariaLabel={`Actions for ${item.subject}`}
            minWidth={196}
            items={[
              {
                id: 'view',
                label: 'View Details',
                icon: Eye,
                color: 'info',
                onClick: () => setViewTarget(item),
              },
              {
                id: 'edit',
                label: 'Edit Enquiry',
                icon: PenSquare,
                color: 'default',
                onClick: () => openEdit(item),
              },
              {
                id: 'in_progress',
                label: 'Mark In Progress',
                icon: Clock,
                color: 'warning',
                dividerBefore: true,
                hidden: item.status === 'in_progress',
                onClick: () => void handleStatusChange(item, 'in_progress'),
              },
              {
                id: 'resolved',
                label: 'Mark Resolved',
                icon: CheckCircle2,
                color: 'success',
                hidden: item.status === 'resolved',
                onClick: () => void handleStatusChange(item, 'resolved'),
              },
              {
                id: 'archived',
                label: 'Archive',
                icon: Archive,
                color: 'default',
                hidden: item.status === 'archived',
                onClick: () => void handleStatusChange(item, 'archived'),
              },
              {
                id: 'delete',
                label: 'Delete Enquiry',
                icon: Trash2,
                color: 'danger',
                dividerBefore: true,
                onClick: () => setDeleteTarget(item),
              },
            ]}
          />
        )}
      />

      {/* View Enquiry Modal */}
      {viewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Enquiry details"
        >
          <div className="w-full max-w-2xl border border-[#E5E5E5] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#F4750E]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#061B38]">
                  Enquiry Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="text-xs font-semibold text-[#555555] hover:text-[#061B38]"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-[#E5E5E5] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#777777]">Sender</p>
                  <p className="font-bold text-[#061B38]">{viewTarget.name}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#777777]">Email</p>
                  <a
                    href={`mailto:${viewTarget.email}?subject=${encodeURIComponent(`Re: ${viewTarget.subject}`)}`}
                    className="inline-flex items-center gap-1.5 font-[family-name:var(--font-english)] font-semibold text-[#F4750E] hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{viewTarget.email}</span>
                  </a>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#777777]">Department</p>
                  <p className="text-[#061B38]">
                    {DEPARTMENT_LABELS[viewTarget.department] ?? viewTarget.department}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#777777]">Status</p>
                  <span
                    className={`mt-0.5 inline-flex border px-2 py-0.5 text-xs font-semibold ${
                      (STATUS_META[viewTarget.status] ?? STATUS_META.new).badgeClass
                    }`}
                  >
                    {(STATUS_META[viewTarget.status] ?? STATUS_META.new).label}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#777777]">Subject</p>
                <p className="mt-1 font-bold text-[#061B38]">{viewTarget.subject}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#777777]">Message</p>
                <div className="mt-1.5 whitespace-pre-wrap border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 text-[#252525] leading-relaxed">
                  {viewTarget.message}
                </div>
              </div>

              {viewTarget.adminNotes && (
                <div>
                  <p className="text-xs font-semibold text-[#777777]">Admin Notes</p>
                  <p className="mt-1 border border-[#E5E5E5] bg-[#FFFBEB] p-3 text-xs text-[#061B38]">
                    {viewTarget.adminNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] bg-[#F5F6F7] px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewTarget;
                    setViewTarget(null);
                    openEdit(target);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#061B38] bg-white px-3 text-xs font-semibold text-[#061B38] hover:bg-[#061B38] hover:text-white transition-colors"
                >
                  <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit / Add Note</span>
                </button>
                <a
                  href={`mailto:${viewTarget.email}?subject=${encodeURIComponent(`Re: ${viewTarget.subject}`)}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#F4750E] px-3 text-xs font-semibold text-white hover:bg-[#D45F00] transition-colors"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reply via Email</span>
                </a>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="min-h-[36px] border border-[#CCCCCC] bg-white px-4 text-xs font-semibold text-[#061B38]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Enquiry Dialog */}
      <FormDialog
        open={dialogOpen}
        title={editingEnquiry ? 'Edit Enquiry' : 'Add Enquiry'}
        subtitle="Update enquiry details, status, or internal editorial notes."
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
              form="enquiry-form"
              disabled={saving}
              className="min-h-[38px] bg-[#F4750E] px-5 text-xs font-semibold text-white hover:bg-[#D45F00] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingEnquiry ? 'Save Changes' : 'Create Enquiry'}
            </button>
          </div>
        }
      >
        <form id="enquiry-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Sender Name <span className="text-[#F4750E]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Sender Email <span className="text-[#F4750E]">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Department
              </label>
              <SearchSelect
                ariaLabel="Department"
                value={form.department}
                onChange={(val) => setForm((f) => ({ ...f, department: val }))}
                searchable={false}
                options={Object.entries(DEPARTMENT_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
                size="md"
                className="mt-1 w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#061B38]">
                Status
              </label>
              <SearchSelect
                ariaLabel="Status"
                value={form.status}
                onChange={(val) =>
                  setForm((f) => ({ ...f, status: val as EnquiryStatus }))
                }
                searchable={false}
                options={[
                  { value: 'new', label: 'New' },
                  { value: 'in_progress', label: 'In Progress' },
                  { value: 'resolved', label: 'Resolved' },
                  { value: 'archived', label: 'Archived' },
                ]}
                size="md"
                className="mt-1 w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#061B38]">
              Subject <span className="text-[#F4750E]">*</span>
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#061B38]">
              Message <span className="text-[#F4750E]">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              className="mt-1 w-full border border-[#CCCCCC] p-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#061B38]">
              Internal Admin Notes
            </label>
            <textarea
              rows={2}
              value={form.adminNotes}
              onChange={(e) => setForm((f) => ({ ...f, adminNotes: e.target.value }))}
              placeholder="Optional notes for the editorial team..."
              className="mt-1 w-full border border-[#CCCCCC] p-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
            />
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        description={`Are you sure you want to permanently delete the enquiry from "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Delete"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
