import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useNutritionProfile } from '@/hooks/use-nutrition-profile';
import { supabase } from '@/lib/supabase';

const SUPPORT_EMAIL = 'krpajjur@gmail.com';

function cmToFtIn(cm: number | null): { ft: string; inches: string } {
  if (!cm || cm <= 0) return { ft: '', inches: '' };
  const totalInches = cm / 2.54;
  const ft = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { ft: ft.toString(), inches: inches.toString() };
}

function ftInToCm(ft: number, inches: number): number {
  return Math.round((ft * 12 + inches) * 2.54 * 10) / 10;
}

export default function ProfileSettingsScreen() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { profile: nutritionProfile, saveProfile: saveNutritionProfile } = useNutritionProfile();

  const [displayName, setDisplayName] = useState('');
  const [weight, setWeight] = useState('');
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load existing data
  useEffect(() => {
    if (!session?.user.id) return;

    const load = async () => {
      // Fetch display name from profiles table
      const { data: profileData } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('user_id', session.user.id)
        .single();

      if (profileData?.display_name) {
        setDisplayName(profileData.display_name);
      } else {
        setDisplayName(session.user.email?.split('@')[0] || '');
      }

      // Populate from nutrition profile if available
      if (nutritionProfile) {
        if (nutritionProfile.weight_kg) {
          setWeight(Math.round(nutritionProfile.weight_kg * 2.205).toString());
        }
        const { ft, inches } = cmToFtIn(nutritionProfile.height_cm);
        setHeightFt(ft);
        setHeightIn(inches);
        if (nutritionProfile.age) setAge(nutritionProfile.age.toString());
        if (nutritionProfile.gender) setGender(nutritionProfile.gender);
      }

      setLoaded(true);
    };

    load();
  }, [session?.user.id, nutritionProfile]);

  const handleSave = async () => {
    if (!session?.user.id) return;
    setSaving(true);

    try {
      // Update display name in profiles table
      const trimmedName = displayName.trim();
      if (trimmedName) {
        await supabase
          .from('profiles')
          .update({ display_name: trimmedName })
          .eq('user_id', session.user.id);
      }

      // Update body stats in nutrition_profiles (if any body stat is provided)
      const weightKg = parseFloat(weight) > 0 ? parseFloat(weight) / 2.205 : null;
      const ft = parseInt(heightFt) || 0;
      const inches = parseInt(heightIn) || 0;
      const heightCm = ft > 0 ? ftInToCm(ft, inches) : null;
      const ageVal = parseInt(age) || null;

      if (weightKg || heightCm || ageVal) {
        await saveNutritionProfile({
          weight_kg: weightKg ? Math.round(weightKg * 10) / 10 : nutritionProfile?.weight_kg || 70,
          height_cm: heightCm || nutritionProfile?.height_cm || 170,
          age: ageVal || nutritionProfile?.age || 25,
          gender,
          goal: nutritionProfile?.goal || 'maintain',
          activity_level: nutritionProfile?.activity_level || 'active',
        });
      }

      router.back();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error: any) {
            Alert.alert('Error', error.message);
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all associated data including training history, videos, nutrition data, and ratings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            // Second confirmation for safety
            Alert.alert(
              'Are you sure?',
              'All your data will be permanently deleted. This cannot be reversed.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: performAccountDeletion,
                },
              ],
            );
          },
        },
      ],
    );
  };

  const performAccountDeletion = async () => {
    if (!session?.user.id) return;
    setDeleting(true);

    try {
      const userId = session.user.id;

      // Delete user videos from storage
      const { data: videoFiles } = await supabase.storage
        .from('videos')
        .list(userId);

      if (videoFiles && videoFiles.length > 0) {
        const filePaths = videoFiles.map((f) => `${userId}/${f.name}`);
        await supabase.storage.from('videos').remove(filePaths);
      }

      // Delete user data from tables (order matters for foreign keys)
      await supabase.from('meal_logs').delete().eq('user_id', userId);
      await supabase.from('nutrition_profiles').delete().eq('user_id', userId);
      await supabase.from('rounds').delete().eq('user_id', userId);
      await supabase.from('training_sessions').delete().eq('user_id', userId);
      await supabase.from('profiles').delete().eq('user_id', userId);

      // Sign out (this also clears the local session)
      await signOut();
    } catch (error: any) {
      setDeleting(false);
      Alert.alert('Error', error.message || 'Failed to delete account. Please try again.');
    }
  };

  if (!loaded) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Deleting overlay */}
      {deleting && (
        <View style={styles.deletingOverlay}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.deletingText}>Deleting account...</Text>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Display Name */}
          <Text style={styles.sectionLabel}>DISPLAY NAME</Text>
          <TextInput
            style={styles.nameInput}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="words"
            maxLength={30}
          />

          {/* Body Stats */}
          <Text style={styles.sectionLabel}>BODY STATS</Text>
          <View style={styles.bodyStatsCard}>
            {/* Weight */}
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Weight</Text>
              <View style={styles.statRowInput}>
                <TextInput
                  style={styles.inlineInput}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                  placeholder="165"
                  placeholderTextColor={Colors.textMuted}
                />
                <Text style={styles.unitLabel}>lbs</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Height */}
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Height</Text>
              <View style={styles.heightInputGroup}>
                <TextInput
                  style={[styles.inlineInput, styles.heightInput]}
                  value={heightFt}
                  onChangeText={(t) => setHeightFt(t.replace(/[^0-9]/g, ''))}
                  keyboardType="numeric"
                  placeholder="5"
                  placeholderTextColor={Colors.textMuted}
                  maxLength={1}
                />
                <Text style={styles.unitLabel}>ft</Text>
                <TextInput
                  style={[styles.inlineInput, styles.heightInput]}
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
                <Text style={styles.unitLabel}>in</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Age */}
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Age</Text>
              <View style={styles.statRowInput}>
                <TextInput
                  style={styles.inlineInput}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                  placeholder="28"
                  placeholderTextColor={Colors.textMuted}
                  maxLength={2}
                />
                <Text style={styles.unitLabel}>yrs</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Gender */}
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Gender</Text>
              <View style={styles.genderRow}>
                {(['male', 'female', 'other'] as const).map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.genderChip, gender === g && styles.genderChipActive]}
                    onPress={() => setGender(g)}
                  >
                    <Text style={[styles.genderChipText, gender === g && styles.genderChipTextActive]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Account info */}
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <View style={styles.bodyStatsCard}>
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Email</Text>
              <Text style={styles.statRowValue} numberOfLines={1}>
                {session?.user?.email || ''}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Joined</Text>
              <Text style={styles.statRowValue}>
                {session?.user?.created_at
                  ? new Date(session.user.created_at).toLocaleDateString([], {
                      month: 'long',
                      year: 'numeric',
                    })
                  : ''}
              </Text>
            </View>
            <View style={styles.divider} />
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => Linking.openURL('itms-apps://apps.apple.com/account/subscriptions')}
              activeOpacity={0.7}
            >
              <View style={styles.linkRowLeft}>
                <IconSymbol name="creditcard.fill" size={16} color={Colors.textSecondary} />
                <Text style={styles.linkRowLabel}>Manage Subscription</Text>
              </View>
              <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Save */}
          <Button
            title="Save Changes"
            onPress={handleSave}
            disabled={saving || !displayName.trim()}
            loading={saving}
            style={{ marginTop: Spacing.lg }}
          />

          {/* Support & Legal */}
          <Text style={styles.sectionLabel}>SUPPORT & LEGAL</Text>
          <View style={styles.bodyStatsCard}>
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
              activeOpacity={0.7}
            >
              <View style={styles.linkRowLeft}>
                <IconSymbol name="envelope.fill" size={16} color={Colors.textSecondary} />
                <Text style={styles.linkRowLabel}>Contact Support</Text>
              </View>
              <Text style={styles.linkRowValue}>{SUPPORT_EMAIL}</Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push('/profile/privacy-policy' as any)}
              activeOpacity={0.7}
            >
              <View style={styles.linkRowLeft}>
                <IconSymbol name="lock.shield.fill" size={16} color={Colors.textSecondary} />
                <Text style={styles.linkRowLabel}>Privacy Policy</Text>
              </View>
              <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Sign Out */}
          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut} activeOpacity={0.7}>
            <IconSymbol name="rectangle.portrait.and.arrow.right" size={16} color={Colors.accent} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>

          {/* Delete Account */}
          <TouchableOpacity
            style={styles.deleteAccountButton}
            onPress={handleDeleteAccount}
            disabled={deleting}
            activeOpacity={0.7}
          >
            <IconSymbol name="trash.fill" size={16} color={Colors.textMuted} />
            <Text style={styles.deleteAccountText}>Delete Account</Text>
          </TouchableOpacity>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  nameInput: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  bodyStatsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    overflow: 'hidden',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  statRowLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  statRowInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statRowValue: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textMuted,
    maxWidth: 200,
    textAlign: 'right',
  },
  inlineInput: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    minWidth: 60,
  },
  heightInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heightInput: {
    minWidth: 48,
    paddingHorizontal: 10,
  },
  unitLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 6,
  },
  genderChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  genderChipActive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  genderChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  genderChipTextActive: {
    color: Colors.text,
  },
  divider: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: 16,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  linkRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  linkRowLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  linkRowValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.12)',
    paddingVertical: 14,
    marginTop: Spacing.lg,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.accent,
  },
  deleteAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: Spacing.md,
  },
  deleteAccountText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  deletingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,15,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: 16,
  },
  deletingText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
});
