import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  Smartphone,
  Wallet,
} from "lucide-react";
import type {
  AppLanguage,
  PaymentMethodChoice,
  SubscriptionPlan,
  UserAccountPublic,
} from "../types/fitness";
import { getPlanPriceUsd, getSubscriptionLabel } from "../utils/authValidation";

interface OfficialPaymentCheckoutPanelProps {
  lang: AppLanguage;
  authToken: string | null;
  checkoutPlan: Exclude<SubscriptionPlan, "free">;
  stripeConfigured: boolean;
  onUserUpdated: (user: UserAccountPublic) => void;
  onActivated: (message: string) => void;
  onCancel: () => void;
}

export function OfficialPaymentCheckoutPanel({
  lang,
  authToken,
  checkoutPlan,
  stripeConfigured,
  onUserUpdated,
  onActivated,
  onCancel,
}: OfficialPaymentCheckoutPanelProps) {
  const isEn = lang === "en";
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodChoice>("card");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [stripeCheckoutUrl, setStripeCheckoutUrl] = useState<string | null>(
    null
  );

  const handleStartRealCheckout = async () => {
    if (!authToken) return;
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          plan: checkoutPlan,
          method: paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEn ? "Could not start payment session." : "تعذر بدء جلسة الدفع.")
        );
      }

      if (
        data.mode === "stripe" &&
        typeof data.checkoutUrl === "string" &&
        data.checkoutUrl.startsWith("https://checkout.stripe.com/")
      ) {
        if (data.user) onUserUpdated(data.user as UserAccountPublic);
        setStripeCheckoutUrl(data.checkoutUrl);
        if (window.self === window.top) {
          window.location.assign(data.checkoutUrl);
        }
        return;
      }

      if (data.mode === "stripe_setup_required") {
        setStatusMessage(
          isEn
            ? "Stripe secret key is not added yet. Add STRIPE_SECRET_KEY in Settings -> Secrets for live cards, or activate via Preview Payment below."
            : "مفتاح Stripe غير مضاف بعد. أضف STRIPE_SECRET_KEY في الإعدادات لتفعيل الخصم الفعلي للبطاقات، أو أكمل التفعيل التجريبي أدناه."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Payment session error."
          : "تعذر إنشاء جلسة الدفع."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxConfirmPayment = async () => {
    if (!authToken) return;
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments/sandbox-confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          plan: checkoutPlan,
          method: paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEn ? "Could not confirm payment." : "تعذر تأكيد الدفع.")
        );
      }
      onUserUpdated(data.user as UserAccountPublic);
      const priceUsd = getPlanPriceUsd(checkoutPlan);
      onActivated(
        isEn
          ? `Payment ($${priceUsd}) confirmed and ${getSubscriptionLabel(checkoutPlan, lang)} is now active.`
          : `تم تأكيد الدفع (${priceUsd} دولار) وتفعيل ${getSubscriptionLabel(checkoutPlan, lang)} بنجاح.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Payment confirmation failed."
          : "تعذر إتمام الدفع."
      );
    } finally {
      setLoading(false);
    }
  };

  const officialMethods: Array<{
    id: PaymentMethodChoice;
    title: string;
    subtitle: string;
    icon: typeof CreditCard;
  }> = [
    {
      id: "card",
      title: isEn ? "Visa / Mastercard / mada" : "بطاقة بنكية (Visa / Mastercard)",
      subtitle: isEn ? "Official 3D-Secure Card" : "دفع رسمي مشفر عبر Stripe",
      icon: CreditCard,
    },
    {
      id: "apple_pay",
      title: "Apple Pay",
      subtitle: isEn ? "Express iOS & Safari Pay" : "الدفع السريع الرسمي عبر Apple",
      icon: Smartphone,
    },
    {
      id: "google_pay",
      title: "Google Pay",
      subtitle: isEn ? "Express Android & Chrome Pay" : "الدفع السريع الرسمي عبر Google",
      icon: Wallet,
    },
  ];

  return (
    <div
      id="official-payment-panel"
      aria-label={isEn ? "Official payment methods" : "طرق الدفع الرسمية لتفعيل الاشتراك"}
      className="rounded-2xl border-2 border-red-600 bg-white p-5 sm:p-6 space-y-5 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
            <CreditCard className="h-6 w-6" strokeWidth={2.35} />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold text-neutral-950">
              {isEn
                ? `Official Payment Methods — ${getSubscriptionLabel(checkoutPlan, lang)}`
                : `طرق الدفع الرسمية لتفعيل — ${getSubscriptionLabel(checkoutPlan, lang)}`}
            </h2>
            <p className="text-xs font-bold text-neutral-600">
              {isEn
                ? "Select an official payment method via Stripe Checkout to activate immediately."
                : "اختر وسيلة الدفع الرسمية عبر بوابة Stripe المعتمدة لتفعيل الاشتراك فوراً."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-sans text-2xl font-extrabold text-red-600 tabular-nums">
            {isEn
              ? `$${getPlanPriceUsd(checkoutPlan)} / mo`
              : `${getPlanPriceUsd(checkoutPlan)} دولار / شهر`}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-700 hover:bg-neutral-100"
          >
            {isEn ? "Cancel" : "إلغاء"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Official Payment Method Selector */}
      <div className="space-y-2.5">
        <div className="text-xs font-extrabold text-neutral-900">
          {isEn ? "Choose Official Payment Method" : "اختر طريقة الدفع الرسمية"}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {officialMethods.map((opt) => {
            const Icon = opt.icon;
            const active = paymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaymentMethod(opt.id)}
                aria-pressed={active}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-start transition-colors min-h-[60px] ${
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-900 hover:bg-neutral-100"
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    active ? "text-red-500" : "text-neutral-950"
                  }`}
                  strokeWidth={2.4}
                />
                <div>
                  <div className="text-xs font-extrabold">{opt.title}</div>
                  <div
                    className={`text-[11px] font-bold ${
                      active ? "text-neutral-300" : "text-neutral-500"
                    }`}
                  >
                    {opt.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
        <div className="flex items-start gap-2.5 text-xs font-bold text-neutral-700">
          <Lock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" strokeWidth={2.4} />
          <div>
            {stripeConfigured ? (
              <span>
                {isEn
                  ? "Official Stripe Checkout is connected. You will be redirected to Stripe's hosted secure payment page."
                  : "بوابة Stripe الرسمية متصلة وجاهزة. سيتم تحويلك إلى صفحة الدفع الرسمية المشفرة لتفعيل الباقة."}
              </span>
            ) : (
              <span>
                {isEn
                  ? "Official Stripe Checkout ready: add STRIPE_SECRET_KEY in Secrets for live cards, or confirm preview activation below."
                  : "بوابة Stripe الرسمية جاهزة: أضف STRIPE_SECRET_KEY في الإعدادات للبطاقات الحقيقية، أو أكمل التفعيل التجريبي الآن."}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {stripeCheckoutUrl ? (
            <a
              href={stripeCheckoutUrl}
              target="_top"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-3 text-xs font-extrabold text-white transition-colors min-h-[44px]"
            >
              <ExternalLink className="h-4 w-4 shrink-0" strokeWidth={2.35} />
              <span>
                {isEn
                  ? `Continue to Stripe ($${getPlanPriceUsd(checkoutPlan)})`
                  : `المتابعة لبوابة Stripe (${getPlanPriceUsd(checkoutPlan)} دولار)`}
              </span>
            </a>
          ) : stripeConfigured ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleStartRealCheckout}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 px-5 py-3 text-xs font-extrabold text-white transition-colors min-h-[44px]"
            >
              <CreditCard className="h-4 w-4 shrink-0" strokeWidth={2.35} />
              <span>
                {loading
                  ? isEn
                    ? "Connecting Stripe..."
                    : "جارٍ فتح بوابة الدفع..."
                  : isEn
                  ? `Pay $${getPlanPriceUsd(checkoutPlan)} & Activate`
                  : `ادفع ${getPlanPriceUsd(checkoutPlan)} دولار وفعّل الاشتراك`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleSandboxConfirmPayment}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 px-5 py-3 text-xs font-extrabold text-white transition-colors min-h-[44px]"
            >
              <CreditCard className="h-4 w-4 shrink-0" strokeWidth={2.35} />
              <span>
                {loading
                  ? isEn
                    ? "Activating..."
                    : "جارٍ التفعيل..."
                  : isEn
                  ? `Activate Now ($${getPlanPriceUsd(checkoutPlan)})`
                  : `تفعيل الاشتراك الآن (${getPlanPriceUsd(checkoutPlan)} دولار)`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
