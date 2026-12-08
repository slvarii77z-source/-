import { useState } from "react";
import {
  Apple,
  CheckCircle2,
  Flame,
  PlusCircle,
} from "lucide-react";
import { FOOD_TEMPLATES, MEAL_CATEGORIES } from "../data/meals";
import { RealisticMealPlateIcon } from "./RealisticIcons";
import type {
  AppLanguage,
  BodyMetricsResult,
  MealCategory,
  UserBodyProfile,
} from "../types/fitness";
import { getGoalLabel, getRecommendedMeals } from "../utils/fitnessLogic";
import { getLocalizedMeal, MEAL_CATEGORY_LABELS_EN } from "../utils/i18n";

interface MealsRecommendationViewProps {
  lang: AppLanguage;
  profile: UserBodyProfile;
  metrics: BodyMetricsResult;
  selectedMealIds: string[];
  onToggleMealInPlan: (id: string) => void;
}

export function MealsRecommendationView({
  lang,
  profile,
  metrics,
  selectedMealIds,
  onToggleMealInPlan,
}: MealsRecommendationViewProps) {
  const isEn = lang === "en";
  const [category, setCategory] = useState<MealCategory>("all");

  const recommended = getRecommendedMeals(
    FOOD_TEMPLATES,
    profile,
    metrics,
    category,
    lang
  );

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticMealPlateIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn ? "Best Foods for Your Body" : "أفضل الأكلات حسب جسمك"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn ? (
                <>
                  Portions scaled for{" "}
                  <strong className="font-extrabold text-neutral-950 tabular-nums">
                    {profile.weightKg} kg
                  </strong>
                  ,{" "}
                  <strong className="font-extrabold text-neutral-950 tabular-nums">
                    {profile.heightCm} cm
                  </strong>{" "}
                  ({profile.gender === "male" ? "Male" : "Female"}) & goal{" "}
                  <strong className="font-extrabold text-red-600">
                    {getGoalLabel(profile.goal, lang)}
                  </strong>
                  .
                </>
              ) : (
                <>
                  الحصص محسوبة لوزن{" "}
                  <strong className="font-extrabold text-neutral-950 tabular-nums">
                    {profile.weightKg} كجم
                  </strong>{" "}
                  وطول{" "}
                  <strong className="font-extrabold text-neutral-950 tabular-nums">
                    {profile.heightCm} سم
                  </strong>{" "}
                  ({profile.gender === "male" ? "ذكر" : "أنثى"}) وهدف{" "}
                  <strong className="font-extrabold text-red-600">
                    {getGoalLabel(profile.goal, lang)}
                  </strong>
                  .
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Daily Body Nutrition Target Bar */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="border-e border-neutral-100 pe-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
              <Flame className="h-3.5 w-3.5 text-red-600" />
              <span>{isEn ? "Daily Calories" : "السعرات اليومية"}</span>
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-neutral-950 tabular-nums">
              {metrics.targetCalories} {isEn ? "kcal" : "سعرة"}
            </div>
          </div>
          <div className="sm:border-e border-neutral-100 sm:pe-3">
            <div className="text-xs font-bold text-neutral-500">
              {isEn ? "Daily Protein" : "احتياج البروتين"}
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-red-600 tabular-nums">
              {metrics.proteinGrams} {isEn ? "g" : "جم"}
            </div>
          </div>
          <div className="border-e border-neutral-100 pe-3">
            <div className="text-xs font-bold text-neutral-500">
              {isEn ? "Carbohydrates" : "الكربوهيدرات"}
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-neutral-950 tabular-nums">
              {metrics.carbsGrams} {isEn ? "g" : "جم"}
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-neutral-500">
              {isEn ? "Healthy Fats" : "الدهون الصحية"}
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-neutral-950 tabular-nums">
              {metrics.fatsGrams} {isEn ? "g" : "جم"}
            </div>
          </div>
        </div>
        <p className="mt-3 border-t border-neutral-100 pt-2.5 text-xs font-bold text-neutral-600">
          {metrics.nutritionNote}
        </p>
      </div>

      {/* Meal Category Filter */}
      <div
        role="tablist"
        aria-label={isEn ? "Meal categories" : "تصنيف الوجبات"}
        className="flex flex-wrap items-center gap-1.5"
      >
        {MEAL_CATEGORIES.map((cat) => {
          const isActive = category === cat.id;
          const label = isEn ? MEAL_CATEGORY_LABELS_EN[cat.id] : cat.label;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                isActive
                  ? "bg-neutral-950 text-white"
                  : "border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100"
              }`}
            >
              <Apple
                className={`h-4 w-4 ${
                  isActive ? "text-red-500" : "text-neutral-950"
                }`}
                strokeWidth={2.4}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Meals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {recommended.map((meal) => {
          const isAdded = selectedMealIds.includes(meal.id);
          const loc = getLocalizedMeal(meal, lang);
          return (
            <article
              key={meal.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-300"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-950">
                    <RealisticMealPlateIcon className="h-7 w-7" active />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-neutral-950 leading-snug">
                      {loc.name}
                    </h2>
                    <div className="mt-0.5 text-xs font-bold text-neutral-500">
                      <span className="font-extrabold text-neutral-900">
                        {loc.categoryLabel}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {isEn
                          ? `Portion: ${meal.scaledPortionGrams}g`
                          : `الحصة المقترحة: ${meal.scaledPortionGrams} جم`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scaled Macros Row (Tabular Numerals, No Pills) */}
                <div className="grid grid-cols-4 gap-2 rounded-xl bg-neutral-50 border border-neutral-100 px-3 py-2.5 text-center">
                  <div>
                    <div className="text-[11px] font-bold text-neutral-500">
                      {isEn ? "Calories" : "سعرات"}
                    </div>
                    <div className="font-mono text-sm font-bold text-red-600 tabular-nums">
                      {meal.calories}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-neutral-500">
                      {isEn ? "Protein" : "بروتين"}
                    </div>
                    <div className="font-mono text-sm font-bold text-neutral-950 tabular-nums">
                      {meal.protein} {isEn ? "g" : "جم"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-neutral-500">
                      {isEn ? "Carbs" : "كارب"}
                    </div>
                    <div className="font-mono text-sm font-bold text-neutral-950 tabular-nums">
                      {meal.carbs} {isEn ? "g" : "جم"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-neutral-500">
                      {isEn ? "Fats" : "دهون"}
                    </div>
                    <div className="font-mono text-sm font-bold text-neutral-950 tabular-nums">
                      {meal.fats} {isEn ? "g" : "جم"}
                    </div>
                  </div>
                </div>

                <p className="text-xs font-bold leading-relaxed text-neutral-700">
                  <strong className="font-extrabold text-neutral-950">
                    {isEn ? "Body Match: " : "ملاءمة الجسم: "}
                  </strong>
                  {meal.matchReason}
                </p>
                <p className="text-xs font-bold leading-relaxed text-neutral-600">
                  <strong className="font-extrabold text-neutral-900">
                    {isEn ? "Prep Tip: " : "التحضير: "}
                  </strong>
                  {loc.preparationTip}
                </p>
              </div>

              {/* Secondary Task Button (Blue Icon) */}
              <div className="mt-4 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => onToggleMealInPlan(meal.id)}
                  aria-label={
                    isEn
                      ? isAdded
                        ? `Remove ${loc.name} from daily meals`
                        : `Add ${loc.name} to daily meals`
                      : isAdded
                      ? `إزالة ${meal.nameAr} من وجبات اليوم`
                      : `إضافة ${meal.nameAr} إلى وجبات اليوم`
                  }
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors min-h-[42px] ${
                    isAdded
                      ? "bg-blue-50 text-blue-700"
                      : "border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                  }`}
                >
                  {isAdded ? (
                    <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                  ) : (
                    <PlusCircle className="h-4 w-4 text-blue-600 shrink-0" />
                  )}
                  <span>
                    {isEn
                      ? isAdded
                        ? "Added to Today's Meals"
                        : "Add to Today's Meals"
                      : isAdded
                      ? "مضافة لوجبات اليوم"
                      : "أضف لوجبات اليوم"}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
