import type { AppLanguage, SubscriptionPlan } from "../types/fitness";

export interface PlanOption {
  id: SubscriptionPlan;
  title: string;
  priceUsd: number;
  priceLabel: string;
  summary: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: PlanOption[] = [
  {
    id: "free",
    title: "الباقة الأساسية",
    priceUsd: 0,
    priceLabel: "مجاناً",
    summary: "للمبتدئين في تنظيم التمارين اليومية",
    features: [
      "الوصول الكامل لموسوعة تمارين الجيم",
      "حاسبة الوزن والطول والسعرات الأساسية",
      "حفظ جدول التمرين والوجبات اليومي",
    ],
  },
  {
    id: "pro",
    title: "الاشتراك الرياضي (Pro)",
    priceUsd: 3,
    priceLabel: "3 دولار / شهر",
    summary: "للرياضيين الباحثين عن متابعة وتخصيص أدق",
    features: [
      "جميع مزايا الباقة الأساسية",
      "مزامنة بيانات الجسم مع الحساب الشخصي",
      "توصيات وجبات مخصصة حسب التقدم الأسبوعي",
    ],
  },
  {
    id: "vip",
    title: "الاشتراك الشامل (VIP)",
    priceUsd: 10,
    priceLabel: "10 دولار / شهر",
    summary: "أقصى دقة لبرامج التضخيم والتنشيف المتقدمة",
    features: [
      "جميع مزايا الاشتراك الرياضي (Pro)",
      "تقارير قياسات متقدمة للماكروز والأوزان",
      "أولوية تحديث الجداول التدريبية المتخصصة",
    ],
  },
];

export function getPlanPriceUsd(plan: SubscriptionPlan): number {
  if (plan === "pro") return 3;
  if (plan === "vip") return 10;
  return 0;
}

export function getPlanPriceCents(plan: SubscriptionPlan): number {
  return getPlanPriceUsd(plan) * 100;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidPlan(plan: unknown): plan is SubscriptionPlan {
  return plan === "free" || plan === "pro" || plan === "vip";
}

export function validateRegisterInput(
  input: {
    name: string;
    email: string;
    password: string;
    plan: string;
  },
  lang: AppLanguage = "ar"
): { valid: boolean; error?: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (name.length < 2 || name.length > 80) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter your full name (2 to 80 characters)."
          : "يرجى إدخال الاسم الكامل (بين حرفين و 80 حرفاً).",
    };
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter a valid email address."
          : "يرجى إدخال بريد إلكتروني صحيح.",
    };
  }
  if (input.password.length < 6 || input.password.length > 100) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Password must be at least 6 characters long."
          : "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.",
    };
  }
  if (!isValidPlan(input.plan)) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Selected subscription plan is invalid."
          : "نوع باقة الاشتراك غير صالح.",
    };
  }
  return { valid: true };
}

export function validateLoginInput(
  input: {
    email: string;
    password: string;
  },
  lang: AppLanguage = "ar"
): { valid: boolean; error?: string } {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter a valid email address."
          : "يرجى إدخال بريد إلكتروني صحيح.",
    };
  }
  if (!input.password || input.password.length < 6) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter your password (at least 6 characters)."
          : "يرجى إدخال كلمة المرور (6 أحرف على الأقل).",
    };
  }
  return { valid: true };
}

export function getSubscriptionLabel(
  plan: SubscriptionPlan,
  lang: AppLanguage = "ar"
): string {
  if (lang === "en") {
    if (plan === "pro") return "Athletic Pro";
    if (plan === "vip") return "Complete VIP";
    return "Basic Plan";
  }
  const found = SUBSCRIPTION_PLANS.find((p) => p.id === plan);
  return found ? found.title : "الباقة الأساسية";
}
