import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SearchSelectOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string;
  group?: string;
  badge?: string;
  disabled?: boolean;
}

interface SearchSelectProps {
  options: SearchSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  searchable?: boolean;
  clearable?: boolean;
  clearValue?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  ariaLabel?: string;
  size?: "xs" | "sm" | "md" | "lg";
  menuPlacement?: "auto" | "bottom" | "top";
  menuAlign?: "left" | "right";
  minMenuWidth?: number;
  className?: string;
  triggerClassName?: string;
}

interface MenuPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  placement: "bottom" | "top";
}

const SIZE_CLASSES: Record<NonNullable<SearchSelectProps["size"]>, string> = {
  xs: "h-8 px-2.5 text-xs",
  sm: "h-9 px-3 text-xs sm:text-sm",
  md: "h-10 px-3 text-sm",
  lg: "h-12 px-3.5 text-sm sm:text-base",
};

export function SearchSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search options...",
  emptyText = "No matching options",
  searchable = true,
  clearable = false,
  clearValue = "",
  disabled = false,
  invalid = false,
  id,
  ariaLabel,
  size = "md",
  menuPlacement = "auto",
  menuAlign = "left",
  minMenuWidth = 220,
  className = "",
  triggerClassName = "",
}: SearchSelectProps) {
  const generatedId = useId();
  const listboxId = `${generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter((opt) => {
      const haystack = [
        opt.label,
        opt.description ?? "",
        opt.keywords ?? "",
        opt.group ?? "",
        opt.value,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [options, query]);

  const computeMenuPosition = useCallback((): MenuPosition | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const gap = 4;

    const desiredWidth = Math.min(
      Math.max(
        rect.width,
        searchable ? minMenuWidth : Math.max(rect.width, 96),
      ),
      viewportW - margin * 2,
    );

    let left = menuAlign === "right" ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - desiredWidth);
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;

    let placement: "bottom" | "top" = "bottom";
    if (menuPlacement === "top") {
      placement = "top";
    } else if (menuPlacement === "bottom") {
      placement = "bottom";
    } else if (spaceBelow < 240 && spaceAbove > spaceBelow) {
      placement = "top";
    }

    const availableSpace = placement === "top" ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(
      140,
      Math.min(280, availableSpace - (searchable ? 46 : 8)),
    );

    if (placement === "top") {
      return {
        left,
        width: desiredWidth,
        bottom: viewportH - rect.top + gap,
        maxHeight,
        placement,
      };
    }

    return {
      left,
      width: desiredWidth,
      top: rect.bottom + gap,
      maxHeight,
      placement,
    };
  }, [menuAlign, menuPlacement, minMenuWidth, searchable]);

  const findFirstEnabledIndex = useCallback(
    (list: SearchSelectOption[], preferredValue?: string) => {
      if (preferredValue !== undefined) {
        const idx = list.findIndex(
          (o) => o.value === preferredValue && !o.disabled,
        );
        if (idx >= 0) return idx;
      }
      return list.findIndex((o) => !o.disabled);
    },
    [],
  );

  const openMenu = useCallback(() => {
    if (disabled) return;
    setQuery("");
    const pos = computeMenuPosition();
    setMenuPos(pos);
    setHighlightedIndex(findFirstEnabledIndex(options, value));
    setOpen(true);
  }, [computeMenuPosition, disabled, findFirstEnabledIndex, options, value]);

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    setQuery("");
    setHighlightedIndex(-1);
    if (returnFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const selectOption = useCallback(
    (option: SearchSelectOption) => {
      if (option.disabled) return;
      onChange(option.value);
      closeMenu(true);
    },
    [closeMenu, onChange],
  );

  // Sync highlighted index when search query filters options
  useEffect(() => {
    if (!open) return;
    setHighlightedIndex(
      findFirstEnabledIndex(filteredOptions, query ? undefined : value),
    );
  }, [filteredOptions, findFirstEnabledIndex, open, query, value]);

  // Focus search input when opening
  useEffect(() => {
    if (!open || !searchable) return;
    const frame = requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, searchable]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const el = optionRefs.current[highlightedIndex];
    el?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  // Keep menu positioned on scroll/resize and close on outside clicks
  useEffect(() => {
    if (!open) return;

    const handleReposition = (event?: Event) => {
      const target = event?.target;
      if (target instanceof Node && menuRef.current?.contains(target)) {
        return;
      }
      const nextPos = computeMenuPosition();
      if (nextPos) setMenuPos(nextPos);
    };

    const handlePointerDown = (event: globalThis.MouseEvent | TouchEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        (triggerRef.current?.contains(target) ||
          menuRef.current?.contains(target))
      ) {
        return;
      }
      closeMenu(false);
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [closeMenu, computeMenuPosition, open]);

  const moveHighlight = (step: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    let next = highlightedIndex;
    for (let i = 0; i < filteredOptions.length; i += 1) {
      next =
        next < 0
          ? step === 1
            ? 0
            : filteredOptions.length - 1
          : (next + step + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next].disabled) {
        setHighlightedIndex(next);
        return;
      }
    }
  };

  const handleKeyNavigation = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (event.key === "Tab") {
      closeMenu(false);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        moveHighlight(1);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        moveHighlight(-1);
      }
      return;
    }

    if (event.key === "Home" && open) {
      event.preventDefault();
      const first = filteredOptions.findIndex((o) => !o.disabled);
      if (first >= 0) setHighlightedIndex(first);
      return;
    }

    if (event.key === "End" && open) {
      event.preventDefault();
      for (let i = filteredOptions.length - 1; i >= 0; i -= 1) {
        if (!filteredOptions[i].disabled) {
          setHighlightedIndex(i);
          break;
        }
      }
      return;
    }

    if (event.key === "Enter") {
      if (!open) {
        event.preventDefault();
        openMenu();
      } else if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        event.preventDefault();
        selectOption(filteredOptions[highlightedIndex]);
      }
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " && !open) {
      event.preventDefault();
      openMenu();
      return;
    }
    handleKeyNavigation(event);
  };

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onChange(clearValue);
    triggerRef.current?.focus();
  };

  const showClearButton =
    clearable && !disabled && value !== clearValue && Boolean(selectedOption);

  // Build grouped render rows while preserving flat option indices
  const renderedRows = useMemo(() => {
    const rows: Array<
      | { type: "group"; label: string }
      | { type: "option"; option: SearchSelectOption; flatIndex: number }
    > = [];
    let lastGroup: string | undefined;

    filteredOptions.forEach((option, index) => {
      if (option.group && option.group !== lastGroup) {
        rows.push({ type: "group", label: option.group });
        lastGroup = option.group;
      }
      rows.push({ type: "option", option, flatIndex: index });
    });

    return rows;
  }, [filteredOptions]);

  const activeDescendantId =
    open && highlightedIndex >= 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  return (
    <div className={`relative ${className}`}>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={activeDescendantId}
          aria-invalid={invalid || undefined}
          onClick={() => (open ? closeMenu(false) : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={`flex w-full items-center justify-between gap-2 border bg-white text-left transition-colors duration-150 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[#F5F6F7] disabled:text-[#888888] cursor-pointer ${
            SIZE_CLASSES[size]
          } ${
            invalid
              ? "border-[#F4750E] text-[#061B38]"
              : open
                ? "border-[#F4750E] text-[#061B38]"
                : "border-[#CCCCCC] text-[#061B38] hover:border-[#888888] focus-visible:border-[#F4750E]"
          } ${showClearButton ? "pr-12" : ""} ${triggerClassName}`}
        >
          <span
            className={`truncate ${
              selectedOption ? "text-[#061B38]" : "text-[#777777]"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#666666] transition-transform duration-150 ${
              open ? "rotate-180 text-[#F4750E]" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {showClearButton && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear selection"
            className="absolute right-7 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#061B38] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom:
                menuPos.bottom !== undefined
                  ? `${menuPos.bottom}px`
                  : undefined,
              zIndex: 80,
            }}
            className="border border-[#CCCCCC] bg-white shadow-lg"
          >
            {searchable && (
              <div className="border-b border-[#E5E5E5] bg-[#FAFAFA] p-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyNavigation}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    aria-controls={listboxId}
                    aria-activedescendant={activeDescendantId}
                    className="h-8 w-full border border-[#CCCCCC] bg-white pl-8 pr-7 text-xs sm:text-sm text-[#061B38] placeholder:text-[#777777] focus:border-[#F4750E] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#061B38] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel || placeholder}
              style={{ maxHeight: `${menuPos.maxHeight}px` }}
              className="overflow-y-auto py-1"
            >
              {renderedRows.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[#777777]">
                  {emptyText}
                </div>
              ) : (
                renderedRows.map((row, rowIndex) => {
                  if (row.type === "group") {
                    return (
                      <div
                        key={`group-${row.label}-${rowIndex}`}
                        role="presentation"
                        className="border-y border-[#F0F0F0] bg-[#FAFAFA] px-3 py-1.5 text-[11px] font-semibold text-[#666666] first:border-t-0"
                      >
                        {row.label}
                      </div>
                    );
                  }

                  const { option, flatIndex } = row;
                  const isSelected = option.value === value;
                  const isHighlighted = flatIndex === highlightedIndex;

                  return (
                    <button
                      key={`${option.value}-${flatIndex}`}
                      ref={(el) => {
                        optionRefs.current[flatIndex] = el;
                      }}
                      id={`${listboxId}-opt-${flatIndex}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={option.disabled}
                      onMouseEnter={() => {
                        if (!option.disabled) setHighlightedIndex(flatIndex);
                      }}
                      onClick={() => selectOption(option)}
                      className={`flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left text-xs sm:text-sm transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${
                        isSelected
                          ? "bg-[#FEF2F2] text-[#061B38]"
                          : isHighlighted
                            ? "bg-[#F5F6F7] text-[#061B38]"
                            : "bg-white text-[#061B38] hover:bg-[#F5F6F7]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate ${
                            isSelected
                              ? "font-semibold text-[#F4750E]"
                              : "font-medium"
                          }`}
                        >
                          {option.label}
                        </div>
                        {option.description && (
                          <div className="truncate text-[11px] text-[#666666]">
                            {option.description}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {option.badge && (
                          <span className="text-[11px] text-[#777777] tabular-nums">
                            {option.badge}
                          </span>
                        )}
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-[#F4750E]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
