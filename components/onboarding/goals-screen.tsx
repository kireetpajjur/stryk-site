import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';

export type TrainingGoal = 'offense' | 'defense' | 'conditioning' | 'overall';

interface GoalsScreenProps {
  selected: TrainingGoal | null;
  onSelect: (goal: TrainingGoal) => void;
}

const GOAL_OPTIONS: {
  value: TrainingGoal;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    value: 'offense',
    label: 'Power & Combinations',
    description: 'I want to throw sharper combos, improve accuracy, and increase punch variety',
    color: GroupColors.offense,
  },
  {
    value: 'defense',
    label: 'Defense & Head Movement',
    description: 'I want better slips, rolls, footwork, and defensive awareness',
    color: GroupColors.defense,
  },
  {
    value: 'conditioning',
    label: 'Cardio & Endurance',
    description: 'I want to last longer in rounds, improve work rate, and reduce fatigue',
    color: GroupColors.conditioning,
  },
  {
    value: 'overall',
    label: 'All-Around Improvement',
    description: "I want to develop every aspect of my game equally",
    color: Colors.accent,
  },
];

export function GoalsScreen({ selected, onSelect }: GoalsScreenProps) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>What's your main goal?</Text>
        <Text style={styles.subtitle}>
          We'll prioritize training recommendations based on what you want to improve
        </Text>
      </View>

      <View style={styles.options}>
        {GOAL_OPTIONS.map((option) => {
          const isSelected = selected === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.option,
                isSelected && {
                  borderColor: option.color + '80',
                  backgroundColor: option.color + '08',
                },
              ]}
              onPress={() => onSelect(option.value)}
              activeOpacity={0.7}
            >
              <View style={styles.optionContent}>
                <View style={styles.optionHeader}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: isSelected ? option.color : Colors.textMuted },
                    ]}
                  />
                  <Text
                    style={[
                      styles.optionLabel,
                      isSelected && { color: option.color },
                    ]}
                  >
                    {option.label}
                  </Text>
                </View>
                <Text style={styles.optionDesc}>{option.description}</Text>
              </View>
              <View
                style={[
                  styles.radio,
                  isSelected && { borderColor: option.color },
                ]}
              >
                {isSelected && (
                  <View style={[styles.radioInner, { backgroundColor: option.color }]} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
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
    marginBottom: Spacing.xl,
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
  options: {
    gap: Spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Glass.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  optionDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    paddingLeft: 18,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
