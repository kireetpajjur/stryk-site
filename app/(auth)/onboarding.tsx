import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Glass, RatingTiers } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useVideoUpload } from '@/hooks/use-video-upload';
import { useRound } from '@/hooks/use-rounds';
import { RoundType, FighterPosition } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { calculateTargets } from '@/lib/nutrition';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

import { WelcomeScreen } from '@/components/onboarding/welcome-screen';
import { AppDemoScreen } from '@/components/onboarding/app-demo-screen';
import { NameScreen } from '@/components/onboarding/name-screen';
import { ExperienceScreen, ExperienceLevel } from '@/components/onboarding/experience-screen';
import { TrainingStyleScreen, TrainingStyle } from '@/components/onboarding/training-style-screen';
import { StanceScreen, FighterStance } from '@/components/onboarding/stance-screen';
import { FrequencyScreen, TrainingFrequency } from '@/components/onboarding/frequency-screen';
import { GoalsScreen, TrainingGoal } from '@/components/onboarding/goals-screen';
import { BodyStatsScreen, BodyStats, Gender } from '@/components/onboarding/body-stats-screen';
import { NutritionGoalScreen, NutritionGoal, ActivityLevel } from '@/components/onboarding/nutrition-goal-screen';
import { RankPreviewScreen } from '@/components/onboarding/rank-preview-screen';
import { PlacementScreen } from '@/components/onboarding/placement-screen';
import { PaywallScreen } from '@/components/onboarding/paywall-screen';
import { PlanPreviewScreen } from '@/components/onboarding/plan-preview-screen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const NUM_PAGES = 14;

// Page indices
const PAGE = {
  WELCOME: 0,
  APP_DEMO: 1,
  NAME: 2,
  EXPERIENCE: 3,
  TRAINING_STYLE: 4,
  STANCE: 5,
  FREQUENCY: 6,
  GOALS: 7,
  BODY_STATS: 8,
  NUTRITION_GOAL: 9,
  PLAN_PREVIEW: 10,
  RANK_PREVIEW: 11,
  PLACEMENT: 12,
  PAYWALL: 13,
} as const;

function getStartingRating(level: ExperienceLevel | null): number {
  switch (level) {
    case 'beginner': return 100;
    case 'some_experience': return 200;
    case 'intermediate': return 400;
    case 'advanced': return 500;
    default: return 100;
  }
}

function getTierForRating(rating: number) {
  return RatingTiers.find((t) => rating >= t.min && rating <= t.max) || RatingTiers[0];
}

function isBodyStatsValid(stats: BodyStats): boolean {
  const weight = parseFloat(stats.weightLbs);
  const ft = parseInt(stats.heightFt);
  const age = parseInt(stats.age);
  return weight > 0 && ft > 0 && age > 0;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { pickAndUpload, uploading, progress } = useVideoUpload();

  const flatListRef = useRef<FlatList>(null);
  const [currentPage, setCurrentPage] = useState(0);

  // Name
  const [name, setName] = useState('');

  // Boxing questions
  const [experience, setExperience] = useState<ExperienceLevel | null>(null);
  const [trainingStyle, setTrainingStyle] = useState<TrainingStyle | null>(null);
  const [stance, setStance] = useState<FighterStance | null>(null);
  const [frequency, setFrequency] = useState<TrainingFrequency | null>(null);
  const [goal, setGoal] = useState<TrainingGoal | null>(null);

  // Nutrition questions
  const [bodyStats, setBodyStats] = useState<BodyStats>({
    weightLbs: '',
    heightFt: '',
    heightIn: '',
    age: '',
    gender: 'male',
  });
  const [nutritionGoal, setNutritionGoal] = useState<NutritionGoal>('maintain');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('active');

  // Placement round tracking
  const [placementRoundId, setPlacementRoundId] = useState<string | null>(null);
  const { round: placementRound } = useRound(placementRoundId);

  // Rank modal
  const [showRankModal, setShowRankModal] = useState(false);
  const [placedRating, setPlacedRating] = useState(0);
  const [didUpload, setDidUpload] = useState(false);

  const goToPage = useCallback((page: number) => {
    flatListRef.current?.scrollToIndex({ index: page, animated: true });
    setCurrentPage(page);
  }, []);

  const goNext = useCallback(() => {
    if (currentPage < NUM_PAGES - 1) goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const goBack = useCallback(() => {
    if (currentPage > 0) goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const canAdvance = (): boolean => {
    switch (currentPage) {
      case PAGE.WELCOME: return true;
      case PAGE.APP_DEMO: return true;
      case PAGE.NAME: return name.trim().length > 0;
      case PAGE.EXPERIENCE: return experience !== null;
      case PAGE.TRAINING_STYLE: return trainingStyle !== null;
      case PAGE.STANCE: return stance !== null;
      case PAGE.FREQUENCY: return frequency !== null;
      case PAGE.GOALS: return goal !== null;
      case PAGE.BODY_STATS: return isBodyStatsValid(bodyStats);
      case PAGE.NUTRITION_GOAL: return true;
      case PAGE.PLAN_PREVIEW: return true;
      case PAGE.RANK_PREVIEW: return true;
      case PAGE.PLACEMENT: return false;
      case PAGE.PAYWALL: return false;
      default: return false;
    }
  };

  /** Save nutrition profile to DB */
  const saveNutritionProfile = useCallback(async () => {
    if (!session?.user.id || !isBodyStatsValid(bodyStats)) return;

    const weightKg = parseFloat(bodyStats.weightLbs) / 2.205;
    const ft = parseInt(bodyStats.heightFt) || 0;
    const inches = parseInt(bodyStats.heightIn) || 0;
    const heightCm = Math.round((ft * 12 + inches) * 2.54 * 10) / 10;
    const age = parseInt(bodyStats.age);

    const targets = calculateTargets({
      weight_kg: Math.round(weightKg * 10) / 10,
      height_cm: heightCm,
      age,
      gender: bodyStats.gender,
      goal: nutritionGoal,
      activity_level: activityLevel,
    });

    const fields = {
      user_id: session.user.id,
      weight_kg: Math.round(weightKg * 10) / 10,
      height_cm: heightCm,
      age,
      gender: bodyStats.gender,
      goal: nutritionGoal,
      activity_level: activityLevel,
      daily_calorie_target: targets.calories,
      daily_protein_target: targets.protein_g,
      daily_carb_target: targets.carbs_g,
      daily_fat_target: targets.fat_g,
    };

    // Check if profile exists
    const { data: existing } = await supabase
      .from('nutrition_profiles')
      .select('id')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('nutrition_profiles')
        .update(fields)
        .eq('user_id', session.user.id);
    } else {
      await supabase
        .from('nutrition_profiles')
        .insert(fields);
    }
  }, [session?.user.id, bodyStats, nutritionGoal, activityLevel]);

  /** Save all onboarding data and complete */
  const completeOnboarding = useCallback(
    async (rating: number, videoUploaded: boolean, showModal = true) => {
      if (!session?.user.id) return;

      try {
        // Save fighter profile
        const updateData: Record<string, any> = {
          onboarding_completed: true,
          display_name: name.trim(),
          onboarding_experience: experience,
          onboarding_training_style: trainingStyle,
          onboarding_goal: goal,
          onboarding_stance: stance,
          onboarding_frequency: frequency,
        };
        if (!videoUploaded) {
          updateData.career_rating = rating;
        }

        const { error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('user_id', session.user.id);

        if (error) console.error('Failed to save onboarding:', error);

        // Save nutrition profile
        await saveNutritionProfile();

        if (showModal) {
          setPlacedRating(rating);
          setDidUpload(videoUploaded);
          setShowRankModal(true);
        }
      } catch (err) {
        console.error('Onboarding completion error:', err);
        if (showModal) {
          setPlacedRating(rating);
          setDidUpload(videoUploaded);
          setShowRankModal(true);
        }
      }
    },
    [session?.user.id, name, experience, trainingStyle, goal, stance, frequency, saveNutritionProfile],
  );

  const handleUploadVideo = useCallback(async (
    type: RoundType,
    fighterPosition?: FighterPosition,
    fighterDescription?: string,
  ) => {
    try {
      // Fire-and-forget: returns roundId immediately after upload, skip notification tracking
      const roundId = await pickAndUpload(type, fighterPosition, fighterDescription, true, true);
      if (roundId) {
        setPlacementRoundId(roundId);
      }
    } catch (err: any) {
      if (err.message === 'cancelled') return;
      Alert.alert('Upload Failed', err.message || 'Something went wrong. You can upload later.');
    }
  }, [pickAndUpload]);

  const handleSkip = useCallback(async () => {
    await completeOnboarding(getStartingRating(experience), false);
  }, [experience, completeOnboarding]);

  /** Called when the user finishes viewing the analysis slideshow during onboarding */
  const handleResultsViewed = useCallback(async () => {
    // Save onboarding profile + nutrition, but skip the rank modal
    const rating = placementRound?.rating ?? getStartingRating(experience);
    await completeOnboarding(rating, true, false);
    goToPage(PAGE.PAYWALL);
  }, [placementRound, experience, completeOnboarding, goToPage]);

  /** Reset placement round so user can try again */
  const handleResetRound = useCallback(() => {
    setPlacementRoundId(null);
  }, []);

  const dismissModal = useCallback(() => {
    setShowRankModal(false);
    goToPage(PAGE.PAYWALL);
  }, [goToPage]);

  const renderPage = useCallback(
    ({ item }: { item: number }) => (
      <View style={styles.page}>
        {item === PAGE.WELCOME && <WelcomeScreen active={currentPage === PAGE.WELCOME} />}
        {item === PAGE.APP_DEMO && <AppDemoScreen active={currentPage === PAGE.APP_DEMO} />}
        {item === PAGE.NAME && <NameScreen name={name} onNameChange={setName} />}
        {item === PAGE.EXPERIENCE && <ExperienceScreen selected={experience} onSelect={setExperience} />}
        {item === PAGE.TRAINING_STYLE && <TrainingStyleScreen selected={trainingStyle} onSelect={setTrainingStyle} />}
        {item === PAGE.STANCE && <StanceScreen selected={stance} onSelect={setStance} />}
        {item === PAGE.FREQUENCY && <FrequencyScreen selected={frequency} onSelect={setFrequency} />}
        {item === PAGE.GOALS && <GoalsScreen selected={goal} onSelect={setGoal} />}
        {item === PAGE.BODY_STATS && <BodyStatsScreen stats={bodyStats} onUpdate={setBodyStats} />}
        {item === PAGE.NUTRITION_GOAL && (
          <NutritionGoalScreen
            goal={nutritionGoal}
            activityLevel={activityLevel}
            bodyStats={bodyStats}
            onGoalChange={setNutritionGoal}
            onActivityChange={setActivityLevel}
          />
        )}
        {item === PAGE.PLAN_PREVIEW && (
          <PlanPreviewScreen
            frequency={frequency || '3_4'}
            goal={goal || 'overall'}
          />
        )}
        {item === PAGE.RANK_PREVIEW && <RankPreviewScreen active={currentPage === PAGE.RANK_PREVIEW} />}
        {item === PAGE.PLACEMENT && (
          <PlacementScreen
            experienceLevel={experience}
            onUploadVideo={handleUploadVideo}
            onSkip={handleSkip}
            uploading={uploading}
            uploadProgress={progress}
            onResultsViewed={handleResultsViewed}
            roundId={placementRoundId}
            round={placementRound}
            onResetRound={handleResetRound}
          />
        )}
        {item === PAGE.PAYWALL && (
          <PaywallScreen
            userId={session?.user.id}
            onSubscribed={() => router.replace('/(tabs)')}
          />
        )}
      </View>
    ),
    [currentPage, name, experience, trainingStyle, stance, frequency, goal, bodyStats, nutritionGoal, activityLevel, handleUploadVideo, handleSkip, uploading, progress, placementRoundId, placementRound, handleResultsViewed, handleResetRound],
  );

  const placedTier = getTierForRating(placedRating);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Progress bar (hidden on paywall and during placement analysis) */}
      {currentPage !== PAGE.PAYWALL && !placementRoundId && (
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${((currentPage + 1) / NUM_PAGES) * 100}%` },
              ]}
            />
          </View>
          <Text style={styles.pageIndicator}>
            {currentPage + 1} / {NUM_PAGES}
          </Text>
        </View>
      )}

      {/* Pages */}
      <FlatList
        ref={flatListRef}
        data={Array.from({ length: NUM_PAGES }, (_, i) => i)}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => String(item)}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      {/* Navigation (hidden on placement and paywall pages) */}
      {currentPage < PAGE.PLACEMENT && (
        <View style={styles.navigation}>
          {currentPage > 0 ? (
            <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.backButton} />
          )}

          <View style={styles.dots}>
            {Array.from({ length: NUM_PAGES }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === currentPage && styles.dotActive,
                  i < currentPage && styles.dotCompleted,
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            style={[styles.nextButton, !canAdvance() && styles.nextButtonDisabled]}
            onPress={goNext}
            disabled={!canAdvance()}
            activeOpacity={0.7}
          >
            <Text style={[styles.nextButtonText, !canAdvance() && styles.nextButtonTextDisabled]}>
              {currentPage === PAGE.WELCOME ? "Let's Go" : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Back on placement page (hidden during analysis/results and on paywall) */}
      {currentPage === PAGE.PLACEMENT && !placementRoundId && (
        <View style={styles.placementNav}>
          <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Rank Placement Modal */}
      <Modal visible={showRankModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={[styles.modalGlowRing, { borderColor: placedTier.color + '40' }]}>
              <View style={[styles.modalBadgeContainer, { backgroundColor: placedTier.color + '10' }]}>
                <RankBadgeIcon tier={placedTier.label} color={placedTier.color} size={1.8} unlocked />
              </View>
            </View>

            <Text style={styles.modalWelcome} numberOfLines={1} adjustsFontSizeToFit>WELCOME, FIGHTER</Text>
            <Text style={styles.modalSubtitle}>
              {didUpload
                ? 'Your video is being analyzed. Starting rank:'
                : 'Based on your experience:'}
            </Text>

            <View style={[styles.modalTierBadge, { backgroundColor: placedTier.color + '18' }]}>
              <Text style={[styles.modalTierText, { color: placedTier.color }]}>
                {placedTier.label}
              </Text>
            </View>

            <Text style={styles.modalRatingText}>
              Fighter Score:{' '}
              <Text style={[styles.modalRatingValue, { color: placedTier.color }]}>
                {placedRating}
              </Text>
            </Text>

            {didUpload && (
              <Text style={styles.modalAnalysisNote}>
                Your rating will update once video analysis is complete
              </Text>
            )}

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: placedTier.color }]}
              onPress={dismissModal}
              activeOpacity={0.8}
            >
              <Text style={styles.modalButtonText}>Start Training</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  pageIndicator: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    minWidth: 40,
    textAlign: 'right',
  },
  page: {
    width: SCREEN_WIDTH,
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  placementNav: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  backButton: {
    minWidth: 64,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dots: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceLight,
  },
  dotActive: {
    backgroundColor: Colors.accent,
    width: 20,
  },
  dotCompleted: {
    backgroundColor: Colors.accent + '50',
  },
  nextButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: BorderRadius.md,
    minWidth: 64,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  nextButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  nextButtonTextDisabled: {
    color: Colors.textMuted,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  modalGlowRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  modalBadgeContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalWelcome: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.accent,
    letterSpacing: 5,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  modalTierBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.md,
  },
  modalTierText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  modalRatingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  modalRatingValue: {
    fontWeight: '900',
    fontSize: 16,
  },
  modalAnalysisNote: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  modalButton: {
    width: '100%',
    height: 48,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
});
