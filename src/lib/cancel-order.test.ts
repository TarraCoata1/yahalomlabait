import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { normalizeOrderNumber, orderMatchesContact } from "./cancel-order.ts";

const order = { customer_email: "Dana@Example.com", customer_phone: "054-123-4567" };

describe("cancellation request ownership", () => {
  it("accepts the email recorded on the order", () =>
    assert.equal(orderMatchesContact(order, " dana@example.com ", "0500000000"), true));
  it("accepts the phone recorded on the order in international form", () =>
    assert.equal(orderMatchesContact(order, "other@example.com", "+972 54 1234567"), true));
  it("rejects contact details that are not on the order", () =>
    assert.equal(orderMatchesContact(order, "other@example.com", "0500000000"), false));
  it("rejects an order that does not exist", () =>
    assert.equal(orderMatchesContact(null, "dana@example.com", "0541234567"), false));
  it("rejects an order with no recorded contact details", () =>
    assert.equal(orderMatchesContact({ customer_email: "", customer_phone: "" }, "", ""), false));
  it("reads order numbers with or without a leading #", () => {
    assert.equal(normalizeOrderNumber("#1024"), 1024);
    assert.equal(normalizeOrderNumber(" 1024 "), 1024);
    assert.equal(normalizeOrderNumber("abc"), null);
    assert.equal(normalizeOrderNumber("0"), null);
  });
});
