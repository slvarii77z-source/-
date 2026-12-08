import type {
  AppLanguage,
  Difficulty,
  FitnessGoal,
  FoodTemplate,
  GymExercise,
  MealCategory,
  MuscleGroup,
  SubscriptionPlan,
} from "../types/fitness";
import type { PlanOption } from "./authValidation";

export const MUSCLE_GROUP_LABELS_EN: Record<MuscleGroup, string> = {
  all: "All",
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Arms",
  legs: "Legs & Glutes",
  core: "Core & Abs",
  cardio: "Cardio",
};

export const MEAL_CATEGORY_LABELS_EN: Record<MealCategory, string> = {
  all: "All Meals",
  breakfast: "Breakfast",
  lunch: "Lunch & Post-Workout",
  dinner: "Dinner",
  snack: "Snacks & Protein",
};

export const DIFFICULTY_LABELS_EN: Record<Difficulty, string> = {
  "مبتدئ": "Beginner",
  "متوسط": "Intermediate",
  "متقدم": "Advanced",
};

export const SUBSCRIPTION_PLANS_EN: PlanOption[] = [
  {
    id: "free",
    title: "Basic Plan",
    priceUsd: 0,
    priceLabel: "Free",
    summary: "For beginners organizing their daily workouts",
    features: [
      "Full access to the gym exercises library",
      "Body weight, height & basic calorie calculator",
      "Save daily workout and meal schedules",
    ],
  },
  {
    id: "pro",
    title: "Athletic Pro",
    priceUsd: 3,
    priceLabel: "$3 / mo",
    summary: "For athletes seeking tighter tracking & customization",
    features: [
      "All Basic Plan features included",
      "Sync body profile across your personal account",
      "Custom meal portions tailored to weekly progress",
    ],
  },
  {
    id: "vip",
    title: "Complete VIP",
    priceUsd: 10,
    priceLabel: "$10 / mo",
    summary: "Maximum precision for advanced cutting & bulking",
    features: [
      "All Athletic Pro features included",
      "Advanced macro & lifted weight progress logs",
      "Priority access to specialized training splits",
    ],
  },
];

interface ExerciseEnEntry {
  muscleLabel: string;
  equipment: string;
  primaryTarget: string;
  setsByGoal: Record<FitnessGoal, string>;
  steps: string[];
  mistakesToAvoid: string[];
}

export const EXERCISE_EN_MAP: Record<string, ExerciseEnEntry> = {
  "chest-bench-press": {
    muscleLabel: "Chest",
    equipment: "Barbell & Flat Bench",
    primaryTarget: "Mid chest, anterior deltoid, triceps",
    setsByGoal: {
      bulk: "4 sets × 6–8 reps",
      maintain: "3 sets × 10 reps",
      cut: "3 sets × 12 reps",
    },
    steps: [
      "Lie flat on the bench with both feet planted firmly on the floor.",
      "Grip the bar slightly wider than shoulder width and retract shoulder blades.",
      "Lower the bar under control to lightly touch mid-chest, then press upward.",
    ],
    mistakesToAvoid: [
      "Flaring elbows to a full 90-degree angle, stressing the shoulder joint.",
      "Lifting hips off the bench or bouncing the bar off the chest.",
    ],
  },
  "chest-incline-db": {
    muscleLabel: "Chest",
    equipment: "Dumbbells & Incline Bench",
    primaryTarget: "Upper chest & front deltoid",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10–12 reps",
      cut: "3 sets × 12–15 reps",
    },
    steps: [
      "Set the bench to 30–45 degrees and hold dumbbells in line with upper chest.",
      "Press dumbbells up smoothly without clanking them together at the top.",
      "Lower slowly for 2 seconds to stretch upper pectoral fibers.",
    ],
    mistakesToAvoid: [
      "Setting the bench steeper than 45 degrees, shifting load to the shoulders.",
    ],
  },
  "chest-cable-fly": {
    muscleLabel: "Chest",
    equipment: "Cable Machine",
    primaryTarget: "Inner & outer chest isolation and stretch",
    setsByGoal: {
      bulk: "3 sets × 12 reps",
      maintain: "3 sets × 12–15 reps",
      cut: "4 sets × 15 reps",
    },
    steps: [
      "Stand centered between cables with one foot stepped forward for balance.",
      "Bring hands together in front of your chest with soft elbows, then return slowly.",
    ],
    mistakesToAvoid: ["Bending elbows too much and turning the fly into a press."],
  },
  "chest-dips": {
    muscleLabel: "Chest",
    equipment: "Dip Bars / Bodyweight",
    primaryTarget: "Lower chest & triceps",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10 reps",
      cut: "3 sets × max clean reps",
    },
    steps: [
      "Grip the parallel bars and lean your torso slightly forward.",
      "Lower until upper arms are parallel to the floor, then drive strongly upward.",
    ],
    mistakesToAvoid: ["Dropping down too fast and straining the anterior shoulder."],
  },
  "back-lat-pulldown": {
    muscleLabel: "Back",
    equipment: "Lat Pulldown Machine",
    primaryTarget: "Latissimus dorsi (back width)",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10–12 reps",
      cut: "3 sets × 12–15 reps",
    },
    steps: [
      "Sit securely with thighs locked beneath the support pads.",
      "Pull the bar toward your upper chest while driving elbows down and squeezing lats.",
      "Return the bar slowly until the lats reach a full overhead stretch.",
    ],
    mistakesToAvoid: ["Swinging the torso excessively back to use momentum."],
  },
  "back-barbell-row": {
    muscleLabel: "Back",
    equipment: "Barbell",
    primaryTarget: "Mid-back thickness & rhomboids",
    setsByGoal: {
      bulk: "4 sets × 6–8 reps",
      maintain: "3 sets × 10 reps",
      cut: "3 sets × 12 reps",
    },
    steps: [
      "Slightly bend knees and hinge forward while keeping a completely flat back.",
      "Pull the bar toward the lower abdomen with elbows tucked close to your sides.",
    ],
    mistakesToAvoid: ["Rounding the lower back during the lift."],
  },
  "back-seated-row": {
    muscleLabel: "Back",
    equipment: "Seated Cable Row Machine",
    primaryTarget: "Mid-back & trapezius",
    setsByGoal: {
      bulk: "4 sets × 10 reps",
      maintain: "3 sets × 12 reps",
      cut: "3 sets × 15 reps",
    },
    steps: [
      "Sit tall with an upright spine and grip the close neutral handle.",
      "Pull the handle toward your stomach while keeping chest proud, then return smoothly.",
    ],
    mistakesToAvoid: ["Rounding shoulders forward at the end of the reach."],
  },
  "back-deadlift": {
    muscleLabel: "Back",
    equipment: "Barbell",
    primaryTarget: "Lower back, posterior chain & glutes",
    setsByGoal: {
      bulk: "4 sets × 5–6 reps",
      maintain: "3 sets × 6–8 reps",
      cut: "3 sets × 8–10 reps",
    },
    steps: [
      "Stand with the bar over midfoot and grip just outside your knees.",
      "Brace core and push the floor away while keeping the bar close to your legs.",
    ],
    mistakesToAvoid: ["Pulling with bent arms or rounding the lumbar spine."],
  },
  "shoulders-ohp": {
    muscleLabel: "Shoulders",
    equipment: "Dumbbells & Upright Bench",
    primaryTarget: "Anterior & lateral deltoids",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10 reps",
      cut: "3 sets × 12 reps",
    },
    steps: [
      "Sit supported against the bench and raise dumbbells to ear level.",
      "Press overhead until arms are nearly straight without locking the elbows.",
    ],
    mistakesToAvoid: ["Arching the lower back forward during the press."],
  },
  "shoulders-lateral-raise": {
    muscleLabel: "Shoulders",
    equipment: "Dumbbells",
    primaryTarget: "Lateral deltoids (shoulder width)",
    setsByGoal: {
      bulk: "4 sets × 12–15 reps",
      maintain: "3 sets × 12–15 reps",
      cut: "4 sets × 15–18 reps",
    },
    steps: [
      "Stand tall holding light-to-moderate dumbbells at your sides.",
      "Raise arms out to shoulder height with a very slight bend in the elbows.",
    ],
    mistakesToAvoid: ["Using overly heavy weights that force body swinging and shrugging."],
  },
  "shoulders-face-pull": {
    muscleLabel: "Shoulders",
    equipment: "Cable Machine & Rope",
    primaryTarget: "Rear deltoids & shoulder joint health",
    setsByGoal: {
      bulk: "3 sets × 15 reps",
      maintain: "3 sets × 15 reps",
      cut: "3 sets × 15–20 reps",
    },
    steps: [
      "Set the pulley at face height and grasp the rope with a neutral grip.",
      "Pull the rope toward your forehead while flaring hands outward.",
    ],
    mistakesToAvoid: ["Dropping the elbows down instead of keeping them elevated."],
  },
  "arms-barbell-curl": {
    muscleLabel: "Arms",
    equipment: "Straight or EZ Barbell",
    primaryTarget: "Biceps brachii",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10–12 reps",
      cut: "3 sets × 12–15 reps",
    },
    steps: [
      "Pin elbows close to your torso and curl the bar up while squeezing biceps.",
      "Lower the bar slowly under full control to avoid momentum.",
    ],
    mistakesToAvoid: ["Swinging elbows forward or leaning backward."],
  },
  "arms-hammer-curl": {
    muscleLabel: "Arms",
    equipment: "Dumbbells",
    primaryTarget: "Brachialis, forearms & biceps",
    setsByGoal: {
      bulk: "3 sets × 10–12 reps",
      maintain: "3 sets × 12 reps",
      cut: "3 sets × 12–15 reps",
    },
    steps: [
      "Hold dumbbells with a neutral palms-facing grip (thumbs up) and curl smoothly.",
    ],
    mistakesToAvoid: ["Dropping weights rapidly without eccentric control."],
  },
  "arms-triceps-pushdown": {
    muscleLabel: "Arms",
    equipment: "Cable Machine & Rope",
    primaryTarget: "Lateral & medial triceps heads",
    setsByGoal: {
      bulk: "4 sets × 10–12 reps",
      maintain: "3 sets × 12 reps",
      cut: "3 sets × 15 reps",
    },
    steps: [
      "Keep elbows tucked at your sides and push the rope down, spreading ends at the bottom.",
    ],
    mistakesToAvoid: ["Moving shoulders and elbows forward and back during reps."],
  },
  "arms-skull-crusher": {
    muscleLabel: "Arms",
    equipment: "EZ-Bar & Flat Bench",
    primaryTarget: "Long head of triceps",
    setsByGoal: {
      bulk: "3 sets × 8–10 reps",
      maintain: "3 sets × 10–12 reps",
      cut: "3 sets × 12 reps",
    },
    steps: [
      "Lie on the bench and lower the EZ-bar under control just behind your forehead.",
      "Extend arms back up while keeping upper arms steady.",
    ],
    mistakesToAvoid: ["Flaring elbows outward excessively."],
  },
  "legs-barbell-squat": {
    muscleLabel: "Legs & Glutes",
    equipment: "Barbell & Squat Rack",
    primaryTarget: "Quadriceps, glutes & core strength",
    setsByGoal: {
      bulk: "4 sets × 6–8 reps",
      maintain: "3 sets × 8–10 reps",
      cut: "3 sets × 12 reps",
    },
    steps: [
      "Rest the bar across your upper traps/shoulders with feet roughly shoulder-width apart.",
      "Sit hips back and down until thighs are parallel to the floor, then drive up.",
    ],
    mistakesToAvoid: ["Letting knees cave inward or lifting heels off the ground."],
  },
  "legs-leg-press": {
    muscleLabel: "Legs & Glutes",
    equipment: "Leg Press Machine",
    primaryTarget: "Quadriceps & glutes",
    setsByGoal: {
      bulk: "4 sets × 10–12 reps",
      maintain: "3 sets × 12 reps",
      cut: "3 sets × 15 reps",
    },
    steps: [
      "Place feet centered on the sled and lower knees steadily without lifting lower back.",
      "Press back up while maintaining a soft micro-bend at the top.",
    ],
    mistakesToAvoid: ["Locking out knees aggressively at the top of the press."],
  },
  "legs-hip-thrust": {
    muscleLabel: "Legs & Glutes",
    equipment: "Barbell & Low Bench",
    primaryTarget: "Gluteus maximus & hamstrings",
    setsByGoal: {
      bulk: "4 sets × 8–10 reps",
      maintain: "3 sets × 10–12 reps",
      cut: "3 sets × 12–15 reps",
    },
    steps: [
      "Rest upper back across the bench with a padded barbell over your hip crease.",
      "Drive through your heels to full hip extension and squeeze glutes for 1 second.",
    ],
    mistakesToAvoid: ["Hyperextending the lower back instead of squeezing glutes."],
  },
  "legs-lunges": {
    muscleLabel: "Legs & Glutes",
    equipment: "Dumbbells",
    primaryTarget: "Quads, glutes & unilateral balance",
    setsByGoal: {
      bulk: "3 sets × 10 per leg",
      maintain: "3 sets × 12 per leg",
      cut: "3 sets × 14 per leg",
    },
    steps: [
      "Step forward into a balanced stride and lower until the back knee nears the floor.",
      "Push through the front heel to rise and alternate legs.",
    ],
    mistakesToAvoid: ["Taking steps that are too short, overloading the front knee."],
  },
  "legs-hamstring-curl": {
    muscleLabel: "Legs & Glutes",
    equipment: "Hamstring Curl Machine",
    primaryTarget: "Hamstrings",
    setsByGoal: {
      bulk: "4 sets × 10–12 reps",
      maintain: "3 sets × 12 reps",
      cut: "3 sets × 15 reps",
    },
    steps: [
      "Align the ankle pad cleanly and curl smoothly while squeezing the hamstrings.",
    ],
    mistakesToAvoid: ["Letting the weight stack snap back quickly without control."],
  },
  "legs-calf-raise": {
    muscleLabel: "Legs & Glutes",
    equipment: "Calf Raise Machine or Step + Dumbbell",
    primaryTarget: "Calves (gastrocnemius & soleus)",
    setsByGoal: {
      bulk: "4 sets × 12–15 reps",
      maintain: "3 sets × 15 reps",
      cut: "3 sets × 20 reps",
    },
    steps: [
      "Lower heels into a full bottom stretch, then rise onto toes and pause 1 second.",
    ],
    mistakesToAvoid: ["Bouncing rapidly without pausing at top and bottom."],
  },
  "core-cable-crunch": {
    muscleLabel: "Core & Abs",
    equipment: "Cable Machine & Rope",
    primaryTarget: "Rectus abdominis (abs)",
    setsByGoal: {
      bulk: "3 sets × 12–15 reps",
      maintain: "3 sets × 15 reps",
      cut: "4 sets × 15–20 reps",
    },
    steps: [
      "Kneel in front of the cable stack holding the rope beside your head.",
      "Curl torso downward by flexing your abs while keeping hips stationary.",
    ],
    mistakesToAvoid: ["Hinging at the hips and sitting back instead of crunching the spine."],
  },
  "core-plank": {
    muscleLabel: "Core & Abs",
    equipment: "Bodyweight",
    primaryTarget: "Deep core stability & lower back",
    setsByGoal: {
      bulk: "3 sets × 45 sec",
      maintain: "3 sets × 60 sec",
      cut: "3 sets × 60–75 sec",
    },
    steps: [
      "Support yourself on forearms and toes with your body forming a straight line.",
      "Brace abs and glutes tightly while breathing steadily.",
    ],
    mistakesToAvoid: ["Letting hips sag downward or piking them too high."],
  },
  "cardio-incline-walk": {
    muscleLabel: "Cardio",
    equipment: "Treadmill",
    primaryTarget: "Fat burn & cardiovascular health (low joint impact)",
    setsByGoal: {
      bulk: "15 min post-workout (6% incline, speed 4.5)",
      maintain: "20 min (8% incline, speed 5)",
      cut: "30 min (10–12% incline, speed 5–5.5)",
    },
    steps: [
      "Set incline between 8% and 12% at a brisk yet comfortable walking pace.",
      "Avoid holding onto the front handrails for maximum caloric output.",
    ],
    mistakesToAvoid: ["Leaning heavily onto handrails, reducing actual workload."],
  },
  "cardio-hiit-bike": {
    muscleLabel: "Cardio",
    equipment: "Stationary Bike",
    primaryTarget: "Cardio conditioning & fast calorie expenditure",
    setsByGoal: {
      bulk: "10 min low-intensity recovery spin",
      maintain: "15 min (30s sprint / 60s easy)",
      cut: "20 min (30s max effort / 45s easy)",
    },
    steps: [
      "Warm up for 3 minutes, then alternate fast moderate-resistance sprints with easy pedaling.",
    ],
    mistakesToAvoid: ["Skipping seat height adjustment to hip level."],
  },
};

interface MealEnEntry {
  name: string;
  categoryLabel: string;
  benefitSummary: string;
  preparationTip: string;
}

export const MEAL_EN_MAP: Record<string, MealEnEntry> = {
  "meal-oats-eggs": {
    name: "Oatmeal with Milk & Boiled Eggs",
    categoryLabel: "Breakfast",
    benefitSummary: "Slow-digesting energy paired with complete protein to start the day.",
    preparationTip: "Cook oats in water or low-fat milk with cinnamon and serve with 2–3 eggs.",
  },
  "meal-cottage-toast": {
    name: "Cottage Cheese with Whole-Grain Toast & Greens",
    categoryLabel: "Breakfast",
    benefitSummary: "High protein and controlled calories for long satiety during cutting.",
    preparationTip: "Add a teaspoon of olive oil with fresh tomatoes, cucumber, and lettuce.",
  },
  "meal-omelette-avocado": {
    name: "Egg White & Spinach Omelette with Avocado",
    categoryLabel: "Breakfast",
    benefitSummary: "Rich in iron and healthy fats supporting hormone balance and muscle health.",
    preparationTip: "Use 2 whole eggs + 3 egg whites with fresh spinach and a quarter avocado.",
  },
  "meal-chicken-rice": {
    name: "Grilled Chicken Breast with Basmati Rice & Sauteed Veggies",
    categoryLabel: "Lunch & Post-Workout",
    benefitSummary: "Classic muscle recovery meal replenishing glycogen stores after training.",
    preparationTip: "Season chicken with lemon, garlic, and cumin; adjust rice portion for cutting.",
  },
  "meal-salmon-sweet-potato": {
    name: "Baked Salmon Fillet with Sweet Potato & Broccoli",
    categoryLabel: "Lunch & Post-Workout",
    benefitSummary: "Packed with omega-3 fatty acids to lower joint inflammation and boost recovery.",
    preparationTip: "Bake salmon and sweet potato for 20 minutes without deep frying.",
  },
  "meal-lean-beef-quinoa": {
    name: "Lean Beef with Quinoa & Fresh Green Salad",
    categoryLabel: "Lunch & Post-Workout",
    benefitSummary: "Natural source of creatine, iron, and zinc for lean muscle growth.",
    preparationTip: "Choose lean cuts such as sirloin or tenderloin and grill cleanly.",
  },
  "meal-tuna-salad": {
    name: "Water-Packed Tuna Salad with Chickpeas & Greens",
    categoryLabel: "Dinner",
    benefitSummary: "Light evening meal rich in pure lean protein before sleep.",
    preparationTip: "Drain tuna well and toss with lemon juice, black pepper, and crisp greens.",
  },
  "meal-greek-yogurt-dinner": {
    name: "Greek Yogurt with Chia Seeds & Berries",
    categoryLabel: "Dinner",
    benefitSummary: "Provides slow-digesting casein protein to nourish muscles overnight.",
    preparationTip: "Pick plain low-fat Greek yogurt with zero added sugar.",
  },
  "meal-turkey-wrap": {
    name: "Grilled Turkey Breast with Roasted Potato & Salad",
    categoryLabel: "Dinner",
    benefitSummary: "Ultra-lean evening protein option supporting muscle repair without fat gain.",
    preparationTip: "Swap heavy mayo for low-fat labneh and fresh herbs.",
  },
  "meal-banana-protein-shake": {
    name: "Banana Shake with Milk & Natural Peanut Butter",
    categoryLabel: "Snacks & Protein",
    benefitSummary: "Great pre-workout fuel or clean calorie boost for lean hardgainers.",
    preparationTip: "Blend 1 banana with a cup of milk and 1 tbsp unsweetened peanut butter.",
  },
  "meal-almonds-apple": {
    name: "Green Apple with Raw Almonds",
    categoryLabel: "Snacks & Protein",
    benefitSummary: "Natural fiber and healthy monounsaturated fats to curb hunger between meals.",
    preparationTip: "Stick to a small handful (15–20g almonds) to keep calories balanced.",
  },
};

export function getLocalizedExercise(ex: GymExercise, lang: AppLanguage, goal: FitnessGoal) {
  if (lang === "ar") {
    return {
      title: ex.nameAr,
      subtitle: ex.nameEn,
      muscleLabel: ex.muscleLabelAr,
      equipment: ex.equipment,
      difficulty: ex.difficulty,
      primaryTarget: ex.primaryTarget,
      setsText: ex.setsByGoal[goal],
      steps: ex.steps,
      mistakesToAvoid: ex.mistakesToAvoid,
    };
  }
  const en = EXERCISE_EN_MAP[ex.id];
  return {
    title: ex.nameEn,
    subtitle: ex.nameAr,
    muscleLabel: en?.muscleLabel ?? ex.muscleLabelAr,
    equipment: en?.equipment ?? ex.equipment,
    difficulty: DIFFICULTY_LABELS_EN[ex.difficulty] ?? ex.difficulty,
    primaryTarget: en?.primaryTarget ?? ex.primaryTarget,
    setsText: en?.setsByGoal[goal] ?? ex.setsByGoal[goal],
    steps: en?.steps ?? ex.steps,
    mistakesToAvoid: en?.mistakesToAvoid ?? ex.mistakesToAvoid,
  };
}

export function getLocalizedMeal(meal: FoodTemplate, lang: AppLanguage) {
  if (lang === "ar") {
    return {
      name: meal.nameAr,
      categoryLabel: meal.categoryLabelAr,
      benefitSummary: meal.benefitSummary,
      preparationTip: meal.preparationTip,
    };
  }
  const en = MEAL_EN_MAP[meal.id];
  return {
    name: en?.name ?? meal.nameAr,
    categoryLabel: en?.categoryLabel ?? meal.categoryLabelAr,
    benefitSummary: en?.benefitSummary ?? meal.benefitSummary,
    preparationTip: en?.preparationTip ?? meal.preparationTip,
  };
}

export function getLocalizedPlans(
  lang: AppLanguage,
  arabicPlans: PlanOption[]
): PlanOption[] {
  return lang === "en" ? SUBSCRIPTION_PLANS_EN : arabicPlans;
}

export function getLocalizedPlanTitle(
  plan: SubscriptionPlan,
  lang: AppLanguage,
  arabicTitle: string
): string {
  if (lang === "ar") return arabicTitle;
  return SUBSCRIPTION_PLANS_EN.find((p) => p.id === plan)?.title ?? arabicTitle;
}
