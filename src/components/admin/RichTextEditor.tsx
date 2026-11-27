import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pilcrow,
} from 'lucide-react';
import { getMediaBlobUrl } from '../../services/mediaIndexedDb';
import { isSafeUrl, sanitizeEditorialHtml } from '../../utils/htmlSanitizer';
import { MediaPickerModal } from './MediaPickerModal';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'यहाँ पूर्ण समाचार सामग्री नेपाली युनिकोड वा अंग्रेजीमा लेख्नुहोस्...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtmlRef = useRef(value);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastHtmlRef.current && el.innerHTML !== value) {
      el.innerHTML = value || '';
      lastHtmlRef.current = value;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeEditorialHtml(el.innerHTML);
    lastHtmlRef.current = sanitized;
    onChange(sanitized);
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const selection = window.getSelection();
    if (selection && savedRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
  };

  const runCommand = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const openLinkInsert = () => {
    saveSelection();
    const selection = window.getSelection();
    setLinkText(selection?.toString() ?? '');
    setLinkUrl('https://');
    setLinkModalOpen(true);
  };

  const applyLinkInsert = () => {
    if (!isSafeUrl(linkUrl, false)) return;
    restoreSelection();
    const label = linkText.trim() || linkUrl.trim();
    const safeHref = linkUrl.trim().replace(/"/g, '&quot;');
    const safeLabel = label.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    document.execCommand(
      'insertHTML',
      false,
      `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`
    );
    setLinkModalOpen(false);
    setLinkUrl('');
    setLinkText('');
    emitChange();
  };

  const handleInsertImage = async (reference: string, altText?: string) => {
    restoreSelection();
    const displaySrc = (await getMediaBlobUrl(reference)) || reference;
    const safeAlt = (altText || 'Article image').replace(/"/g, '&quot;');
    const safeSrc = displaySrc.replace(/"/g, '&quot;');
    // Note: Keep standard URL/path or resolved preview; emit sanitized HTML
    document.execCommand(
      'insertHTML',
      false,
      `<p><img src="${reference.startsWith('idb://') ? reference : safeSrc}" alt="${safeAlt}" /></p>`
    );
    // Replace any idb:// src in live DOM preview with resolved blob URL so the editor shows it immediately
    if (editorRef.current && reference.startsWith('idb://') && displaySrc) {
      const imgs = editorRef.current.querySelectorAll(`img[src="${reference}"]`);
      imgs.forEach((img) => {
        img.setAttribute('data-idb-ref', reference);
        img.setAttribute('src', displaySrc);
      });
    }
    emitChange();
  };

  const handleInput = () => {
    const el = editorRef.current;
    if (!el) return;
    // Preserve idb:// references when serializing
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('img[data-idb-ref]').forEach((img) => {
      const ref = img.getAttribute('data-idb-ref');
      if (ref) img.setAttribute('src', ref);
      img.removeAttribute('data-idb-ref');
    });
    const sanitized = sanitizeEditorialHtml(clone.innerHTML);
    lastHtmlRef.current = sanitized;
    onChange(sanitized);
  };

  const toolbarButtons = [
    { label: 'Bold', icon: Bold, onClick: () => runCommand('bold') },
    { label: 'Italic', icon: Italic, onClick: () => runCommand('italic') },
    { label: 'Heading 2', icon: Heading2, onClick: () => runCommand('formatBlock', 'H2') },
    { label: 'Heading 3', icon: Heading3, onClick: () => runCommand('formatBlock', 'H3') },
    { label: 'Paragraph', icon: Pilcrow, onClick: () => runCommand('formatBlock', 'P') },
    { label: 'Bullet List', icon: List, onClick: () => runCommand('insertUnorderedList') },
    { label: 'Numbered List', icon: ListOrdered, onClick: () => runCommand('insertOrderedList') },
    { label: 'Align Left', icon: AlignLeft, onClick: () => runCommand('justifyLeft') },
    { label: 'Align Center', icon: AlignCenter, onClick: () => runCommand('justifyCenter') },
    { label: 'Align Right', icon: AlignRight, onClick: () => runCommand('justifyRight') },
    { label: 'Justify', icon: AlignJustify, onClick: () => runCommand('justifyFull') },
  ];

  return (
    <div className="border border-[#CCCCCC] bg-white focus-within:border-[#C62828]">
      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Article text formatting"
        className="flex flex-wrap items-center gap-1 border-b border-[#E5E5E5] bg-[#F5F6F7] p-2"
      >
        {toolbarButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              title={btn.label}
              aria-label={btn.label}
              onMouseDown={(e) => {
                e.preventDefault();
                btn.onClick();
              }}
              className="inline-flex h-8 w-8 items-center justify-center border border-transparent text-[#202124] hover:border-[#CCCCCC] hover:bg-white"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          );
        })}

        <span className="mx-1 h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />

        <button
          type="button"
          title="Insert Link"
          aria-label="Insert Link"
          onClick={openLinkInsert}
          className="inline-flex h-8 items-center gap-1.5 border border-transparent px-2 text-xs font-semibold text-[#202124] hover:border-[#CCCCCC] hover:bg-white"
        >
          <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Link</span>
        </button>

        <button
          type="button"
          title="Insert Image"
          aria-label="Insert Image"
          onClick={() => {
            saveSelection();
            setMediaModalOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 border border-transparent px-2 text-xs font-semibold text-[#202124] hover:border-[#CCCCCC] hover:bg-white"
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Image</span>
        </button>
      </div>

      {/* Inline Link Inserter */}
      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-xs">
          <input
            type="text"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="Link text"
            className="h-8 w-40 border border-[#CCCCCC] bg-white px-2.5 text-xs text-[#202124] focus:border-[#C62828] focus:outline-none"
          />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="h-8 flex-1 min-w-[180px] border border-[#CCCCCC] bg-white px-2.5 text-xs text-[#202124] font-[family-name:var(--font-english)] focus:border-[#C62828] focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLinkInsert}
            className="h-8 bg-[#C62828] px-3 font-semibold text-white hover:bg-[#A31F1F]"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="h-8 border border-[#CCCCCC] bg-white px-3 font-semibold text-[#202124]"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ContentEditable Nepali Unicode Surface */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        className="pk-rich-editor min-h-[280px] max-h-[540px] overflow-y-auto p-4 text-[16px] leading-[1.85] text-[#252525] focus:outline-none [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-bold [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#C62828] [&_a]:underline [&_img]:my-4 [&_img]:max-h-96 [&_img]:w-auto"
      />

      <MediaPickerModal
        open={mediaModalOpen}
        onSelect={handleInsertImage}
        onClose={() => setMediaModalOpen(false)}
      />
    </div>
  );
}
