import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { FighterStance } from '@/lib/types';

export { FighterStance };

interface StanceScreenProps {
  selected: FighterStance | null;
  onSelect: (stance: FighterStance) => void;
}

const STANCE_OPTIONS: {
  value: FighterStance;
  label: string;
  description: string;
}[] = [
  {
    value: 'orthodox',
    label: 'Orthodox',
    description: 'Left hand leads, right hand power — most common stance',
  },
  {
    value: 'southpaw',
    label: 'Southpaw',
    description: 'Right hand leads, left hand power — the mirror stance',
  },
  {
    value: 'switch',
    label: 'Switch Hitter',
    description: 'I fight from both stances depending on the situation',
  },
  {
    value: 'not_sure',
    label: "Not Sure Yet",
    description: "I'm still figuring out my natural stance",
  },
];

export function StanceScreen({ selected, onSelect }: StanceScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>What's your stance?</Text>
        <Text style={styles.subtitle}>
          This helps our AI better analyze your technique and footwork
        </Text>
      </View>

      <View style={styles.options}>
        {STANCE_OPTIONS.map((option) => {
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
