import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Check, Image as ImageIcon, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addMediaMeta } from '../../store/cmsSlice';
import { saveMediaBlob, useResolvedMediaUrl } from '../../services/mediaIndexedDb';
import { BUILTIN_EDITORIAL_ASSETS } from '../../config/assets';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

function MediaTile({
  reference,
  label,
  selected,
  onSelect,
}: {
  reference: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const url = useResolvedMediaUrl(reference);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex flex-col border text-left transition-colors ${
        selected
          ? 'border-[#C62828] ring-1 ring-[#C62828]'
          : 'border-[#E5E5E5] hover:border-[#202124]'
      }`}
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F6F7]">
        {url ? (
          <img src={url} alt={label} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#777777]">
            <ImageIcon className="h-5 w-5" />
          </div>
        )}
      </div>
      <span className="truncate px-2.5 py-2 text-xs font-medium text-[#202124]">
        {label}
      </span>
      {selected && (
        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center bg-[#C62828] text-white">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}

interface MediaPickerModalProps {
  open: boolean;
  currentValue?: string;
  onSelect: (reference: string, altText?: string) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  currentValue = '',
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const dispatch = useAppDispatch();
  const mediaMeta = useAppSelector((state) => state.cms.mediaMeta);
  const [selectedRef, setSelectedRef] = useState(currentValue);
  const [selectedAlt, setSelectedAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSelectedRef(currentValue);
      setSelectedAlt('');
      setError('');
    }
  }, [open, currentValue]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP, GIF).');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const id = `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const reference = await saveMediaBlob(id, file);
      dispatch(
        addMediaMeta({
          id,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          altText: file.name.replace(/\.[^.]+$/, ''),
          createdAt: new Date().toISOString(),
          reference,
        })
      );
      setSelectedRef(reference);
      setSelectedAlt(file.name.replace(/\.[^.]+$/, ''));
    } catch {
      setError('Could not save the selected image. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select or upload image"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_TIMING.micro }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50"
          />
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
            className="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col border border-[#E5E5E5] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#202124]">
                  Select Image from Media Library
                </h2>
                <p className="text-xs text-[#777777]">
                  Choose an existing photograph or upload a new image from your device.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close media picker"
                className="p-1 text-[#777777] hover:text-[#202124]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E5] bg-[#F5F6F7] p-4">
                <div className="text-xs text-[#444444]">
                  <p className="font-semibold text-[#202124]">Upload image from device</p>
                  <p>Supported formats: JPG, PNG, WebP, or GIF.</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-2 bg-[#202124] px-4 text-xs font-semibold text-white hover:bg-[#C62828] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploading ? 'Uploading...' : 'Choose Image File'}</span>
                </button>
              </div>

              {error && (
                <p className="text-xs font-semibold text-[#C62828]">{error}</p>
              )}

              {mediaMeta.length > 0 && (
                <div>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#777777]">
                    Uploaded Media Library ({mediaMeta.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {mediaMeta.map((item) => (
                      <MediaTile
                        key={item.id}
                        reference={item.reference}
                        label={item.altText || item.name}
                        selected={selectedRef === item.reference}
                        onSelect={() => {
                          setSelectedRef(item.reference);
                          setSelectedAlt(item.altText || item.name);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#777777]">
                  Editorial Library Photographs
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {BUILTIN_EDITORIAL_ASSETS.map((asset) => (
                    <MediaTile
                      key={asset.path}
                      reference={asset.path}
                      label={asset.label}
                      selected={selectedRef === asset.path}
                      onSelect={() => {
                        setSelectedRef(asset.path);
                        setSelectedAlt(asset.label);
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E5E5] px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] border border-[#CCCCCC] px-4 text-sm font-semibold text-[#202124] hover:border-[#202124]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedRef}
                onClick={() => {
                  onSelect(selectedRef, selectedAlt);
                  onClose();
                }}
                className="min-h-[40px] bg-[#C62828] px-5 text-sm font-semibold text-white hover:bg-[#A31F1F] disabled:opacity-40"
              >
                Use Selected Image
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
