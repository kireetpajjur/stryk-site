import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';

export type Gender = 'male' | 'female' | 'other';

export interface BodyStats {
  weightLbs: string;
  heightFt: string;
  heightIn: string;
  age: string;
  gender: Gender;
}

interface BodyStatsScreenProps {
  stats: BodyStats;
  onUpdate: (stats: BodyStats) => void;
}

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export function BodyStatsScreen({ stats, onUpdate }: BodyStatsScreenProps) {
  const update = (field: keyof BodyStats, value: string | Gender) => {
    onUpdate({ ...stats, [field]: value });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={120}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Your body stats</Text>
          <Text style={styles.subtitle}>
            We use this to calculate your nutrition targets — calories, protein, carbs, and fats tailored to your body
          </Text>
        </View>

        {/* Weight & Age row */}
        <View style={styles.row}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Weight</Text>
            <View style={styles.inputWithUnit}>
              <TextInput
                style={styles.input}
                value={stats.weightLbs}
                onChangeText={(t) => update('weightLbs', t.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
                placeholder="165"
                placeholderTextColor={Colors.textMuted}
                maxLength={3}
              />
              <Text style={styles.unit}>lbs</Text>
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Age</Text>
            <View style={styles.inputWithUnit}>
              <TextInput
                style={styles.input}
                value={stats.age}
                onChangeText={(t) => update('age', t.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
                placeholder="28"
                placeholderTextColor={Colors.textMuted}
                maxLength={2}
              />
              <Text style={styles.unit}>yrs</Text>
            </View>
          </View>
        </View>

        {/* Height row */}
        <Text style={styles.inputLabel}>Height</Text>
        <View style={styles.row}>
          <View style={styles.inputGroup}>
            <View style={styles.inputWithUnit}>
              <TextInput
                style={styles.input}
                value={stats.heightFt}
                onChangeText={(t) => update('heightFt', t.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
                placeholder="5"
                placeholderTextColor={Colors.textMuted}
                maxLength={1}
              />
              <Text style={styles.unit}>ft</Text>
            </View>
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputWithUnit}>
              <TextInput
                style={styles.input}
                value={stats.heightIn}
                onChangeText={(t) => {
                  const clean = t.replace(/[^0-9]/g, '');
                  if (parseInt(clean) <= 11 || clean === '') update('heightIn', clean);
                }}
                keyboardType="numeric"
                placeholder="10"
                placeholderTextColor={Colors.textMuted}
                maxLength={2}
              />
              <Text style={styles.unit}>in</Text>
            </View>
          </View>
        </View>

        {/* Gender */}
        <Text style={[styles.inputLabel, { marginTop: Spacing.lg }]}>Gender</Text>
        <View style={styles.genderRow}>
          {GENDERS.map(({ value, label }) => {
            const isSelected = stats.gender === value;
            return (
              <TouchableOpacity
                key={value}
                style={[styles.genderOption, isSelected && styles.genderOptionSelected]}
                onPress={() => update('gender', value)}
                activeOpacity={0.7}
              >
                <Text style={[styles.genderText, isSelected && styles.genderTextSelected]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 40,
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
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  inputWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingHorizontal: Spacing.md,
  },
  input: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    paddingVertical: 14,
  },
  unit: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
    marginLeft: 4,
  },
  genderRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 4,
  },
  genderOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  genderOptionSelected: {
    backgroundColor: Colors.accent + '15',
  },
  genderText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  genderTextSelected: {
    color: Colors.accent,
    fontWeight: '700',
  },
});
