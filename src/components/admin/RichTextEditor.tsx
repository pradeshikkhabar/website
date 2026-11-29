import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Palette,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Undo2,
} from 'lucide-react';
import { resolveAssetUrl } from '../../config/assets';
import { isSafeUrl, sanitizeEditorialHtml } from '../../utils/htmlSanitizer';
import { MediaPickerModal } from './MediaPickerModal';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

const FONT_FAMILIES = [
  { label: 'Default Font', value: '' },
  { label: 'Noto Sans Devanagari', value: '"Noto Sans Devanagari", sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'Editorial Serif', value: 'Georgia, Cambria, "Times New Roman", serif' },
  { label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

const FONT_SIZES = [
  { label: 'Size: Default', value: '' },
  { label: '12px (Small)', value: '12px' },
  { label: '14px', value: '14px' },
  { label: '16px (Normal)', value: '16px' },
  { label: '18px (Medium)', value: '18px' },
  { label: '20px (Large)', value: '20px' },
  { label: '24px (XL)', value: '24px' },
  { label: '28px (2XL)', value: '28px' },
  { label: '32px (Display)', value: '32px' },
];

const TEXT_COLOR_PRESETS = [
  { label: 'Deep Navy', value: '#061B38' },
  { label: 'Pradeshik Orange', value: '#F4750E' },
  { label: 'Crimson Red', value: '#DC2626' },
  { label: 'Forest Green', value: '#16A34A' },
  { label: 'Royal Blue', value: '#2563EB' },
  { label: 'Muted Slate', value: '#555555' },
];

const HIGHLIGHT_PRESETS = [
  { label: 'Clear Highlight', value: 'transparent' },
  { label: 'Soft Yellow', value: '#FEF08A' },
  { label: 'Soft Orange', value: '#FFEDD5' },
  { label: 'Soft Green', value: '#DCFCE7' },
  { label: 'Soft Blue', value: '#DBEAFE' },
];

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'यहाँ पूर्ण समाचार सामग्री नेपाली युनिकोड वा अंग्रेजीमा लेख्नुहोस्...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtmlRef = useRef<string | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [textColor, setTextColor] = useState('#061B38');
  const [highlightColor, setHighlightColor] = useState('#FEF08A');
  const [selectedFontFamily, setSelectedFontFamily] = useState('');
  const [selectedFontSize, setSelectedFontSize] = useState('');
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = value || '';
    if (normalized !== lastHtmlRef.current && el.innerHTML !== normalized) {
      el.innerHTML = normalized;
      lastHtmlRef.current = normalized;
    } else if (lastHtmlRef.current === null) {
      lastHtmlRef.current = normalized;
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

  const applyFontFamily = (family: string) => {
    setSelectedFontFamily(family);
    restoreSelection();
    if (!family) {
      document.execCommand('removeFormat', false);
      emitChange();
      return;
    }
    document.execCommand('fontName', false, family);
    emitChange();
  };

  const applyFontSize = (sizePx: string) => {
    setSelectedFontSize(sizePx);
    restoreSelection();
    if (!sizePx) {
      document.execCommand('removeFormat', false);
      emitChange();
      return;
    }
    const el = editorRef.current;
    if (!el) return;
    // Use execCommand fontSize="7" marker and replace generated <font size="7"> with exact pixel size span
    document.execCommand('fontSize', false, '7');
    const fontElements = el.querySelectorAll('font[size="7"]');
    fontElements.forEach((fontEl) => {
      const span = document.createElement('span');
      span.style.fontSize = sizePx;
      while (fontEl.firstChild) {
        span.appendChild(fontEl.firstChild);
      }
      fontEl.parentNode?.replaceChild(span, fontEl);
    });
    emitChange();
  };

  const applyTextColor = (color: string) => {
    setTextColor(color);
    restoreSelection();
    document.execCommand('foreColor', false, color);
    emitChange();
  };

  const applyHighlightColor = (color: string) => {
    setHighlightColor(color);
    restoreSelection();
    const applied = document.execCommand('hiliteColor', false, color);
    if (!applied) {
      document.execCommand('backColor', false, color);
    }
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

  const handleInsertImage = (reference: string, altText?: string) => {
    restoreSelection();
    const displaySrc = resolveAssetUrl(reference) || reference;
    const safeAlt = (altText || 'Article image').replace(/"/g, '&quot;');
    const safeSrc = displaySrc.replace(/"/g, '&quot;');
    document.execCommand(
      'insertHTML',
      false,
      `<p><img src="${safeSrc}" alt="${safeAlt}" /></p>`
    );
    emitChange();
  };

  const handleInput = () => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeEditorialHtml(el.innerHTML);
    lastHtmlRef.current = sanitized;
    onChange(sanitized);
  };

  const inlineButtons = [
    { label: 'Bold', icon: Bold, onClick: () => runCommand('bold') },
    { label: 'Italic', icon: Italic, onClick: () => runCommand('italic') },
    { label: 'Underline', icon: Underline, onClick: () => runCommand('underline') },
    { label: 'Strikethrough', icon: Strikethrough, onClick: () => runCommand('strikeThrough') },
    { label: 'Subscript', icon: Subscript, onClick: () => runCommand('subscript') },
    { label: 'Superscript', icon: Superscript, onClick: () => runCommand('superscript') },
  ];

  const blockButtons = [
    { label: 'Heading 2', icon: Heading2, onClick: () => runCommand('formatBlock', 'H2') },
    { label: 'Heading 3', icon: Heading3, onClick: () => runCommand('formatBlock', 'H3') },
    { label: 'Paragraph', icon: Pilcrow, onClick: () => runCommand('formatBlock', 'P') },
    { label: 'Blockquote', icon: Quote, onClick: () => runCommand('formatBlock', 'BLOCKQUOTE') },
    { label: 'Horizontal Divider', icon: Minus, onClick: () => runCommand('insertHorizontalRule') },
  ];

  const listAndAlignButtons = [
    { label: 'Bullet List', icon: List, onClick: () => runCommand('insertUnorderedList') },
    { label: 'Numbered List', icon: ListOrdered, onClick: () => runCommand('insertOrderedList') },
    { label: 'Align Left', icon: AlignLeft, onClick: () => runCommand('justifyLeft') },
    { label: 'Align Center', icon: AlignCenter, onClick: () => runCommand('justifyCenter') },
    { label: 'Align Right', icon: AlignRight, onClick: () => runCommand('justifyRight') },
    { label: 'Justify', icon: AlignJustify, onClick: () => runCommand('justifyFull') },
  ];

  const utilityButtons = [
    { label: 'Undo', icon: Undo2, onClick: () => runCommand('undo') },
    { label: 'Redo', icon: Redo2, onClick: () => runCommand('redo') },
    { label: 'Clear Formatting', icon: Eraser, onClick: () => runCommand('removeFormat') },
  ];

  const renderButtonGroup = (
    buttons: Array<{ label: string; icon: typeof Bold; onClick: () => void }>
  ) =>
    buttons.map((btn) => {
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
          className="inline-flex h-8 w-8 items-center justify-center border border-transparent text-[#061B38] hover:border-[#CCCCCC] hover:bg-white"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      );
    });

  return (
    <div className="border border-[#CCCCCC] bg-white focus-within:border-[#F4750E]">
      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Article text formatting"
        className="flex flex-col gap-1.5 border-b border-[#E5E5E5] bg-[#F5F6F7] p-2"
      >
        {/* Row 1: Font Style, Font Size, Text Color & Highlight */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Font style"
            title="Font style"
            value={selectedFontFamily}
            onMouseDown={saveSelection}
            onChange={(e) => applyFontFamily(e.target.value)}
            className="h-8 border border-[#CCCCCC] bg-white px-2 text-xs font-medium text-[#061B38] focus:border-[#F4750E] focus:outline-none"
          >
            {FONT_FAMILIES.map((font) => (
              <option key={font.label} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Font size"
            title="Font size"
            value={selectedFontSize}
            onMouseDown={saveSelection}
            onChange={(e) => applyFontSize(e.target.value)}
            className="h-8 border border-[#CCCCCC] bg-white px-2 text-xs font-medium text-[#061B38] focus:border-[#F4750E] focus:outline-none"
          >
            {FONT_SIZES.map((sz) => (
              <option key={sz.label} value={sz.value}>
                {sz.label}
              </option>
            ))}
          </select>

          <span className="hidden sm:inline-block h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />

          {/* Text Color Picker + Quick Swatches */}
          <div className="inline-flex items-center gap-1 border border-[#E5E5E5] bg-white px-1.5 py-0.5">
            <label
              title="Text Color"
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#061B38]"
              onMouseDown={saveSelection}
            >
              <Palette className="h-3.5 w-3.5 text-[#555555]" aria-hidden="true" />
              <input
                type="color"
                aria-label="Custom text color"
                value={textColor}
                onChange={(e) => applyTextColor(e.target.value)}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <div className="flex items-center gap-1 pl-1 border-l border-[#E5E5E5]">
              {TEXT_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  title={`Text color: ${preset.label}`}
                  aria-label={`Text color: ${preset.label}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyTextColor(preset.value);
                  }}
                  className="h-4 w-4 border border-[#CCCCCC] transition-transform hover:scale-110"
                  style={{ backgroundColor: preset.value }}
                />
              ))}
            </div>
          </div>

          {/* Highlight / Background Color Picker + Presets */}
          <div className="inline-flex items-center gap-1 border border-[#E5E5E5] bg-white px-1.5 py-0.5">
            <label
              title="Highlight Color"
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#061B38]"
              onMouseDown={saveSelection}
            >
              <Highlighter className="h-3.5 w-3.5 text-[#555555]" aria-hidden="true" />
              <input
                type="color"
                aria-label="Custom highlight color"
                value={highlightColor}
                onChange={(e) => applyHighlightColor(e.target.value)}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <div className="flex items-center gap-1 pl-1 border-l border-[#E5E5E5]">
              {HIGHLIGHT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  title={preset.label}
                  aria-label={preset.label}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyHighlightColor(preset.value);
                  }}
                  className="h-4 w-4 border border-[#CCCCCC] transition-transform hover:scale-110"
                  style={{
                    backgroundColor:
                      preset.value === 'transparent' ? '#FFFFFF' : preset.value,
                    backgroundImage:
                      preset.value === 'transparent'
                        ? 'linear-gradient(135deg, transparent 45%, #DC2626 45%, #DC2626 55%, transparent 55%)'
                        : undefined,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Inline Styles, Headings/Blocks, Lists/Align, Links/Images, Undo/Redo */}
        <div className="flex flex-wrap items-center gap-1 border-t border-[#E5E5E5] pt-1.5">
          {renderButtonGroup(inlineButtons)}
          <span className="mx-1 h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />
          {renderButtonGroup(blockButtons)}
          <span className="mx-1 h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />
          {renderButtonGroup(listAndAlignButtons)}
          <span className="mx-1 h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />

          <button
            type="button"
            title="Insert Link"
            aria-label="Insert Link"
            onClick={openLinkInsert}
            className="inline-flex h-8 items-center gap-1.5 border border-transparent px-2 text-xs font-semibold text-[#061B38] hover:border-[#CCCCCC] hover:bg-white"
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
            className="inline-flex h-8 items-center gap-1.5 border border-transparent px-2 text-xs font-semibold text-[#061B38] hover:border-[#CCCCCC] hover:bg-white"
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Image</span>
          </button>

          <span className="mx-1 h-5 w-px bg-[#CCCCCC]" aria-hidden="true" />
          {renderButtonGroup(utilityButtons)}
        </div>
      </div>

      {/* Inline Link Inserter */}
      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-xs">
          <input
            type="text"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="Link text"
            className="h-8 w-40 border border-[#CCCCCC] bg-white px-2.5 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
          />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="h-8 flex-1 min-w-[180px] border border-[#CCCCCC] bg-white px-2.5 text-xs text-[#061B38] font-[family-name:var(--font-english)] focus:border-[#F4750E] focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLinkInsert}
            className="h-8 bg-[#F4750E] px-3 font-semibold text-white hover:bg-[#D45F00]"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="h-8 border border-[#CCCCCC] bg-white px-3 font-semibold text-[#061B38]"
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
        onBlur={saveSelection}
        data-placeholder={placeholder}
        className="pk-rich-editor min-h-[280px] max-h-[540px] overflow-y-auto p-4 text-[16px] leading-[1.85] text-[#252525] focus:outline-none [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-bold [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-[#F4750E] [&_blockquote]:bg-[#F5F6F7] [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:italic [&_hr]:my-4 [&_hr]:border-[#E5E5E5] [&_a]:text-[#F4750E] [&_a]:underline [&_img]:my-4 [&_img]:max-h-96 [&_img]:w-auto"
      />

      <MediaPickerModal
        open={mediaModalOpen}
        onSelect={handleInsertImage}
        onClose={() => setMediaModalOpen(false)}
      />
    </div>
  );
}
