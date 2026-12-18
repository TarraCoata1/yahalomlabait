import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Cookie, SlidersHorizontal, X } from "lucide-react";
import { readCookiePrefs, writeCookiePrefs } from "@/lib/consent";

/**
 * Symmetric Cookie Consent banner (Israeli Privacy Amendment 13 + Consent Mode v2 Basic).
 * Accept and Reject buttons intentionally share equal visual weight and prominence.
 */
export function CookieConsent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const existing = readCookiePrefs();
    if (!existing) {
      setOpen(true);
      return;
    }
    setAnalytics(existing.analytics);
    setMarketing(existing.marketing);
  }, []);

  useEffect(() => {
    const reopen = () => {
      const existing = readCookiePrefs();
      setAnalytics(!!existing?.analytics);
      setMarketing(!!existing?.marketing);
      setCustomize(true);
      setOpen(true);
    };
    window.addEventListener("ylb:open-cookie-settings", reopen);
    return () => window.removeEventListener("ylb:open-cookie-settings", reopen);
  }, []);

  const decide = (next: { analytics: boolean; marketing: boolean }) => {
    writeCookiePrefs(next);
    setOpen(false);
    setCustomize(false);
  };

  if (!open || pathname.startsWith("/admin-portal")) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      dir="rtl"
      className="fixed inset-x-0 bottom-0 z-[70] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4"
    >
      <div className="rounded-2xl mx-auto max-w-4xl border border-hairline bg-gallery-elevated p-4 shadow-2xl sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="rounded-full mt-0.5 grid h-9 w-9 shrink-0 place-items-center border border-hairline text-copper-deep">
            <Cookie className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="cookie-consent-title" className="font-display text-lg font-medium text-foreground">
              העדפות פרטיות ועוגיות
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
              עוגיות חיוניות נדרשות לתפקוד העגלה והאבטחה. כלי אנליטיקה ושיווק נטענים אך ורק בהסכמתכם המפורשת. פרטים ב
              <Link to="/cookies" className="text-copper-deep underline underline-offset-4">מדיניות העוגיות</Link>{" "}
              וב
              <Link to="/privacy" className="text-copper-deep underline underline-offset-4">מדיניות הפרטיות</Link>.
            </p>

            {customize && (
              <div className="mt-4 space-y-2">
                <ToggleRow
                  title="עוגיות חיוניות"
                  desc="נדרשות לתפעול האתר — פעילות תמיד."
                  checked
                  disabled
                  onChange={() => {}}
                />
                <ToggleRow
                  title="אנליטיקה ומדידה"
                  desc="עוזרות לנו לשפר את חוויית הגלריה (GA4 / GTM)."
                  checked={analytics}
                  onChange={setAnalytics}
                />
                <ToggleRow
                  title="שיווק ורימרקטינג"
                  desc="התאמת מודעות ומדידת המרות."
                  checked={marketing}
                  onChange={setMarketing}
                />
              </div>
            )}

            {/* Symmetric Accept / Reject visual weight per Amendment 13 */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => decide({ analytics: true, marketing: true })}
                className="rounded-full min-h-10 border border-obsidian bg-obsidian px-5 text-sm font-medium text-gallery-canvas transition-colors hover:bg-copper-deep hover:border-copper-deep dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
              >
                אישור הכל
              </button>
              <button
                type="button"
                onClick={() => decide({ analytics: false, marketing: false })}
                className="rounded-full min-h-10 border border-obsidian bg-obsidian px-5 text-sm font-medium text-gallery-canvas transition-colors hover:bg-copper-deep hover:border-copper-deep dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
              >
                דחיית לא־חיוניות
              </button>
              {customize ? (
                <button
                  type="button"
                  onClick={() => decide({ analytics, marketing })}
                  className="rounded-full min-h-10 border border-hairline px-5 text-sm font-medium text-foreground transition-colors hover:border-copper-deep"
                >
                  שמירת בחירה
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCustomize(true)}
                  className="rounded-full inline-flex min-h-10 items-center gap-1.5 border border-hairline px-5 text-sm text-foreground transition-colors hover:border-copper-deep"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  התאמה אישית
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => decide({ analytics: false, marketing: false })}
            aria-label="סגירה ודחיית עוגיות לא־חיוניות"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  title, desc, checked, disabled, onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={`rounded-xl flex items-start gap-3 border border-hairline p-3 ${disabled ? "opacity-75" : "cursor-pointer hover:border-copper-deep"}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-copper-deep"
      />
      <span>
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </span>
    </label>
  );
}

export function openCookieSettings() {
  window.dispatchEvent(new Event("ylb:open-cookie-settings"));
}
