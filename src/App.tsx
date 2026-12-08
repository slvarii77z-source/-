import { type ReactElement, useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Edit3, Globe, Play, X } from "lucide-react";
import { AccountView } from "./components/AccountView";
import { BodyProfilePanel } from "./components/BodyProfilePanel";
import { CompletedExercisesView } from "./components/CompletedExercisesView";
import { DailyPlanView } from "./components/DailyPlanView";
import { ExercisesLibraryView } from "./components/ExercisesLibraryView";
import { MealsRecommendationView } from "./components/MealsRecommendationView";
import {
  RealisticAthleteAccountIcon,
  RealisticBodyScaleIcon,
  RealisticClipboardPlanIcon,
  RealisticCompletedTrophyIcon,
  RealisticDumbbellIcon,
  RealisticMealPlateIcon,
  RealisticUltimateActivityIcon,
  type RealisticIconProps,
} from "./components/RealisticIcons";
import { UltimateActivityView } from "./components/UltimateActivityView";
import type {
  AppLanguage,
  AppSection,
  CompletedByDateMap,
  SubscriptionPlan,
  UserAccountPublic,
  UserBodyProfile,
  UserFitnessState,
} from "./types/fitness";
import {
  calculateBodyProfile,
  clearCompletedExercisesForDate,
  DEFAULT_BODY_PROFILE,
  getCompletedIdsForDate,
  getTodayDateKey,
  sanitizeFitnessState,
  toggleCompletedExerciseForDate,
  updateCompletedExerciseWeight,
} from "./utils/fitnessLogic";

import {
  estimateSessionCalories,
  shouldFireGymNotification,
  type GymNotificationSchedule,
  type GymSessionRecord,
} from "./utils/ultimateActivityLogic";

const STORAGE_LANG_KEY = "siraj_gym_lang_v1";
const STORAGE_PROFILE_KEY = "siraj_gym_profile_v1";
const STORAGE_EXERCISES_KEY = "siraj_gym_planned_exercises_v1";
const STORAGE_COMPLETED_KEY = "siraj_gym_completed_exercises_v1";
const STORAGE_COMPLETED_BY_DATE_KEY = "siraj_gym_completed_by_date_v1";
const STORAGE_MEALS_KEY = "siraj_gym_planned_meals_v1";
const STORAGE_ULTIMATE_BY_DATE_KEY = "siraj_gym_ultimate_by_date_v1";
const STORAGE_ACTIVE_SESSION_KEY = "siraj_gym_active_session_start_v1";
const STORAGE_SESSION_HISTORY_KEY = "siraj_gym_sessions_v1";
const STORAGE_START_REMINDER_KEY = "siraj_gym_start_reminder_ts_v1";
const STORAGE_GYM_SCHEDULES_KEY = "siraj_gym_schedules_v1";

function playGymChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // Ignore audio context restrictions
  }
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === "en" || saved === "ar") return saved;
  } catch {
    // Ignore storage error
  }
  return "ar"; // Arabic is the primary default language
}

function loadInitialCompletedByDate(todayKey: string): CompletedByDateMap {
  const existingMap = loadJson<CompletedByDateMap | null>(
    STORAGE_COMPLETED_BY_DATE_KEY,
    null
  );
  if (
    existingMap &&
    typeof existingMap === "object" &&
    !Array.isArray(existingMap)
  ) {
    const sanitized = sanitizeFitnessState({ completedByDate: existingMap });
    if (sanitized) return sanitized.completedByDate;
  }
  const legacyList = loadJson<string[]>(STORAGE_COMPLETED_KEY, []);
  if (Array.isArray(legacyList) && legacyList.length > 0) {
    const now = Date.now();
    return {
      [todayKey]: legacyList.map((exerciseId) => ({
        exerciseId,
        completedAt: now,
      })),
    };
  }
  return {};
}

export default function App() {
  const todayKey = getTodayDateKey();
  const [lang, setLang] = useState<AppLanguage>(loadInitialLanguage);
  const isEn = lang === "en";

  const [section, setSection] = useState<AppSection>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("payment")) return "account";
    } catch {
      // Ignore
    }
    return "exercises";
  });

  const [authUser, setAuthUser] = useState<UserAccountPublic | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [pendingCheckoutPlan, setPendingCheckoutPlan] = useState<
    Exclude<SubscriptionPlan, "free"> | null
  >(null);
  const isAuthenticated = Boolean(authUser && authToken);

  const [profile, setProfile] = useState<UserBodyProfile>(() =>
    loadJson<UserBodyProfile>(STORAGE_PROFILE_KEY, DEFAULT_BODY_PROFILE)
  );
  const [plannedExerciseIds, setPlannedExerciseIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_EXERCISES_KEY, [
      "chest-bench-press",
      "legs-barbell-squat",
    ])
  );
  const [completedByDate, setCompletedByDate] = useState<CompletedByDateMap>(
    () => loadInitialCompletedByDate(todayKey)
  );
  const [selectedMealIds, setSelectedMealIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_MEALS_KEY, [
      "meal-oats-eggs",
      "meal-chicken-rice",
    ])
  );
  const [ultimateByDate, setUltimateByDate] = useState<Record<string, string[]>>(
    () => loadJson<Record<string, string[]>>(STORAGE_ULTIMATE_BY_DATE_KEY, {})
  );
  const [activeSessionStartedAt, setActiveSessionStartedAt] = useState<
    number | null
  >(() => loadJson<number | null>(STORAGE_ACTIVE_SESSION_KEY, null));
  const [sessionHistory, setSessionHistory] = useState<GymSessionRecord[]>(() =>
    loadJson<GymSessionRecord[]>(STORAGE_SESSION_HISTORY_KEY, [])
  );
  const [startReminderTargetTs, setStartReminderTargetTs] = useState<
    number | null
  >(() => loadJson<number | null>(STORAGE_START_REMINDER_KEY, null));
  const [gymSchedules, setGymSchedules] = useState<GymNotificationSchedule[]>(
    () => loadJson<GymNotificationSchedule[]>(STORAGE_GYM_SCHEDULES_KEY, [])
  );
  const [gymAlertBanner, setGymAlertBanner] = useState<{
    title: string;
    body: string;
  } | null>(null);
  const firedScheduleKeysRef = useRef<Set<string>>(new Set());
  const [saveStatusLabel, setSaveStatusLabel] = useState<string>(() =>
    loadInitialLanguage() === "en" ? "Auto-saved" : "تم الحفظ تلقائياً"
  );
  const isFirstRender = useRef(true);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage quota
    }
  }, [lang]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [section, isAuthenticated]);

  const completedTodayIds = getCompletedIdsForDate(completedByDate, todayKey);

  const buildFitnessState = useCallback(
    (): UserFitnessState => ({
      plannedExerciseIds,
      selectedMealIds,
      completedByDate,
      updatedAt: Date.now(),
    }),
    [plannedExerciseIds, selectedMealIds, completedByDate]
  );

  const persistLocalSnapshot = useCallback(
    (
      nextProfile: UserBodyProfile,
      nextPlanned: string[],
      nextCompletedMap: CompletedByDateMap,
      nextMeals: string[]
    ) => {
      try {
        localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(nextProfile));
        localStorage.setItem(STORAGE_EXERCISES_KEY, JSON.stringify(nextPlanned));
        localStorage.setItem(
          STORAGE_COMPLETED_BY_DATE_KEY,
          JSON.stringify(nextCompletedMap)
        );
        localStorage.setItem(STORAGE_MEALS_KEY, JSON.stringify(nextMeals));
      } catch {
        // Ignore storage quota
      }
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_ULTIMATE_BY_DATE_KEY,
        JSON.stringify(ultimateByDate)
      );
      localStorage.setItem(
        STORAGE_ACTIVE_SESSION_KEY,
        JSON.stringify(activeSessionStartedAt)
      );
      localStorage.setItem(
        STORAGE_SESSION_HISTORY_KEY,
        JSON.stringify(sessionHistory)
      );
      localStorage.setItem(
        STORAGE_START_REMINDER_KEY,
        JSON.stringify(startReminderTargetTs)
      );
      localStorage.setItem(
        STORAGE_GYM_SCHEDULES_KEY,
        JSON.stringify(gymSchedules)
      );
    } catch {
      // Ignore storage quota
    }
  }, [
    ultimateByDate,
    activeSessionStartedAt,
    sessionHistory,
    startReminderTargetTs,
    gymSchedules,
  ]);

  const fireGymAlert = useCallback((title: string, body: string) => {
    setGymAlertBanner({ title, body });
    playGymChime();
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore OS notification error
      }
    }
  }, []);

  const isPaidSubscriber = authUser?.plan === "pro" || authUser?.plan === "vip";

  useEffect(() => {
    if (!isAuthenticated || !isPaidSubscriber) return;
    const checkTimersAndSchedules = () => {
      const now = new Date();
      if (startReminderTargetTs && now.getTime() >= startReminderTargetTs) {
        setStartReminderTargetTs(null);
        fireGymAlert(
          isEn ? "Time to Start Your Gym Session!" : "حان وقت بدء تمرين الجيم!",
          isEn
            ? "Your pre-workout reminder is ready. Tap Start Session to begin tracking."
            : "انتهى عداد التذكير المسبق — اضغط بدء الجلسة الآن لتسجيل تمرينك."
        );
      }

      for (const sched of gymSchedules) {
        const res = shouldFireGymNotification(
          sched,
          now,
          firedScheduleKeysRef.current
        );
        if (res.fire) {
          firedScheduleKeysRef.current.add(res.fireKey);
          fireGymAlert(
            isEn ? `Gym Time: ${sched.label}` : `موعد الجيم: ${sched.label}`,
            isEn
              ? `Scheduled start ${sched.timeHHMM}${
                  sched.leadMinutes > 0
                    ? ` (${sched.leadMinutes} min reminder)`
                    : ""
                }`
              : `موعد البدء المجدول ${sched.timeHHMM}${
                  sched.leadMinutes > 0
                    ? ` (تنبيه قبل ${sched.leadMinutes} دقيقة)`
                    : ""
                }`
          );
        }
      }
    };

    checkTimersAndSchedules();
    const id = window.setInterval(checkTimersAndSchedules, 1000);
    return () => window.clearInterval(id);
  }, [
    isAuthenticated,
    isPaidSubscriber,
    startReminderTargetTs,
    gymSchedules,
    isEn,
    fireGymAlert,
  ]);

  useEffect(() => {
    persistLocalSnapshot(
      profile,
      plannedExerciseIds,
      completedByDate,
      selectedMealIds
    );
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const nowText = new Intl.DateTimeFormat(isEn ? "en-US" : "ar-SA", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    if (!authToken) {
      setSaveStatusLabel(
        isEn ? `Auto-saved (${nowText})` : `تم الحفظ تلقائياً (${nowText})`
      );
      return;
    }

    const timer = window.setTimeout(() => {
      const payload = buildFitnessState();
      void fetch("/api/auth/fitness-state", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.user) {
            setAuthUser(data.user as UserAccountPublic);
            setSaveStatusLabel(
              isEn
                ? `Saved locally & synced (${nowText})`
                : `تم الحفظ في الجهاز والحساب (${nowText})`
            );
          }
        })
        .catch(() => {
          setSaveStatusLabel(
            isEn ? `Saved locally (${nowText})` : `تم الحفظ محلياً (${nowText})`
          );
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [
    profile,
    plannedExerciseIds,
    completedByDate,
    selectedMealIds,
    authToken,
    isEn,
    persistLocalSnapshot,
    buildFitnessState,
  ]);

  const metrics = calculateBodyProfile(profile, lang);

  const toggleExerciseInPlan = (id: string) => {
    setPlannedExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleExerciseCompleted = (id: string) => {
    setCompletedByDate((prev) =>
      toggleCompletedExerciseForDate(prev, todayKey, id)
    );
  };

  const updateCompletedWeightNote = (id: string, note: string) => {
    setCompletedByDate((prev) =>
      updateCompletedExerciseWeight(prev, todayKey, id, note)
    );
  };

  const clearTodayCompleted = () => {
    setCompletedByDate((prev) => clearCompletedExercisesForDate(prev, todayKey));
  };

  const toggleMealInPlan = (id: string) => {
    setSelectedMealIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleUltimateChallenge = (challengeId: string) => {
    setUltimateByDate((prev) => {
      const current = prev[todayKey] ?? [];
      const next = current.includes(challengeId)
        ? current.filter((id) => id !== challengeId)
        : [...current, challengeId];
      return { ...prev, [todayKey]: next };
    });
  };

  const handleStartGymSession = () => {
    setActiveSessionStartedAt(Date.now());
    setStartReminderTargetTs(null);
  };

  const handleFinishGymSession = () => {
    if (!activeSessionStartedAt) return;
    const endedAt = Date.now();
    const durationSeconds = Math.max(
      1,
      Math.round((endedAt - activeSessionStartedAt) / 1000)
    );
    const record: GymSessionRecord = {
      id: `sess-${endedAt}`,
      startedAt: activeSessionStartedAt,
      endedAt,
      durationSeconds,
      estimatedCalories: estimateSessionCalories(durationSeconds, profile),
    };
    setSessionHistory((prev) => [record, ...prev].slice(0, 30));
    setActiveSessionStartedAt(null);
  };

  const handleSetStartReminderMinutes = (minutes: number) => {
    setStartReminderTargetTs(Date.now() + Math.max(1, minutes) * 60000);
  };

  const handleCancelStartReminder = () => {
    setStartReminderTargetTs(null);
  };

  const handleAddGymSchedule = (
    schedule: Omit<GymNotificationSchedule, "id">
  ) => {
    const id = `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setGymSchedules((prev) => [{ ...schedule, id }, ...prev]);
  };

  const handleToggleGymSchedule = (id: string) => {
    setGymSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleDeleteGymSchedule = (id: string) => {
    setGymSchedules((prev) => prev.filter((s) => s.id !== id));
  };

  const handleTriggerTestAlert = () => {
    fireGymAlert(
      isEn ? "Gym Start Notification Test" : "اختبار إشعار وقت بدء الجيم",
      isEn
        ? "Notifications and sound chime are active for your Ultimate Activity schedule."
        : "الإشعارات والتنبيه الصوتي جاهزة وتعمل لمواعيد بدء الجيم الخاصة بك."
    );
  };

  const clearDailyPlan = () => {
    setPlannedExerciseIds([]);
    setSelectedMealIds([]);
  };

  const handleForceSaveNow = () => {
    persistLocalSnapshot(
      profile,
      plannedExerciseIds,
      completedByDate,
      selectedMealIds
    );
    const nowText = new Intl.DateTimeFormat(isEn ? "en-US" : "ar-SA", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());

    if (!authToken) {
      setSaveStatusLabel(
        isEn
          ? `Manually saved on device (${nowText})`
          : `تم الحفظ يدوياً على جهازك (${nowText})`
      );
      return;
    }

    const payload = buildFitnessState();
    void fetch("/api/auth/fitness-state", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setAuthUser(data.user as UserAccountPublic);
          setSaveStatusLabel(
            isEn
              ? `Saved & synced to account (${nowText})`
              : `تم الحفظ والمزامنة مع الحساب (${nowText})`
          );
        } else {
          setSaveStatusLabel(
            isEn ? `Saved on device (${nowText})` : `تم الحفظ على جهازك (${nowText})`
          );
        }
      })
      .catch(() => {
        setSaveStatusLabel(
          isEn ? `Saved on device (${nowText})` : `تم الحفظ على جهازك (${nowText})`
        );
      });
  };

  const handleSaveProfile = (next: UserBodyProfile) => {
    setProfile(next);
    if (authToken) {
      void fetch("/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(next),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.user) {
            setAuthUser(data.user as UserAccountPublic);
          }
        })
        .catch(() => {
          // Non-blocking sync
        });
    }
  };

  const toggleLanguage = () => {
    setLang((prev) => {
      const next = prev === "ar" ? "en" : "ar";
      setSaveStatusLabel(next === "en" ? "Auto-saved" : "تم الحفظ تلقائياً");
      return next;
    });
  };

  const navItems: Array<{
    id: AppSection;
    label: string;
    shortLabel: string;
    icon: (props: RealisticIconProps) => ReactElement;
  }> = [
    {
      id: "exercises",
      label: isEn ? "Exercises" : "تمارين الجيم",
      shortLabel: isEn ? "Gym" : "التمارين",
      icon: RealisticDumbbellIcon,
    },
    {
      id: "ultimate",
      label: isEn ? "Ultimate Activity" : "النشاط المطلق",
      shortLabel: isEn ? "Ultimate" : "النشاط المطلق",
      icon: RealisticUltimateActivityIcon,
    },
    {
      id: "meals",
      label: isEn ? "Best Meals" : "أفضل الأكلات",
      shortLabel: isEn ? "Meals" : "الأكلات",
      icon: RealisticMealPlateIcon,
    },
    {
      id: "completed",
      label:
        completedTodayIds.length > 0
          ? isEn
            ? `Done (${completedTodayIds.length})`
            : `المنجزة (${completedTodayIds.length})`
          : isEn
          ? "Completed"
          : "التمارين المنجزة",
      shortLabel: isEn ? "Done" : "المنجزة",
      icon: RealisticCompletedTrophyIcon,
    },
    {
      id: "profile",
      label: isEn ? "Body Profile" : "بيانات الجسم",
      shortLabel: isEn ? "Body" : "الجسم",
      icon: RealisticBodyScaleIcon,
    },
    {
      id: "plan",
      label: isEn ? "Daily Plan" : "جدول اليوم",
      shortLabel: isEn ? "Plan" : "الجدول",
      icon: RealisticClipboardPlanIcon,
    },
    {
      id: "account",
      label: authUser
        ? authUser.name.split(" ")[0]
        : isEn
        ? "Account"
        : "حساب شخصي",
      shortLabel: isEn ? "Account" : "حسابي",
      icon: RealisticAthleteAccountIcon,
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-neutral-50 text-neutral-950">
      {/* Top Navigation Bar with Realistic Prominent Icons */}
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Zone 1: Brand Mark (Realistic Black + Red Emblem) */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                if (isAuthenticated) setSection("exercises");
              }}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-xs">
                <RealisticDumbbellIcon className="h-7 w-7" active />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-[#000000] bg-[#ffffff]">
                {isEn ? "Nabd Gym" : "نَبض الجيم"}
              </span>
            </a>
          </div>

          {/* Zone 2: Spacious Realistic Framed Top Icons — visible after sign in */}
          {isAuthenticated && (
            <nav
              aria-label={isEn ? "Main sections" : "الأقسام الرئيسية"}
              className="hidden lg:flex h-[57px] items-center gap-1 xl:gap-2"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`inline-flex h-[55px] items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-red-50/80 text-red-600"
                        : "text-neutral-900 hover:bg-neutral-100"
                    }`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                        isActive
                          ? "border-neutral-950 bg-neutral-950"
                          : "border-neutral-300 bg-white"
                      }`}
                    >
                      <Icon className="h-6 w-6" active={isActive} />
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Language Switcher & Primary Body Summary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={isEn ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white hover:bg-blue-50 px-2.5 py-2 text-xs font-extrabold text-neutral-900 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <Globe className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
              <span>{isEn ? "عربي" : "EN"}</span>
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setSection("profile")}
                className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 px-3 py-2 text-xs font-extrabold text-white transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
              >
                <RealisticBodyScaleIcon className="h-5 w-5 shrink-0" active />
                <span className="tabular-nums hidden xl:inline">
                  {isEn
                    ? `${profile.weightKg} kg · ${profile.heightCm} cm · ${
                        profile.gender === "male" ? "Male" : "Female"
                      }`
                    : `${profile.weightKg} كجم · ${profile.heightCm} سم · ${
                        profile.gender === "male" ? "ذكر" : "أنثى"
                      }`}
                </span>
                <span className="tabular-nums xl:hidden">
                  {profile.weightKg} {isEn ? "kg" : "كجم"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Quick Body Metrics Summary Strip (when browsing Exercises or Meals) */}
      {isAuthenticated && (section === "exercises" || section === "meals") && (
        <div className="border-b border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-neutral-700 tabular-nums">
              <span>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Gender: " : "الجنس: "}
                </strong>
                {isEn
                  ? profile.gender === "male"
                    ? "Male"
                    : "Female"
                  : profile.gender === "male"
                  ? "ذكر"
                  : "أنثى"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Weight: " : "الوزن: "}
                </strong>
                {profile.weightKg} {isEn ? "kg" : "كجم"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-extrabold text-neutral-950">
                  {isEn ? "Height: " : "الطول: "}
                </strong>
                {profile.heightCm} {isEn ? "cm" : "سم"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-extrabold text-neutral-950">BMI: </strong>
                {metrics.bmi} ({metrics.bmiCategory})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-extrabold text-red-600">
                  {isEn ? "Daily Target: " : "الهدف اليومي: "}
                </strong>
                {isEn
                  ? `${metrics.targetCalories} kcal (${metrics.proteinGrams}g protein)`
                  : `${metrics.targetCalories} سعرة (${metrics.proteinGrams} جم بروتين)`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSection("profile")}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:underline whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-3.5 w-3.5 text-blue-600" />
              <span>
                {isEn
                  ? "Edit Weight, Height & Gender"
                  : "تعديل الوزن والطول والجنس"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 px-4 sm:px-6 py-5 sm:py-8 ${
          isAuthenticated ? "pb-28 lg:pb-8" : ""
        }`}
      >
        {!isAuthenticated ? (
          <AccountView
            lang={lang}
            user={null}
            authToken={null}
            bodyProfile={profile}
            fitnessState={buildFitnessState()}
            onAuthenticated={(user, token, syncFromServer, requiresPlan) => {
              setAuthUser(user);
              setAuthToken(token);
              if (syncFromServer) {
                if (user.bodyProfile) {
                  setProfile(user.bodyProfile);
                }
                if (user.fitnessState) {
                  setPlannedExerciseIds(user.fitnessState.plannedExerciseIds);
                  setSelectedMealIds(user.fitnessState.selectedMealIds);
                  setCompletedByDate(user.fitnessState.completedByDate);
                }
              }
              if (requiresPlan === "pro" || requiresPlan === "vip") {
                setPendingCheckoutPlan(requiresPlan);
                setSection("account");
              } else {
                setPendingCheckoutPlan(null);
                const params = new URLSearchParams(window.location.search);
                setSection(params.has("payment") ? "account" : "exercises");
              }
            }}
            onUserUpdated={setAuthUser}
            onLogout={() => {
              setAuthUser(null);
              setAuthToken(null);
              setPendingCheckoutPlan(null);
            }}
          />
        ) : (
          <>
            {gymAlertBanner && (
              <div
                role="alert"
                data-testid="gym-alert-banner"
                className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-neutral-950 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shrink-0">
                    <BellRing className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-red-700">
                      {gymAlertBanner.title}
                    </div>
                    <div className="text-xs font-bold text-neutral-700">
                      {gymAlertBanner.body}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!activeSessionStartedAt && isPaidSubscriber && (
                    <button
                      type="button"
                      onClick={() => {
                        handleStartGymSession();
                        setSection("ultimate");
                        setGymAlertBanner(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 px-3 py-2 text-xs font-extrabold text-white"
                    >
                      <Play className="h-3.5 w-3.5 text-red-500" strokeWidth={2.4} />
                      <span>{isEn ? "Start Session" : "بدء الجلسة الآن"}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setGymAlertBanner(null)}
                    aria-label={isEn ? "Dismiss alert" : "إغلاق الإشعار"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-neutral-700 hover:bg-red-100"
                  >
                    <X className="h-4 w-4" strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            )}

            {section === "exercises" && (
              <ExercisesLibraryView
                lang={lang}
                profile={profile}
                plannedExerciseIds={plannedExerciseIds}
                completedExerciseIds={completedTodayIds}
                onToggleExerciseInPlan={toggleExerciseInPlan}
                onToggleExerciseCompleted={toggleExerciseCompleted}
              />
            )}

            {section === "ultimate" && (
              <UltimateActivityView
                lang={lang}
                todayKey={todayKey}
                user={authUser}
                authToken={authToken}
                profile={profile}
                metrics={metrics}
                completedTodayIds={completedTodayIds}
                completedByDate={completedByDate}
                ultimateByDate={ultimateByDate}
                activeSessionStartedAt={activeSessionStartedAt}
                sessionHistory={sessionHistory}
                startReminderTargetTs={startReminderTargetTs}
                gymSchedules={gymSchedules}
                onStartGymSession={handleStartGymSession}
                onFinishGymSession={handleFinishGymSession}
                onSetStartReminderMinutes={handleSetStartReminderMinutes}
                onCancelStartReminder={handleCancelStartReminder}
                onAddGymSchedule={handleAddGymSchedule}
                onToggleGymSchedule={handleToggleGymSchedule}
                onDeleteGymSchedule={handleDeleteGymSchedule}
                onTriggerTestAlert={handleTriggerTestAlert}
                onToggleUltimateChallenge={toggleUltimateChallenge}
                onToggleExerciseCompleted={toggleExerciseCompleted}
                onUserUpdated={setAuthUser}
                onNavigate={setSection}
              />
            )}

            {section === "meals" && (
              <MealsRecommendationView
                lang={lang}
                profile={profile}
                metrics={metrics}
                selectedMealIds={selectedMealIds}
                onToggleMealInPlan={toggleMealInPlan}
              />
            )}

            {section === "completed" && (
              <CompletedExercisesView
                lang={lang}
                todayKey={todayKey}
                profile={profile}
                plannedExerciseIds={plannedExerciseIds}
                completedByDate={completedByDate}
                authUser={authUser}
                saveStatusLabel={saveStatusLabel}
                onToggleExerciseCompleted={toggleExerciseCompleted}
                onUpdateWeightNote={updateCompletedWeightNote}
                onClearToday={clearTodayCompleted}
                onForceSaveNow={handleForceSaveNow}
                onNavigate={setSection}
              />
            )}

            {section === "profile" && (
              <BodyProfilePanel
                lang={lang}
                profile={profile}
                metrics={metrics}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {section === "plan" && (
              <DailyPlanView
                lang={lang}
                profile={profile}
                metrics={metrics}
                plannedExerciseIds={plannedExerciseIds}
                completedExerciseIds={completedTodayIds}
                selectedMealIds={selectedMealIds}
                onToggleExerciseCompleted={toggleExerciseCompleted}
                onRemoveExercise={toggleExerciseInPlan}
                onRemoveMeal={toggleMealInPlan}
                onClearPlan={clearDailyPlan}
                onNavigate={setSection}
              />
            )}

            {section === "account" && (
              <AccountView
                lang={lang}
                user={authUser}
                authToken={authToken}
                bodyProfile={profile}
                fitnessState={buildFitnessState()}
                initialCheckoutPlan={pendingCheckoutPlan}
                onClearInitialCheckout={() => setPendingCheckoutPlan(null)}
                onAuthenticated={(user, token, syncFromServer, requiresPlan) => {
                  setAuthUser(user);
                  setAuthToken(token);
                  if (syncFromServer) {
                    if (user.bodyProfile) {
                      setProfile(user.bodyProfile);
                    }
                    if (user.fitnessState) {
                      setPlannedExerciseIds(user.fitnessState.plannedExerciseIds);
                      setSelectedMealIds(user.fitnessState.selectedMealIds);
                      setCompletedByDate(user.fitnessState.completedByDate);
                    }
                  }
                  if (requiresPlan === "pro" || requiresPlan === "vip") {
                    setPendingCheckoutPlan(requiresPlan);
                  }
                }}
                onUserUpdated={setAuthUser}
                onLogout={() => {
                  setAuthUser(null);
                  setAuthToken(null);
                  setPendingCheckoutPlan(null);
                  setSection("exercises");
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Primary Icons Bar — always visible on the mobile main interface after sign in */}
      {isAuthenticated && (
        <nav
          aria-label={isEn ? "Mobile main navigation" : "أيقونات الواجهة الرئيسية للجوال"}
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 bg-white/95 backdrop-blur-md shadow-[0_-6px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto grid max-w-lg grid-cols-7 gap-0.5 px-1 py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              const badgeCount =
                item.id === "completed"
                  ? completedTodayIds.length
                  : item.id === "plan"
                  ? plannedExerciseIds.length + selectedMealIds.length
                  : item.id === "ultimate"
                  ? (ultimateByDate[todayKey]?.length ?? 0)
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                  }}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex flex-col items-center justify-start gap-1 rounded-xl pt-1.5 pb-1 px-0.5 transition-colors min-h-[60px] ${
                    isActive
                      ? "bg-red-50/85 text-red-600"
                      : "text-neutral-800 hover:bg-neutral-100"
                  }`}
                >
                  <span
                    className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors shrink-0 ${
                      isActive
                        ? "border-neutral-950 bg-neutral-950 shadow-sm"
                        : "border-neutral-300 bg-white"
                    }`}
                  >
                    <Icon className="h-6 w-6" active={isActive} />
                    {badgeCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -end-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold leading-none text-white tabular-nums ring-2 ring-white"
                      >
                        {badgeCount}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-[10px] leading-[1.15] text-center max-w-full ${
                      isActive
                        ? "font-extrabold text-red-600"
                        : "font-bold text-neutral-900"
                    }`}
                  >
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
