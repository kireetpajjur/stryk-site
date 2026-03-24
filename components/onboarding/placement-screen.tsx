import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Glass, RatingTiers } from '@/constants/theme';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';
import { ExperienceLevel } from './experience-screen';
import { VideoPicker } from '@/components/analyze/video-picker';
import { FighterSelector } from '@/components/analyze/fighter-selector';
import { AIConsentModal, useAIConsent } from '@/components/analyze/ai-consent-modal';
import { AnalysisSlideshow } from '@/components/analyze/analysis-slideshow';
import { Round, RoundType, FighterPosition } from '@/lib/types';

export type PlacementChoice = 'upload' | 'skip';
type Phase = 'idle' | 'uploading' | 'analyzing' | 'results' | 'failed';

interface PlacementScreenProps {
  experienceLevel: ExperienceLevel | null;
  onUploadVideo: (type: RoundType, position?: FighterPosition, description?: string) => void;
  onSkip: () => void;
  uploading: boolean;
  uploadProgress: number;
  onResultsViewed: () => void;
  roundId: string | null;
  round: Round | null;
  onResetRound: () => void;
}

/** Map experience to starting rank (bottom of tier, max Fighter without video) */
function getEstimatedPlacement(level: ExperienceLevel | null): {
  rating: number;
  tier: (typeof RatingTiers)[number];
} {
  switch (level) {
    case 'beginner':
      return { rating: 100, tier: RatingTiers[0] };      // Novice (0-199)
    case 'some_experience':
      return { rating: 200, tier: RatingTiers[1] };      // Amateur (200-399)
    case 'intermediate':
      return { rating: 400, tier: RatingTiers[2] };      // Contender (400-599)
    case 'advanced':
      return { rating: 500, tier: RatingTiers[2] };      // Contender (max without video is Fighter)
    default:
      return { rating: 100, tier: RatingTiers[0] };
  }
}

export function PlacementScreen({
  experienceLevel,
  onUploadVideo,
  onSkip,
  uploading,
  uploadProgress,
  onResultsViewed,
  roundId,
  round,
  onResetRound,
}: PlacementScreenProps) {
  const estimated = getEstimatedPlacement(experienceLevel);
  const { consented, grantConsent } = useAIConsent();
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showFighterSelector, setShowFighterSelector] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  // Derive phase from props
  const phase: Phase = (() => {
    if (!roundId) return uploading ? 'uploading' : 'idle';
    if (uploading) return 'uploading';
    if (round?.status === 'completed' && round.analysis) return 'results';
    if (round?.status === 'failed') return 'failed';
    return 'analyzing';
  })();

  // ─── Analyzing phase ──────────────────────────────────────────────────
  if (phase === 'analyzing') {
    return (
      <View style={styles.fullScreenCenter}>
        <View style={styles.analyzeRing}>
          <ActivityIndicator color={Colors.accent} size="large" />
        </View>
        <Text style={styles.analyzeTitle}>AI is analyzing your round...</Text>
        <Text style={styles.analyzeSubtitle}>This usually takes 30-60 seconds</Text>
      </View>
    );
  }

  // ─── Results phase ────────────────────────────────────────────────────
  if (phase === 'results' && round?.analysis) {
    return (
      <View style={styles.resultsContainer}>
        <AnalysisSlideshow
          analysis={round.analysis}
          rating={round.rating ?? 0}
          ratingBreakdown={round.rating_breakdown ?? null}
          roundType={round.type}
          durationSeconds={round.duration_seconds}
          onClose={onResultsViewed}
          variant="onboarding"
        />
      </View>
    );
  }

  // ─── Failed phase ─────────────────────────────────────────────────────
  if (phase === 'failed') {
    return (
      <View style={styles.fullScreenCenter}>
        <View style={styles.failedIcon}>
          <Text style={styles.failedEmoji}>!</Text>
        </View>
        <Text style={styles.failedTitle}>Analysis Failed</Text>
        <Text style={styles.failedSubtitle}>
          Something went wrong analyzing your video. You can try again or skip for now.
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={onResetRound}
          activeOpacity={0.7}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.failedSkipButton}
          onPress={onSkip}
          activeOpacity={0.7}
        >
          <Text style={styles.failedSkipText}>Skip for Now</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Idle + Uploading phases ──────────────────────────────────────────
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>Get Your Starting Rank</Text>
        <Text style={styles.subtitle}>
          Upload a video of yourself boxing for the most accurate placement, or we'll estimate based on your experience.
        </Text>
      </View>

      {/* Upload option */}
      <TouchableOpacity
        style={styles.uploadCard}
        onPress={() => {
          if (consented === false) {
            setShowConsentModal(true);
          } else {
            setShowTypePicker(true);
          }
        }}
        activeOpacity={0.7}
        disabled={uploading}
      >
        {uploading ? (
          <View style={styles.uploadingContent}>
            <ActivityIndicator color={Colors.accent} size="large" />
            <Text style={styles.uploadingText}>
              Uploading... {Math.round(uploadProgress * 100)}%
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${uploadProgress * 100}%` },
                ]}
              />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.uploadIcon}>
              <Text style={styles.uploadEmoji}>🎬</Text>
            </View>
            <Text style={styles.uploadTitle}>Upload a Video</Text>
            <Text style={styles.uploadDesc}>
              Record yourself on the bag, pads, or sparring (~90 seconds recommended). Our AI will analyze your technique and give you an accurate rating.
            </Text>
            <View style={styles.uploadTypes}>
              <View style={styles.typeTag}>
                <Text style={styles.typeText}>Heavy Bag</Text>
              </View>
              <View style={styles.typeTag}>
                <Text style={styles.typeText}>Pad Work</Text>
              </View>
              <View style={styles.typeTag}>
                <Text style={styles.typeText}>Sparring</Text>
              </View>
            </View>
            <View style={styles.uploadButton}>
              <Text style={styles.uploadButtonText}>Choose Video</Text>
            </View>
          </>
        )}
      </TouchableOpacity>

      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Skip option */}
      <TouchableOpacity
        style={styles.skipCard}
        onPress={onSkip}
        activeOpacity={0.7}
        disabled={uploading}
      >
        <View style={styles.skipContent}>
          <View style={styles.skipLeft}>
            <View style={styles.skipBadge}>
              <RankBadgeIcon
                tier={estimated.tier.label}
                color={estimated.tier.color}
                size={1}
                unlocked
              />
            </View>
          </View>
          <View style={styles.skipInfo}>
            <Text style={styles.skipTitle}>Skip for Now</Text>
            <Text style={styles.skipDesc}>
              Start as{' '}
              <Text style={[styles.skipTierName, { color: estimated.tier.color }]}>
                {estimated.tier.label}
              </Text>{' '}
              based on your experience. You can upload a video later to get a more accurate rating.
            </Text>
            <View style={styles.skipRating}>
              <Text style={[styles.skipRatingNum, { color: estimated.tier.color }]}>
                {estimated.rating}
              </Text>
              <Text style={styles.skipRatingLabel}> starting rating</Text>
            </View>
          </View>
        </View>
        <View style={styles.skipButtonStyle}>
          <Text style={styles.skipButtonText}>Start Training</Text>
        </View>
      </TouchableOpacity>

      {!uploading && (
        <Text style={styles.maxNote}>
          Without a video, max starting rank is Fighter (600). Upload anytime to unlock higher ranks.
        </Text>
      )}

      <VideoPicker
        visible={showTypePicker}
        onSelect={(type) => {
          setShowTypePicker(false);
          if (type === 'sparring') {
            setShowFighterSelector(true);
          } else {
            onUploadVideo(type);
          }
        }}
        onCancel={() => setShowTypePicker(false)}
      />

      <FighterSelector
        visible={showFighterSelector}
        onSelect={(position, description) => {
          setShowFighterSelector(false);
          onUploadVideo('sparring', position, description);
        }}
        onBack={() => {
          setShowFighterSelector(false);
          setShowTypePicker(true);
        }}
      />

      <AIConsentModal
        visible={showConsentModal}
        onAccept={async () => {
          await grantConsent();
          setShowConsentModal(false);
          setShowTypePicker(true);
        }}
        onCancel={() => setShowConsentModal(false)}
      />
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
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  uploadCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.accent + '40',
    borderStyle: 'dashed',
    padding: Spacing.lg,
    alignItems: 'center',
  },
  uploadingContent: {
    alignItems: 'center',
    padding: Spacing.md,
    width: '100%',
  },
  uploadingText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  uploadIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  uploadEmoji: {
    fontSize: 28,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  uploadDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  uploadTypes: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  typeTag: {
    backgroundColor: Glass.bgLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  uploadButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 32,
    borderRadius: BorderRadius.md,
  },
  uploadButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    paddingHorizontal: Spacing.md,
  },
  skipCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
  },
  skipContent: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  skipLeft: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBadge: {
    width: 52,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipInfo: {
    flex: 1,
  },
  skipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  skipDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  skipTierName: {
    fontWeight: '800',
  },
  skipRating: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  skipRatingNum: {
    fontSize: 20,
    fontWeight: '900',
  },
  skipRatingLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  skipButtonStyle: {
    backgroundColor: Glass.bgLight,
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Glass.border,
  },
  skipButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  maxNote: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.md,
    lineHeight: 16,
  },

  // ─── Full-screen analysis states ────────────────────────────────
  fullScreenCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  analyzeRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: Colors.accent + '40',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  analyzeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  analyzeSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  // ─── Results (slideshow wrapper) ────────────────────────────────
  resultsContainer: {
    flex: 1,
    marginHorizontal: -Spacing.lg,
  },

  // ─── Failed state ───────────────────────────────────────────────
  failedIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  failedEmoji: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.error,
  },
  failedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  failedSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  failedSkipButton: {
    paddingVertical: Spacing.sm,
  },
  failedSkipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
