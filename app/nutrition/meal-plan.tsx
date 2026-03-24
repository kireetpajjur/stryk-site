import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useNutritionProfile } from '@/hooks/use-nutrition-profile';
import { useNutrition } from '@/hooks/use-nutrition';
import { MEAL_PLANS, DailyMealPlan, MealPlanSection } from '@/constants/meal-plans';
import { NutritionGoal } from '@/lib/nutrition';

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function scalePlan(plan: DailyMealPlan, scaleFactor: number): DailyMealPlan {
  if (scaleFactor === 1) return plan;

  return {
    ...plan,
    totalCalories: Math.round(plan.totalCalories * scaleFactor),
    totalProtein: Math.round(plan.totalProtein * scaleFactor),
    totalCarbs: Math.round(plan.totalCarbs * scaleFactor),
    totalFat: Math.round(plan.totalFat * scaleFactor),
    sections: plan.sections.map((section) => ({
      ...section,
      foods: section.foods.map((food) => ({
        ...food,
        calories: Math.round(food.calories * scaleFactor),
        protein_g: Math.round(food.protein_g * scaleFactor * 10) / 10,
        carbs_g: Math.round(food.carbs_g * scaleFactor * 10) / 10,
        fat_g: Math.round(food.fat_g * scaleFactor * 10) / 10,
      })),
    })),
  };
}

export default function MealPlanScreen() {
  const router = useRouter();
  const today = useMemo(getToday, []);
  const { profile, targets } = useNutritionProfile();
  const { addMeal } = useNutrition(today);

  const goal: NutritionGoal = (profile?.goal as NutritionGoal) || 'maintain';
  const basePlans = MEAL_PLANS[goal] || MEAL_PLANS.maintain;
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const basePlan = basePlans[selectedPlanIndex];

  const scaleFactor = targets?.calories && basePlan.totalCalories
    ? targets.calories / basePlan.totalCalories
    : 1;
  const plan = useMemo(() => scalePlan(basePlan, scaleFactor), [basePlan, scaleFactor]);

  const handleLogSection = async (section: MealPlanSection) => {
    let added = 0;
    for (const food of section.foods) {
      const result = await addMeal({
        meal_type: section.meal_type,
        food_name: food.name,
        calories: food.calories,
        protein_g: food.protein_g,
        carbs_g: food.carbs_g,
        fat_g: food.fat_g,
        serving_size: food.portion,
      });
      if (!result?.error) added++;
    }
    Alert.alert('Logged', `Added ${added} items to ${section.label}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meal Plans</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Goal badge */}
        <View style={styles.goalBadge}>
          <Text style={styles.goalText}>
            {goal === 'cut' ? 'Cutting' : goal === 'bulk' ? 'Bulking' : 'Maintenance'} Plan
          </Text>
        </View>
        {targets && (
          <Text style={styles.targetSubtext}>
            Scaled to your {targets.calories} cal daily target
          </Text>
        )}

        {/* Plan selector */}
        {basePlans.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.planPills}
          >
            {basePlans.map((p, i) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.planPill, i === selectedPlanIndex && styles.planPillActive]}
                onPress={() => setSelectedPlanIndex(i)}
              >
                <Text style={[styles.planPillText, i === selectedPlanIndex && styles.planPillTextActive]}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Plan summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: '#FF9500' }]}>{plan.totalCalories}</Text>
            <Text style={styles.summaryLabel}>cal</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: '#FF3B30' }]}>{plan.totalProtein}g</Text>
            <Text style={styles.summaryLabel}>protein</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: '#007AFF' }]}>{plan.totalCarbs}g</Text>
            <Text style={styles.summaryLabel}>carbs</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: '#FFD700' }]}>{plan.totalFat}g</Text>
            <Text style={styles.summaryLabel}>fat</Text>
          </View>
        </View>

        {/* Meal sections */}
        {plan.sections.map((section, sIdx) => (
          <View key={sIdx} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{section.label}</Text>
              <Text style={styles.sectionCal}>
                {section.foods.reduce((s, f) => s + f.calories, 0)} cal
              </Text>
            </View>

            {section.foods.map((food, fIdx) => (
              <View key={fIdx} style={[styles.foodRow, fIdx < section.foods.length - 1 && styles.foodRowBorder]}>
                <View style={styles.foodInfo}>
                  <Text style={styles.foodName}>{food.name}</Text>
                  <Text style={styles.foodPortion}>{food.portion}</Text>
                </View>
                <View style={styles.foodMacros}>
                  <Text style={styles.foodCalories}>{food.calories}</Text>
                  <Text style={styles.foodMacroDetail}>
                    P{food.protein_g} · C{food.carbs_g} · F{food.fat_g}
                  </Text>
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={styles.logSectionButton}
              onPress={() => handleLogSection(section)}
              activeOpacity={0.7}
            >
              <IconSymbol name="plus.circle.fill" size={16} color="#FF9500" />
              <Text style={styles.logSectionText}>Log This Meal</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Goal badge
  goalBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,149,0,0.12)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: Spacing.md,
  },
  goalText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF9500',
  },
  targetSubtext: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.md,
    marginTop: -4,
  },

  // Plan pills
  planPills: {
    gap: 8,
    paddingBottom: Spacing.md,
  },
  planPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  planPillActive: {
    backgroundColor: 'rgba(255,149,0,0.12)',
    borderColor: 'rgba(255,149,0,0.25)',
  },
  planPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  planPillTextActive: {
    color: '#FF9500',
  },

  // Summary
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 14,
    marginBottom: Spacing.md,
  },
  summaryItem: {
    alignItems: 'center',
    gap: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
  },

  // Section
  sectionCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionCal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF9500',
  },

  // Foods
  foodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  foodRowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  foodInfo: {
    flex: 1,
    gap: 2,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  foodPortion: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  foodMacros: {
    alignItems: 'flex-end',
    gap: 2,
  },
  foodCalories: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  foodMacroDetail: {
    fontSize: 10,
    color: Colors.textMuted,
  },

  // Log button
  logSectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  logSectionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF9500',
  },
});
