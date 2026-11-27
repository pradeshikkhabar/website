import { useEffect, useState, type FormEvent } from 'react';
import { Check, Image as ImageIcon, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateProfile } from '../../store/cmsSlice';
import type { AdminProfileSettings } from '../../types/cms';
import { useResolvedMediaUrl } from '../../services/mediaIndexedDb';
import { BrandLogo } from '../../components/BrandLogo';
import { MediaPickerModal } from '../../components/admin/MediaPickerModal';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';

export function AdminProfilePage() {
  const dispatch = useAppDispatch();
  const storedProfile = useAppSelector((state) => state.cms.profile);

  const [draft, setDraft] = useState<AdminProfileSettings>(storedProfile);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  useEffect(() => {
    setDraft(storedProfile);
  }, [storedProfile]);

  const avatarUrl = useResolvedMediaUrl(draft.profileImage);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.displayName.trim()) {
      setNotice({ type: 'error', message: 'Please enter a display name.' });
      return;
    }
    dispatch(
      updateProfile({
        ...draft,
        displayName: draft.displayName.trim(),
        contactEmail: draft.contactEmail.trim(),
      })
    );
    setNotice({
      type: 'success',
      message: 'Profile and dashboard preferences saved.',
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
            Profile &amp; Dashboard Preferences
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Customize your editorial profile and dashboard display preferences.
          </p>
        </div>
        <BrandLogo
          variant="compact"
          size="small"
          linkToHome={false}
          subtitleOverride="EDITORIAL WORKSPACE"
        />
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      <form onSubmit={handleSubmit} className="space-y-6 border border-[#E5E5E5] bg-white p-5 sm:p-6">
        {/* Avatar */}
        <div className="flex flex-wrap items-center gap-4 border border-[#E5E5E5] bg-[#F5F6F7] p-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={draft.displayName}
              className="h-16 w-16 border border-[#E5E5E5] object-cover bg-white"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center border border-[#E5E5E5] bg-white text-[#555555]">
              <User className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#202124]">
              Profile Image
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMediaOpen(true)}
                className="inline-flex min-h-[34px] items-center gap-1.5 bg-[#202124] px-3 text-xs font-semibold text-white hover:bg-[#C62828]"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose Image</span>
              </button>
              {draft.profileImage && (
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, profileImage: '' }))}
                  className="min-h-[34px] border border-[#CCCCCC] bg-white px-3 text-xs font-semibold text-[#555555] hover:border-[#202124]"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
            >
              Display Name *
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={draft.displayName}
              onChange={(e) =>
                setDraft((d) => ({ ...d, displayName: e.target.value }))
              }
              className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
            >
              Contact Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={draft.contactEmail}
              onChange={(e) =>
                setDraft((d) => ({ ...d, contactEmail: e.target.value }))
              }
              className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
            />
          </div>
        </div>

        {/* Dashboard Appearance Preferences */}
        <div className="space-y-3 border-t border-[#E5E5E5] pt-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#555555]">
            Dashboard Appearance Preferences
          </h2>

          <label className="flex items-center justify-between gap-4 border border-[#E5E5E5] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#202124]">
                Collapse Sidebar by Default (Desktop)
              </p>
              <p className="text-xs text-[#777777]">
                Start the admin workspace with the compact icon rail on larger screens.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.appearance.sidebarCollapsed}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  appearance: { ...d.appearance, sidebarCollapsed: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#C62828]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 border border-[#E5E5E5] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#202124]">
                Compact Table Density
              </p>
              <p className="text-xs text-[#777777]">
                Reduce vertical padding in news management tables for scanning more articles at once.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.appearance.compactTables}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  appearance: { ...d.appearance, compactTables: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#C62828]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 border border-[#E5E5E5] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#202124]">
                Show Nepali Calendar Dates
              </p>
              <p className="text-xs text-[#777777]">
                Display Nepali localized date formatting in dashboard headers and listings.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.appearance.showNepaliDates}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  appearance: { ...d.appearance, showNepaliDates: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#C62828]"
            />
          </label>
        </div>

        <div className="flex items-center justify-end border-t border-[#E5E5E5] pt-4">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-6 text-sm font-semibold text-white hover:bg-[#A31F1F]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Save Profile Preferences</span>
          </button>
        </div>
      </form>

      <MediaPickerModal
        open={mediaOpen}
        currentValue={draft.profileImage}
        onSelect={(ref) => setDraft((d) => ({ ...d, profileImage: ref }))}
        onClose={() => setMediaOpen(false)}
      />
    </div>
  );
}
