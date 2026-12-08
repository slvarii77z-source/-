import type {
  ActivityLevel,
  AppLanguage,
  BodyMetricsResult,
  CompletedByDateMap,
  CompletedExerciseEntry,
  FitnessGoal,
  FoodTemplate,
  GymExercise,
  MealCategory,
  MuscleGroup,
  RecommendedMeal,
  UserBodyProfile,
  UserFitnessState,
} from "../types/fitness";

export const DEFAULT_BODY_PROFILE: UserBodyProfile = {
  gender: "male",
  weightKg: 75,
  heightCm: 176,
  age: 26,
  goal: "maintain",
  activity: "moderate",
};

export function validateBodyInputs(
  input: {
    weightKg: number;
    heightCm: number;
    age: number;
  },
  lang: AppLanguage = "ar"
): { valid: boolean; error?: string } {
  if (!Number.isFinite(input.weightKg) || input.weightKg < 30 || input.weightKg > 250) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter a valid weight between 30 and 250 kg."
          : "يرجى إدخال وزن صحيح بين 30 و 250 كجم.",
    };
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm < 120 || input.heightCm > 230) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter a valid height between 120 and 230 cm."
          : "يرجى إدخال طول صحيح بين 120 و 230 سم.",
    };
  }
  if (!Number.isFinite(input.age) || input.age < 14 || input.age > 85) {
    return {
      valid: false,
      error:
        lang === "en"
          ? "Please enter a valid age between 14 and 85 years."
          : "يرجى إدخال عمر صحيح بين 14 و 85 سنة.",
    };
  }
  return { valid: true };
}

function getActivityMultiplier(activity: ActivityLevel): number {
  if (activity === "light") return 1.375;
  if (activity === "active") return 1.725;
  return 1.55;
}

export function classifyBmi(bmi: number, lang: AppLanguage = "ar"): string {
  if (lang === "en") {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Healthy Weight";
    if (bmi < 30) return "Overweight";
    return "Obese";
  }
  if (bmi < 18.5) return "نحافة";
  if (bmi < 25) return "وزن مثالي";
  if (bmi < 30) return "زيادة وزن";
  return "سمنة";
}

export function calculateBodyProfile(
  profile: UserBodyProfile,
  lang: AppLanguage = "ar"
): BodyMetricsResult {
  const heightMeters = profile.heightCm / 100;
  const rawBmi = profile.weightKg / (heightMeters * heightMeters);
  const bmi = Math.round(rawBmi * 10) / 10;
  const bmiCategory = classifyBmi(bmi, lang);

  // Mifflin-St Jeor Equation
  const genderOffset = profile.gender === "male" ? 5 : -161;
  const rawBmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    genderOffset;
  const bmr = Math.round(rawBmr);

  const tdee = Math.round(bmr * getActivityMultiplier(profile.activity));

  let targetCalories = tdee;
  if (profile.goal === "cut") {
    targetCalories = Math.max(profile.gender === "male" ? 1500 : 1200, tdee - 450);
  } else if (profile.goal === "bulk") {
    targetCalories = tdee + 350;
  }

  // Protein per kg based on goal & gender lean mass ratios
  const proteinPerKg =
    profile.goal === "cut"
      ? profile.gender === "male"
        ? 2.1
        : 1.9
      : profile.goal === "bulk"
      ? profile.gender === "male"
        ? 2.0
        : 1.8
      : profile.gender === "male"
      ? 1.8
      : 1.6;

  const proteinGrams = Math.round(profile.weightKg * proteinPerKg);
  const fatsGrams = Math.round((targetCalories * 0.25) / 9);
  const remainingCals = Math.max(
    200,
    targetCalories - proteinGrams * 4 - fatsGrams * 9
  );
  const carbsGrams = Math.round(remainingCals / 4);
  const waterLiters = Math.round(profile.weightKg * 0.038 * 10) / 10;

  let bodyTypeSummary = "";
  if (lang === "en") {
    if (bmi < 18.5) {
      bodyTypeSummary = "Lean frame needing a clean calorie surplus and compound resistance training";
    } else if (bmi < 25) {
      bodyTypeSummary =
        profile.gender === "male"
          ? "Balanced physique well suited for strength and lean muscle gain"
          : "Balanced physique well suited for muscle toning and athletic conditioning";
    } else if (bmi < 30) {
      bodyTypeSummary = "Higher body mass — prioritize fat loss while preserving lean muscle";
    } else {
      bodyTypeSummary = "Focus on a steady, safe calorie deficit and joint-friendly training";
    }
  } else {
    if (bmi < 18.5) {
      bodyTypeSummary = "بنية نحيفة تحتاج فائضاً حرارياً نظيفاً وتمارين مقاومة مركبة";
    } else if (bmi < 25) {
      bodyTypeSummary =
        profile.gender === "male"
          ? "تناسق جسماني متوازن مناسب لتطوير الكتلة والقوة"
          : "تناسق جسماني متوازن مناسب للشد العضلي واللياقة";
    } else if (bmi < 30) {
      bodyTypeSummary = "كتلة أعلى من المثالي — الأولوية لحرق الدهون مع الحفاظ على العضل";
    } else {
      bodyTypeSummary = "تركيز أساسي على العجز الحراري الآمن وتمارين منخفضة الصدمة";
    }
  }

  const trainingNote =
    lang === "en"
      ? profile.goal === "cut"
        ? "Aim for 3–4 resistance days weekly plus 25 minutes of incline walking."
        : profile.goal === "bulk"
        ? "Focus on progressive overload on compound lifts with 90s rest between sets."
        : "Combine moderate weight training with 2 light cardio sessions weekly."
      : profile.goal === "cut"
      ? "ركز على 3–4 أيام مقاومة أسبوعياً مع 25 دقيقة مشي مائل بعد التمرين."
      : profile.goal === "bulk"
      ? "ركز على التدرج بالأوزان في التمارين المركبة وراحة 90 ثانية بين المجموعات."
      : "اجمع بين تمارين الحديد المعتدلة وكارديو خفيف مرتين أسبوعياً للحفاظ على اللياقة.";

  const nutritionNote =
    lang === "en"
      ? profile.gender === "female"
        ? "Spread protein across 3–4 daily meals alongside iron- and calcium-rich foods."
        : "Distribute protein over 4 daily meals with complex carbs around workouts."
      : profile.gender === "female"
      ? "احرصي على توزيع البروتين على 3–4 وجبات يومياً مع مصادر غنية بالحديد والكالسيوم."
      : "وزّع البروتين على 4 وجبات يومياً مع الكربوهيدرات المعقدة قبل وبعد التمرين.";

  return {
    bmi,
    bmiCategory,
    bodyTypeSummary,
    bmr,
    tdee,
    targetCalories,
    proteinGrams,
    carbsGrams,
    fatsGrams,
    waterLiters,
    trainingNote,
    nutritionNote,
  };
}

export function filterExercises(
  exercises: GymExercise[],
  options: {
    muscleGroup: MuscleGroup;
    query: string;
    difficulty: string;
  }
): GymExercise[] {
  const q = options.query.trim().toLowerCase();
  return exercises.filter((ex) => {
    if (options.muscleGroup !== "all" && ex.muscleGroup !== options.muscleGroup) {
      return false;
    }
    if (options.difficulty !== "all" && ex.difficulty !== options.difficulty) {
      return false;
    }
    if (!q) return true;
    return (
      ex.nameAr.toLowerCase().includes(q) ||
      ex.nameEn.toLowerCase().includes(q) ||
      ex.primaryTarget.toLowerCase().includes(q) ||
      ex.equipment.toLowerCase().includes(q)
    );
  });
}

export function getRecommendedMeals(
  templates: FoodTemplate[],
  profile: UserBodyProfile,
  metrics: BodyMetricsResult,
  category: MealCategory = "all",
  lang: AppLanguage = "ar"
): RecommendedMeal[] {
  // Scale factor centered around 2200 kcal baseline, clamped cleanly between 0.72 and 1.45
  const rawScale = metrics.targetCalories / 2200;
  const scale = Math.min(1.45, Math.max(0.72, rawScale));

  const filtered = templates.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    return true;
  });

  // Sort foods matching user's goal first
  const sorted = [...filtered].sort((a, b) => {
    const aMatches = a.bestForGoals.includes(profile.goal) ? 0 : 1;
    const bMatches = b.bestForGoals.includes(profile.goal) ? 0 : 1;
    return aMatches - bMatches;
  });

  return sorted.map((meal) => {
    const scaledGrams = Math.round((meal.basePortionGrams * scale) / 10) * 10;
    const factor = scaledGrams / 100;

    let matchReason: string;
    if (lang === "en") {
      const goalLabelEn =
        profile.goal === "cut"
          ? "Fat Loss & Cutting"
          : profile.goal === "bulk"
          ? "Muscle Gain & Bulking"
          : "Toning & Maintenance";
      matchReason = meal.bestForGoals.includes(profile.goal)
        ? `Strongly recommended for ${goalLabelEn} with a ${scaledGrams}g portion matched to your ${profile.weightKg} kg frame`
        : `Balanced option scaled to ${scaledGrams}g to align with your daily calories`;
    } else {
      const goalLabel =
        profile.goal === "cut"
          ? "خسارة الدهون"
          : profile.goal === "bulk"
          ? "زيادة الكتلة العضلية"
          : "التناسق والثبات";
      matchReason = meal.bestForGoals.includes(profile.goal)
        ? `موصى بها بقوة لهدف ${goalLabel} بحصة ${scaledGrams} جم تناسب وزنك (${profile.weightKg} كجم)`
        : `خيار متوازن بحصة معدلة (${scaledGrams} جم) لتناسب سعراتك اليومية`;
    }

    return {
      ...meal,
      scaledPortionGrams: scaledGrams,
      calories: Math.round(meal.baseCaloriesPer100g * factor),
      protein: Math.round(meal.proteinPer100g * factor),
      carbs: Math.round(meal.carbsPer100g * factor),
      fats: Math.round(meal.fatsPer100g * factor),
      matchReason,
    };
  });
}

export function getGoalLabel(goal: FitnessGoal, lang: AppLanguage = "ar"): string {
  if (lang === "en") {
    if (goal === "cut") return "Fat Loss & Cutting";
    if (goal === "bulk") return "Muscle Gain & Bulking";
    return "Maintain & Tone";
  }
  if (goal === "cut") return "تنشيف وخسارة دهون";
  if (goal === "bulk") return "تضخيم وبناء عضل";
  return "ثبات وتناسق";
}

export function getTodayDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCompletedIdsForDate(
  completedByDate: CompletedByDateMap,
  dateKey: string
): string[] {
  const entries = completedByDate[dateKey];
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => entry.exerciseId);
}

export function toggleCompletedExerciseForDate(
  completedByDate: CompletedByDateMap,
  dateKey: string,
  exerciseId: string,
  now = Date.now()
): CompletedByDateMap {
  const current = Array.isArray(completedByDate[dateKey])
    ? completedByDate[dateKey]
    : [];
  const exists = current.some((item) => item.exerciseId === exerciseId);

  const nextEntries: CompletedExerciseEntry[] = exists
    ? current.filter((item) => item.exerciseId !== exerciseId)
    : [{ exerciseId, completedAt: now }, ...current];

  if (nextEntries.length === 0) {
    const nextMap: CompletedByDateMap = { ...completedByDate };
    delete nextMap[dateKey];
    return nextMap;
  }

  return {
    ...completedByDate,
    [dateKey]: nextEntries,
  };
}

export function updateCompletedExerciseWeight(
  completedByDate: CompletedByDateMap,
  dateKey: string,
  exerciseId: string,
  weightNote: string
): CompletedByDateMap {
  const current = completedByDate[dateKey];
  if (!Array.isArray(current)) return completedByDate;
  const cleaned = weightNote.trim().slice(0, 40);
  return {
    ...completedByDate,
    [dateKey]: current.map((entry) =>
      entry.exerciseId === exerciseId
        ? { ...entry, weightNote: cleaned || undefined }
        : entry
    ),
  };
}

export function clearCompletedExercisesForDate(
  completedByDate: CompletedByDateMap,
  dateKey: string
): CompletedByDateMap {
  const nextMap: CompletedByDateMap = { ...completedByDate };
  delete nextMap[dateKey];
  return nextMap;
}

export function getRecentCompletedHistory(
  completedByDate: CompletedByDateMap,
  excludeDateKey?: string,
  limit = 7
): Array<{ dateKey: string; entries: CompletedExerciseEntry[] }> {
  return Object.keys(completedByDate)
    .filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key !== excludeDateKey)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit)
    .map((dateKey) => ({
      dateKey,
      entries: completedByDate[dateKey] ?? [],
    }))
    .filter((item) => item.entries.length > 0);
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID_PATTERN = /^[a-z0-9-]{2,64}$/i;

export function sanitizeFitnessState(raw: unknown): UserFitnessState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const sanitizeIdList = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of val) {
      if (typeof item === "string" && SAFE_ID_PATTERN.test(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
        if (out.length >= 100) break;
      }
    }
    return out;
  };

  const completedByDate: CompletedByDateMap = {};
  if (
    obj.completedByDate &&
    typeof obj.completedByDate === "object" &&
    !Array.isArray(obj.completedByDate)
  ) {
    const rawMap = obj.completedByDate as Record<string, unknown>;
    const dateKeys = Object.keys(rawMap)
      .filter((k) => DATE_KEY_PATTERN.test(k))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 60);

    for (const dk of dateKeys) {
      const list = rawMap[dk];
      if (!Array.isArray(list)) continue;
      const seenIds = new Set<string>();
      const validEntries: CompletedExerciseEntry[] = [];
      for (const entry of list) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const eObj = entry as Record<string, unknown>;
        if (
          typeof eObj.exerciseId !== "string" ||
          !SAFE_ID_PATTERN.test(eObj.exerciseId) ||
          seenIds.has(eObj.exerciseId)
        ) {
          continue;
        }
        seenIds.add(eObj.exerciseId);
        const completedAt =
          typeof eObj.completedAt === "number" && Number.isFinite(eObj.completedAt)
            ? eObj.completedAt
            : Date.now();
        const weightNote =
          typeof eObj.weightNote === "string" && eObj.weightNote.trim()
            ? eObj.weightNote.trim().slice(0, 40)
            : undefined;
        validEntries.push({
          exerciseId: eObj.exerciseId,
          completedAt,
          ...(weightNote ? { weightNote } : {}),
        });
        if (validEntries.length >= 60) break;
      }
      if (validEntries.length > 0) {
        completedByDate[dk] = validEntries;
      }
    }
  }

  const updatedAt =
    typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt)
      ? obj.updatedAt
      : Date.now();

  return {
    plannedExerciseIds: sanitizeIdList(obj.plannedExerciseIds),
    selectedMealIds: sanitizeIdList(obj.selectedMealIds),
    completedByDate,
    updatedAt,
  };
}
