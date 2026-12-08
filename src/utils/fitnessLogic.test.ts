import test from "node:test";
import assert from "node:assert/strict";
import { GYM_EXERCISES } from "../data/exercises";
import { FOOD_TEMPLATES } from "../data/meals";
import {
  calculateBodyProfile,
  classifyBmi,
  clearCompletedExercisesForDate,
  filterExercises,
  getCompletedIdsForDate,
  getGoalLabel,
  getRecentCompletedHistory,
  getRecommendedMeals,
  getTodayDateKey,
  sanitizeFitnessState,
  toggleCompletedExerciseForDate,
  updateCompletedExerciseWeight,
  validateBodyInputs,
} from "./fitnessLogic";
import { EXERCISE_EN_MAP, getLocalizedExercise, getLocalizedMeal, MEAL_EN_MAP } from "./i18n";

test("validateBodyInputs rejects out-of-range weight, height, and age", () => {
  assert.equal(validateBodyInputs({ weightKg: 20, heightCm: 170, age: 25 }).valid, false);
  assert.equal(validateBodyInputs({ weightKg: 75, heightCm: 100, age: 25 }).valid, false);
  assert.equal(validateBodyInputs({ weightKg: 75, heightCm: 175, age: 10 }).valid, false);
  assert.equal(validateBodyInputs({ weightKg: 75, heightCm: 175, age: 25 }).valid, true);
});

test("calculateBodyProfile differentiates male vs female BMR and target calories", () => {
  const maleMetrics = calculateBodyProfile({
    gender: "male",
    weightKg: 80,
    heightCm: 180,
    age: 28,
    goal: "maintain",
    activity: "moderate",
  });
  const femaleMetrics = calculateBodyProfile({
    gender: "female",
    weightKg: 80,
    heightCm: 180,
    age: 28,
    goal: "maintain",
    activity: "moderate",
  });

  // Mifflin-St Jeor difference between male (+5) and female (-161) is 166 kcal
  assert.equal(maleMetrics.bmr - femaleMetrics.bmr, 166);
  assert.ok(maleMetrics.targetCalories > femaleMetrics.targetCalories);
  assert.equal(classifyBmi(24.7), "وزن مثالي");
  assert.equal(classifyBmi(17.5), "نحافة");
  assert.equal(classifyBmi(27.0), "زيادة وزن");
});

test("filterExercises filters by muscle group, difficulty, and search query", () => {
  const chestOnly = filterExercises(GYM_EXERCISES, {
    muscleGroup: "chest",
    query: "",
    difficulty: "all",
  });
  assert.ok(chestOnly.length >= 3);
  assert.ok(chestOnly.every((e) => e.muscleGroup === "chest"));

  const squat = filterExercises(GYM_EXERCISES, {
    muscleGroup: "all",
    query: "Squat",
    difficulty: "all",
  });
  assert.equal(squat.length, 1);
  assert.equal(squat[0].id, "legs-barbell-squat");
});

test("getRecommendedMeals scales portions dynamically for larger vs smaller bodies", () => {
  const heavyBulkProfile = {
    gender: "male" as const,
    weightKg: 95,
    heightCm: 185,
    age: 26,
    goal: "bulk" as const,
    activity: "active" as const,
  };
  const lightCutProfile = {
    gender: "female" as const,
    weightKg: 55,
    heightCm: 160,
    age: 26,
    goal: "cut" as const,
    activity: "light" as const,
  };

  const heavyMetrics = calculateBodyProfile(heavyBulkProfile);
  const lightMetrics = calculateBodyProfile(lightCutProfile);

  const heavyMeals = getRecommendedMeals(FOOD_TEMPLATES, heavyBulkProfile, heavyMetrics);
  const lightMeals = getRecommendedMeals(FOOD_TEMPLATES, lightCutProfile, lightMetrics);

  assert.ok(heavyMeals[0].scaledPortionGrams > lightMeals[0].scaledPortionGrams);
  assert.ok(heavyMeals[0].calories > lightMeals[0].calories);
});

test("daily completed exercises helpers toggle, annotate weight, clear, and list history", () => {
  const today = getTodayDateKey(new Date("2026-12-07T10:00:00Z"));
  let map = toggleCompletedExerciseForDate({}, today, "chest-bench-press", 1000);
  map = toggleCompletedExerciseForDate(map, today, "legs-barbell-squat", 2000);
  map = toggleCompletedExerciseForDate(map, "2026-12-06", "core-plank", 500);

  assert.deepEqual(getCompletedIdsForDate(map, today), [
    "legs-barbell-squat",
    "chest-bench-press",
  ]);

  map = updateCompletedExerciseWeight(map, today, "chest-bench-press", "60 كجم × 10");
  assert.equal(
    map[today].find((e) => e.exerciseId === "chest-bench-press")?.weightNote,
    "60 كجم × 10"
  );

  const history = getRecentCompletedHistory(map, today);
  assert.equal(history.length, 1);
  assert.equal(history[0].dateKey, "2026-12-06");

  map = clearCompletedExercisesForDate(map, today);
  assert.deepEqual(getCompletedIdsForDate(map, today), []);
});

test("sanitizeFitnessState strips invalid ids and dates safely", () => {
  const sanitized = sanitizeFitnessState({
    plannedExerciseIds: ["chest-bench-press", "<script>", "chest-bench-press"],
    selectedMealIds: ["meal-oats-eggs", 123],
    completedByDate: {
      "2026-12-07": [
        { exerciseId: "chest-bench-press", completedAt: 100, weightNote: " 70 كجم " },
        { exerciseId: "bad id with spaces", completedAt: 100 },
      ],
      "invalid-date": [{ exerciseId: "core-plank", completedAt: 100 }],
    },
  });

  assert.ok(sanitized);
  assert.deepEqual(sanitized.plannedExerciseIds, ["chest-bench-press"]);
  assert.deepEqual(sanitized.selectedMealIds, ["meal-oats-eggs"]);
  assert.equal(sanitized.completedByDate["2026-12-07"]?.length, 1);
  assert.equal(
    sanitized.completedByDate["2026-12-07"]?.[0]?.weightNote,
    "70 كجم"
  );
  assert.equal(sanitized.completedByDate["invalid-date"], undefined);
});

test("bilingual localization supports English while keeping Arabic default and covers all items", () => {
  assert.equal(classifyBmi(22.5), "وزن مثالي");
  assert.equal(classifyBmi(22.5, "en"), "Healthy Weight");
  assert.equal(getGoalLabel("bulk", "en"), "Muscle Gain & Bulking");
  assert.equal(validateBodyInputs({ weightKg: 10, heightCm: 170, age: 25 }, "en").valid, false);

  for (const exercise of GYM_EXERCISES) {
    assert.ok(EXERCISE_EN_MAP[exercise.id], `Missing English entry for ${exercise.id}`);
    const en = getLocalizedExercise(exercise, "en", "maintain");
    assert.equal(en.title, exercise.nameEn);
    assert.ok(en.steps.length > 0);
  }

  for (const meal of FOOD_TEMPLATES) {
    assert.ok(MEAL_EN_MAP[meal.id], `Missing English entry for ${meal.id}`);
    const en = getLocalizedMeal(meal, "en");
    assert.ok(en.name.length > 0);
  }
});
