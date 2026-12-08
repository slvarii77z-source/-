import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Clock,
  CreditCard,
  Crown,
  Flame,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  Zap,
} from "lucide-react";
import { GYM_EXERCISES } from "../data/exercises";
import type {
  AppLanguage,
  AppSection,
  BodyMetricsResult,
  CompletedByDateMap,
  SubscriptionPlan,
  UserAccountPublic,
  UserBodyProfile,
} from "../types/fitness";
import { SUBSCRIPTION_PLANS } from "../utils/authValidation";
import { getGoalLabel } from "../utils/fitnessLogic";
import { getLocalizedExercise, getLocalizedPlans } from "../utils/i18n";
import {
  calculateUltimateActivitySummary,
  formatDurationHms,
  getBodyTailoredUltimateChallenges,
  getNotificationTriggerHHMM,
  isValidScheduleTime,
  type GymNotificationSchedule,
  type GymSessionRecord,
  type UltimateChallenge,
} from "../utils/ultimateActivityLogic";
import { OfficialPaymentCheckoutPanel } from "./OfficialPaymentCheckoutPanel";
import {
  RealisticDumbbellIcon,
  RealisticUltimateActivityIcon,
} from "./RealisticIcons";

interface UltimateActivityViewProps {
  lang: AppLanguage;
  todayKey: string;
  user: UserAccountPublic | null;
  authToken: string | null;
  profile: UserBodyProfile;
  metrics: BodyMetricsResult;
  completedTodayIds: string[];
  completedByDate: CompletedByDateMap;
  ultimateByDate: Record<string, string[]>;
  activeSessionStartedAt: number | null;
  sessionHistory: GymSessionRecord[];
  startReminderTargetTs: number | null;
  gymSchedules: GymNotificationSchedule[];
  onStartGymSession: () => void;
  onFinishGymSession: () => void;
  onSetStartReminderMinutes: (minutes: number) => void;
  onCancelStartReminder: () => void;
  onAddGymSchedule: (schedule: Omit<GymNotificationSchedule, "id">) => void;
  onToggleGymSchedule: (id: string) => void;
  onDeleteGymSchedule: (id: string) => void;
  onTriggerTestAlert: () => void;
  onToggleUltimateChallenge: (challengeId: string) => void;
  onToggleExerciseCompleted: (exerciseId: string) => void;
  onUserUpdated: (user: UserAccountPublic) => void;
  onNavigate: (section: AppSection) => void;
}

export function UltimateActivityView({
  lang,
  todayKey,
  user,
  authToken,
  profile,
  metrics,
  completedTodayIds,
  completedByDate,
  ultimateByDate,
  activeSessionStartedAt,
  sessionHistory,
  startReminderTargetTs,
  gymSchedules,
  onStartGymSession,
  onFinishGymSession,
  onSetStartReminderMinutes,
  onCancelStartReminder,
  onAddGymSchedule,
  onToggleGymSchedule,
  onDeleteGymSchedule,
  onTriggerTestAlert,
  onToggleUltimateChallenge,
  onToggleExerciseCompleted,
  onUserUpdated,
  onNavigate,
}: UltimateActivityViewProps) {
  const isEn = lang === "en";
  const isPaidSubscriber = user?.plan === "pro" || user?.plan === "vip";

  // Subscribers-only paywall checkout state
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<
    Exclude<SubscriptionPlan, "free"> | null
  >(null);
  const [activationNotice, setActivationNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isPaidSubscriber) return;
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
  }, [isPaidSubscriber]);

  // Live clock tick for session stopwatch & start reminder countdown
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!activeSessionStartedAt && !startReminderTargetTs) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSessionStartedAt, startReminderTargetTs]);

  // Start Reminder form state
  const [customReminderMins, setCustomReminderMins] = useState("15");

  // Schedule Gym Start Notification form state
  const [scheduleTime, setScheduleTime] = useState("18:00");
  const [scheduleLead, setScheduleLead] = useState<0 | 10 | 15 | 30>(15);
  const [scheduleLabel, setScheduleLabel] = useState("");
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "unsupported";
  });

  // Circuit Interval Timer state
  const challenges = getBodyTailoredUltimateChallenges(profile);
  const [activeTimerChallenge, setActiveTimerChallenge] =
    useState<UltimateChallenge>(() => challenges[0]);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => challenges[0].workSeconds
  );
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<"work" | "rest">("work");

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhase((curPhase) => {
          const nextPhase = curPhase === "work" ? "rest" : "work";
          setSecondsLeft(
            nextPhase === "work"
              ? activeTimerChallenge.workSeconds
              : activeTimerChallenge.restSeconds
          );
          return nextPhase;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, activeTimerChallenge]);

  // Subscribers-only paywall view for Free accounts
  if (!isPaidSubscriber) {
    const paidPlans = getLocalizedPlans(lang, SUBSCRIPTION_PLANS).filter(
      (p) => p.id === "pro" || p.id === "vip"
    );

    const handleSelectPaidPlan = (planId: Exclude<SubscriptionPlan, "free">) => {
      setActivationNotice(null);
      setCheckoutPlan(planId);
      window.setTimeout(() => {
        document
          .getElementById("official-payment-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    };

    return (
      <section className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-sm">
              <RealisticUltimateActivityIcon className="h-8 w-8" active />
            </span>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-600">
                <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                <span>{isEn ? "Subscribers Only" : "للمشتركين فقط"}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
                {isEn
                  ? "Ultimate Activity — Subscribers Exclusive"
                  : "النشاط المطلق — حصري للمشتركين"}
              </h1>
              <p className="text-sm font-bold text-neutral-600">
                {isEn
                  ? "Subscribe to Pro ($3) or VIP ($10) to unlock session start/finish timers, start reminders, and gym notification schedules."
                  : "اشترك في باقة Pro (3 دولار) أو الشامل VIP (10 دولار) لتفعيل مؤقت بدء وإنهاء الجيم، مذكّر البدء، ومواعيد إشعارات الجيم."}
              </p>
            </div>
          </div>
        </div>

        {activationNotice && (
          <div
            role="status"
            className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800"
          >
            {activationNotice}
          </div>
        )}

        {/* Feature Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              icon: Timer,
              title: isEn ? "Start & Finish Timer" : "مؤقت بدء وإنهاء التمرين",
              desc: isEn
                ? "Track exact workout duration and burned calories live."
                : "حساب مدة التمرين الفعلية والسعرات المحروقة لحظياً.",
            },
            {
              icon: BellRing,
              title: isEn ? "Start Reminder" : "مذكّر البدء قبل الجيم",
              desc: isEn
                ? "Countdown alerts with chime when it is time to lift."
                : "عد تنازلي وتنبيه صوتي وبصري عند اقتراب وقت البدء.",
            },
            {
              icon: Clock,
              title: isEn ? "Gym Notification Times" : "مواعيد إشعارات بدء الجيم",
              desc: isEn
                ? "Schedule daily gym start reminders at your chosen time."
                : "تعيين مواعيد إشعارات يومية ثابتة لوقت بدء الجيم.",
            },
            {
              icon: Flame,
              title: isEn ? "Peak Circuits" : "تحديات القوة القصوى",
              desc: isEn
                ? "Body-scaled high-output circuits tailored to your goal."
                : "تحديات مكثفة محسوبة حسب وزنك وجنسك وهدفك.",
            },
          ].map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={i}
                className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-2"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-red-500">
                  <Icon className="h-5 w-5" strokeWidth={2.4} />
                </span>
                <div className="text-sm font-extrabold text-neutral-950">
                  {feat.title}
                </div>
                <p className="text-xs font-bold text-neutral-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Paid Subscription Cards — clicking any card opens Official Payment Methods */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-extrabold text-neutral-950">
            {isEn
              ? "Choose a Plan to Unlock Ultimate Activity"
              : "اختر اشتراكك لتفتح لك طرق الدفع الرسمية فوراً"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paidPlans.map((plan) => {
              const planId = plan.id as Exclude<SubscriptionPlan, "free">;
              const isSelected = checkoutPlan === planId;
              return (
                <article
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                    isSelected
                      ? "border-red-600 bg-white ring-2 ring-red-600/20"
                      : "border-neutral-200 bg-white hover:border-red-300"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-extrabold text-neutral-950">
                        {plan.title}
                      </h3>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-red-500">
                        <Crown className="h-5 w-5" strokeWidth={2.35} />
                      </span>
                    </div>
                    <div className="font-sans text-2xl font-extrabold text-red-600 tabular-nums">
                      {plan.priceLabel}
                    </div>
                    <p className="text-xs font-bold text-neutral-600">
                      {plan.summary}
                    </p>
                    <ul className="space-y-1.5 border-t border-neutral-100 pt-3 text-xs font-bold text-neutral-700">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check
                            className="h-4 w-4 text-red-600 shrink-0 mt-0.5"
                            strokeWidth={2.5}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPaidPlan(planId)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 py-3 text-sm font-extrabold text-white transition-colors min-h-[46px]"
                  >
                    <CreditCard className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                    <span>
                      {isEn
                        ? `Subscribe ($${plan.priceUsd}) — Show Official Payment Methods`
                        : `اشتراك (${plan.priceUsd} دولار) — عرض طرق الدفع الرسمية`}
                    </span>
                  </button>
                </article>
              );
            })}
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
              setActivationNotice(msg);
            }}
            onCancel={() => setCheckoutPlan(null)}
          />
        )}
      </section>
    );
  }

  // Active Subscriber View
  const completedUltimateToday = ultimateByDate[todayKey] ?? [];
  const summary = calculateUltimateActivitySummary({
    profile,
    exercises: GYM_EXERCISES,
    completedTodayIds,
    completedUltimateIdsToday: completedUltimateToday,
    completedByDate,
    ultimateByDate,
    todayKey,
    lang,
  });

  const activeSessionElapsedSec = activeSessionStartedAt
    ? Math.max(0, Math.floor((nowMs - activeSessionStartedAt) / 1000))
    : 0;

  const reminderRemainingSec = startReminderTargetTs
    ? Math.max(0, Math.ceil((startReminderTargetTs - nowMs) / 1000))
    : 0;

  const handleRequestNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPerm("unsupported");
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
    } catch {
      // Ignore permission rejection
    }
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidScheduleTime(scheduleTime)) {
      setScheduleError(
        isEn
          ? "Please pick a valid gym start time (HH:MM)."
          : "يرجى اختيار وقت صحيح لبدء الجيم."
      );
      return;
    }
    setScheduleError(null);
    onAddGymSchedule({
      timeHHMM: scheduleTime,
      leadMinutes: scheduleLead,
      label:
        scheduleLabel.trim() ||
        (isEn ? "Gym Workout Start" : "موعد بدء الجيم"),
      enabled: true,
    });
    setScheduleLabel("");
  };

  const selectChallengeForTimer = (challenge: UltimateChallenge) => {
    setIsRunning(false);
    setActiveTimerChallenge(challenge);
    setPhase("work");
    setSecondsLeft(challenge.workSeconds);
  };

  const powerBoostExercises = GYM_EXERCISES.filter((ex) =>
    [
      "chest-bench-press",
      "legs-barbell-squat",
      "back-deadlift",
      "cardio-hiit-sprints",
    ].includes(ex.id)
  );

  const sessionCaloriesAdded = sessionHistory.reduce(
    (sum, s) => sum + s.estimatedCalories,
    0
  );
  const totalBurnedToday = summary.caloriesBurnedToday + sessionCaloriesAdded;
  const burnTargetRatio = Math.min(
    100,
    Math.round(
      (totalBurnedToday /
        Math.max(400, Math.round(metrics.targetCalories * 0.25))) *
        100
    )
  );

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 shrink-0 shadow-sm">
            <RealisticUltimateActivityIcon className="h-8 w-8" active />
          </span>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-600">
              <Crown className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
              <span>
                {user?.plan === "vip"
                  ? isEn
                    ? "VIP Subscriber Active"
                    : "مشترك VIP مفعّل"
                  : isEn
                  ? "Pro Subscriber Active"
                  : "مشترك Pro مفعّل"}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
              {isEn ? "Ultimate Activity Hub" : "النشاط المطلق"}
            </h1>
            <p className="text-sm font-bold text-neutral-600">
              {isEn
                ? "Start/finish workout timer, pre-start reminders & scheduled gym alerts for goal: "
                : "مؤقت بدء وإنهاء الجلسة، مذكّر البدء، ومواعيد إشعارات الجيم المخصصة لهدفك: "}
              <strong className="font-extrabold text-red-600">
                {getGoalLabel(profile.goal, lang)}
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("completed")}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-neutral-200 bg-white hover:bg-blue-50 px-3.5 py-2 text-xs font-extrabold text-neutral-900 transition-colors min-h-[42px]"
        >
          <CheckCheck className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
          <span>
            {isEn ? "View Daily Completed Log" : "سجل التمارين المنجزة"}
          </span>
        </button>
      </div>

      {/* Live Ultimate Score & Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-neutral-950 bg-neutral-950 p-4 text-white space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
            <span>{isEn ? "Ultimate Score" : "مؤشر النشاط المطلق"}</span>
            <Zap className="h-4 w-4 text-red-500 shrink-0" strokeWidth={2.4} />
          </div>
          <div className="font-sans text-3xl font-extrabold tabular-nums text-white">
            {summary.score}
            <span className="text-sm font-bold text-red-500"> / 100</span>
          </div>
          <div className="text-xs font-extrabold text-red-400">
            {summary.tierLabel}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-600">
            <span>{isEn ? "Burned Today" : "السعرات المحروقة اليوم"}</span>
            <Flame className="h-4 w-4 text-red-600 shrink-0" strokeWidth={2.4} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl font-extrabold tabular-nums text-neutral-950">
            {totalBurnedToday}{" "}
            <span className="text-sm font-bold text-neutral-500">
              {isEn ? "kcal" : "سعرة"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full rounded-full bg-red-600 transition-all"
              style={{ width: `${burnTargetRatio}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-600">
            <span>{isEn ? "Gym Sessions" : "جلسات الجيم اليوم"}</span>
            <Timer className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl font-extrabold tabular-nums text-neutral-950">
            {sessionHistory.length}{" "}
            <span className="text-sm font-bold text-neutral-500">
              {isEn ? "sessions" : "جلسات"}
            </span>
          </div>
          <div className="text-xs font-bold text-neutral-500">
            {isEn
              ? `${summary.activeMinutesToday} active min logged`
              : `${summary.activeMinutesToday} دقيقة نشاط مسجلة`}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-600">
            <span>{isEn ? "Active Streak" : "سلسلة الالتزام"}</span>
            <Activity className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl font-extrabold tabular-nums text-neutral-950">
            {summary.streakDays}{" "}
            <span className="text-sm font-bold text-neutral-500">
              {isEn ? "days" : "أيام"}
            </span>
          </div>
          <div className="text-xs font-bold text-neutral-500">
            {isEn
              ? `${gymSchedules.filter((s) => s.enabled).length} gym alerts set`
              : `${gymSchedules.filter((s) => s.enabled).length} مواعيد إشعار مفعّلة`}
          </div>
        </div>
      </div>

      {/* 1. Start & Finish Gym Session Timer + 2. Start Reminder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Session Start & Finish Timer Card */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
                <Clock className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <div>
                <h2 className="font-display text-base font-extrabold text-neutral-950">
                  {isEn
                    ? "Session Start & Finish Timer"
                    : "مؤقت بدء وإنهاء جلسة الجيم"}
                </h2>
                <p className="text-xs font-bold text-neutral-500">
                  {activeSessionStartedAt
                    ? isEn
                      ? `Started at ${new Intl.DateTimeFormat("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(activeSessionStartedAt))}`
                      : `بدأت الجلسة الساعة ${new Intl.DateTimeFormat("ar-SA", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(activeSessionStartedAt))}`
                    : isEn
                    ? "Press Start when you begin lifting, Finish when done"
                    : "اضغط بدء عند دخول التمرين وإنهاء عند الانتهاء لحفظ المدة"}
                </p>
              </div>
            </div>

            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                activeSessionStartedAt
                  ? "bg-red-50 text-red-600"
                  : "bg-neutral-100 text-neutral-700"
              }`}
            >
              {activeSessionStartedAt
                ? isEn
                  ? "LIVE"
                  : "نشط الآن"
                : isEn
                ? "STANDBY"
                : "جاهز للبدء"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-100 bg-neutral-50 p-4">
            <div>
              <div className="text-[11px] font-bold text-neutral-500">
                {isEn ? "Elapsed Session Time" : "مدة الجلسة الحالية"}
              </div>
              <div
                data-testid="session-stopwatch"
                className="font-mono text-3xl font-extrabold text-neutral-950 tabular-nums"
              >
                {formatDurationHms(activeSessionElapsedSec)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!activeSessionStartedAt ? (
                <button
                  type="button"
                  onClick={onStartGymSession}
                  className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 px-4 py-3 text-xs font-extrabold text-white transition-colors min-h-[44px]"
                >
                  <Play className="h-4 w-4 text-red-500 shrink-0" strokeWidth={2.4} />
                  <span>{isEn ? "Start Session" : "بدء الجلسة"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onFinishGymSession}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-3 text-xs font-extrabold text-white transition-colors min-h-[44px]"
                >
                  <Square className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                  <span>{isEn ? "Finish Session" : "إنهاء الجلسة"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Finished Sessions Log */}
          {sessionHistory.length > 0 && (
            <div className="space-y-1.5 border-t border-neutral-100 pt-3">
              <div className="text-xs font-extrabold text-neutral-800">
                {isEn ? "Finished Sessions" : "الجلسات المنتهية المسجلة"}
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {sessionHistory.slice(0, 4).map((sess) => (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2 text-xs font-bold"
                  >
                    <span className="font-mono tabular-nums text-neutral-900">
                      {formatDurationHms(sess.durationSeconds)}
                    </span>
                    <span className="text-red-600 font-extrabold tabular-nums">
                      ~{sess.estimatedCalories} {isEn ? "kcal" : "سعرة"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Start Reminder Card */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
              <BellRing className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                {isEn ? "Pre-Workout Start Reminder" : "مذكّر البدء قبل التمرين"}
              </h2>
              <p className="text-xs font-bold text-neutral-500">
                {isEn
                  ? "Set a quick countdown to alert you when to start training"
                  : "اضبط منبهاً سريعاً يذكّرك ببدء تمرين الجيم مع صوت وتنبيه"}
              </p>
            </div>
          </div>

          {startReminderTargetTs ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4">
              <div>
                <div className="text-xs font-extrabold text-red-600">
                  {isEn ? "Time Until Workout Start" : "متبقي على موعد البدء"}
                </div>
                <div
                  data-testid="start-reminder-countdown"
                  className="font-mono text-3xl font-extrabold text-neutral-950 tabular-nums"
                >
                  {formatDurationHms(reminderRemainingSec)}
                </div>
              </div>
              <button
                type="button"
                onClick={onCancelStartReminder}
                className="rounded-xl border border-neutral-300 bg-white hover:bg-neutral-100 px-3.5 py-2 text-xs font-extrabold text-neutral-900 min-h-[40px]"
              >
                {isEn ? "Cancel Reminder" : "إلغاء المذكّر"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSetStartReminderMinutes(mins)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-950 hover:text-white px-3.5 py-2 text-xs font-extrabold text-neutral-900 transition-colors min-h-[40px]"
                  >
                    <Bell className="h-3.5 w-3.5 text-red-600 shrink-0" strokeWidth={2.4} />
                    <span>
                      {isEn ? `In ${mins} min` : `بعد ${mins} دقائق`}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customReminderMins}
                  onChange={(e) => setCustomReminderMins(e.target.value)}
                  aria-label={
                    isEn ? "Custom reminder minutes" : "عدد دقائق مذكّر البدء"
                  }
                  className="w-24 rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm font-extrabold text-neutral-950 tabular-nums focus:border-red-600 focus:bg-white focus:outline-none min-h-[42px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const m = Number(customReminderMins);
                    if (Number.isFinite(m) && m >= 1 && m <= 180) {
                      onSetStartReminderMinutes(Math.round(m));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-extrabold text-white transition-colors min-h-[42px]"
                >
                  <BellRing className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                  <span>
                    {isEn ? "Set Custom Reminder" : "تفعيل مذكّر البدء"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Schedule Gym Start Notifications */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-red-500 shrink-0">
              <Bell className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                {isEn
                  ? "Gym Start Notification Schedule"
                  : "تعيين مواعيد إشعارات وقت بدء الجيم"}
              </h2>
              <p className="text-xs font-bold text-neutral-500">
                {isEn
                  ? "Set fixed daily times to receive gym start notifications automatically."
                  : "حدّد أوقات بدء الجيم اليومية ليصلك إشعار وتنبيه عند الموعد أو قبله."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notifPerm !== "unsupported" && notifPerm !== "granted" && (
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-2 text-xs font-extrabold text-blue-700 min-h-[38px]"
              >
                <BellRing className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
                <span>
                  {isEn
                    ? "Allow Browser Notifications"
                    : "تفعيل إشعارات المتصفح"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onTriggerTestAlert}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-100 px-3 py-2 text-xs font-extrabold text-neutral-900 min-h-[38px]"
            >
              <Bell className="h-3.5 w-3.5 text-blue-600 shrink-0" strokeWidth={2.4} />
              <span>{isEn ? "Test Alert" : "اختبار الإشعار"}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleCreateSchedule}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3 space-y-1">
            <label
              htmlFor="gym-schedule-time"
              className="block text-xs font-bold text-neutral-800"
            >
              {isEn ? "Gym Start Time" : "وقت بدء الجيم"}
            </label>
            <input
              id="gym-schedule-time"
              type="time"
              value={scheduleTime}
              onChange={(e) => {
                setScheduleTime(e.target.value);
                if (scheduleError) setScheduleError(null);
              }}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm font-extrabold text-neutral-950 tabular-nums focus:border-red-600 focus:bg-white focus:outline-none min-h-[42px]"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label
              htmlFor="gym-schedule-lead"
              className="block text-xs font-bold text-neutral-800"
            >
              {isEn ? "Notify Before" : "وقت التنبيه"}
            </label>
            <select
              id="gym-schedule-lead"
              value={scheduleLead}
              onChange={(e) =>
                setScheduleLead(Number(e.target.value) as 0 | 10 | 15 | 30)
              }
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[42px]"
            >
              <option value={0}>
                {isEn ? "At exact start time" : "عند الموعد تماماً"}
              </option>
              <option value={10}>
                {isEn ? "10 min before" : "قبل الموعد بـ 10 دقائق"}
              </option>
              <option value={15}>
                {isEn ? "15 min before" : "قبل الموعد بـ 15 دقيقة"}
              </option>
              <option value={30}>
                {isEn ? "30 min before" : "قبل الموعد بـ 30 دقيقة"}
              </option>
            </select>
          </div>

          <div className="sm:col-span-4 space-y-1">
            <label
              htmlFor="gym-schedule-label"
              className="block text-xs font-bold text-neutral-800"
            >
              {isEn ? "Session Note (optional)" : "اسم الموعد (اختياري)"}
            </label>
            <input
              id="gym-schedule-label"
              type="text"
              value={scheduleLabel}
              onChange={(e) => setScheduleLabel(e.target.value)}
              placeholder={
                isEn ? "e.g. Evening Iron Session" : "مثال: تمرين الجيم المسائي"
              }
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm font-bold text-neutral-950 focus:border-red-600 focus:bg-white focus:outline-none min-h-[42px]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 px-3 py-2 text-xs font-extrabold text-white transition-colors min-h-[42px]"
            >
              <Plus className="h-4 w-4 text-red-500 shrink-0" strokeWidth={2.5} />
              <span>{isEn ? "Add Time" : "إضافة موعد"}</span>
            </button>
          </div>
        </form>

        {scheduleError && (
          <div className="text-xs font-bold text-red-600">{scheduleError}</div>
        )}

        {gymSchedules.length === 0 ? (
          <p className="text-xs font-bold text-neutral-500 py-1">
            {isEn
              ? "No scheduled gym times yet. Add your preferred start time above."
              : "لا توجد مواعيد إشعارات مضافة بعد. أضف وقت بدء الجيم المفضل لديك أعلاه."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {gymSchedules.map((sched) => {
              const triggerTime = getNotificationTriggerHHMM(
                sched.timeHHMM,
                sched.leadMinutes
              );
              return (
                <div
                  key={sched.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    sched.enabled
                      ? "border-neutral-200 bg-neutral-50"
                      : "border-neutral-100 bg-neutral-50/50 opacity-65"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="rounded-lg bg-neutral-950 px-2.5 py-1 font-mono text-sm font-extrabold text-white tabular-nums shrink-0">
                      {sched.timeHHMM}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-neutral-950 truncate">
                        {sched.label}
                      </div>
                      <div className="text-[11px] font-bold text-neutral-500 tabular-nums">
                        {sched.leadMinutes === 0
                          ? isEn
                            ? `Alerts at ${triggerTime}`
                            : `الإشعار الساعة ${triggerTime}`
                          : isEn
                          ? `Alerts ${sched.leadMinutes}m early (${triggerTime})`
                          : `تنبيه قبل ${sched.leadMinutes} د (${triggerTime})`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleGymSchedule(sched.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-colors ${
                        sched.enabled
                          ? "bg-red-50 text-red-600"
                          : "bg-neutral-200 text-neutral-700"
                      }`}
                    >
                      {sched.enabled
                        ? isEn
                          ? "Active"
                          : "مفعّل"
                        : isEn
                        ? "Paused"
                        : "متوقف"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGymSchedule(sched.id)}
                      aria-label={isEn ? "Delete schedule" : "حذف الموعد"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={2.35} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Interactive Interval Timer */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            className={`inline-flex h-12 w-12 items-center justify-center rounded-xl shrink-0 ${
              phase === "work"
                ? "bg-neutral-950 text-red-500"
                : "bg-blue-50 text-blue-600 border border-blue-200"
            }`}
          >
            <Timer className="h-6 w-6" strokeWidth={2.4} />
          </span>
          <div>
            <div className="text-xs font-extrabold text-red-600">
              {phase === "work"
                ? isEn
                  ? "HIGH INTENSITY WORK"
                  : "فترة الأداء المكثف"
                : isEn
                ? "ACTIVE RECOVERY REST"
                : "فترة راحة نشطة"}
            </div>
            <h2 className="font-display text-lg font-extrabold text-neutral-950">
              {isEn
                ? activeTimerChallenge.titleEn
                : activeTimerChallenge.titleAr}
            </h2>
            <p className="text-xs font-bold text-neutral-500 tabular-nums">
              {isEn
                ? `Work ${activeTimerChallenge.workSeconds}s · Rest ${activeTimerChallenge.restSeconds}s`
                : `أداء ${activeTimerChallenge.workSeconds} ثانية · راحة ${activeTimerChallenge.restSeconds} ثانية`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 font-mono text-2xl font-extrabold text-neutral-950 tabular-nums">
            00:{String(secondsLeft).padStart(2, "0")}
          </div>

          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-extrabold text-white transition-colors min-h-[44px]"
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                <span>{isEn ? "Pause" : "إيقاف مؤقت"}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                <span>{isEn ? "Start Timer" : "بدء المؤقت"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setPhase("work");
              setSecondsLeft(activeTimerChallenge.workSeconds);
            }}
            aria-label={isEn ? "Reset timer" : "إعادة ضبط المؤقت"}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white hover:bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
            <span>{isEn ? "Reset" : "إعادة"}</span>
          </button>
        </div>
      </div>

      {/* Ultimate Activity Challenges Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-neutral-950">
            {isEn
              ? "Peak Challenges Tailored to Your Weight"
              : "تحديات النشاط المطلق المخصصة لوزنك"}
          </h2>
          <span className="text-xs font-bold text-neutral-500 tabular-nums">
            {isEn
              ? `Burn calculated for ${profile.weightKg} kg (${profile.gender === "male" ? "Male" : "Female"})`
              : `الحرق محسوب لوزن ${profile.weightKg} كجم (${profile.gender === "male" ? "ذكر" : "أنثى"})`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {challenges.map((ch) => {
            const isCompleted = completedUltimateToday.includes(ch.id);
            const isTimerTarget = activeTimerChallenge.id === ch.id;
            const drills = isEn ? ch.drillsEn : ch.drillsAr;
            return (
              <article
                key={ch.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isCompleted
                    ? "border-red-500 bg-white ring-1 ring-red-500"
                    : "border-neutral-200 bg-white"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-950">
                        <RealisticUltimateActivityIcon className="h-7 w-7" active />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-extrabold text-neutral-950">
                          {isEn ? ch.titleEn : ch.titleAr}
                        </h3>
                        <div className="text-xs font-bold text-red-600">
                          {isEn ? ch.focusEn : ch.focusAr}
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0 tabular-nums">
                      <div className="text-sm font-extrabold text-neutral-950">
                        ~{ch.estimatedCalories} {isEn ? "kcal" : "سعرة"}
                      </div>
                      <div className="text-[11px] font-bold text-neutral-500">
                        {ch.durationMinutes} {isEn ? "min" : "دقيقة"}
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-1.5 rounded-xl bg-neutral-50 border border-neutral-100 p-3 text-xs font-bold text-neutral-700">
                    {drills.map((drill, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Flame
                          className="h-3.5 w-3.5 text-red-600 shrink-0 mt-0.5"
                          strokeWidth={2.4}
                        />
                        <span>{drill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() => selectChallengeForTimer(ch)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors min-h-[40px] ${
                      isTimerTarget
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "border border-neutral-200 bg-white text-neutral-800 hover:bg-blue-50"
                    }`}
                  >
                    <Timer className="h-4 w-4 text-blue-600 shrink-0" strokeWidth={2.4} />
                    <span>
                      {isTimerTarget
                        ? isEn
                          ? "Loaded in Timer"
                          : "محدد في المؤقت"
                        : isEn
                        ? "Load in Timer"
                        : "ضبط بالمؤقت"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleUltimateChallenge(ch.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors min-h-[40px] ${
                      isCompleted
                        ? "bg-red-600 text-white hover:bg-red-700"
                        : "bg-neutral-950 text-white hover:bg-neutral-800"
                    }`}
                  >
                    <CheckCheck
                      className={`h-4 w-4 shrink-0 ${
                        isCompleted ? "text-white" : "text-red-500"
                      }`}
                      strokeWidth={2.4}
                    />
                    <span>
                      {isCompleted
                        ? isEn
                          ? "Completed Today"
                          : "منجز اليوم"
                        : isEn
                        ? "Log Ultimate Session"
                        : "إنجاز التحدي"}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Quick Compound Power Lifts */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 shrink-0">
              <RealisticDumbbellIcon className="h-6 w-6" active />
            </span>
            <h2 className="font-display text-base font-extrabold text-neutral-950">
              {isEn
                ? "Quick Compound Power Boosters"
                : "تمارين القوة المركبة السريعة"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("exercises")}
            className="text-xs font-extrabold text-blue-600 hover:underline"
          >
            {isEn ? "All Exercises" : "كل التمارين"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {powerBoostExercises.map((ex) => {
            const loc = getLocalizedExercise(ex, lang, profile.goal);
            const done = completedTodayIds.includes(ex.id);
            return (
              <div
                key={ex.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-2.5"
              >
                <div>
                  <div className="text-sm font-extrabold text-neutral-950">
                    {loc.title}
                  </div>
                  <div className="text-xs font-bold text-red-600">
                    {loc.muscleLabel}
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-neutral-600">
                    {loc.setsText}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleExerciseCompleted(ex.id)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition-colors min-h-[38px] ${
                    done
                      ? "bg-red-600 text-white"
                      : "border border-neutral-200 bg-white text-neutral-900 hover:bg-blue-50"
                  }`}
                >
                  <CheckCheck
                    className={`h-4 w-4 shrink-0 ${
                      done ? "text-white" : "text-blue-600"
                    }`}
                    strokeWidth={2.4}
                  />
                  <span>
                    {done
                      ? isEn
                        ? "Done Today"
                        : "مُنجز اليوم"
                      : isEn
                      ? "Mark Done"
                      : "تسجيل إنجاز"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
