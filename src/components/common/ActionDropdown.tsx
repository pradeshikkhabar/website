import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ChevronDown, MoreVertical } from "lucide-react";

export type ActionDropdownColor =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted";

export type ActionDropdownIcon =
  | ComponentType<{
      className?: string;
      "aria-hidden"?: boolean | "true" | "false";
    }>
  | ReactNode;

export interface ActionDropdownItem {
  id: string;
  label: string;
  description?: string;
  icon?: ActionDropdownIcon;
  color?: ActionDropdownColor;
  badge?: string;
  shortcut?: string;
  disabled?: boolean;
  hidden?: boolean;
  dividerBefore?: boolean;
  sectionLabel?: string;
  /** Internal React Router path */
  to?: string;
  /** External URL (opens in a new tab safely) */
  href?: string;
  /** Action callback */
  onClick?: () => void;
}

export interface ActionDropdownTriggerRenderProps {
  open: boolean;
  disabled: boolean;
  toggle: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  ariaProps: {
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls"?: string;
    "aria-label": string;
  };
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface ActionDropdownProps {
  items: ActionDropdownItem[];
  /** Optional text label inside the default trigger button */
  triggerLabel?: string;
  /** Optional custom icon for the default trigger button */
  triggerIcon?: ActionDropdownIcon;
  /** Visual style for the default trigger button */
  triggerVariant?: "icon" | "outline" | "solid" | "ghost";
  /** Trigger button size */
  size?: "xs" | "sm" | "md";
  /** Horizontal alignment of the dropdown panel relative to trigger */
  align?: "left" | "right";
  /** Vertical placement preference */
  placement?: "auto" | "bottom" | "top";
  /** Minimum menu width in pixels */
  minWidth?: number;
  /** Optional header content rendered above menu items */
  header?: ReactNode;
  /** Accessible label for the trigger and menu */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  /** Optional custom trigger renderer (e.g. avatar button) */
  renderTrigger?: (props: ActionDropdownTriggerRenderProps) => ReactNode;
}

interface MenuPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  placement: "bottom" | "top";
}

const COLOR_STYLES: Record<
  ActionDropdownColor,
  { item: string; icon: string; badge: string }
> = {
  default: {
    item: "text-[#061B38] hover:bg-[#F5F6F7] focus-visible:bg-[#F5F6F7]",
    icon: "text-[#555555]",
    badge: "text-[#666666] bg-[#F5F6F7]",
  },
  primary: {
    item: "text-[#F4750E] hover:bg-[#FEF2F2] focus-visible:bg-[#FEF2F2]",
    icon: "text-[#F4750E]",
    badge: "text-[#F4750E] bg-[#FEF2F2]",
  },
  success: {
    item: "text-[#15803D] hover:bg-[#F0FDF4] focus-visible:bg-[#F0FDF4]",
    icon: "text-[#16A34A]",
    badge: "text-[#15803D] bg-[#F0FDF4]",
  },
  warning: {
    item: "text-[#B45309] hover:bg-[#FFFBEB] focus-visible:bg-[#FFFBEB]",
    icon: "text-[#D97706]",
    badge: "text-[#B45309] bg-[#FFFBEB]",
  },
  danger: {
    item: "text-[#F4750E] hover:bg-[#FEF2F2] focus-visible:bg-[#FEF2F2]",
    icon: "text-[#F4750E]",
    badge: "text-[#F4750E] bg-[#FEF2F2]",
  },
  info: {
    item: "text-[#1D4ED8] hover:bg-[#EFF6FF] focus-visible:bg-[#EFF6FF]",
    icon: "text-[#2563EB]",
    badge: "text-[#1D4ED8] bg-[#EFF6FF]",
  },
  muted: {
    item: "text-[#555555] hover:bg-[#F5F6F7] hover:text-[#061B38] focus-visible:bg-[#F5F6F7]",
    icon: "text-[#777777]",
    badge: "text-[#666666] bg-[#F5F6F7]",
  },
};

const TRIGGER_SIZE_CLASSES = {
  icon: {
    xs: "h-7 w-7",
    sm: "h-8 w-8",
    md: "h-9 w-9",
  },
  labeled: {
    xs: "h-7 px-2 text-xs gap-1",
    sm: "h-8 px-2.5 text-xs gap-1.5",
    md: "h-9 px-3 text-xs sm:text-sm gap-1.5",
  },
} as const;

function renderIconNode(
  icon: ActionDropdownIcon | undefined,
  className: string,
): ReactNode {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  if (
    typeof icon === "function" ||
    (typeof icon === "object" && "render" in icon)
  ) {
    const IconComp = icon as ComponentType<{
      className?: string;
      "aria-hidden"?: boolean;
    }>;
    return <IconComp className={className} aria-hidden={true} />;
  }
  return icon;
}

export function ActionDropdown({
  items,
  triggerLabel,
  triggerIcon,
  triggerVariant,
  size = "sm",
  align = "right",
  placement = "auto",
  minWidth = 200,
  header,
  ariaLabel = "Open actions menu",
  disabled = false,
  className = "",
  triggerClassName = "",
  renderTrigger,
}: ActionDropdownProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const visibleItems = useMemo(
    () => items.filter((item) => !item.hidden),
    [items],
  );

  const isMenuDisabled = disabled || visibleItems.length === 0;

  const resolvedVariant = triggerVariant ?? (triggerLabel ? "outline" : "icon");

  const computeMenuPosition = useCallback((): MenuPosition | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const gap = 4;

    const desiredWidth = Math.min(
      Math.max(minWidth, rect.width),
      viewportW - margin * 2,
    );

    let left = align === "right" ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - desiredWidth);
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const estimatedHeight = Math.min(
      340,
      visibleItems.length * 40 + (header ? 76 : 16),
    );

    let resolvedPlacement: "bottom" | "top" = "bottom";
    if (placement === "top") {
      resolvedPlacement = "top";
    } else if (placement === "bottom") {
      resolvedPlacement = "bottom";
    } else if (spaceBelow < estimatedHeight && spaceAbove > spaceBelow) {
      resolvedPlacement = "top";
    }

    const availableSpace =
      resolvedPlacement === "top" ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(360, availableSpace));

    if (resolvedPlacement === "top") {
      return {
        left,
        width: desiredWidth,
        bottom: viewportH - rect.top + gap,
        maxHeight,
        placement: resolvedPlacement,
      };
    }

    return {
      left,
      width: desiredWidth,
      top: rect.bottom + gap,
      maxHeight,
      placement: resolvedPlacement,
    };
  }, [align, header, minWidth, placement, visibleItems.length]);

  const findFirstEnabledIndex = useCallback(
    () => visibleItems.findIndex((item) => !item.disabled),
    [visibleItems],
  );

  const openMenu = useCallback(
    (focusFirst = false) => {
      if (isMenuDisabled) return;
      const pos = computeMenuPosition();
      setMenuPos(pos);
      setOpen(true);
      const firstIdx = focusFirst ? findFirstEnabledIndex() : -1;
      setHighlightedIndex(firstIdx);
      if (focusFirst && firstIdx >= 0) {
        requestAnimationFrame(() => {
          itemRefs.current[firstIdx]?.focus();
        });
      }
    },
    [computeMenuPosition, findFirstEnabledIndex, isMenuDisabled],
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    setHighlightedIndex(-1);
    if (returnFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const toggleMenu = useCallback(() => {
    if (open) closeMenu(false);
    else openMenu(false);
  }, [closeMenu, open, openMenu]);

  // Reposition on scroll/resize and close on outside clicks
  useEffect(() => {
    if (!open) return;

    const handleReposition = (event?: Event) => {
      const target = event?.target;
      if (target instanceof Node && menuRef.current?.contains(target)) {
        return;
      }
      const trigger = triggerRef.current;
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          closeMenu(false);
          return;
        }
      }
      const nextPos = computeMenuPosition();
      if (nextPos) setMenuPos(nextPos);
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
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

    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [closeMenu, computeMenuPosition, open]);

  const moveFocus = useCallback(
    (step: 1 | -1) => {
      if (visibleItems.length === 0) return;
      let next = highlightedIndex;
      for (let i = 0; i < visibleItems.length; i += 1) {
        next =
          next < 0
            ? step === 1
              ? 0
              : visibleItems.length - 1
            : (next + step + visibleItems.length) % visibleItems.length;
        if (!visibleItems[next].disabled) {
          setHighlightedIndex(next);
          itemRefs.current[next]?.focus();
          return;
        }
      }
    },
    [highlightedIndex, visibleItems],
  );

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      if (!open) {
        event.preventDefault();
        openMenu(true);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu(false);
        requestAnimationFrame(() => {
          for (let i = visibleItems.length - 1; i >= 0; i -= 1) {
            if (!visibleItems[i].disabled) {
              setHighlightedIndex(i);
              itemRefs.current[i]?.focus();
              break;
            }
          }
        });
      }
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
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
      moveFocus(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const first = findFirstEnabledIndex();
      if (first >= 0) {
        setHighlightedIndex(first);
        itemRefs.current[first]?.focus();
      }
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      for (let i = visibleItems.length - 1; i >= 0; i -= 1) {
        if (!visibleItems[i].disabled) {
          setHighlightedIndex(i);
          itemRefs.current[i]?.focus();
          break;
        }
      }
    }
  };

  const triggerStyleClasses = (() => {
    const base =
      "inline-flex items-center justify-center font-[family-name:var(--font-english)] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4750E] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer";

    const sizing = triggerLabel
      ? TRIGGER_SIZE_CLASSES.labeled[size]
      : TRIGGER_SIZE_CLASSES.icon[size];

    if (resolvedVariant === "solid") {
      return `${base} ${sizing} bg-[#061B38] text-white hover:bg-[#F4750E] ${
        open ? "bg-[#F4750E]" : ""
      }`;
    }
    if (resolvedVariant === "ghost") {
      return `${base} ${sizing} text-[#555555] hover:bg-[#F5F6F7] hover:text-[#061B38] ${
        open ? "bg-[#F5F6F7] text-[#061B38]" : ""
      }`;
    }
    return `${base} ${sizing} border bg-white text-[#061B38] ${
      open
        ? "border-[#F4750E] text-[#F4750E] bg-[#FEF2F2]/40"
        : "border-[#E5E5E5] hover:border-[#061B38]"
    }`;
  })();

  const ariaProps = {
    "aria-haspopup": "menu" as const,
    "aria-expanded": open,
    "aria-controls": open ? menuId : undefined,
    "aria-label": ariaLabel,
  };

  return (
    <div className={`relative inline-flex ${className}`}>
      {renderTrigger ? (
        renderTrigger({
          open,
          disabled: isMenuDisabled,
          toggle: toggleMenu,
          triggerRef,
          ariaProps,
          onKeyDown: handleTriggerKeyDown,
        })
      ) : (
        <button
          ref={triggerRef}
          type="button"
          disabled={isMenuDisabled}
          onClick={toggleMenu}
          onKeyDown={handleTriggerKeyDown}
          {...ariaProps}
          className={`${triggerStyleClasses} ${triggerClassName}`}
        >
          {triggerLabel ? (
            <>
              {triggerIcon &&
                renderIconNode(triggerIcon, "h-3.5 w-3.5 shrink-0")}
              <span className="whitespace-nowrap">{triggerLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                  open ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </>
          ) : (
            renderIconNode(
              triggerIcon ?? MoreVertical,
              size === "xs" ? "h-3.5 w-3.5" : "h-4 w-4",
            )
          )}
        </button>
      )}

      {open &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={ariaLabel}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: "fixed",
              left: `${menuPos.left}px`,
              minWidth: `${menuPos.width}px`,
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom:
                menuPos.bottom !== undefined
                  ? `${menuPos.bottom}px`
                  : undefined,
              zIndex: 85,
            }}
            className="border border-[#CCCCCC] bg-white shadow-lg"
          >
            {header && (
              <div className="border-b border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2.5">
                {header}
              </div>
            )}

            <div
              style={{ maxHeight: `${menuPos.maxHeight}px` }}
              className="overflow-y-auto py-1"
            >
              {visibleItems.map((item, index) => {
                const color = item.color ?? "default";
                const styles = COLOR_STYLES[color];
                const showDivider = Boolean(item.dividerBefore) && index > 0;
                const isHighlighted = index === highlightedIndex;

                const commonClasses = `flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs sm:text-[13px] transition-colors duration-100 focus:outline-none ${
                  item.disabled
                    ? "cursor-not-allowed opacity-45"
                    : `cursor-pointer ${styles.item}`
                } ${isHighlighted && !item.disabled ? "bg-[#F5F6F7]" : ""}`;

                const itemInner = (
                  <>
                    {item.icon && (
                      <span className={`shrink-0 ${styles.icon}`}>
                        {renderIconNode(item.icon, "h-4 w-4")}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold leading-snug">
                        {item.label}
                      </span>
                      {item.description && (
                        <span className="block truncate text-[11px] font-normal text-[#777777]">
                          {item.description}
                        </span>
                      )}
                    </span>
                    {item.badge && (
                      <span
                        className={`shrink-0 px-1.5 py-0.5 font-[family-name:var(--font-english)] text-[10px] font-semibold tabular-nums ${styles.badge}`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {item.shortcut && (
                      <span className="shrink-0 font-mono text-[10px] text-[#888888]">
                        {item.shortcut}
                      </span>
                    )}
                  </>
                );

                return (
                  <div key={item.id}>
                    {showDivider && (
                      <div
                        role="separator"
                        className="my-1 border-t border-[#E5E5E5]"
                      />
                    )}
                    {item.sectionLabel && (
                      <div
                        role="presentation"
                        className="px-3.5 pb-1 pt-2 font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-wider text-[#777777]"
                      >
                        {item.sectionLabel}
                      </div>
                    )}

                    {item.to && !item.disabled ? (
                      <Link
                        ref={(el) => {
                          itemRefs.current[index] = el;
                        }}
                        to={item.to}
                        role="menuitem"
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => {
                          item.onClick?.();
                          closeMenu(false);
                        }}
                        className={commonClasses}
                      >
                        {itemInner}
                      </Link>
                    ) : item.href && !item.disabled ? (
                      <a
                        ref={(el) => {
                          itemRefs.current[index] = el;
                        }}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => {
                          item.onClick?.();
                          closeMenu(false);
                        }}
                        className={commonClasses}
                      >
                        {itemInner}
                      </a>
                    ) : (
                      <button
                        ref={(el) => {
                          itemRefs.current[index] = el;
                        }}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onMouseEnter={() => {
                          if (!item.disabled) setHighlightedIndex(index);
                        }}
                        onClick={() => {
                          if (item.disabled) return;
                          closeMenu(false);
                          item.onClick?.();
                        }}
                        className={commonClasses}
                      >
                        {itemInner}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
