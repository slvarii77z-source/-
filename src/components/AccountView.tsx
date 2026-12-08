import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserCircle2,
  UserPlus,
} from "lucide-react";
import { OfficialPaymentCheckoutPanel } from "./OfficialPaymentCheckoutPanel";
import { RealisticAthleteAccountIcon } from "./RealisticIcons";
import type {
  AppLanguage,
  SubscriptionPlan,
  UserAccountPublic,
  UserBodyProfile,
  UserFitnessState,
} from "../types/fitness";
import {
  getSubscriptionLabel,
  SUBSCRIPTION_PLANS,
  validateLoginInput,
  validateRegisterInput,
} from "../utils/authValidation";
import { getLocalizedPlans } from "../utils/i18n";

interface AccountViewProps {
  lang: AppLanguage;
  user: UserAccountPublic | null;
  authToken: string | null;
  bodyProfile: UserBodyProfile;
  fitnessState: UserFitnessState;
  initialCheckoutPlan?: Exclude<SubscriptionPlan, "free"> | null;
  onClearInitialCheckout?: () => void;
  onAuthenticated: (
    user: UserAccountPublic,
    token: string,
    syncBodyFromServer?: boolean,
    requiresPaymentForPlan?: Exclude<SubscriptionPlan, "free"> | null
  ) => void;
  onUserUpdated: (user: UserAccountPublic) => void;
  onLogout: () => void;
}

export function AccountView({
  lang,
  user,
  authToken,
  bodyProfile,
  fitnessState,
  initialCheckoutPlan = null,
  onClearInitialCheckout,
  onAuthenticated,
  onUserUpdated,
  onLogout,
}: AccountViewProps) {
  const isEn = lang === "en";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [loadingMode, setLoadingMode] = useState<
    "login" | "register" | "account" | null
  >(null);
  const loading = loadingMode !== null;
  const [error, setError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<
    Exclude<SubscriptionPlan, "free"> | null
  >(initialCheckoutPlan);
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("payment") === "success") {
        const sid = params.get("session_id");
        return sid && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(sid) ? sid : null;
      }
    } catch {
      // Ignore URL parse issues
    }
    return null;
  });

  const plans = getLocalizedPlans(lang, SUBSCRIPTION_PLANS);

  useEffect(() => {
    fetch("/api/payments/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.stripeConfigured === "boolean") {
          setStripeConfigured(data.stripeConfigured);
        }
      })
      .catch(() => {
        // Default false
      });

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("payment") === "canceled") {
        setStatusMessage(
          isEn
            ? "Payment was canceled before completion."
            : "تم إلغاء عملية الدفع قبل إتمامها."
        );
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {
      // Ignore
    }
  }, [isEn]);

  const verifyStripeSession = useCallback(
    async (sessionId: string, token: string) => {
      setLoadingMode("account");
      setError(null);
      try {
        const res = await fetch("/api/payments/verify-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ sessionId }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error ||
              (isEn ? "Payment verification failed." : "تعذر التحقق من عملية الدفع.")
          );
        }
        onUserUpdated(data.user as UserAccountPublic);
        setPendingSessionId(null);
        setCheckoutPlan(null);
        setStatusMessage(
          isEn
            ? "Payment verified via Stripe and your subscription is now active."
            : "تم التحقق من الدفع عبر Stripe وتفعيل اشتراكك بنجاح."
        );
        window.history.replaceState({}, "", window.location.pathname);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : isEn
            ? "Could not verify payment."
            : "تعذر التحقق من الدفع."
        );
      } finally {
        setLoadingMode(null);
      }
    },
    [isEn, onUserUpdated]
  );

  useEffect(() => {
    if (authToken && pendingSessionId) {
      void verifyStripeSession(pendingSessionId, authToken);
    }
  }, [authToken, pendingSessionId, verifyStripeSession]);

  useEffect(() => {
    if (initialCheckoutPlan) {
      setCheckoutPlan(initialCheckoutPlan);
      onClearInitialCheckout?.();
    }
  }, [initialCheckoutPlan, onClearInitialCheckout]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateRegisterInput(
      {
        name,
        email,
        password,
        plan: "free",
      },
      lang
    );
    if (!check.valid) {
      setRegisterError(
        check.error ??
          (isEn
            ? "Please check your registration details."
            : "يرجى التحقق من البيانات المدخلة.")
      );
      return;
    }

    setRegisterError(null);
    setLoginError(null);
    setStatusMessage(null);
    setLoadingMode("register");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          plan: "free",
          bodyProfile,
          fitnessState,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || (isEn ? "Failed to create account." : "تعذر إنشاء الحساب.")
        );
      }
      onAuthenticated(
        data.user as UserAccountPublic,
        data.token as string,
        false,
        null
      );
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setRegisterError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Unexpected error while registering."
          : "حدث خطأ غير متوقع أثناء إنشاء الحساب."
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateLoginInput(
      {
        email: loginEmail,
        password: loginPassword,
      },
      lang
    );
    if (!check.valid) {
      setLoginError(
        check.error ??
          (isEn
            ? "Please check your email and password."
            : "يرجى التحقق من البريد الإلكتروني وكلمة المرور.")
      );
      return;
    }

    setLoginError(null);
    setRegisterError(null);
    setStatusMessage(null);
    setLoadingMode("login");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || (isEn ? "Failed to log in." : "تعذر تسجيل الدخول.")
        );
      }
      onAuthenticated(data.user as UserAccountPublic, data.token as string, true);
      setLoginPassword("");
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Error occurred during sign in."
          : "حدث خطأ أثناء تسجيل الدخول."
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const handlePlanChange = async (nextPlan: SubscriptionPlan) => {
    if (!authToken) return;
    if (nextPlan === "pro" || nextPlan === "vip") {
      setError(null);
      setStatusMessage(null);
      setCheckoutPlan(nextPlan);
      window.setTimeout(() => {
        document
          .getElementById("official-payment-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
      return;
    }

    setError(null);
    setStatusMessage(null);
    setLoadingMode("account");
    try {
      const res = await fetch("/api/auth/subscription", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ plan: nextPlan }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || (isEn ? "Failed to update plan." : "تعذر تحديث الاشتراك.")
        );
      }
      onUserUpdated(data.user as UserAccountPublic);
      setCheckoutPlan(null);
      setStatusMessage(
        isEn
          ? "Switched to Basic Free plan."
          : "تم التحويل إلى الباقة الأساسية المجانية."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Could not update subscription."
          : "تعذر تحديث الباقة."
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const handleSyncBodyProfile = async () => {
    if (!authToken) return;
    setError(null);
    setStatusMessage(null);
    setLoadingMode("account");
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(bodyProfile),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || (isEn ? "Failed to sync body measurements." : "تعذر مزامنة بيانات الجسم.")
        );
      }
      onUserUpdated(data.user as UserAccountPublic);
      setStatusMessage(
        isEn
          ? "Weight, height, and gender saved to your personal account."
          : "تم حفظ بيانات الوزن والطول والجنس داخل حسابك الشخصي."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Failed to sync data."
          : "تعذر مزامنة البيانات."
      );
    } finally {
      setLoadingMode(null);
    }
  };

  if (user) {
    return (
      <section className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
              <RealisticAthleteAccountIcon className="h-7 w-7" active />
            </span>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
                {isEn ? "Personal Account" : "الحساب الشخصي"}
              </h1>
              <p className="text-sm font-bold text-neutral-600">
                {isEn ? `Welcome ${user.name}` : `أهلاً ${user.name}`} · {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 hover:bg-neutral-100 transition-colors min-h-[42px]"
          >
            <LogOut className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{isEn ? "Sign Out" : "تسجيل الخروج"}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Active Account & Sync Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-neutral-100 pb-3">
              <Crown className="h-5 w-5 text-red-600" />
              <h2 className="font-display text-lg font-extrabold text-neutral-950">
                {isEn ? "Current Subscription Status" : "حالة الاشتراك الحالي"}
              </h2>
            </div>

            <div className="space-y-1.5">
              <div className="text-base font-extrabold text-neutral-950">
                {getSubscriptionLabel(user.plan, lang)}
              </div>
              <p className="text-sm font-bold text-neutral-600">
                {isEn
                  ? "Your account is active. Upgrade or switch plans anytime below."
                  : "حسابك مفعّل ويمكنك تغيير أو ترقية الباقة في أي وقت من الخيارات أدناه."}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-neutral-600 pt-1">
              <ShieldCheck className="h-4 w-4 text-neutral-950 shrink-0" />
              <span>
                {isEn
                  ? "Protected session with server-side password hashing"
                  : "جلسة محمية وتشفير لكلمة المرور على الخادم"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-neutral-100 pb-3">
              <UserCircle2 className="h-5 w-5 text-neutral-950" />
              <h2 className="font-display text-lg font-extrabold text-neutral-950">
                {isEn ? "Sync Body Measurements" : "مزامنة قياسات الجسم"}
              </h2>
            </div>

            <div className="text-sm font-bold text-neutral-700 tabular-nums">
              {isEn ? (
                <>
                  <span>Weight: {bodyProfile.weightKg} kg</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>Height: {bodyProfile.heightCm} cm</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{bodyProfile.gender === "male" ? "Male" : "Female"}</span>
                </>
              ) : (
                <>
                  <span>الوزن الحالي: {bodyProfile.weightKg} كجم</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>الطول: {bodyProfile.heightCm} سم</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{bodyProfile.gender === "male" ? "ذكر" : "أنثى"}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleSyncBodyProfile}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-blue-50 px-4 py-2.5 text-xs font-bold text-neutral-900 transition-colors min-h-[42px]"
            >
              <RefreshCw className="h-4 w-4 text-blue-600 shrink-0" />
              <span>
                {isEn
                  ? "Save Current Body Stats to Account"
                  : "حفظ قياسات الجسم الحالية في حسابي"}
              </span>
            </button>
          </div>
        </div>

        {/* Official Payment Methods Checkout Panel */}
        {checkoutPlan && (
          <OfficialPaymentCheckoutPanel
            lang={lang}
            authToken={authToken}
            checkoutPlan={checkoutPlan}
            stripeConfigured={stripeConfigured}
            onUserUpdated={onUserUpdated}
            onActivated={(msg) => {
              setCheckoutPlan(null);
              setStatusMessage(msg);
            }}
            onCancel={() => {
              setCheckoutPlan(null);
            }}
          />
        )}

        {/* Subscription Plans Upgrade/Switch */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-extrabold text-neutral-950">
            {isEn ? "Available Subscription Plans" : "باقات الاشتراك المتاحة"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const isCurrent = user.plan === plan.id;
              return (
                <article
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 ${
                    isCurrent
                      ? "border-red-600 bg-white"
                      : "border-neutral-200 bg-white"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-extrabold text-neutral-950">
                        {plan.title}
                      </h3>
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                          isCurrent
                            ? "bg-neutral-950 text-red-500"
                            : "bg-neutral-100 text-neutral-950"
                        }`}
                      >
                        <Crown className="h-4 w-4 shrink-0" strokeWidth={2.35} />
                      </span>
                    </div>
                    <div className="font-sans text-lg font-extrabold text-red-600 tabular-nums">
                      {plan.priceLabel}
                    </div>
                    <p className="text-xs font-bold text-neutral-600">{plan.summary}</p>
                    <ul className="space-y-1.5 border-t border-neutral-100 pt-3 text-xs font-bold text-neutral-700">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-red-600 shrink-0 mt-0.5" strokeWidth={2.5} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || loading}
                    onClick={() => handlePlanChange(plan.id)}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition-colors min-h-[42px] ${
                      isCurrent
                        ? "bg-neutral-950 text-white cursor-default"
                        : "border border-neutral-200 bg-neutral-50 text-neutral-950 hover:bg-red-600 hover:text-white hover:border-red-600"
                    }`}
                  >
                    {plan.id !== "free" && !isCurrent && (
                      <CreditCard className="h-4 w-4 shrink-0" strokeWidth={2.35} />
                    )}
                    <span>
                      {isCurrent
                        ? isEn
                          ? "Currently Active Plan"
                          : "الباقة المفعلة حالياً"
                        : plan.id === "free"
                        ? isEn
                          ? "Switch to Free Plan"
                          : "التحويل للباقة المجانية"
                        : isEn
                        ? `Subscribe & Pay ($${plan.priceUsd})`
                        : `اشترك وادفع (${plan.priceUsd} دولار)`}
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* Payment Receipts History */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
                <Receipt className="h-5 w-5" strokeWidth={2.35} />
              </span>
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                {isEn ? "Payment & Billing History" : "سجل الفواتير والمدفوعات"}
              </h2>
            </div>
            <span className="text-xs font-bold text-neutral-500">
              {stripeConfigured
                ? isEn
                  ? "Stripe Live Ready"
                  : "Stripe متصل"
                : isEn
                ? "Test / Ready for Stripe"
                : "جاهز للربط مع Stripe"}
            </span>
          </div>

          {!user.payments || user.payments.length === 0 ? (
            <p className="text-xs font-bold text-neutral-600 py-2">
              {isEn
                ? "No paid invoices yet. Upgrade to Athletic Pro ($3) or Complete VIP ($10) above."
                : "لا توجد عمليات دفع مسجلة حتى الآن. يمكنك الترقية إلى باقة Pro (3 دولار) أو VIP (10 دولار) أعلاه."}
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {user.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs font-bold"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        pay.status === "paid" ? "text-red-600" : "text-blue-600"
                      }`}
                      strokeWidth={2.35}
                    />
                    <div>
                      <div className="font-extrabold text-neutral-950">
                        {getSubscriptionLabel(pay.plan, lang)} · ${pay.amountUsd}{" "}
                        {pay.currency}
                      </div>
                      <div className="text-neutral-500">
                        {pay.provider === "stripe"
                          ? "Stripe Checkout"
                          : isEn
                          ? "Sandbox Receipt"
                          : "إيصال تجريبي"}{" "}
                        ·{" "}
                        {new Intl.DateTimeFormat(isEn ? "en-US" : "ar-SA", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(pay.paidAt ?? pay.createdAt))}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-extrabold ${
                      pay.status === "paid" ? "text-red-600" : "text-blue-600"
                    }`}
                  >
                    {pay.status === "paid"
                      ? isEn
                        ? "Paid"
                        : "مدفوع"
                      : isEn
                      ? "Pending"
                      : "قيد الانتظار"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      {/* Header — Entry Gate without Subscription Plans */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticAthleteAccountIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn ? "Sign In & Create Account" : "تسجيل الدخول وإنشاء حساب جديد"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "Sign in to your account or create a new account to enter and save your workouts."
                : "سجّل دخولك أو أنشئ حساباً جديداً للدخول إلى التطبيق وحفظ تمارينك وبيانات جسمك."}
            </p>
          </div>
        </div>
      </div>

      {/* Quick jump shortcuts on small mobile screens */}
      <div className="grid grid-cols-2 gap-2 md:hidden">
        <button
          type="button"
          onClick={() => {
            document
              .getElementById("signin-section")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
            document.getElementById("login-email")?.focus();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-950 bg-neutral-950 px-3 py-2.5 text-xs font-extrabold text-white min-h-[44px]"
        >
          <LogIn className="h-4 w-4 text-red-500 shrink-0" strokeWidth={2.4} />
          <span>{isEn ? "Sign In" : "تسجيل الدخول"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            document
              .getElementById("signup-section")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
            document.getElementById("reg-name")?.focus();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-neutral-50 min-h-[44px]"
        >
          <UserPlus className="h-4 w-4 text-red-600 shrink-0" strokeWidth={2.4} />
          <span>{isEn ? "Create Account" : "إنشاء حساب جديد"}</span>
        </button>
      </div>

      {pendingSessionId && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-extrabold text-blue-800"
        >
          <CreditCard className="h-5 w-5 text-blue-600 shrink-0" strokeWidth={2.35} />
          <span>
            {isEn
              ? "Returned from Stripe Checkout! Sign in below to verify your payment and activate your subscription."
              : "عدت من بوابة الدفع Stripe! سجّل دخولك أدناه لتأكيد الفاتورة وتفعيل اشتراكك فوراً."}
          </span>
        </div>
      )}

      {/* Two Dedicated Places: Sign In & Create New Account (Zero Subscription Clutter) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Place 1: Sign In */}
        <form
          id="signin-section"
          aria-labelledby="signin-heading"
          onSubmit={handleLogin}
          noValidate
          className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-neutral-100 pb-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
                <LogIn className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <div>
                <h2
                  id="signin-heading"
                  className="font-display text-lg font-extrabold text-neutral-950"
                >
                  {isEn ? "Sign In" : "تسجيل الدخول"}
                </h2>
                <p className="text-xs font-bold text-neutral-500">
                  {isEn
                    ? "Enter your email and password to sign in"
                    : "ادخل إلى حسابك عبر البريد الإلكتروني وكلمة المرور"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <Mail className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.35} />
                <span>{isEn ? "Email Address" : "البريد الإلكتروني"}</span>
              </label>
              <input
                id="login-email"
                type="email"
                dir="ltr"
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value);
                  if (loginError) setLoginError(null);
                }}
                placeholder="name@example.com"
                className={`w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px] ${
                  isEn ? "text-left" : "text-right"
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <KeyRound className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.35} />
                <span>{isEn ? "Password" : "كلمة المرور"}</span>
              </label>
              <input
                id="login-password"
                type="password"
                value={loginPassword}
                onChange={(e) => {
                  setLoginPassword(e.target.value);
                  if (loginError) setLoginError(null);
                }}
                placeholder="••••••"
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px]"
              />
            </div>

            {loginError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{loginError}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 px-4 py-3 text-sm font-extrabold text-white transition-colors min-h-[46px]"
          >
            <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.4} />
            <span>
              {loadingMode === "login"
                ? isEn
                  ? "Signing in..."
                  : "جارٍ تسجيل الدخول..."
                : isEn
                ? "Sign In"
                : "دخول إلى الحساب"}
            </span>
          </button>
        </form>

        {/* Place 2: Create New Account (without Subscription Plans) */}
        <form
          id="signup-section"
          aria-labelledby="signup-heading"
          onSubmit={handleRegister}
          noValidate
          className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-neutral-100 pb-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
                <UserPlus className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <div>
                <h2
                  id="signup-heading"
                  className="font-display text-lg font-extrabold text-neutral-950"
                >
                  {isEn ? "Create New Account" : "إنشاء حساب جديد"}
                </h2>
                <p className="text-xs font-bold text-neutral-500">
                  {isEn
                    ? "New here? Create your account in seconds"
                    : "مستخدم جديد؟ أنشئ حسابك للدخول مباشرةً إلى التمارين"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-name"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.35} />
                <span>{isEn ? "Full Name" : "الاسم الكامل"}</span>
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (registerError) setRegisterError(null);
                }}
                placeholder={isEn ? "e.g. Khalid Almansour" : "مثال: خالد المنصور"}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-email"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <Mail className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.35} />
                <span>{isEn ? "Email Address" : "البريد الإلكتروني"}</span>
              </label>
              <input
                id="reg-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (registerError) setRegisterError(null);
                }}
                placeholder="name@example.com"
                className={`w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px] ${
                  isEn ? "text-left" : "text-right"
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-password"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <KeyRound className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.35} />
                <span>{isEn ? "Password" : "كلمة المرور"}</span>
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (registerError) setRegisterError(null);
                }}
                placeholder={isEn ? "At least 6 characters" : "6 أحرف على الأقل"}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px]"
              />
            </div>

            {registerError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{registerError}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 px-4 py-3 text-sm font-extrabold text-white transition-colors min-h-[46px]"
          >
            <UserPlus className="h-4 w-4 text-red-500 shrink-0" strokeWidth={2.4} />
            <span>
              {loadingMode === "register"
                ? isEn
                  ? "Creating account..."
                  : "جارٍ إنشاء الحساب..."
                : isEn
                ? "Create New Account"
                : "إنشاء حساب جديد"}
            </span>
          </button>
        </form>
      </div>
    </section>
  );
}
