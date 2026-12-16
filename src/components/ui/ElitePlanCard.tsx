import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

interface ElitePlanCardProps {
  imageUrl: string;
  title: string;
  subtitle: string;
  description: string;
  highlights?: string[];
  /** Page of this exact photo on images.nasa.gov. */
  href?: string;
  className?: string;
}

/**
 * Photo card for the NASA highlights. One real link per card (the whole card
 * used to be a role="button" with a second <button> nested inside it), and a
 * flex column so every card's link lines up on the same baseline.
 */
export const ElitePlanCard = React.forwardRef<HTMLElement, ElitePlanCardProps>(
  ({ className, imageUrl, title, subtitle, description, highlights = [], href }, ref) => {
    const { t } = useLanguage();

    return (
      <motion.article
        ref={ref}
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 250, damping: 22 }}
        className={cn(
          "group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-black",
          className
        )}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/5">
          {/* Self-hosted NASA public-domain photo, pre-sized to 800x600. */}
          <img
            src={imageUrl}
            alt={`${title} — ${subtitle}`}
            width={800}
            height={600}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-premium group-hover:scale-[1.06]"
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black to-transparent" />
        </div>

        <div className="relative z-10 flex flex-1 flex-col p-6 text-white">
          <p className="eyebrow">{subtitle}</p>
          <h3 className="mt-2 font-heading text-2xl font-semibold leading-tight">{title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-white/70">{description}</p>

          {highlights.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5 text-xs text-white/80">
              {highlights.map((item, idx) => (
                <li key={idx} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
                  {item}
                </li>
              ))}
            </ul>
          )}

          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto pt-6 inline-flex items-center justify-between gap-2 text-sm font-medium text-white after:absolute after:inset-0 after:content-['']"
            >
              <span className="border-b border-white/30 pb-0.5 transition-colors group-hover:border-white">
                {t('elitePlanCard.learnMore')}
              </span>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <path d="M3 11 11 3M5 3h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span className="sr-only">— {title}, NASA</span>
            </a>
          )}
        </div>
      </motion.article>
    );
  }
);

ElitePlanCard.displayName = "ElitePlanCard";
