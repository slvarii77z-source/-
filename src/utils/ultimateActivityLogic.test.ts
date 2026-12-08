import test from "node:test";
import assert from "node:assert/strict";
import { GYM_EXERCISES } from "../data/exercises";
import {
  calculateUltimateActivitySummary,
  getBodyTailoredUltimateChallenges,
} from "./ultimateActivityLogic";
import { DEFAULT_BODY_PROFILE } from "./fitnessLogic";

test("Ultimate Activity challenges scale calorie burn by body weight and goal", () => {
  const lightCut = getBodyTailoredUltimateChallenges({
    ...DEFAULT_BODY_PROFILE,
    weightKg: 60,
    goal: "cut",
  });
  const heavyCut = getBodyTailoredUltimateChallenges({
    ...DEFAULT_BODY_PROFILE,
    weightKg: 95,
    goal: "cut",
  });

  assert.ok(lightCut.length >= 4);
  assert.ok(heavyCut[0].estimatedCalories > lightCut[0].estimatedCalories);
  assert.ok(lightCut[0].bestGoals.includes("cut"));
});

test("calculateUltimateActivitySummary computes score, calories, muscle variety, and streak", () => {
  const todayKey = "2026-12-08";
  const yesterdayKey = "2026-12-07";

  const summary = calculateUltimateActivitySummary({
    profile: DEFAULT_BODY_PROFILE,
    exercises: GYM_EXERCISES,
    completedTodayIds: ["chest-bench-press", "legs-barbell-squat"],
    completedUltimateIdsToday: ["ult-metabolic-power"],
    completedByDate: {
      [todayKey]: [
        { exerciseId: "chest-bench-press", completedAt: 1000 },
        { exerciseId: "legs-barbell-squat", completedAt: 2000 },
      ],
      [yesterdayKey]: [{ exerciseId: "back-lat-pulldown", completedAt: 500 }],
    },
    ultimateByDate: {
      [todayKey]: ["ult-metabolic-power"],
    },
    todayKey,
    lang: "ar",
  });

  assert.equal(summary.completedWorkoutsToday, 2);
  assert.equal(summary.completedChallengesToday, 1);
  assert.equal(summary.muscleVarietyCount, 2);
  assert.equal(summary.streakDays, 2);
  assert.ok(summary.score >= 60);
  assert.ok(summary.caloriesBurnedToday > 200);
  assert.equal(summary.tierLabel, "أداء عالي القوة");
});

import {
  estimateSessionCalories,
  formatDurationHms,
  getNotificationTriggerHHMM,
  isValidScheduleTime,
  shouldFireGymNotification,
} from "./ultimateActivityLogic";

test("Session duration formatting and calorie burn estimate accurately", () => {
  assert.equal(formatDurationHms(0), "00:00:00");
  assert.equal(formatDurationHms(3665), "01:01:05");
  const burn = estimateSessionCalories(1800, DEFAULT_BODY_PROFILE);
  assert.ok(burn > 150 && burn < 400);
});

test("Gym start notification schedule validates times and fires at exact lead offset without duplicates", () => {
  assert.equal(isValidScheduleTime("18:30"), true);
  assert.equal(isValidScheduleTime("25:00"), false);
  assert.equal(getNotificationTriggerHHMM("18:00", 15), "17:45");
  assert.equal(getNotificationTriggerHHMM("00:10", 30), "23:40");

  const schedule = {
    id: "sched-1",
    timeHHMM: "18:00",
    leadMinutes: 15 as const,
    label: "تمرين الحديد",
    enabled: true,
  };
  const nowMatch = new Date(2026, 11, 8, 17, 45, 0);
  const fired = new Set<string>();

  const firstCheck = shouldFireGymNotification(schedule, nowMatch, fired);
  assert.equal(firstCheck.fire, true);
  fired.add(firstCheck.fireKey);

  const duplicateCheck = shouldFireGymNotification(schedule, nowMatch, fired);
  assert.equal(duplicateCheck.fire, false);
});

