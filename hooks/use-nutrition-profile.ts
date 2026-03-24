import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './use-auth';
import { calculateTargets, NutritionInput, NutritionTargets } from '@/lib/nutrition';

export interface NutritionProfile {
  id: string;
  user_id: string;
  weight_kg: number | null;
  height_cm: number | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  goal: 'maintain' | 'cut' | 'bulk';
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  daily_calorie_target: number | null;
  daily_protein_target: number | null;
  daily_carb_target: number | null;
  daily_fat_target: number | null;
}

export function useNutritionProfile() {
  const { session } = useAuth();
  const [profile, setProfile] = useState<NutritionProfile | null>(null);
  const [targets, setTargets] = useState<NutritionTargets | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    if (!session?.user.id) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('nutrition_profiles')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (data) {
      setProfile(data as NutritionProfile);
      if (data.daily_calorie_target) {
        setTargets({
          calories: data.daily_calorie_target,
          protein_g: data.daily_protein_target || 0,
          carbs_g: data.daily_carb_target || 0,
          fat_g: data.daily_fat_target || 0,
        });
      }
    }
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const saveProfile = useCallback(async (input: NutritionInput) => {
    if (!session?.user.id) return { data: null, error: { message: 'Not signed in' } };

    const computed = calculateTargets(input);

    const fields = {
      weight_kg: input.weight_kg,
      height_cm: input.height_cm,
      age: input.age,
      gender: input.gender,
      goal: input.goal,
      activity_level: input.activity_level,
      daily_calorie_target: computed.calories,
      daily_protein_target: computed.protein_g,
      daily_carb_target: computed.carbs_g,
      daily_fat_target: computed.fat_g,
    };

    // Try update first (existing profile), fall back to insert (new profile)
    let data: any = null;
    let error: any = null;

    const { data: existing } = await supabase
      .from('nutrition_profiles')
      .select('id')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (existing) {
      const result = await supabase
        .from('nutrition_profiles')
        .update(fields)
        .eq('user_id', session.user.id)
        .select()
        .single();
      data = result.data;
      error = result.error;
    } else {
      const result = await supabase
        .from('nutrition_profiles')
        .insert({ user_id: session.user.id, ...fields })
        .select()
        .single();
      data = result.data;
      error = result.error;
    }

    if (!error && data) {
      setProfile(data as NutritionProfile);
      setTargets(computed);
    }

    return { data, error };
  }, [session?.user.id]);

  return { profile, targets, loading, saveProfile, refresh: fetchProfile };
}
