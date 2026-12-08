import { useState } from "react";
import {
  BookmarkPlus,
  CheckCheck,
  CheckCircle2,
  Info,
  Search,
  SlidersHorizontal,
  Timer,
  X,
} from "lucide-react";
import { GYM_EXERCISES, MUSCLE_GROUPS } from "../data/exercises";
import {
  RealisticDumbbellIcon,
  RealisticUltimateActivityIcon,
} from "./RealisticIcons";
import type {
  AppLanguage,
  Difficulty,
  GymExercise,
  MuscleGroup,
  UserBodyProfile,
} from "../types/fitness";
import { filterExercises, getGoalLabel } from "../utils/fitnessLogic";
import {
  DIFFICULTY_LABELS_EN,
  getLocalizedExercise,
  MUSCLE_GROUP_LABELS_EN,
} from "../utils/i18n";

interface ExercisesLibraryViewProps {
  lang: AppLanguage;
  profile: UserBodyProfile;
  plannedExerciseIds: string[];
  completedExerciseIds: string[];
  onToggleExerciseInPlan: (id: string) => void;
  onToggleExerciseCompleted: (id: string) => void;
}

export function ExercisesLibraryView({
  lang,
  profile,
  plannedExerciseIds,
  completedExerciseIds,
  onToggleExerciseInPlan,
  onToggleExerciseCompleted,
}: ExercisesLibraryViewProps) {
  const isEn = lang === "en";
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>("all");
  const [difficulty, setDifficulty] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<GymExercise | null>(
    null
  );

  const filtered = filterExercises(GYM_EXERCISES, {
    muscleGroup,
    difficulty,
    query,
  });

  const renderPrimaryMuscleIcon = (
    group: GymExercise["muscleGroup"],
    onDarkBox = false
  ) => {
    if (group === "cardio" || group === "core") {
      return (
        <RealisticUltimateActivityIcon
          className="h-7 w-7"
          active={onDarkBox}
        />
      );
    }
    return <RealisticDumbbellIcon className="h-7 w-7" active={onDarkBox} />;
  };

  const selectedLoc = selectedExercise
    ? getLocalizedExercise(selectedExercise, lang, profile.goal)
    : null;

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticDumbbellIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn ? "Complete Gym Exercises Library" : "موسوعة تمارين الجيم الشاملة"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "All muscle groups with sets & reps tailored to your goal: "
                : "تمارين جميع عضلات الجسم مضبوطة المجموعات والتكرارات حسب هدفك: "}
              <strong className="font-extrabold text-red-600">
                {getGoalLabel(profile.goal, lang)}
              </strong>
            </p>
          </div>
        </div>

        <div className="text-xs font-bold text-neutral-600 tabular-nums">
          {isEn
            ? `Showing ${filtered.length} of ${GYM_EXERCISES.length} exercises`
            : `التمارين المعروضة: ${filtered.length} من أصل ${GYM_EXERCISES.length}`}
        </div>
      </div>

      {/* Muscle Group Filter Buttons */}
      <div
        role="tablist"
        aria-label={isEn ? "Filter by muscle group" : "تصفية حسب العضلة"}
        className="flex flex-wrap items-center gap-1.5"
      >
        {MUSCLE_GROUPS.map((group) => {
          const isActive = muscleGroup === group.id;
          const label = isEn ? MUSCLE_GROUP_LABELS_EN[group.id] : group.label;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMuscleGroup(group.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                isActive
                  ? "bg-neutral-950 text-white"
                  : "border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100"
              }`}
            >
              <RealisticDumbbellIcon
                className="h-5 w-5 shrink-0"
                active={isActive}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Secondary Search & Difficulty Filter Bar (Blue Icons) */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600"
            strokeWidth={2.4}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={
              isEn ? "Search by exercise name or equipment" : "ابحث باسم التمرين أو الجهاز"
            }
            placeholder={
              isEn
                ? "Search by exercise name (EN/AR) or equipment..."
                : "ابحث باسم التمرين بالعربية أو الإنجليزية أو الجهاز..."
            }
            className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 ps-9 pe-3 text-sm font-bold text-neutral-950 placeholder:text-neutral-400 focus:border-blue-600 focus:outline-none min-h-[44px]"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 min-h-[44px]">
          <SlidersHorizontal
            aria-hidden="true"
            className="h-4 w-4 text-blue-600 shrink-0"
            strokeWidth={2.4}
          />
          <label
            htmlFor="difficulty-filter"
            className="text-xs font-bold text-neutral-700 whitespace-nowrap"
          >
            {isEn ? "Level:" : "المستوى:"}
          </label>
          <select
            id="difficulty-filter"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="bg-transparent py-2 text-sm font-bold text-neutral-900 focus:outline-none"
          >
            <option value="all">{isEn ? "All" : "الجميع"}</option>
            {(["مبتدئ", "متوسط", "متقدم"] as Difficulty[]).map((d) => (
              <option key={d} value={d}>
                {isEn ? DIFFICULTY_LABELS_EN[d] : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Exercises Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center space-y-3">
          <p className="text-base font-bold text-neutral-900">
            {isEn
              ? "No matching exercises found."
              : "لم يتم العثور على تمارين مطابقة للبحث."}
          </p>
          <button
            type="button"
            onClick={() => {
              setMuscleGroup("all");
              setDifficulty("all");
              setQuery("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-xs font-bold text-blue-600 hover:bg-neutral-100"
          >
            {isEn ? "Show All Exercises" : "إظهار جميع التمارين"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ex, idx) => {
            const isPlanned = plannedExerciseIds.includes(ex.id);
            const isCompletedToday = completedExerciseIds.includes(ex.id);
            const loc = getLocalizedExercise(ex, lang, profile.goal);

            const onDarkBox = idx >= 1 && idx <= 10;
            const iconBoxBg = onDarkBox ? "bg-[#000000]" : "bg-neutral-50";
            const stepsBtnBg =
              idx === 1
                ? "bg-[#ffffff]"
                : idx === 2
                ? "bg-[#f8f8f8]"
                : "";
            const stepsSvgBg = idx === 1 ? "bg-[#ffffff]" : "";

            return (
              <article
                key={ex.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-300"
              >
                <div className="space-y-3">
                  {/* Card Header with Black & Red primary icon */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 ${iconBoxBg}`}
                      >
                        {renderPrimaryMuscleIcon(ex.muscleGroup, onDarkBox)}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold text-neutral-950 leading-snug">
                          {loc.title}
                        </h2>
                        <div className="text-xs font-bold text-neutral-500 font-mono truncate">
                          {loc.subtitle}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Zero-pill unboxed metadata */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-neutral-600">
                    <span className="font-extrabold text-red-600">
                      {loc.muscleLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{loc.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{loc.equipment}</span>
                  </div>

                  <p className="text-xs font-bold leading-relaxed text-neutral-700">
                    <strong className="font-extrabold text-neutral-950">
                      {isEn ? "Target: " : "الاستهداف: "}
                    </strong>
                    {loc.primaryTarget}
                  </p>

                  <div className="rounded-xl bg-neutral-50 border border-neutral-100 px-3.5 py-2.5">
                    <div className="text-[11px] font-bold text-neutral-500">
                      {isEn ? "Recommended Volume for Your Goal" : "الحجم الموصى به لهدفك"}
                    </div>
                    <div className="mt-0.5 text-xs font-extrabold text-neutral-950 tabular-nums">
                      {loc.setsText}
                    </div>
                  </div>
                </div>

                {/* Secondary Task Actions (Blue Icons) */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedExercise(ex)}
                    aria-label={
                      isEn ? `View steps for ${loc.title}` : `عرض خطوات تمرين ${ex.nameAr}`
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-neutral-800 hover:bg-blue-50 transition-colors min-h-[40px] ${stepsBtnBg}`}
                  >
                    <Info
                      className={`h-4 w-4 text-blue-600 shrink-0 ${stepsSvgBg}`}
                      strokeWidth={2.4}
                    />
                    <span>{isEn ? "Steps" : "خطوات"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleExerciseCompleted(ex.id)}
                      aria-label={
                        isEn
                          ? isCompletedToday
                            ? `Unmark ${loc.title} completed today`
                            : `Mark ${loc.title} completed today`
                          : isCompletedToday
                          ? `إلغاء إنجاز ${ex.nameAr} اليوم`
                          : `تسجيل ${ex.nameAr} كمنجز اليوم`
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors min-h-[40px] ${
                        isCompletedToday
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "border border-neutral-200 bg-white text-neutral-800 hover:bg-blue-50"
                      }`}
                    >
                      <CheckCheck
                        className={`h-4 w-4 shrink-0 ${
                          isCompletedToday ? "text-red-600" : "text-blue-600"
                        }`}
                        strokeWidth={2.4}
                      />
                      <span>
                        {isEn
                          ? isCompletedToday
                            ? "Done"
                            : "Complete"
                          : isCompletedToday
                          ? "مُنجز"
                          : "إنجاز"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleExerciseInPlan(ex.id)}
                      aria-label={
                        isEn
                          ? isPlanned
                            ? `Remove ${loc.title} from daily plan`
                            : `Add ${loc.title} to daily plan`
                          : isPlanned
                          ? `إزالة ${ex.nameAr} من جدول اليوم`
                          : `إضافة ${ex.nameAr} لجدول اليوم`
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors min-h-[40px] ${
                        isPlanned
                          ? "bg-blue-50 text-blue-700"
                          : "border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                      }`}
                    >
                      {isPlanned ? (
                        <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
                      ) : (
                        <BookmarkPlus className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
                      )}
                      <span>
                        {isEn
                          ? isPlanned
                            ? "Planned"
                            : "Add"
                          : isPlanned
                          ? "بالجدول"
                          : "للجدول"}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Exercise Detail Modal */}
      {selectedExercise && selectedLoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exercise-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 shrink-0">
                  <RealisticDumbbellIcon className="h-7 w-7" active />
                </span>
                <div>
                  <h2
                    id="exercise-modal-title"
                    className="font-display text-lg font-extrabold text-neutral-950"
                  >
                    {selectedLoc.title}
                  </h2>
                  <p className="text-xs font-bold text-neutral-500">
                    {selectedLoc.muscleLabel} · {selectedLoc.difficulty} · {selectedLoc.equipment}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                aria-label={isEn ? "Close exercise details" : "إغلاق تفاصيل التمرين"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm font-bold">
              <div className="flex items-center justify-between rounded-xl bg-neutral-50 border border-neutral-100 px-3.5 py-2.5 text-xs">
                <span className="font-extrabold text-neutral-900">
                  {selectedLoc.setsText}
                </span>
                {selectedExercise.restSeconds > 0 && (
                  <span className="inline-flex items-center gap-1 text-neutral-600 tabular-nums">
                    <Timer className="h-3.5 w-3.5 text-blue-600" />
                    <span>
                      {isEn
                        ? `Rest ${selectedExercise.restSeconds}s`
                        : `راحة ${selectedExercise.restSeconds} ثانية`}
                    </span>
                  </span>
                )}
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-extrabold text-neutral-950">
                  {isEn ? "Proper Execution Steps" : "طريقة التنفيذ الصحيحة"}
                </h3>
                <ol className="list-decimal space-y-1.5 ps-5 text-sm font-bold text-neutral-700 leading-relaxed">
                  {selectedLoc.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-extrabold text-red-600">
                  {isEn ? "Common Mistakes to Avoid" : "أخطاء شائعة يجب تجنبها"}
                </h3>
                <ul className="list-disc space-y-1 ps-5 text-sm font-bold text-neutral-700 leading-relaxed">
                  {selectedLoc.mistakesToAvoid.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  onToggleExerciseInPlan(selectedExercise.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 min-h-[40px]"
              >
                <BookmarkPlus className="h-4 w-4 text-blue-600" />
                <span>
                  {isEn
                    ? plannedExerciseIds.includes(selectedExercise.id)
                      ? "Remove from Plan"
                      : "Add to Daily Plan"
                    : plannedExerciseIds.includes(selectedExercise.id)
                    ? "إزالة من الجدول"
                    : "إضافة لجدول اليوم"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                className="rounded-xl bg-neutral-950 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-800 min-h-[40px]"
              >
                {isEn ? "Close" : "إغلاق"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
