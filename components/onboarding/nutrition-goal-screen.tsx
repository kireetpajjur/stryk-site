import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';
import { calculateTargets, NutritionGoal, ActivityLevel } from '@/lib/nutrition';
import { BodyStats } from './body-stats-screen';

export { NutritionGoal, ActivityLevel };

interface NutritionGoalScreenProps {
  goal: NutritionGoal;
  activityLevel: ActivityLevel;
  bodyStats: BodyStats;
  onGoalChange: (goal: NutritionGoal) => void;
  onActivityChange: (level: ActivityLevel) => void;
}

const GOALS: { value: NutritionGoal; label: string; description: string }[] = [
  { value: 'cut', label: 'Cut Weight', description: 'Lose fat while preserving muscle' },
  { value: 'maintain', label: 'Maintain', description: 'Stay at your current weight' },
  { value: 'bulk', label: 'Build Muscle', description: 'Gain lean mass and strength' },
];

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; description: string }[] = [
  { value: 'sedentary', label: 'Sedentary', description: 'Office job, little exercise' },
  { value: 'light', label: 'Light', description: 'Training 1-3 days/week' },
  { value: 'moderate', label: 'Moderate', description: 'Training 3-5 days/week' },
  { value: 'active', label: 'Active', description: 'Training 6-7 days/week' },
  { value: 'very_active', label: 'Very Active', description: '2x/day or physical job' },
];

const NUTRITION_COLOR = GroupColors.nutrition;

export function NutritionGoalScreen({
  goal,
  activityLevel,
  bodyStats,
  onGoalChange,
  onActivityChange,
}: NutritionGoalScreenProps) {
  // Calculate live preview of targets
  const preview = useMemo(() => {
    const weightKg = parseFloat(bodyStats.weightLbs) > 0 ? parseFloat(bodyStats.weightLbs) / 2.205 : 0;
    const ft = parseInt(bodyStats.heightFt) || 0;
    const inches = parseInt(bodyStats.heightIn) || 0;
    const heightCm = ft > 0 ? Math.round((ft * 12 + inches) * 2.54 * 10) / 10 : 0;
    const age = parseInt(bodyStats.age) || 0;

    if (weightKg <= 0 || heightCm <= 0 || age <= 0) return null;

    return calculateTargets({
      weight_kg: weightKg,
      height_cm: heightCm,
      age,
      gender: bodyStats.gender,
      goal,
      activity_level: activityLevel,
    });
  }, [bodyStats, goal, activityLevel]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>Nutrition goal</Text>
        <Text style={styles.subtitle}>
          Set your goal and activity level — we'll calculate your daily calories and macros
        </Text>
      </View>

      {/* Goal selection */}
      <Text style={styles.sectionLabel}>GOAL</Text>
      <View style={styles.goalRow}>
        {GOALS.map((g) => {
          const isSelected = goal === g.value;
          return (
            <TouchableOpacity
              key={g.value}
              style={[styles.goalOption, isSelected && styles.goalOptionSelected]}
              onPress={() => onGoalChange(g.value)}
              activeOpacity={0.7}
            >
              <Text style={[styles.goalLabel, isSelected && styles.goalLabelSelected]}>
                {g.label}
              </Text>
              <Text style={styles.goalDesc}>{g.description}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Activity level */}
      <Text style={styles.sectionLabel}>ACTIVITY LEVEL</Text>
      <View style={styles.activityList}>
        {ACTIVITY_LEVELS.map((a) => {
          const isSelected = activityLevel === a.value;
          return (
            <TouchableOpacity
              key={a.value}
              style={[styles.activityOption, isSelected && styles.activityOptionSelected]}
              onPress={() => onActivityChange(a.value)}
              activeOpacity={0.7}
            >
              <View style={[styles.radio, isSelected && styles.radioSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
              <View style={styles.activityContent}>
                <Text style={[styles.activityLabel, isSelected && styles.activityLabelSelected]}>
                  {a.label}
                </Text>
                <Text style={styles.activityDesc}>{a.description}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Live targets preview */}
      {preview && (
        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>YOUR DAILY TARGETS</Text>
          <View style={styles.previewRow}>
            <View style={styles.previewStat}>
              <Text style={[styles.previewValue, { color: NUTRITION_COLOR }]}>
                {preview.calories}
              </Text>
              <Text style={styles.previewLabel}>cal</Text>
            </View>
            <View style={styles.previewStat}>
              <Text style={[styles.previewValue, { color: '#FF3B30' }]}>
                {preview.protein_g}g
              </Text>
              <Text style={styles.previewLabel}>protein</Text>
            </View>
            <View style={styles.previewStat}>
              <Text style={[styles.previewValue, { color: '#007AFF' }]}>
                {preview.carbs_g}g
              </Text>
              <Text style={styles.previewLabel}>carbs</Text>
            </View>
            <View style={styles.previewStat}>
              <Text style={[styles.previewValue, { color: '#FFD700' }]}>
                {preview.fat_g}g
              </Text>
              <Text style={styles.previewLabel}>fat</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  // Goals
  goalRow: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  goalOption: {
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Glass.border,
    padding: Spacing.md,
  },
  goalOptionSelected: {
    borderColor: NUTRITION_COLOR + '80',
    backgroundColor: NUTRITION_COLOR + '08',
  },
  goalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  goalLabelSelected: {
    color: NUTRITION_COLOR,
  },
  goalDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  // Activity
  activityList: {
    gap: 6,
  },
  activityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  activityOptionSelected: {
    borderColor: NUTRITION_COLOR + '40',
    backgroundColor: NUTRITION_COLOR + '06',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: NUTRITION_COLOR,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: NUTRITION_COLOR,
  },
  activityContent: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  activityLabelSelected: {
    color: Colors.text,
  },
  activityDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  // Preview
  previewCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: NUTRITION_COLOR + '20',
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  previewTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  previewStat: {
    alignItems: 'center',
    gap: 4,
  },
  previewValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
  },
});
