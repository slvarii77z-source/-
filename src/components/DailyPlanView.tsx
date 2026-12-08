import {
  CheckSquare,
  Dumbbell,
  RotateCcw,
  Square,
  Trash2,
  Utensils,
} from "lucide-react";
import { RealisticClipboardPlanIcon } from "./RealisticIcons";
import { GYM_EXERCISES } from "../data/exercises";
import { FOOD_TEMPLATES } from "../data/meals";
import type {
  AppLanguage,
  AppSection,
  BodyMetricsResult,
  UserBodyProfile,
} from "../types/fitness";
import { getRecommendedMeals } from "../utils/fitnessLogic";
import { getLocalizedExercise, getLocalizedMeal } from "../utils/i18n";

interface DailyPlanViewProps {
  lang: AppLanguage;
  profile: UserBodyProfile;
  metrics: BodyMetricsResult;
  plannedExerciseIds: string[];
  completedExerciseIds: string[];
  selectedMealIds: string[];
  onToggleExerciseCompleted: (id: string) => void;
  onRemoveExercise: (id: string) => void;
  onRemoveMeal: (id: string) => void;
  onClearPlan: () => void;
  onNavigate: (section: AppSection) => void;
}

export function DailyPlanView({
  lang,
  profile,
  metrics,
  plannedExerciseIds,
  completedExerciseIds,
  selectedMealIds,
  onToggleExerciseCompleted,
  onRemoveExercise,
  onRemoveMeal,
  onClearPlan,
  onNavigate,
}: DailyPlanViewProps) {
  const isEn = lang === "en";
  const plannedExercises = GYM_EXERCISES.filter((e) =>
    plannedExerciseIds.includes(e.id)
  );
  const allScaledMeals = getRecommendedMeals(
    FOOD_TEMPLATES,
    profile,
    metrics,
    "all",
    lang
  );
  const plannedMeals = allScaledMeals.filter((m) =>
    selectedMealIds.includes(m.id)
  );

  const totalMealCalories = plannedMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalMealProtein = plannedMeals.reduce((sum, m) => sum + m.protein, 0);

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticClipboardPlanIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn
                ? "Daily Plan (Workouts & Meals)"
                : "جدولك اليومي (التمارين والوجبات)"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "Track your planned workouts and chosen meals against your daily body targets."
                : "تابع تمارينك المضافة ووجباتك المختارة مقارنة باحتياج جسمك اليومي."}
            </p>
          </div>
        </div>

        {(plannedExercises.length > 0 || plannedMeals.length > 0) && (
          <button
            type="button"
            onClick={onClearPlan}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-100 min-h-[40px]"
          >
            <RotateCcw className="h-4 w-4 text-blue-600" />
            <span>{isEn ? "Clear Daily Plan" : "تفريغ جدول اليوم"}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Today's Exercises */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-neutral-950" />
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                {isEn
                  ? `Today's Workouts (${plannedExercises.length})`
                  : `تمارين اليوم (${plannedExercises.length})`}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("completed")}
                className="text-xs font-bold text-red-600 hover:underline"
              >
                {isEn
                  ? `Completed (${completedExerciseIds.length})`
                  : `المنجزة (${completedExerciseIds.length})`}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("exercises")}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                {isEn ? "Add Workouts" : "إضافة تمارين"}
              </button>
            </div>
          </div>

          {plannedExercises.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-bold text-neutral-500">
                {isEn
                  ? "No workouts added to today's plan yet."
                  : "لم تضف أي تمارين لجدول اليوم بعد."}
              </p>
              <button
                type="button"
                onClick={() => onNavigate("exercises")}
                className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                {isEn ? "Browse Gym Exercises" : "استعراض تمارين الجيم"}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {plannedExercises.map((ex) => {
                const isDone = completedExerciseIds.includes(ex.id);
                const loc = getLocalizedExercise(ex, lang, profile.goal);
                return (
                  <li
                    key={ex.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleExerciseCompleted(ex.id)}
                      aria-label={
                        isEn
                          ? `Mark ${loc.title} completed`
                          : `تحديد تمرين ${ex.nameAr} كمكتمل`
                      }
                      className="flex min-w-0 flex-1 items-start gap-3 text-start"
                    >
                      {isDone ? (
                        <CheckSquare className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-extrabold ${
                            isDone
                              ? "line-through text-neutral-400"
                              : "text-neutral-950"
                          }`}
                        >
                          {loc.title}
                        </div>
                        <div className="text-xs font-bold text-neutral-500 tabular-nums">
                          {loc.muscleLabel} · {loc.setsText}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveExercise(ex.id)}
                      aria-label={
                        isEn
                          ? `Remove ${loc.title} from daily plan`
                          : `حذف تمرين ${ex.nameAr} من جدول اليوم`
                      }
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Today's Meals */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Utensils className="h-5 w-5 text-red-600" />
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                {isEn
                  ? `Today's Meals (${plannedMeals.length})`
                  : `وجبات اليوم (${plannedMeals.length})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("meals")}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              {isEn ? "Add Meals" : "إضافة وجبات"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-neutral-50 border border-neutral-100 p-3 text-xs font-bold">
            <div>
              <span className="text-neutral-500">
                {isEn ? "Total Calories: " : "مجموع السعرات: "}
              </span>
              <strong className="font-mono text-neutral-950 tabular-nums">
                {totalMealCalories} / {metrics.targetCalories}
              </strong>
            </div>
            <div>
              <span className="text-neutral-500">
                {isEn ? "Total Protein: " : "مجموع البروتين: "}
              </span>
              <strong className="font-mono text-red-600 tabular-nums">
                {totalMealProtein} / {metrics.proteinGrams} {isEn ? "g" : "جم"}
              </strong>
            </div>
          </div>

          {plannedMeals.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-bold text-neutral-500">
                {isEn ? "No meals selected for today yet." : "لم تختر وجبات لليوم بعد."}
              </p>
              <button
                type="button"
                onClick={() => onNavigate("meals")}
                className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                {isEn ? "Pick Meals for Your Body" : "اختيار وجبات مناسبة لجسمك"}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {plannedMeals.map((meal) => {
                const loc = getLocalizedMeal(meal, lang);
                return (
                  <li
                    key={meal.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-neutral-950">
                        {loc.name}
                      </div>
                      <div className="text-xs font-bold text-neutral-500 font-mono tabular-nums">
                        {meal.scaledPortionGrams} {isEn ? "g" : "جم"} · {meal.calories}{" "}
                        {isEn ? "kcal" : "سعرة"} · {meal.protein}{" "}
                        {isEn ? "g protein" : "جم بروتين"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveMeal(meal.id)}
                      aria-label={
                        isEn
                          ? `Remove ${loc.name} from daily plan`
                          : `حذف وجبة ${meal.nameAr} من جدول اليوم`
                      }
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
