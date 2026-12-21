/** Set false and redeploy to restore the original website. No URL/storage bypass. */
export const SITE_SUSPENDED: boolean = false;

export const SUSPENSION_CONTACT = {
  brand: "https://www.tarracoata.com",
  email: "moshemalkaa@gmail.com",
  emailHref: `mailto:moshemalkaa@gmail.com?subject=${encodeURIComponent("פנייה בנושא זמינות אתר")}`,
  whatsappHref: `https://wa.me/972546969367?text=${encodeURIComponent("שלום, אני פונה בעקבות הודעת השהיית האתר ואשמח לקבל פרטים נוספים.")}`,
  instagram: "https://www.instagram.com/tarracoata/",
  facebook: "https://www.facebook.com/tarracoata/",
} as const;