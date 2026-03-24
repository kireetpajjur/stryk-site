import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Button } from '@/components/ui/button';
import { useNutritionProfile } from '@/hooks/use-nutrition-profile';
import { calculateTargets, NutritionGoal, Gender, ActivityLevel } from '@/lib/nutrition';

const GOALS: { value: NutritionGoal; label: string }[] = [
  { value: 'cut', label: 'Cut' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'bulk', label: 'Bulk' },
];

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; desc: string }[] = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Office job, little exercise' },
  { value: 'light', label: 'Light', desc: '1-3 days/week' },
  { value: 'moderate', label: 'Moderate', desc: '3-5 days/week' },
  { value: 'active', label: 'Active', desc: '6-7 days/week (Recommended)' },
  { value: 'very_active', label: 'Very Active', desc: '2x/day or physical job' },
];

export default function NutritionSetupScreen() {
  const router = useRouter();
  const { profile, saveProfile } = useNutritionProfile();
  const [saving, setSaving] = useState(false);

  // Display weight in lbs, convert to kg for storage/calculations
  const [weight, setWeight] = useState(
    profile?.weight_kg ? Math.round(profile.weight_kg * 2.205).toString() : ''
  );
  const initFtIn = (() => {
    if (!profile?.height_cm || profile.height_cm <= 0) return { ft: '', inches: '' };
    const totalIn = profile.height_cm / 2.54;
    return { ft: Math.floor(totalIn / 12).toString(), inches: Math.round(totalIn % 12).toString() };
  })();
  const [heightFt, setHeightFt] = useState(initFtIn.ft);
  const [heightIn, setHeightIn] = useState(initFtIn.inches);
  const [age, setAge] = useState(profile?.age?.toString() || '');
  const [gender, setGender] = useState<Gender>(profile?.gender || 'male');
  const [goal, setGoal] = useState<NutritionGoal>(profile?.goal || 'maintain');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile?.activity_level || 'active');

  const weightKg = parseFloat(weight) > 0 ? parseFloat(weight) / 2.205 : 0;
  const ft = parseInt(heightFt) || 0;
  const inches = parseInt(heightIn) || 0;
  const heightCm = ft > 0 ? Math.round((ft * 12 + inches) * 2.54 * 10) / 10 : 0;
  const isValid = weightKg > 0 && heightCm > 0 && parseInt(age) > 0;

  const preview = useMemo(() => {
    if (!isValid) return null;
    return calculateTargets({
      weight_kg: weightKg,
      height_cm: heightCm,
      age: parseInt(age),
      gender,
      goal,
      activity_level: activityLevel,
    });
  }, [weight, heightFt, heightIn, age, gender, goal, activityLevel, isValid, weightKg, heightCm]);

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    const result = await saveProfile({
      weight_kg: Math.round(weightKg * 10) / 10,
      height_cm: heightCm,
      age: parseInt(age),
      gender,
      goal,
      activity_level: activityLevel,
    });
    setSaving(false);
    if (result?.error) {
      Alert.alert('Save Failed', result.error.message || 'Could not save your nutrition profile. Please try again.');
      return;
    }
    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nutrition Setup</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Body Stats */}
        <Text style={styles.sectionLabel}>BODY STATS</Text>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Weight (lbs)</Text>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              keyboardType="numeric"
              placeholder="165"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Height (ft)</Text>
            <TextInput
              style={styles.input}
              value={heightFt}
              onChangeText={(t) => setHeightFt(t.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="5"
              placeholderTextColor={Colors.textMuted}
              maxLength={1}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Height (in)</Text>
            <TextInput
              style={styles.input}
              value={heightIn}
              onChangeText={(t) => {
                const clean = t.replace(/[^0-9]/g, '');
                if (parseInt(clean) <= 11 || clean === '') setHeightIn(clean);
              }}
              keyboardType="numeric"
              placeholder="10"
              placeholderTextColor={Colors.textMuted}
              maxLength={2}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Age</Text>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              keyboardType="numeric"
              placeholder="28"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </View>

        {/* Gender */}
        <Text style={styles.sectionLabel}>GENDER</Text>
        <View style={styles.segmentRow}>
          {GENDERS.map(({ value, label }) => (
            <TouchableOpacity
              key={value}
              style={[styles.segment, gender === value && styles.segmentActive]}
              onPress={() => setGender(value)}
            >
              <Text style={[styles.segmentText, gender === value && styles.segmentTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Goal */}
        <Text style={styles.sectionLabel}>GOAL</Text>
        <View style={styles.segmentRow}>
          {GOALS.map(({ value, label }) => (
            <TouchableOpacity
              key={value}
              style={[styles.segment, goal === value && styles.segmentActiveGoal]}
              onPress={() => setGoal(value)}
            >
              <Text style={[styles.segmentText, goal === value && styles.segmentTextActiveGoal]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Activity Level */}
        <Text style={styles.sectionLabel}>ACTIVITY LEVEL</Text>
        <View style={styles.activityList}>
          {ACTIVITY_LEVELS.map(({ value, label, desc }) => (
            <TouchableOpacity
              key={value}
              style={[styles.activityItem, activityLevel === value && styles.activityItemActive]}
              onPress={() => setActivityLevel(value)}
            >
              <View style={styles.activityRadio}>
                {activityLevel === value && <View style={styles.activityRadioFill} />}
              </View>
              <View style={styles.activityInfo}>
                <Text style={[styles.activityLabel, activityLevel === value && styles.activityLabelActive]}>
                  {label}
                </Text>
                <Text style={styles.activityDesc}>{desc}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Preview */}
        {preview && (
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>DAILY TARGETS</Text>
            <View style={styles.previewRow}>
              <View style={styles.previewStat}>
                <Text style={[styles.previewValue, { color: '#FF9500' }]}>{preview.calories}</Text>
                <Text style={styles.previewLabel}>cal</Text>
              </View>
              <View style={styles.previewStat}>
                <Text style={[styles.previewValue, { color: '#FF3B30' }]}>{preview.protein_g}g</Text>
                <Text style={styles.previewLabel}>protein</Text>
              </View>
              <View style={styles.previewStat}>
                <Text style={[styles.previewValue, { color: '#007AFF' }]}>{preview.carbs_g}g</Text>
                <Text style={styles.previewLabel}>carbs</Text>
              </View>
              <View style={styles.previewStat}>
                <Text style={[styles.previewValue, { color: '#FFD700' }]}>{preview.fat_g}g</Text>
                <Text style={styles.previewLabel}>fat</Text>
              </View>
            </View>
          </View>
        )}

        {/* Save */}
        <Button
          title="Save Profile"
          onPress={handleSave}
          disabled={!isValid || saving}
          loading={saving}
          style={{ backgroundColor: '#FF9500', marginTop: Spacing.lg }}
        />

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
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },

  // Inputs
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  inputGroup: {
    flex: 1,
    gap: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  input: {
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },

  // Segmented controls
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  segmentActiveGoal: {
    backgroundColor: 'rgba(255,149,0,0.15)',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.text,
  },
  segmentTextActiveGoal: {
    color: '#FF9500',
  },

  // Activity level
  activityList: {
    gap: 6,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  activityItemActive: {
    borderColor: 'rgba(255,149,0,0.3)',
    backgroundColor: 'rgba(255,149,0,0.06)',
  },
  activityRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityRadioFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF9500',
  },
  activityInfo: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  activityLabelActive: {
    color: Colors.text,
  },
  activityDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Preview
  previewCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,149,0,0.15)',
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  previewTitle: {
    fontSize: 11,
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
    fontSize: 22,
    fontWeight: '800',
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
  },
});
