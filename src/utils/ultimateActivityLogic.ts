import type {
  AppLanguage,
  CompletedByDateMap,
  FitnessGoal,
  GymExercise,
  UserBodyProfile,
} from "../types/fitness";

export interface UltimateChallenge {
  id: string;
  titleAr: string;
  titleEn: string;
  focusAr: string;
  focusEn: string;
  durationMinutes: number;
  workSeconds: number;
  restSeconds: number;
  metValue: number;
  bestGoals: FitnessGoal[];
  drillsAr: string[];
  drillsEn: string[];
  estimatedCalories: number;
}

export interface UltimateActivitySummary {
  score: number;
  tierLabel: string;
  caloriesBurnedToday: number;
  activeMinutesToday: number;
  completedWorkoutsToday: number;
  completedChallengesToday: number;
  muscleVarietyCount: number;
  streakDays: number;
}

const ULTIMATE_CHALLENGE_TEMPLATES: Omit<
  UltimateChallenge,
  "estimatedCalories"
>[] = [
  {
    id: "ult-metabolic-power",
    titleAr: "دائرة القوة والحرق الشامل",
    titleEn: "Full-Body Metabolic Power Circuit",
    focusAr: "كامل الجسم · قوة + لياقة",
    focusEn: "Full Body · Strength + Conditioning",
    durationMinutes: 20,
    workSeconds: 45,
    restSeconds: 15,
    metValue: 9.2,
    bestGoals: ["cut", "maintain"],
    drillsAr: [
      "بيربي كامل مع ضغط صدر — 45 ثانية",
      "قرفصاء بالدمبل مع دفع للأعلى — 45 ثانية",
      "متسلق الجبال السريع — 45 ثانية",
      "بلانك مع لمس الكتفين — 45 ثانية",
    ],
    drillsEn: [
      "Full Burpee to Push-Up — 45s",
      "Dumbbell Thruster Squat-to-Press — 45s",
      "High-Tempo Mountain Climbers — 45s",
      "Shoulder-Tap Plank Hold — 45s",
    ],
  },
  {
    id: "ult-compound-overload",
    titleAr: "تحدي القوة القصوى المركب",
    titleEn: "Peak Compound Strength Blitz",
    focusAr: "الصدر والظهر والأرجل",
    focusEn: "Chest, Back & Legs",
    durationMinutes: 25,
    workSeconds: 60,
    restSeconds: 30,
    metValue: 8.0,
    bestGoals: ["bulk", "maintain"],
    drillsAr: [
      "سكوات بالبار بتركيز عالٍ — 8 تكرارات ثقيلة",
      "تجديف بالبار للظهر — 10 تكرارات متزنة",
      "ضغط صدر بالدمبل — 10 تكرارات نظيفة",
      "حمل المزارع بأوزان ثقيلة — 40 ثانية",
    ],
    drillsEn: [
      "Heavy Barbell Back Squat — 8 controlled reps",
      "Bent-Over Barbell Row — 10 strict reps",
      "Explosive Dumbbell Press — 10 clean reps",
      "Heavy Farmer Walk Carry — 40s",
    ],
  },
  {
    id: "ult-hiit-sprint",
    titleAr: "انفجار الكارديو السريع HIIT",
    titleEn: "Explosive HIIT Sprint Protocol",
    focusAr: "القلب والأرجل وحرق الدهون",
    focusEn: "Cardio, Legs & Fat Burn",
    durationMinutes: 15,
    workSeconds: 30,
    restSeconds: 15,
    metValue: 11.0,
    bestGoals: ["cut"],
    drillsAr: [
      "سبرنت جري سريع أو دراجة هوائية — 30 ثانية",
      "نط الحبل بوتيرة عالية — 30 ثانية",
      "قفز الصندوق أو القفز المتفجر — 30 ثانية",
      "مشي مائل للاستشفاء النشط — 60 ثانية",
    ],
    drillsEn: [
      "All-Out Sprint or Assault Bike — 30s",
      "High-Cadence Jump Rope — 30s",
      "Explosive Box / Squat Jumps — 30s",
      "Active Incline Walk Recovery — 60s",
    ],
  },
  {
    id: "ult-core-iron",
    titleAr: "درع الجذع والثبات الحديدي",
    titleEn: "Iron Core & Athletic Stability",
    focusAr: "البطن وأسفل الظهر والتوازن",
    focusEn: "Core, Lower Back & Balance",
    durationMinutes: 16,
    workSeconds: 40,
    restSeconds: 20,
    metValue: 7.2,
    bestGoals: ["maintain", "cut", "bulk"],
    drillsAr: [
      "رفع الأرجل معلقاً على العقلة — 12 تكراراً",
      "بلانك جانبي متبادل — 40 ثانية لكل جانب",
      "اللف الروسي بوزن — 20 تكراراً",
      "سوبرمان لتقوية أسفل الظهر — 15 تكراراً",
    ],
    drillsEn: [
      "Hanging Leg Raises — 12 controlled reps",
      "Alternating Side Plank — 40s per side",
      "Weighted Russian Twists — 20 reps",
      "Back Extension Superman — 15 reps",
    ],
  },
];

export function estimateChallengeCalories(
  metValue: number,
  durationMinutes: number,
  profile: UserBodyProfile
): number {
  const genderFactor = profile.gender === "female" ? 0.92 : 1.0;
  // Standard MET formula: kcal/min = (MET * 3.5 * weightKg) / 200
  const kcalPerMinute = (metValue * 3.5 * profile.weightKg) / 200;
  return Math.round(kcalPerMinute * durationMinutes * genderFactor);
}

export function getBodyTailoredUltimateChallenges(
  profile: UserBodyProfile
): UltimateChallenge[] {
  return [...ULTIMATE_CHALLENGE_TEMPLATES]
    .sort((a, b) => {
      const aMatch = a.bestGoals.includes(profile.goal) ? 0 : 1;
      const bMatch = b.bestGoals.includes(profile.goal) ? 0 : 1;
      return aMatch - bMatch;
    })
    .map((tpl) => ({
      ...tpl,
      estimatedCalories: estimateChallengeCalories(
        tpl.metValue,
        tpl.durationMinutes,
        profile
      ),
    }));
}

export function computeActivityStreakDays(
  completedByDate: CompletedByDateMap,
  ultimateByDate: Record<string, string[]>,
  todayKey: string
): number {
  const baseDate = new Date(`${todayKey}T00:00:00Z`);
  if (Number.isNaN(baseDate.getTime())) return 0;

  let streak = 0;
  for (let offset = 0; offset < 30; offset++) {
    const d = new Date(baseDate.getTime() - offset * 86400000);
    const key = d.toISOString().slice(0, 10);
    const hasGym = (completedByDate[key]?.length ?? 0) > 0;
    const hasUltimate = (ultimateByDate[key]?.length ?? 0) > 0;
    if (hasGym || hasUltimate) {
      streak += 1;
    } else if (offset === 0) {
      // Today hasn't been logged yet; keep checking yesterday
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function calculateUltimateActivitySummary(params: {
  profile: UserBodyProfile;
  exercises: GymExercise[];
  completedTodayIds: string[];
  completedUltimateIdsToday: string[];
  completedByDate: CompletedByDateMap;
  ultimateByDate: Record<string, string[]>;
  todayKey: string;
  lang: AppLanguage;
}): UltimateActivitySummary {
  const {
    profile,
    exercises,
    completedTodayIds,
    completedUltimateIdsToday,
    completedByDate,
    ultimateByDate,
    todayKey,
    lang,
  } = params;

  const completedExercises = exercises.filter((ex) =>
    completedTodayIds.includes(ex.id)
  );
  const muscleVarietyCount = new Set(
    completedExercises.map((ex) => ex.muscleGroup)
  ).size;

  const challenges = getBodyTailoredUltimateChallenges(profile);
  const completedChallenges = challenges.filter((ch) =>
    completedUltimateIdsToday.includes(ch.id)
  );

  // Average 45 kcal per completed gym set block scaled by body weight + challenge calories
  const gymWorkKcal = Math.round(
    completedExercises.length * (profile.weightKg * 0.65)
  );
  const challengeKcal = completedChallenges.reduce(
    (sum, ch) => sum + ch.estimatedCalories,
    0
  );
  const caloriesBurnedToday = gymWorkKcal + challengeKcal;

  const activeMinutesToday =
    completedExercises.length * 8 +
    completedChallenges.reduce((sum, ch) => sum + ch.durationMinutes, 0);

  const rawScore =
    completedExercises.length * 12 +
    muscleVarietyCount * 8 +
    completedChallenges.length * 25;
  const score = Math.min(100, rawScore);

  let tierLabel = "";
  if (lang === "en") {
    if (score >= 80) tierLabel = "Ultimate Beast";
    else if (score >= 50) tierLabel = "High Intensity";
    else if (score >= 20) tierLabel = "Active Momentum";
    else tierLabel = "Ready to Ignite";
  } else {
    if (score >= 80) tierLabel = "نشاط مطلق خارق";
    else if (score >= 50) tierLabel = "أداء عالي القوة";
    else if (score >= 20) tierLabel = "انطلاقة نشطة";
    else tierLabel = "جاهز للانطلاق";
  }

  return {
    score,
    tierLabel,
    caloriesBurnedToday,
    activeMinutesToday,
    completedWorkoutsToday: completedExercises.length,
    completedChallengesToday: completedChallenges.length,
    muscleVarietyCount,
    streakDays: computeActivityStreakDays(
      completedByDate,
      ultimateByDate,
      todayKey
    ),
  };
}

export interface GymSessionRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  estimatedCalories: number;
}

export interface GymNotificationSchedule {
  id: string;
  timeHHMM: string; // e.g. "17:30"
  leadMinutes: 0 | 10 | 15 | 30;
  label: string;
  enabled: boolean;
}

export function formatDurationHms(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function estimateSessionCalories(
  durationSeconds: number,
  profile: UserBodyProfile
): number {
  const minutes = Math.max(0, durationSeconds) / 60;
  // Average intense gym training session MET ~ 6.8
  return Math.max(1, Math.round(estimateChallengeCalories(6.8, minutes, profile)));
}

export function isValidScheduleTime(timeHHMM: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeHHMM.trim());
}

export function getNotificationTriggerHHMM(
  timeHHMM: string,
  leadMinutes: number
): string | null {
  if (!isValidScheduleTime(timeHHMM)) return null;
  const [hhStr, mmStr] = timeHHMM.trim().split(":");
  const totalMins = Number(hhStr) * 60 + Number(mmStr) - leadMinutes;
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const outH = Math.floor(wrapped / 60);
  const outM = wrapped % 60;
  return `${String(outH).padStart(2, "0")}:${String(outM).padStart(2, "0")}`;
}

export function shouldFireGymNotification(
  schedule: GymNotificationSchedule,
  now: Date,
  firedKeysSet: Set<string>
): { fire: boolean; fireKey: string } {
  if (!schedule.enabled) return { fire: false, fireKey: "" };
  const triggerHHMM = getNotificationTriggerHHMM(
    schedule.timeHHMM,
    schedule.leadMinutes
  );
  if (!triggerHHMM) return { fire: false, fireKey: "" };

  const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  if (nowHHMM !== triggerHHMM) return { fire: false, fireKey: "" };

  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const fireKey = `${schedule.id}:${dayKey}:${nowHHMM}`;
  if (firedKeysSet.has(fireKey)) return { fire: false, fireKey };
  return { fire: true, fireKey };
}

