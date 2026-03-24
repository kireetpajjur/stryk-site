// =============================================================================
// NUTRITION CALCULATION LOGIC
// =============================================================================

export type NutritionGoal = 'maintain' | 'cut' | 'bulk';
export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export interface NutritionInput {
  weight_kg: number;
  height_cm: number;
  age: number;
  gender: Gender;
  goal: NutritionGoal;
  activity_level: ActivityLevel;
}

export interface NutritionTargets {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface MealLog {
  id: string;
  user_id: string;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  serving_size?: string | null;
  api_food_id?: string | null;
  created_at: string;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_CALORIE_ADJUSTMENT: Record<NutritionGoal, number> = {
  cut: -500,
  maintain: 0,
  bulk: 300,
};

/**
 * Mifflin-St Jeor BMR equation
 */
export function calculateBMR(input: Pick<NutritionInput, 'weight_kg' | 'height_cm' | 'age' | 'gender'>): number {
  const { weight_kg, height_cm, age, gender } = input;

  if (gender === 'male') {
    return Math.round(10 * weight_kg + 6.25 * height_cm - 5 * age + 5);
  }
  // female or other
  return Math.round(10 * weight_kg + 6.25 * height_cm - 5 * age - 161);
}

/**
 * Total Daily Energy Expenditure = BMR * activity multiplier
 */
export function calculateTDEE(input: Pick<NutritionInput, 'weight_kg' | 'height_cm' | 'age' | 'gender' | 'activity_level'>): number {
  const bmr = calculateBMR(input);
  const multiplier = ACTIVITY_MULTIPLIERS[input.activity_level];
  return Math.round(bmr * multiplier);
}

/**
 * Calculate daily macro targets based on body stats + goal
 * - Protein: 2.2g/kg (boxing-optimized, high for recovery)
 * - Fat: 25% of calories
 * - Carbs: remaining calories
 */
export function calculateTargets(input: NutritionInput): NutritionTargets {
  const tdee = calculateTDEE(input);
  const calories = tdee + GOAL_CALORIE_ADJUSTMENT[input.goal];

  const protein_g = Math.round(input.weight_kg * 2.2);
  const fat_g = Math.round((calories * 0.25) / 9);
  const proteinCalories = protein_g * 4;
  const fatCalories = fat_g * 9;
  const carbs_g = Math.round(Math.max(0, (calories - proteinCalories - fatCalories) / 4));

  return { calories, protein_g, carbs_g, fat_g };
}

/**
 * Sum macros across all meals for a day
 */
export function calculateDailyTotals(meals: MealLog[]): NutritionTargets {
  return meals.reduce(
    (totals, meal) => ({
      calories: totals.calories + (meal.calories || 0),
      protein_g: totals.protein_g + (meal.protein_g || 0),
      carbs_g: totals.carbs_g + (meal.carbs_g || 0),
      fat_g: totals.fat_g + (meal.fat_g || 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );
}
