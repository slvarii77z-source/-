import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  getPlanPriceCents,
  getPlanPriceUsd,
  getSubscriptionLabel,
  isValidPlan,
  SUBSCRIPTION_PLANS,
  validateLoginInput,
  validateRegisterInput,
} from "./authValidation";
import { SUBSCRIPTION_PLANS_EN } from "./i18n";
import { verifyStripeWebhookSignature } from "../server/paymentService";

test("validateRegisterInput validates name, email, password, and plan", () => {
  assert.equal(
    validateRegisterInput({
      name: "أ",
      email: "a@b.com",
      password: "password123",
      plan: "pro",
    }).valid,
    false
  );
  assert.equal(
    validateRegisterInput({
      name: "أحمد خالد",
      email: "invalid-email",
      password: "password123",
      plan: "pro",
    }).valid,
    false
  );
  assert.equal(
    validateRegisterInput({
      name: "أحمد خالد",
      email: "ahmad@example.com",
      password: "123",
      plan: "pro",
    }).valid,
    false
  );
  assert.equal(
    validateRegisterInput({
      name: "أحمد خالد",
      email: "ahmad@example.com",
      password: "password123",
      plan: "pro",
    }).valid,
    true
  );
});

test("validateLoginInput and plan helpers work as expected", () => {
  assert.equal(validateLoginInput({ email: "bad", password: "password" }).valid, false);
  assert.equal(validateLoginInput({ email: "user@test.com", password: "123" }).valid, false);
  assert.equal(
    validateLoginInput({ email: "user@test.com", password: "secret123" }).valid,
    true
  );
  assert.equal(isValidPlan("vip"), true);
  assert.equal(isValidPlan("unknown"), false);
  assert.ok(getSubscriptionLabel("pro").includes("Pro"));
});

test("Pro is $3 and Complete VIP is $10 across Arabic, English, and server cents", () => {
  assert.equal(getPlanPriceUsd("free"), 0);
  assert.equal(getPlanPriceUsd("pro"), 3);
  assert.equal(getPlanPriceUsd("vip"), 10);
  assert.equal(getPlanPriceCents("pro"), 300);
  assert.equal(getPlanPriceCents("vip"), 1000);

  const arPro = SUBSCRIPTION_PLANS.find((p) => p.id === "pro");
  const arVip = SUBSCRIPTION_PLANS.find((p) => p.id === "vip");
  const enPro = SUBSCRIPTION_PLANS_EN.find((p) => p.id === "pro");
  const enVip = SUBSCRIPTION_PLANS_EN.find((p) => p.id === "vip");

  assert.equal(arPro?.priceUsd, 3);
  assert.ok(arPro?.priceLabel.includes("3"));
  assert.equal(arVip?.priceUsd, 10);
  assert.ok(arVip?.priceLabel.includes("10"));
  assert.equal(enPro?.priceLabel, "$3 / mo");
  assert.equal(enVip?.priceLabel, "$10 / mo");
});

test("verifyStripeWebhookSignature validates valid signatures and rejects tampered/expired payloads", () => {
  const secret = "whsec_test_secret_123456";
  const payload = JSON.stringify({ type: "checkout.session.completed", id: "evt_1" });
  const nowMs = 1_700_000_000_000;
  const ts = Math.floor(nowMs / 1000);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${ts}.${payload}`)
    .digest("hex");

  assert.equal(
    verifyStripeWebhookSignature({
      rawBody: payload,
      signatureHeader: `t=${ts},v1=${sig}`,
      webhookSecret: secret,
      nowMs,
    }),
    true
  );

  assert.equal(
    verifyStripeWebhookSignature({
      rawBody: payload + " ",
      signatureHeader: `t=${ts},v1=${sig}`,
      webhookSecret: secret,
      nowMs,
    }),
    false
  );

  assert.equal(
    verifyStripeWebhookSignature({
      rawBody: payload,
      signatureHeader: `t=${ts - 900},v1=${sig}`,
      webhookSecret: secret,
      nowMs,
    }),
    false
  );
});

