import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { FlameIcon } from '@/components/ui/flame-icon';

export type TrainingStyle = 'heavy_bag' | 'gym_full' | 'sparring' | 'mixed';

interface TrainingStyleScreenProps {
  selected: TrainingStyle | null;
  onSelect: (style: TrainingStyle) => void;
}

const TRAINING_OPTIONS: {
  value: TrainingStyle;
  label: string;
  description: string;
  icon: string | null;
}[] = [
  {
    value: 'heavy_bag',
    label: 'Heavy Bag at Home',
    description: 'I mainly train on the heavy bag at home or in a gym',
    icon: '🥊',
  },
  {
    value: 'gym_full',
    label: 'Gym with Pads & Bags',
    description: 'I train at a gym with access to heavy bags, pads, and partners',
    icon: '🏋️',
  },
  {
    value: 'sparring',
    label: 'Sparring Regularly',
    description: 'I spar with partners and want to sharpen my ring IQ',
    icon: '🤼',
  },
  {
    value: 'mixed',
    label: 'Mix of Everything',
    description: 'I train on the bag, do pad work, and spar when I can',
    icon: null,
  },
];

export function TrainingStyleScreen({ selected, onSelect }: TrainingStyleScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>What's your training setup?</Text>
        <Text style={styles.subtitle}>
          We'll tailor your experience based on how you train
        </Text>
      </View>

      <View style={styles.options}>
        {TRAINING_OPTIONS.map((option) => {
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
              <View style={styles.iconContainer}>
                {option.icon ? (
                  <Text style={styles.icon}>{option.icon}</Text>
                ) : (
                  <FlameIcon size={22} />
                )}
              </View>
              <View style={styles.optionContent}>
                <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                  {option.label}
                </Text>
                <Text style={styles.optionDesc}>
                  {option.description}
                </Text>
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
    gap: Spacing.sm,
  },
  optionSelected: {
    borderColor: Colors.accent + '80',
    backgroundColor: Colors.accent + '08',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Glass.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 22,
  },
  optionContent: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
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
