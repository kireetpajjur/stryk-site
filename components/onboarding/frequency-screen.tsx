import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';

export type TrainingFrequency = '1_2' | '3_4' | '5_6' | 'daily';

interface FrequencyScreenProps {
  selected: TrainingFrequency | null;
  onSelect: (freq: TrainingFrequency) => void;
}

const FREQUENCY_OPTIONS: {
  value: TrainingFrequency;
  label: string;
  description: string;
}[] = [
  {
    value: '1_2',
    label: '1 - 2 times a week',
    description: 'Casual training, fitting it in when I can',
  },
  {
    value: '3_4',
    label: '3 - 4 times a week',
    description: 'Consistent schedule, making real progress',
  },
  {
    value: '5_6',
    label: '5 - 6 times a week',
    description: 'Serious commitment, training is a priority',
  },
  {
    value: 'daily',
    label: 'Every day',
    description: 'Full dedication, boxing is my lifestyle',
  },
];

export function FrequencyScreen({ selected, onSelect }: FrequencyScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>How often do you train?</Text>
        <Text style={styles.subtitle}>
          This helps us set the right pace for your development
        </Text>
      </View>

      <View style={styles.options}>
        {FREQUENCY_OPTIONS.map((option) => {
          const isSelected = selected === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.option,
                isSelected && styles.optionSelected,
              ]}
              onPress={() => onSelect(option.value)}
              activeOpacity={0.7}
            >
              <View style={styles.optionContent}>
                <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                  {option.label}
                </Text>
                <Text style={styles.optionDesc}>{option.description}</Text>
              </View>
              <View style={[styles.radio, isSelected && styles.radioSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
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
    gap: Spacing.md,
  },
  optionSelected: {
    borderColor: Colors.accent + '80',
    backgroundColor: Colors.accent + '08',
  },
  optionContent: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  optionLabelSelected: {
    color: Colors.accent,
  },
  optionDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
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
  radioSelected: {
    borderColor: Colors.accent,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.accent,
  },
});
