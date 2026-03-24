import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './use-auth';
import { calculateDailyTotals, MealLog, NutritionTargets } from '@/lib/nutrition';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export function useNutrition(date: string) {
  const { session } = useAuth();
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMeals = useCallback(async () => {
    if (!session?.user.id) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('date', date)
      .order('created_at', { ascending: true });

    setMeals((data as MealLog[]) || []);
    setLoading(false);
  }, [session?.user.id, date]);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  const mealsByType = useMemo(() => {
    const grouped: Record<MealType, MealLog[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    for (const meal of meals) {
      if (grouped[meal.meal_type as MealType]) {
        grouped[meal.meal_type as MealType].push(meal);
      }
    }
    return grouped;
  }, [meals]);

  const dailyTotals: NutritionTargets = useMemo(() => calculateDailyTotals(meals), [meals]);

  const addMeal = useCallback(async (meal: {
    meal_type: MealType;
    food_name: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    serving_size?: string;
    api_food_id?: string;
  }) => {
    if (!session?.user.id) return null;

    const { data, error } = await supabase
      .from('meal_logs')
      .insert({
        user_id: session.user.id,
        date,
        ...meal,
      })
      .select()
      .single();

    if (!error && data) {
      setMeals((prev) => [...prev, data as MealLog]);
    }

    return { data, error };
  }, [session?.user.id, date]);

  const removeMeal = useCallback(async (mealId: string) => {
    const { error } = await supabase
      .from('meal_logs')
      .delete()
      .eq('id', mealId);

    if (!error) {
      setMeals((prev) => prev.filter((m) => m.id !== mealId));
    }
  }, []);

  return { meals, mealsByType, dailyTotals, loading, addMeal, removeMeal, refresh: fetchMeals };
}
