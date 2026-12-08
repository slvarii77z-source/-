import crypto from "crypto";
import type { PaymentMethodChoice, SubscriptionPlan } from "../types/fitness";
import { getPlanPriceCents, getPlanPriceUsd } from "../utils/authValidation";

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
  return key.startsWith("sk_") && key.length >= 20;
}

export function isStripeWebhookConfigured(): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
  return secret.startsWith("whsec_") && secret.length >= 16;
}

export interface StripeCheckoutSessionResult {
  id: string;
  url: string;
  payment_status?: string;
  client_reference_id?: string | null;
  metadata?: Record<string, string>;
}

export async function createStripeCheckoutSession(params: {
  userId: string;
  userEmail: string;
  plan: Exclude<SubscriptionPlan, "free">;
  method: PaymentMethodChoice;
  origin: string;
}): Promise<StripeCheckoutSessionResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_NOT_CONFIGURED");
  }

  const unitAmountCents = getPlanPriceCents(params.plan);
  const priceUsd = getPlanPriceUsd(params.plan);
  const planName =
    params.plan === "vip"
      ? "Nabd Gym — Complete VIP Monthly ($10/mo)"
      : "Nabd Gym — Athletic Pro Monthly ($3/mo)";

  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set(
    "success_url",
    `${params.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`
  );
  form.set("cancel_url", `${params.origin}/?payment=canceled`);
  form.set("customer_email", params.userEmail);
  form.set("client_reference_id", params.userId);
  form.set("metadata[userId]", params.userId);
  form.set("metadata[plan]", params.plan);
  form.set("metadata[method]", params.method);
  form.set("metadata[priceUsd]", String(priceUsd));
  form.set("payment_method_types[0]", "card");
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(unitAmountCents));
  form.set("line_items[0][price_data][recurring][interval]", "month");
  form.set("line_items[0][price_data][product_data][name]", planName);

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const data = (await response.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.id || !data.url) {
    throw new Error(data.error?.message || "STRIPE_SESSION_FAILED");
  }

  return {
    id: data.id,
    url: data.url,
  };
}

export async function retrieveStripeCheckoutSession(
  sessionId: string
): Promise<StripeCheckoutSessionResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_NOT_CONFIGURED");
  }

  if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    throw new Error("INVALID_SESSION_ID");
  }

  const response = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  );

  const data = (await response.json()) as StripeCheckoutSessionResult & {
    error?: { message?: string };
  };

  if (!response.ok || !data.id) {
    throw new Error(data.error?.message || "STRIPE_VERIFY_FAILED");
  }

  return data;
}

export function verifyStripeWebhookSignature(params: {
  rawBody: Buffer | string;
  signatureHeader: string | undefined;
  webhookSecret: string;
  toleranceSeconds?: number;
  nowMs?: number;
}): boolean {
  const { rawBody, signatureHeader, webhookSecret } = params;
  if (!signatureHeader || !webhookSecret) return false;

  const parts = signatureHeader.split(",").map((p) => p.trim());
  let timestamp = "";
  const signatures: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k === "t" && v) timestamp = v;
    if (k === "v1" && v) signatures.push(v);
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || signatures.length === 0) {
    return false;
  }

  const nowSeconds = Math.floor((params.nowMs ?? Date.now()) / 1000);
  const tolerance = params.toleranceSeconds ?? 300;
  if (Math.abs(nowSeconds - tsNum) > tolerance) {
    return false;
  }

  const bodyText = Buffer.isBuffer(rawBody)
    ? rawBody.toString("utf-8")
    : rawBody;
  const signedPayload = `${timestamp}.${bodyText}`;
  const expectedSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf-8");
    return (
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(sigBuf, expectedBuf)
    );
  });
}
