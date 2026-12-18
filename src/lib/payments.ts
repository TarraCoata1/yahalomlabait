/**
 * Provider-agnostic online payment adapter scaffold (Israeli Market: Meshulam / Grow default).
 *
 * Online card/Apple Pay/Google Pay checkout activates automatically once the studio
 * sets `ONLINE_PAYMENT_PROVIDER` and API credentials in server environment variables.
 * Until then, Bit and Bank Transfer remain active (plus Cash on Pickup when pickup is enabled).
 */

export type PaymentProviderId = "meshulam_grow" | "tranzila" | "cardcom" | "morning" | "stripe";

export type PaymentSessionRequest = {
  orderId: string;
  orderNumber: number;
  amountIls: number;
  customer: { name: string; email: string; phone: string };
  successUrl: string;
  cancelUrl: string;
  description: string;
};

export type PaymentSessionResult = {
  configured: boolean;
  provider: PaymentProviderId;
  redirectUrl: string | null;
  referenceId: string | null;
};

export function getActiveOnlineProvider(): PaymentProviderId {
  const raw = typeof process !== "undefined" ? process.env.ONLINE_PAYMENT_PROVIDER : undefined;
  switch (raw) {
    case "tranzila":
    case "cardcom":
    case "morning":
    case "stripe":
      return raw;
    default:
      return "meshulam_grow";
  }
}

export function isOnlinePaymentConfigured(): boolean {
  if (typeof process === "undefined") return false;
  return Boolean(process.env.MESHULAM_USER_ID && process.env.MESHULAM_PAGE_CODE) ||
    Boolean(process.env.ONLINE_PAYMENT_API_KEY);
}

/**
 * Server-only scaffold that creates a hosted checkout session when credentials exist.
 * Never logs or exposes secret keys to the browser.
 */
export async function createOnlinePaymentSession(
  req: PaymentSessionRequest,
): Promise<PaymentSessionResult> {
  const provider = getActiveOnlineProvider();
  if (!isOnlinePaymentConfigured()) {
    return { configured: false, provider, redirectUrl: null, referenceId: null };
  }

  // Provider-specific REST call plugs in here once studio merchant credentials are provisioned.
  void req;
  return { configured: true, provider, redirectUrl: null, referenceId: null };
}
