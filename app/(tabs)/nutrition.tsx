import { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Button } from '@/components/ui/button';
import { DailySummary } from '@/components/nutrition/daily-summary';
import { MealSection } from '@/components/nutrition/meal-section';
import { useNutritionProfile } from '@/hooks/use-nutrition-profile';
import { useNutrition } from '@/hooks/use-nutrition';

function getToday(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export default function NutritionTab() {
  const router = useRouter();
  const today = useMemo(getToday, []);
  const { profile, targets, loading: profileLoading, refresh: refreshProfile } = useNutritionProfile();
  const { mealsByType, dailyTotals, loading: mealsLoading, removeMeal, refresh: refreshMeals } = useNutrition(today);

  const loading = profileLoading || mealsLoading;

  // Re-fetch profile + meals whenever tab gains focus (e.g. after saving setup)
  useFocusEffect(
    useCallback(() => {
      refreshProfile();
      refreshMeals();
    }, [refreshProfile, refreshMeals])
  );

  // Format date for display
  const dateDisplay = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Nutrition</Text>
            <Text style={styles.date}>{dateDisplay}</Text>
          </View>
        </View>

        {/* No profile → Setup CTA */}
        {!loading && !profile && (
          <View style={styles.setupCard}>
            <View style={styles.setupIconBg}>
              <IconSymbol name="leaf.fill" size={28} color="#FF9500" />
            </View>
            <Text style={styles.setupTitle}>Set Up Your Nutrition</Text>
            <Text style={styles.setupDesc}>
              Enter your body stats and goals to get personalized daily calorie and macro targets.
            </Text>
            <Button
              title="Get Started"
              onPress={() => router.push('/nutrition/setup')}
              style={{ backgroundColor: '#FF9500', marginTop: Spacing.md }}
            />
          </View>
        )}

        {/* Profile exists → Show data */}
        {!loading && profile && targets && (
          <>
            {/* Daily Summary */}
            <DailySummary consumed={dailyTotals} targets={targets} />

            {/* Meal Sections */}
            <View style={styles.mealsSection}>
              <MealSection title="Breakfast" meals={mealsByType.breakfast} onRemoveMeal={removeMeal} />
              <MealSection title="Lunch" meals={mealsByType.lunch} onRemoveMeal={removeMeal} />
              <MealSection title="Dinner" meals={mealsByType.dinner} onRemoveMeal={removeMeal} />
              <MealSection title="Snacks" meals={mealsByType.snack} onRemoveMeal={removeMeal} />
            </View>

            {/* Meal Plan button */}
            <TouchableOpacity
              style={styles.mealPlanButton}
              onPress={() => router.push('/nutrition/meal-plan')}
              activeOpacity={0.7}
            >
              <View style={styles.mealPlanIconBg}>
                <IconSymbol name="fork.knife" size={18} color="#FF9500" />
              </View>
              <View style={styles.mealPlanInfo}>
                <Text style={styles.mealPlanTitle}>View Meal Plans</Text>
                <Text style={styles.mealPlanDesc}>Pre-built plans for your goal</Text>
              </View>
              <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
            </TouchableOpacity>

            {/* Edit profile */}
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => router.push('/nutrition/setup')}
              activeOpacity={0.7}
            >
              <Text style={styles.editButtonText}>Edit Nutrition Profile</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* FAB for adding food */}
      {!loading && profile && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push('/nutrition/log-meal')}
          activeOpacity={0.8}
        >
          <IconSymbol name="plus" size={28} color="#fff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  // Setup CTA
  setupCard: {
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,149,0,0.15)',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  setupIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,149,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  setupTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  setupDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Meals
  mealsSection: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },

  // Meal plan button
  mealPlanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginTop: Spacing.md,
    gap: 12,
  },
  mealPlanIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,149,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealPlanInfo: {
    flex: 1,
  },
  mealPlanTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  mealPlanDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Edit button
  editButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: Spacing.sm,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF9500',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#FF9500',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
