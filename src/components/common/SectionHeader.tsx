import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

interface SectionHeaderProps {
  id?: string;
  title: string;
  englishLabel?: string;
  href?: string;
  linkLabel?: string;
  dark?: boolean;
}

export function SectionHeader({
  id,
  title,
  englishLabel,
  href,
  linkLabel = "सबै समाचार",
  dark = false,
}: SectionHeaderProps) {
  return (
    <div
      className={`mb-6 flex items-baseline justify-between gap-4 border-t-2 pt-3 pb-2.5 border-b ${
        dark
          ? "border-t-[#C62828] border-b-white/15"
          : "border-t-[#202124] border-b-[#E5E5E5]"
      }`}
    >
      <div className="flex items-baseline gap-3 min-w-0">
        <h2
          id={id}
          className={`text-xl sm:text-2xl font-bold tracking-tight ${
            dark ? "text-white" : "text-[#202124]"
          }`}
        >
          {title}
        </h2>
        {englishLabel && (
          <span
            className={`hidden sm:inline font-[family-name:var(--font-english)] text-xs font-medium tracking-wider ${
              dark ? "text-neutral-400" : "text-[#777777]"
            }`}
          >
            {englishLabel}
          </span>
        )}
      </div>

      {href && (
        <Link
          to={href}
          className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            dark
              ? "text-neutral-200 hover:text-white"
              : "text-[#C62828] hover:text-[#202124]"
          }`}
        >
          <span>{linkLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
