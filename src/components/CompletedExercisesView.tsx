import { useState } from "react";
import {
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  Dumbbell,
  Flame,
  PlusCircle,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
} from "lucide-react";
import { GYM_EXERCISES } from "../data/exercises";
import { RealisticCompletedTrophyIcon } from "./RealisticIcons";
import type {
  AppLanguage,
  AppSection,
  CompletedByDateMap,
  UserAccountPublic,
  UserBodyProfile,
} from "../types/fitness";
import { getRecentCompletedHistory } from "../utils/fitnessLogic";
import { getLocalizedExercise } from "../utils/i18n";

interface CompletedExercisesViewProps {
  lang: AppLanguage;
  todayKey: string;
  profile: UserBodyProfile;
  plannedExerciseIds: string[];
  completedByDate: CompletedByDateMap;
  authUser: UserAccountPublic | null;
  saveStatusLabel: string;
  onToggleExerciseCompleted: (exerciseId: string) => void;
  onUpdateWeightNote: (exerciseId: string, weightNote: string) => void;
  onClearToday: () => void;
  onForceSaveNow: () => void;
  onNavigate: (section: AppSection) => void;
}

export function CompletedExercisesView({
  lang,
  todayKey,
  profile,
  plannedExerciseIds,
  completedByDate,
  authUser,
  saveStatusLabel,
  onToggleExerciseCompleted,
  onUpdateWeightNote,
  onClearToday,
  onForceSaveNow,
  onNavigate,
}: CompletedExercisesViewProps) {
  const isEn = lang === "en";
  const todayEntries = completedByDate[todayKey] ?? [];
  const todayCompletedIds = todayEntries.map((entry) => entry.exerciseId);

  const availableToAdd = GYM_EXERCISES.filter(
    (ex) => !todayCompletedIds.includes(ex.id)
  );
  const [selectedQuickId, setSelectedQuickId] = useState<string>(
    () => availableToAdd[0]?.id ?? GYM_EXERCISES[0].id
  );

  const effectiveQuickId = availableToAdd.some((e) => e.id === selectedQuickId)
    ? selectedQuickId
    : availableToAdd[0]?.id ?? "";

  const completedExercisesDetailed = todayEntries
    .map((entry) => {
      const exercise = GYM_EXERCISES.find((e) => e.id === entry.exerciseId);
      return exercise ? { entry, exercise } : null;
    })
    .filter(
      (
        item
      ): item is {
        entry: (typeof todayEntries)[number];
        exercise: (typeof GYM_EXERCISES)[number];
      } => item !== null
    );

  const uniqueMusclesToday = Array.from(
    new Set(
      completedExercisesDetailed.map(
        (item) => getLocalizedExercise(item.exercise, lang, profile.goal).muscleLabel
      )
    )
  );

  const plannedTotal = plannedExerciseIds.length;
  const plannedCompletedCount = plannedExerciseIds.filter((id) =>
    todayCompletedIds.includes(id)
  ).length;
  const completionPct =
    plannedTotal > 0
      ? Math.min(100, Math.round((plannedCompletedCount / plannedTotal) * 100))
      : todayEntries.length > 0
      ? 100
      : 0;

  const recentHistory = getRecentCompletedHistory(completedByDate, todayKey, 7);

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(isEn ? "en-US" : "ar-SA", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(ts));
    } catch {
      return "";
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticCompletedTrophyIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn ? "Daily Completed Exercises" : "التمارين المنجزة اليومية"}
            </h1>
            <p className="text-sm font-bold text-neutral-600 tabular-nums">
              {isEn
                ? `Log your completed exercises for today (${todayKey}) with automatic data saving.`
                : `سجّل تمارينك المكتملة لليوم (${todayKey}) وتابع إنجازك مع حفظ تلقائي للبيانات.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onForceSaveNow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-900 hover:bg-blue-50 transition-colors min-h-[42px]"
          >
            <Save className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{isEn ? "Save Data Now" : "حفظ البيانات الآن"}</span>
          </button>

          {todayEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearToday}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-100 transition-colors min-h-[42px]"
            >
              <RotateCcw className="h-4 w-4 text-blue-600 shrink-0" />
              <span>{isEn ? "Reset Today's Log" : "تصفير سجل اليوم"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">
              {isEn ? "Completed Today" : "المنجز اليوم"}
            </span>
            <Trophy className="h-5 w-5 text-red-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-neutral-950 tabular-nums">
            {isEn
              ? `${completedExercisesDetailed.length} exercises`
              : `${completedExercisesDetailed.length} تمارين`}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-600 tabular-nums">
              <span>{isEn ? "Daily Plan Progress" : "إنجاز خطة اليوم"}</span>
              <span className="font-extrabold text-red-600">{completionPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-red-600 transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">
              {isEn ? "Muscles Worked Today" : "العضلات الممرّنة اليوم"}
            </span>
            <Flame className="h-5 w-5 text-neutral-950" />
          </div>
          <div className="font-display text-lg font-extrabold text-neutral-950 leading-snug">
            {uniqueMusclesToday.length > 0
              ? uniqueMusclesToday.join(" · ")
              : isEn
              ? "No muscles logged yet"
              : "لا توجد عضلات مسجلة بعد"}
          </div>
          <p className="text-xs font-bold text-neutral-500">
            {isEn
              ? "Calculated automatically from today's completed exercises."
              : "يُحتسب تلقائياً بناءً على التمارين التي أتممتها اليوم."}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">
              {isEn ? "Data Save Status" : "حالة حفظ البيانات"}
            </span>
            <CheckCircle2 className="h-5 w-5 text-blue-600" />
          </div>
          <div className="text-sm font-extrabold text-neutral-950">
            {saveStatusLabel}
          </div>
          {authUser ? (
            <p className="text-xs font-bold text-neutral-600">
              {isEn
                ? `Auto-saved on your device & synced to your account (${authUser.name}).`
                : `محفوظ تلقائياً على جهازك ومتزامن مع حسابك (${authUser.name}).`}
            </p>
          ) : (
            <div className="text-xs font-bold text-neutral-600 space-y-1">
              <p>
                {isEn
                  ? "Data is automatically saved in your browser."
                  : "البيانات محفوظة تلقائياً في متصفحك."}
              </p>
              <button
                type="button"
                onClick={() => onNavigate("account")}
                className="font-extrabold text-blue-600 hover:underline"
              >
                {isEn
                  ? "Sign in to sync with your personal account"
                  : "سجّل الدخول لحفظها في حسابك الشخصي"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Log Completed Exercise */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-red-600" />
          <h2 className="font-display text-base font-extrabold text-neutral-950">
            {isEn ? "Log a Completed Exercise Today" : "تسجيل تمرين منجز لليوم"}
          </h2>
        </div>

        {availableToAdd.length === 0 ? (
          <p className="text-sm font-bold text-neutral-700">
            {isEn
              ? "Great job! Every exercise in the library has been marked completed today."
              : "أحسنت! تم تسجيل جميع التمارين المتوفرة في الموسوعة كمنجزة اليوم."}
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              aria-label={isEn ? "Choose completed exercise" : "اختر التمرين المنجز"}
              value={effectiveQuickId}
              onChange={(e) => setSelectedQuickId(e.target.value)}
              className="flex-1 rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[44px]"
            >
              {availableToAdd.map((ex) => {
                const loc = getLocalizedExercise(ex, lang, profile.goal);
                return (
                  <option key={ex.id} value={ex.id}>
                    {loc.title} — ({loc.muscleLabel})
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => {
                if (effectiveQuickId) {
                  onToggleExerciseCompleted(effectiveQuickId);
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-extrabold text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span>{isEn ? "Mark as Completed" : "تسجيل التمرين كمنجز"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Completed Exercises List */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <CheckCheck className="h-5 w-5 text-neutral-950" />
            <h2 className="font-display text-lg font-extrabold text-neutral-950">
              {isEn
                ? `Today's Completed Exercises (${completedExercisesDetailed.length})`
                : `سجل التمارين المنجزة اليوم (${completedExercisesDetailed.length})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("exercises")}
            className="text-xs font-extrabold text-blue-600 hover:underline"
          >
            {isEn ? "Browse All Exercises" : "استعراض جميع التمارين"}
          </button>
        </div>

        {completedExercisesDetailed.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "No completed exercises logged today yet. Pick one above or from the exercises tab."
                : "لم تسجّل أي تمرين منجز اليوم بعد. اختر تمريناً من القائمة أعلاه أو من صفحة التمارين."}
            </p>
            <button
              type="button"
              onClick={() => onNavigate("exercises")}
              className="rounded-xl bg-neutral-950 hover:bg-neutral-800 px-4 py-2.5 text-xs font-bold text-white"
            >
              {isEn ? "Go to Gym Exercises" : "الذهاب إلى تمارين الجيم"}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {completedExercisesDetailed.map(({ entry, exercise }) => {
              const loc = getLocalizedExercise(exercise, lang, profile.goal);
              return (
                <li
                  key={exercise.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-red-500">
                      <Dumbbell className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-neutral-950">
                        {loc.title}
                      </div>
                      <div className="text-xs font-bold text-neutral-500 tabular-nums">
                        <span className="font-extrabold text-red-600">
                          {loc.muscleLabel}
                        </span>{" "}
                        · {loc.setsText}
                        {entry.completedAt
                          ? isEn
                            ? ` · Completed at ${formatTime(entry.completedAt)}`
                            : ` · أُنجز الساعة ${formatTime(entry.completedAt)}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:ms-auto">
                    <input
                      type="text"
                      value={entry.weightNote ?? ""}
                      onChange={(e) =>
                        onUpdateWeightNote(exercise.id, e.target.value)
                      }
                      aria-label={
                        isEn
                          ? `Weight & reps note for ${loc.title}`
                          : `ملاحظة الوزن والتكرار لتمرين ${exercise.nameAr}`
                      }
                      placeholder={
                        isEn
                          ? "Weight / reps (e.g. 60 kg × 10)"
                          : "الوزن/التكرار (مثال: 60 كجم × 10)"
                      }
                      className="w-full sm:w-56 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-950 placeholder:text-neutral-400 focus:border-blue-600 focus:bg-white focus:outline-none min-h-[40px]"
                    />

                    <button
                      type="button"
                      onClick={() => onToggleExerciseCompleted(exercise.id)}
                      aria-label={
                        isEn
                          ? `Remove ${loc.title} from completed today`
                          : `إزالة ${exercise.nameAr} من المنجزة اليوم`
                      }
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Previous Days History */}
      {recentHistory.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <CalendarDays className="h-5 w-5 text-red-600" />
            <h2 className="font-display text-base font-extrabold text-neutral-950">
              {isEn ? "Saved Previous Days Log" : "سجل الأيام السابقة المحفوظة"}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentHistory.map((day) => {
              const names = day.entries
                .map((en) => {
                  const found = GYM_EXERCISES.find((ex) => ex.id === en.exerciseId);
                  return found
                    ? getLocalizedExercise(found, lang, profile.goal).title
                    : null;
                })
                .filter(Boolean);
              return (
                <div
                  key={day.dateKey}
                  className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-neutral-950 tabular-nums">
                      {day.dateKey}
                    </span>
                    <span className="text-red-600 tabular-nums">
                      {isEn
                        ? `${day.entries.length} completed`
                        : `${day.entries.length} تمارين منجزة`}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-neutral-600 leading-relaxed">
                    {names.join(" · ")}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
