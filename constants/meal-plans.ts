import { NutritionGoal } from '@/lib/nutrition';

export interface MealPlanFood {
  name: string;
  portion: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface MealPlanSection {
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  label: string;
  foods: MealPlanFood[];
}

export interface DailyMealPlan {
  id: string;
  name: string;
  sections: MealPlanSection[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export const MEAL_PLANS: Record<NutritionGoal, DailyMealPlan[]> = {
  cut: [
    {
      id: 'cut-1',
      name: 'Lean Fighter Day 1',
      totalCalories: 1900,
      totalProtein: 170,
      totalCarbs: 180,
      totalFat: 55,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Egg whites (6)', portion: '180g', calories: 100, protein_g: 22, carbs_g: 0, fat_g: 0 },
            { name: 'Oatmeal', portion: '40g dry', calories: 150, protein_g: 5, carbs_g: 27, fat_g: 3 },
            { name: 'Banana', portion: '1 medium', calories: 105, protein_g: 1, carbs_g: 27, fat_g: 0 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Grilled chicken breast', portion: '200g', calories: 330, protein_g: 62, carbs_g: 0, fat_g: 7 },
            { name: 'Brown rice', portion: '150g cooked', calories: 170, protein_g: 4, carbs_g: 36, fat_g: 1 },
            { name: 'Mixed greens salad', portion: '100g', calories: 20, protein_g: 2, carbs_g: 3, fat_g: 0 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Salmon fillet', portion: '170g', calories: 350, protein_g: 40, carbs_g: 0, fat_g: 20 },
            { name: 'Sweet potato', portion: '150g', calories: 130, protein_g: 2, carbs_g: 30, fat_g: 0 },
            { name: 'Steamed broccoli', portion: '150g', calories: 50, protein_g: 4, carbs_g: 10, fat_g: 0 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Greek yogurt (0% fat)', portion: '200g', calories: 130, protein_g: 24, carbs_g: 7, fat_g: 0 },
            { name: 'Almonds', portion: '15g', calories: 90, protein_g: 3, carbs_g: 2, fat_g: 8 },
          ],
        },
      ],
    },
    {
      id: 'cut-2',
      name: 'Lean Fighter Day 2',
      totalCalories: 1850,
      totalProtein: 165,
      totalCarbs: 175,
      totalFat: 52,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Protein shake (whey)', portion: '1 scoop + water', calories: 120, protein_g: 25, carbs_g: 3, fat_g: 1 },
            { name: 'Rice cakes', portion: '3 cakes', calories: 105, protein_g: 2, carbs_g: 23, fat_g: 1 },
            { name: 'Peanut butter', portion: '15g', calories: 90, protein_g: 4, carbs_g: 3, fat_g: 8 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Turkey breast', portion: '200g', calories: 260, protein_g: 54, carbs_g: 0, fat_g: 3 },
            { name: 'Quinoa', portion: '150g cooked', calories: 180, protein_g: 7, carbs_g: 32, fat_g: 3 },
            { name: 'Avocado', portion: '50g', calories: 80, protein_g: 1, carbs_g: 4, fat_g: 7 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Lean beef steak', portion: '170g', calories: 300, protein_g: 46, carbs_g: 0, fat_g: 12 },
            { name: 'Jasmine rice', portion: '130g cooked', calories: 170, protein_g: 3, carbs_g: 37, fat_g: 0 },
            { name: 'Asparagus', portion: '150g', calories: 30, protein_g: 3, carbs_g: 6, fat_g: 0 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Cottage cheese', portion: '150g', calories: 120, protein_g: 17, carbs_g: 5, fat_g: 3 },
            { name: 'Apple', portion: '1 medium', calories: 95, protein_g: 0, carbs_g: 25, fat_g: 0 },
          ],
        },
      ],
    },
  ],

  maintain: [
    {
      id: 'maintain-1',
      name: 'Training Day Fuel 1',
      totalCalories: 2500,
      totalProtein: 180,
      totalCarbs: 280,
      totalFat: 72,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Whole eggs', portion: '3 large', calories: 210, protein_g: 18, carbs_g: 0, fat_g: 15 },
            { name: 'Oatmeal', portion: '60g dry', calories: 225, protein_g: 8, carbs_g: 40, fat_g: 4 },
            { name: 'Blueberries', portion: '100g', calories: 57, protein_g: 1, carbs_g: 14, fat_g: 0 },
            { name: 'Honey', portion: '15g', calories: 45, protein_g: 0, carbs_g: 12, fat_g: 0 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Grilled chicken breast', portion: '220g', calories: 365, protein_g: 68, carbs_g: 0, fat_g: 8 },
            { name: 'Brown rice', portion: '200g cooked', calories: 220, protein_g: 5, carbs_g: 46, fat_g: 2 },
            { name: 'Mixed vegetables', portion: '150g', calories: 65, protein_g: 3, carbs_g: 13, fat_g: 0 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Salmon fillet', portion: '200g', calories: 410, protein_g: 46, carbs_g: 0, fat_g: 24 },
            { name: 'Sweet potato', portion: '200g', calories: 172, protein_g: 3, carbs_g: 40, fat_g: 0 },
            { name: 'Green beans', portion: '150g', calories: 45, protein_g: 3, carbs_g: 10, fat_g: 0 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Protein bar', portion: '1 bar', calories: 210, protein_g: 20, carbs_g: 25, fat_g: 8 },
            { name: 'Banana', portion: '1 medium', calories: 105, protein_g: 1, carbs_g: 27, fat_g: 0 },
            { name: 'Trail mix', portion: '30g', calories: 140, protein_g: 4, carbs_g: 13, fat_g: 9 },
          ],
        },
      ],
    },
    {
      id: 'maintain-2',
      name: 'Training Day Fuel 2',
      totalCalories: 2450,
      totalProtein: 175,
      totalCarbs: 270,
      totalFat: 70,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Greek yogurt (2%)', portion: '250g', calories: 170, protein_g: 25, carbs_g: 10, fat_g: 5 },
            { name: 'Granola', portion: '50g', calories: 220, protein_g: 5, carbs_g: 35, fat_g: 8 },
            { name: 'Mixed berries', portion: '100g', calories: 50, protein_g: 1, carbs_g: 12, fat_g: 0 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Tuna steak', portion: '200g', calories: 260, protein_g: 52, carbs_g: 0, fat_g: 5 },
            { name: 'Whole wheat pasta', portion: '200g cooked', calories: 260, protein_g: 10, carbs_g: 50, fat_g: 2 },
            { name: 'Olive oil', portion: '10ml', calories: 90, protein_g: 0, carbs_g: 0, fat_g: 10 },
            { name: 'Side salad', portion: '100g', calories: 20, protein_g: 1, carbs_g: 4, fat_g: 0 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Chicken thigh (skinless)', portion: '200g', calories: 350, protein_g: 44, carbs_g: 0, fat_g: 18 },
            { name: 'Basmati rice', portion: '180g cooked', calories: 200, protein_g: 4, carbs_g: 44, fat_g: 0 },
            { name: 'Steamed broccoli', portion: '150g', calories: 50, protein_g: 4, carbs_g: 10, fat_g: 0 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Protein shake', portion: '1 scoop + milk', calories: 200, protein_g: 28, carbs_g: 10, fat_g: 4 },
            { name: 'Apple + peanut butter', portion: '1 apple + 20g PB', calories: 215, protein_g: 5, carbs_g: 30, fat_g: 9 },
          ],
        },
      ],
    },
  ],

  bulk: [
    {
      id: 'bulk-1',
      name: 'Mass Builder Day 1',
      totalCalories: 3000,
      totalProtein: 200,
      totalCarbs: 350,
      totalFat: 85,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Whole eggs', portion: '4 large', calories: 280, protein_g: 24, carbs_g: 0, fat_g: 20 },
            { name: 'Oatmeal', portion: '80g dry', calories: 300, protein_g: 10, carbs_g: 54, fat_g: 5 },
            { name: 'Banana', portion: '1 large', calories: 120, protein_g: 1, carbs_g: 31, fat_g: 0 },
            { name: 'Orange juice', portion: '250ml', calories: 110, protein_g: 2, carbs_g: 26, fat_g: 0 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Grilled chicken breast', portion: '250g', calories: 413, protein_g: 78, carbs_g: 0, fat_g: 9 },
            { name: 'White rice', portion: '250g cooked', calories: 325, protein_g: 6, carbs_g: 72, fat_g: 1 },
            { name: 'Mixed vegetables', portion: '150g', calories: 65, protein_g: 3, carbs_g: 13, fat_g: 0 },
            { name: 'Olive oil', portion: '10ml', calories: 90, protein_g: 0, carbs_g: 0, fat_g: 10 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Lean ground beef', portion: '220g', calories: 440, protein_g: 50, carbs_g: 0, fat_g: 25 },
            { name: 'Sweet potato', portion: '250g', calories: 215, protein_g: 4, carbs_g: 50, fat_g: 0 },
            { name: 'Spinach salad', portion: '100g', calories: 25, protein_g: 3, carbs_g: 4, fat_g: 0 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Protein shake + banana', portion: '2 scoops + 1 banana', calories: 345, protein_g: 52, carbs_g: 35, fat_g: 3 },
            { name: 'Mixed nuts', portion: '40g', calories: 240, protein_g: 7, carbs_g: 8, fat_g: 20 },
          ],
        },
      ],
    },
    {
      id: 'bulk-2',
      name: 'Mass Builder Day 2',
      totalCalories: 2950,
      totalProtein: 195,
      totalCarbs: 340,
      totalFat: 82,
      sections: [
        {
          meal_type: 'breakfast',
          label: 'Breakfast',
          foods: [
            { name: 'Protein pancakes', portion: '3 large', calories: 350, protein_g: 30, carbs_g: 40, fat_g: 8 },
            { name: 'Maple syrup', portion: '30ml', calories: 80, protein_g: 0, carbs_g: 20, fat_g: 0 },
            { name: 'Mixed berries', portion: '100g', calories: 50, protein_g: 1, carbs_g: 12, fat_g: 0 },
          ],
        },
        {
          meal_type: 'lunch',
          label: 'Lunch',
          foods: [
            { name: 'Steak (sirloin)', portion: '220g', calories: 400, protein_g: 52, carbs_g: 0, fat_g: 20 },
            { name: 'Baked potato', portion: '250g', calories: 215, protein_g: 5, carbs_g: 50, fat_g: 0 },
            { name: 'Caesar salad', portion: '150g', calories: 120, protein_g: 4, carbs_g: 8, fat_g: 8 },
          ],
        },
        {
          meal_type: 'dinner',
          label: 'Dinner',
          foods: [
            { name: 'Salmon fillet', portion: '220g', calories: 450, protein_g: 50, carbs_g: 0, fat_g: 26 },
            { name: 'Quinoa', portion: '200g cooked', calories: 240, protein_g: 9, carbs_g: 42, fat_g: 4 },
            { name: 'Roasted vegetables', portion: '150g', calories: 80, protein_g: 3, carbs_g: 15, fat_g: 2 },
          ],
        },
        {
          meal_type: 'snack',
          label: 'Snacks',
          foods: [
            { name: 'Greek yogurt + granola', portion: '250g + 50g', calories: 370, protein_g: 30, carbs_g: 42, fat_g: 10 },
            { name: 'Peanut butter toast', portion: '2 slices + 30g PB', calories: 350, protein_g: 14, carbs_g: 35, fat_g: 18 },
          ],
        },
      ],
    },
  ],
};
