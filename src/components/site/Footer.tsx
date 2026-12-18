import { Link } from "@tanstack/react-router";
import { openCookieSettings } from "@/components/site/CookieConsent";
import { Instagram, Facebook, Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { BRAND_INFO } from "@/data/pricing";
import { BrandWordmark } from "@/components/site/BrandWordmark";
import tarraLogo from "@/assets/tarracoata-logo.asset.json";
import { resolveImage } from "@/lib/catalog";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer data-site-footer className="mt-16 border-t border-hairline bg-gallery-surface/70 md:mt-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-5 md:px-8">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-3">
            <img src="/favicon-192.png" alt="לוגו יהלום לבית" width={48} height={48} className="h-12 w-12 rounded-full border border-hairline" />
            <div className="font-display text-2xl font-bold">
              <BrandWordmark />
            </div>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-secondary">
            גלריית בוטיק ישראלית לאמנות קיר על זכוכית מחוסמת אקסטרה קליר 6 מ״מ בהדפסת UV ישירה — מודיעין, ישראל.
          </p>
          <ul className="pt-2 text-sm text-ink-secondary md:space-y-1.5">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-copper-deep" aria-hidden="true" />
              <a href={`tel:${BRAND_INFO.phoneE164}`} className="link-underline inline-flex min-h-11 items-center md:min-h-0 tabular-nums-bidi hover:text-foreground">
                <bdi dir="ltr">{BRAND_INFO.phoneDisplay}</bdi>
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-copper-deep" aria-hidden="true" />
              <a href={`mailto:${BRAND_INFO.email}`} className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">
                <bdi dir="ltr">{BRAND_INFO.email}</bdi>
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-copper-deep" aria-hidden="true" />
              <a href={BRAND_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">
                ייעוץ בוואטסאפ
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-copper-deep" aria-hidden="true" />
              <span>{BRAND_INFO.address}</span>
            </li>
          </ul>
          <div className="flex gap-2 pt-2">
            {[
              { i: Instagram, href: BRAND_INFO.socials.instagram, label: "יהלום לבית באינסטגרם" },
              { i: Facebook, href: BRAND_INFO.socials.facebook, label: "יהלום לבית בפייסבוק" },
              { i: TikTokIcon, href: BRAND_INFO.socials.tiktok, label: "יהלום לבית בטיקטוק" },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-11 w-11 place-items-center rounded-full border border-hairline text-foreground transition-colors hover:border-copper-deep hover:text-copper-deep"
              >
                <s.i className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">קולקציות</h3>
          <ul className="text-sm text-ink-secondary md:space-y-2">
            <li><Link to="/shop" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">כל היצירות</Link></li>
            <li><Link to="/shop/square" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">יצירות מרובעות</Link></li>
            <li><Link to="/shop/rectangle" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">יצירות מלבניות</Link></li>
            <li><Link to="/custom" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">הקשבה לחלל / עיצוב אישי</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">מדריכים ושירות</h3>
          <ul className="text-sm text-ink-secondary md:space-y-2">
            <li><Link to="/guides/glass-art-size-guide" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">מדריך בחירת מידה</Link></li>
            <li><Link to="/guides/extra-clear-glass-vs-canvas" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">זכוכית מול קנבס</Link></li>
            <li><Link to="/hanging-guide" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">מדריך תלייה</Link></li>
            <li><Link to="/shipping" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">משלוחים והתקנה</Link></li>
            <li><Link to="/faq" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">שאלות נפוצות</Link></li>
            <li><Link to="/contact" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">צור קשר</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold tracking-wider text-foreground">מידע ומשפטי</h3>
          <ul className="text-sm text-ink-secondary md:space-y-2">
            <li><Link to="/cancel-order" className="link-underline inline-flex min-h-11 items-center md:min-h-0 font-medium text-foreground hover:text-copper-deep">ביטול עסקה</Link></li>
            <li><Link to="/accessibility" className="link-underline inline-flex min-h-11 items-center md:min-h-0 font-medium text-foreground hover:text-copper-deep">הצהרת נגישות</Link></li>
            <li><Link to="/returns" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">החזרות וביטולים</Link></li>
            <li><Link to="/terms" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">תקנון ותנאי שימוש</Link></li>
            <li><Link to="/privacy" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">מדיניות פרטיות</Link></li>
            <li><Link to="/cookies" className="link-underline inline-flex min-h-11 items-center md:min-h-0 hover:text-foreground">מדיניות עוגיות</Link></li>
            <li>
              <button type="button" onClick={openCookieSettings} className="rounded-full inline-flex min-h-11 items-center px-3 border border-hairline hover:text-foreground">
                הגדרות עוגיות
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-hairline px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-4 md:justify-between">
          <span>© {new Date().getFullYear()} <BrandWordmark sparkle={false} /> · כל הזכויות שמורות · המחירים באתר כוללים מע״מ (18%)</span>
          <a href="https://tarracoata.com" target="_blank" rel="noopener noreferrer" dir="ltr" className="tarracoata-credit inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-1.5 font-medium text-foreground">
            <img src={resolveImage(tarraLogo.url)} alt="" width={26} height={26} loading="lazy" className="size-7 rounded-full object-cover" />
            <span>Crafted by <strong className="font-semibold text-copper-deep">TarraCoata</strong></span>
          </a>
        </div>
      </div>
    </footer>
  );
}
