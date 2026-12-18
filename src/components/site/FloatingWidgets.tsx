import { MessageCircle } from "lucide-react";
import { useFooterVisible } from "@/hooks/use-footer-visible";
import { BRAND_INFO } from "@/data/pricing";

/**
 * Floating WhatsApp contact dock.
 * NOTE: Per SI 5568 / TarraCoata v1.2, NO floating Accessibility Overlay widget is rendered.
 * Native WCAG 2.2 AA accessibility is implemented directly in HTML/CSS/ARIA,
 * with a dedicated statement at `/accessibility`.
 */
export function FloatingWidgets() {
  const footerVisible = useFooterVisible();

  return (
    <a
      href={BRAND_INFO.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="יצירת קשר ב־WhatsApp עם יהלום לבית"
      className={`floating-control fixed end-4 z-30 hidden h-12 w-12 place-items-center rounded-full border border-hairline bg-obsidian text-gallery-canvas shadow-lg transition-[opacity,background-color,border-color,scale] duration-200 ease-out hover:bg-copper-deep hover:border-copper-deep active:scale-[0.97] min-[1360px]:grid dark:bg-copper-deep dark:text-obsidian ${
        footerVisible ? "pointer-events-none invisible translate-y-3 opacity-0" : "opacity-100"
      }`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}
