/**
 * Ownership check for cancellation requests: a request is accepted only when
 * the submitted order number exists and the submitted email or phone is the
 * one recorded on that order. Mirrored in supabase/functions/cancel-order.
 */

export function normalizeOrderNumber(input: string): number | null {
  const digits = input.trim().replace(/^#/, "").trim();
  if (!/^\d{1,12}$/.test(digits)) return null;
  const n = Number(digits);
  return n > 0 ? n : null;
}

export function normalizePhone(phone: string): string {
  let digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("972")) digits = digits.slice(3);
  return digits.replace(/^0+/, "");
}

export function orderMatchesContact(
  order: { customer_email: string | null; customer_phone: string | null } | null | undefined,
  email: string,
  phone: string,
): boolean {
  if (!order) return false;
  const orderEmail = (order.customer_email ?? "").trim().toLowerCase();
  const orderPhone = normalizePhone(order.customer_phone ?? "");
  const emailOk = orderEmail.length > 0 && orderEmail === email.trim().toLowerCase();
  const phoneOk = orderPhone.length >= 8 && orderPhone === normalizePhone(phone);
  return emailOk || phoneOk;
}
