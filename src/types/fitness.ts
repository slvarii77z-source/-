export type Gender = "male" | "female";
export type FitnessGoal = "cut" | "maintain" | "bulk";
export type ActivityLevel = "light" | "moderate" | "active";
export type MuscleGroup =
  | "all"
  | "chest"
  | "back"
  | "shoulders"
  | "arms"
  | "legs"
  | "core"
  | "cardio";

export type AppLanguage = "ar" | "en";
export type Difficulty = "مبتدئ" | "متوسط" | "متقدم";
export type MealCategory = "all" | "breakfast" | "lunch" | "dinner" | "snack";
export type AppSection =
  | "exercises"
  | "ultimate"
  | "meals"
  | "completed"
  | "profile"
  | "plan"
  | "account";
export type SubscriptionPlan = "free" | "pro" | "vip";
export type PaymentMethodChoice = "card" | "apple_pay" | "google_pay";

export interface PaymentRecord {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  amountUsd: number;
  currency: "USD";
  provider: "stripe" | "sandbox";
  method: PaymentMethodChoice;
  status: "pending" | "paid" | "canceled";
  stripeSessionId?: string;
  createdAt: number;
  paidAt?: number;
}

export interface UserBodyProfile {
  gender: Gender;
  weightKg: number;
  heightCm: number;
  age: number;
  goal: FitnessGoal;
  activity: ActivityLevel;
}

export interface CompletedExerciseEntry {
  exerciseId: string;
  completedAt: number;
  weightNote?: string;
}

export type CompletedByDateMap = Record<string, CompletedExerciseEntry[]>;

export interface UserFitnessState {
  plannedExerciseIds: string[];
  selectedMealIds: string[];
  completedByDate: CompletedByDateMap;
  updatedAt: number;
}

export interface UserAccountPublic {
  id: string;
  name: string;
  email: string;
  plan: SubscriptionPlan;
  createdAt: number;
  bodyProfile?: UserBodyProfile;
  fitnessState?: UserFitnessState;
  payments?: PaymentRecord[];
}

export interface BodyMetricsResult {
  bmi: number;
  bmiCategory: string;
  bodyTypeSummary: string;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
  waterLiters: number;
  trainingNote: string;
  nutritionNote: string;
}

export interface GymExercise {
  id: string;
  nameAr: string;
  nameEn: string;
  muscleGroup: Exclude<MuscleGroup, "all">;
  muscleLabelAr: string;
  equipment: string;
  difficulty: Difficulty;
  primaryTarget: string;
  setsByGoal: Record<FitnessGoal, string>;
  restSeconds: number;
  steps: string[];
  mistakesToAvoid: string[];
}

export interface FoodTemplate {
  id: string;
  nameAr: string;
  category: Exclude<MealCategory, "all">;
  categoryLabelAr: string;
  baseCaloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatsPer100g: number;
  basePortionGrams: number;
  bestForGoals: FitnessGoal[];
  benefitSummary: string;
  preparationTip: string;
}

export interface RecommendedMeal extends FoodTemplate {
  scaledPortionGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  matchReason: string;
}
