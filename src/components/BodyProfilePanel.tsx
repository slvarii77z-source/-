import { useState } from "react";
import {
  Activity,
  AlertCircle,
  Check,
  Droplets,
  Flame,
  RotateCcw,
  Ruler,
  Scale,
  User,
} from "lucide-react";
import { RealisticBodyScaleIcon } from "./RealisticIcons";
import type {
  ActivityLevel,
  AppLanguage,
  BodyMetricsResult,
  FitnessGoal,
  Gender,
  UserBodyProfile,
} from "../types/fitness";
import {
  DEFAULT_BODY_PROFILE,
  validateBodyInputs,
} from "../utils/fitnessLogic";

interface BodyProfilePanelProps {
  lang: AppLanguage;
  profile: UserBodyProfile;
  metrics: BodyMetricsResult;
  onSaveProfile: (next: UserBodyProfile) => void;
}

export function BodyProfilePanel({
  lang,
  profile,
  metrics,
  onSaveProfile,
}: BodyProfilePanelProps) {
  const isEn = lang === "en";
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [weightStr, setWeightStr] = useState<string>(String(profile.weightKg));
  const [heightStr, setHeightStr] = useState<string>(String(profile.heightCm));
  const [ageStr, setAgeStr] = useState<string>(String(profile.age));
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [activity, setActivity] = useState<ActivityLevel>(profile.activity);
  const [error, setError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = Number(weightStr);
    const heightCm = Number(heightStr);
    const age = Number(ageStr);

    const check = validateBodyInputs({ weightKg, heightCm, age }, lang);
    if (!check.valid) {
      setError(
        check.error ??
          (isEn ? "Please check the entered values." : "يرجى مراجعة القيم المدخلة.")
      );
      return;
    }

    setError(null);
    onSaveProfile({
      gender,
      weightKg,
      heightCm,
      age,
      goal,
      activity,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleReset = () => {
    setGender(DEFAULT_BODY_PROFILE.gender);
    setWeightStr(String(DEFAULT_BODY_PROFILE.weightKg));
    setHeightStr(String(DEFAULT_BODY_PROFILE.heightCm));
    setAgeStr(String(DEFAULT_BODY_PROFILE.age));
    setGoal(DEFAULT_BODY_PROFILE.goal);
    setActivity(DEFAULT_BODY_PROFILE.activity);
    setError(null);
    onSaveProfile(DEFAULT_BODY_PROFILE);
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
            <RealisticBodyScaleIcon className="h-7 w-7" active />
          </span>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn
                ? "Body Profile & Calorie Calculator"
                : "بيانات الجسم وحاسبة السعرات"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "Enter your weight, height, and gender (male/female) to tailor gym volume and meal portions."
                : "أدخل الوزن والطول والجنس (ذكر أو أنثى) لضبط التمارين وحصص الأكل المناسبة لجسمك بدقة."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <RotateCcw className="h-4 w-4 text-blue-600" />
          <span>{isEn ? "Reset Values" : "إعادة ضبط القيم"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5"
        >
          {/* Gender Selection */}
          <div className="space-y-2">
            <span className="flex items-center gap-2 text-sm font-bold text-neutral-900">
              <User className="h-4 w-4 text-red-600" />
              <span>{isEn ? "Gender" : "الجنس"}</span>
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={gender === "male"}
                onClick={() => setGender("male")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition-colors min-h-[44px] ${
                  gender === "male"
                    ? "border-red-600 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100"
                }`}
              >
                <span>{isEn ? "Male" : "ذكر"}</span>
              </button>
              <button
                type="button"
                aria-pressed={gender === "female"}
                onClick={() => setGender("female")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition-colors min-h-[44px] ${
                  gender === "female"
                    ? "border-red-600 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100"
                }`}
              >
                <span>{isEn ? "Female" : "أنثى"}</span>
              </button>
            </div>
          </div>

          {/* Weight, Height, Age */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="body-weight-input"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <Scale className="h-3.5 w-3.5 text-neutral-950" />
                <span>{isEn ? "Weight (kg)" : "الوزن (كجم)"}</span>
              </label>
              <input
                id="body-weight-input"
                type="number"
                min={30}
                max={250}
                step="0.5"
                value={weightStr}
                onChange={(e) => {
                  setWeightStr(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm font-mono font-bold tabular-nums text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="body-height-input"
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
              >
                <Ruler className="h-3.5 w-3.5 text-red-600" />
                <span>{isEn ? "Height (cm)" : "الطول (سم)"}</span>
              </label>
              <input
                id="body-height-input"
                type="number"
                min={120}
                max={230}
                value={heightStr}
                onChange={(e) => {
                  setHeightStr(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm font-mono font-bold tabular-nums text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="body-age-input"
                className="block text-xs font-bold text-neutral-800"
              >
                {isEn ? "Age (yrs)" : "العمر (سنة)"}
              </label>
              <input
                id="body-age-input"
                type="number"
                min={14}
                max={85}
                value={ageStr}
                onChange={(e) => {
                  setAgeStr(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm font-mono font-bold tabular-nums text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Goal */}
          <div className="space-y-1.5">
            <label
              htmlFor="body-goal-select"
              className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
            >
              <Flame className="h-3.5 w-3.5 text-red-600" />
              <span>{isEn ? "Gym Goal" : "الهدف في الجيم"}</span>
            </label>
            <select
              id="body-goal-select"
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none"
            >
              <option value="cut">
                {isEn ? "Fat Loss & Cutting" : "تنشيف وخسارة دهون"}
              </option>
              <option value="maintain">
                {isEn ? "Maintain & Tone Muscle" : "ثبات وتناسق عضلي"}
              </option>
              <option value="bulk">
                {isEn ? "Muscle Gain & Bulking" : "تضخيم وبناء كتلة عضلية"}
              </option>
            </select>
          </div>

          {/* Activity Level */}
          <div className="space-y-1.5">
            <label
              htmlFor="body-activity-select"
              className="flex items-center gap-1.5 text-xs font-bold text-neutral-800"
            >
              <Activity className="h-3.5 w-3.5 text-neutral-950" />
              <span>{isEn ? "Weekly Training Frequency" : "معدل التمرين الأسبوعي"}</span>
            </label>
            <select
              id="body-activity-select"
              value={activity}
              onChange={(e) => setActivity(e.target.value as ActivityLevel)}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none"
            >
              <option value="light">
                {isEn ? "Light (1–2 days / week)" : "خفيف (1–2 يوم في الأسبوع)"}
              </option>
              <option value="moderate">
                {isEn ? "Moderate (3–4 days / week)" : "متوسط (3–4 أيام في الأسبوع)"}
              </option>
              <option value="active">
                {isEn ? "High (5–6 days / week)" : "عالٍ (5–6 أيام في الأسبوع)"}
              </option>
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-3 text-sm font-extrabold text-white transition-colors min-h-[46px]"
          >
            {savedFeedback ? (
              <>
                <Check className="h-4 w-4" />
                <span>
                  {isEn
                    ? "Body profile & recommendations saved"
                    : "تم تحديث بيانات الجسم والتوصيات"}
                </span>
              </>
            ) : (
              <span>
                {isEn
                  ? "Calculate & Save Recommendations"
                  : "حساب الاحتياج وتحديث التوصيات"}
              </span>
            )}
          </button>
        </form>

        {/* Computed Body Results */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-neutral-950">
                  {isEn ? "Physiological Body Analysis" : "التحليل الفسيولوجي لجسمك"}
                </h2>
                <p className="text-xs font-bold text-neutral-500">
                  {isEn
                    ? `${profile.gender === "male" ? "Male" : "Female"} · ${profile.weightKg} kg · ${profile.heightCm} cm · ${profile.age} yrs`
                    : `${profile.gender === "male" ? "ذكر" : "أنثى"} · ${profile.weightKg} كجم · ${profile.heightCm} سم · ${profile.age} سنة`}
                </p>
              </div>
              <span className="text-sm font-extrabold text-red-600">
                {isEn
                  ? `BMI Status: ${metrics.bmiCategory}`
                  : `تصنيف الكتلة: ${metrics.bmiCategory}`}
              </span>
            </div>

            {/* Clean 4-metric tabular grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="border-e border-neutral-100 pe-3">
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Body Mass (BMI)" : "مؤشر الكتلة (BMI)"}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                  {metrics.bmi}
                </div>
              </div>
              <div className="sm:border-e border-neutral-100 sm:pe-3">
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Basal Rate (BMR)" : "الأيض الأساسي (BMR)"}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                  {metrics.bmr}
                </div>
              </div>
              <div className="border-e border-neutral-100 pe-3">
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Target Calories" : "السعرات المستهدفة"}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-red-600 tabular-nums">
                  {metrics.targetCalories}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-xs font-bold text-neutral-500">
                  <Droplets className="h-3.5 w-3.5 text-blue-600" />
                  <span>{isEn ? "Daily Water" : "الماء اليومي"}</span>
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                  {metrics.waterLiters} {isEn ? "L" : "لتر"}
                </div>
              </div>
            </div>

            {/* Daily Macros Strip */}
            <div className="grid grid-cols-3 gap-3 border-t border-neutral-100 pt-4">
              <div>
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Daily Protein" : "البروتين اليومي"}
                </div>
                <div className="mt-0.5 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                  {metrics.proteinGrams} {isEn ? "g" : "جم"}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Carbohydrates" : "الكربوهيدرات"}
                </div>
                <div className="mt-0.5 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                  {metrics.carbsGrams} {isEn ? "g" : "جم"}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-neutral-500">
                  {isEn ? "Healthy Fats" : "الدهون الصحية"}
                </div>
                <div className="mt-0.5 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                  {metrics.fatsGrams} {isEn ? "g" : "جم"}
                </div>
              </div>
            </div>

            {/* Tailored Guidance */}
            <div className="space-y-2.5 border-t border-neutral-100 pt-4 text-sm font-bold text-neutral-700">
              <p>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Frame Insight: " : "توصية البنية: "}
                </strong>
                {metrics.bodyTypeSummary}.
              </p>
              <p>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Training Plan: " : "خطة التدريب: "}
                </strong>
                {metrics.trainingNote}
              </p>
              <p>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Nutrition Plan: " : "خطة التغذية: "}
                </strong>
                {metrics.nutritionNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
