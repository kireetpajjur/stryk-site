import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  Modal,
  Pressable,
} from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, GroupColors, BorderRadius } from '@/constants/theme';
import { useRounds } from '@/hooks/use-rounds';
import { useVideoUpload } from '@/hooks/use-video-upload';
import { RoundType, FighterPosition, TrainingMode } from '@/lib/types';
import { getRatingTier, calculateTrainingScore } from '@/lib/rating';
import { getMetricGrade, normalizeBreakdown } from '@/lib/scoring';
import { supabase } from '@/lib/supabase';
import { VideoPicker } from '@/components/analyze/video-picker';
import { FighterSelector } from '@/components/analyze/fighter-selector';
import { AIConsentModal, useAIConsent } from '@/components/analyze/ai-consent-modal';
import { IconSymbol } from '@/components/ui/icon-symbol';

type UploadPhase = 'uploading' | 'analyzing' | 'complete' | 'failed';

const TRAINING_MODE_LABELS: Record<string, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
  cardio: 'Cardio',
};

const TRAINING_MODE_COLORS: Record<string, string> = {
  combo: GroupColors.offense,
  tempo: Colors.gold,
  defense: GroupColors.defense,
  cardio: GroupColors.conditioning,
};

export default function AnalyzeTab() {
  const router = useRouter();
  const { rounds, loading, refresh } = useRounds();
  const { pickAndUpload, uploading } = useVideoUpload();
  const { consented, grantConsent } = useAIConsent();
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showFighterSelector, setShowFighterSelector] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingUploadAction, setPendingUploadAction] = useState<(() => void) | null>(null);

  // Upload progress modal state
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('uploading');
  const [completedRoundId, setCompletedRoundId] = useState<string | null>(null);

  // Show upload modal once the hook starts uploading (after video is picked)
  useEffect(() => {
    if (uploading) {
      setUploadPhase('uploading');
      setUploadModalVisible(true);
    }
  }, [uploading]);

  // Always-current ref to pickAndUpload so setTimeout callbacks get the latest version
  const pickAndUploadRef = useRef(pickAndUpload);
  pickAndUploadRef.current = pickAndUpload;

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  // Launch the image picker after a delay (lets any closing Modal finish its animation)
  const launchPicker = useCallback((
    type: RoundType,
    fighterPosition?: FighterPosition,
    fighterDescription?: string,
  ) => {
    setTimeout(async () => {
      try {
        const roundId = await pickAndUploadRef.current(type, fighterPosition, fighterDescription);
        if (roundId) {
          setCompletedRoundId(roundId);
          setUploadPhase('analyzing');
          setTimeout(() => {
            setUploadPhase('complete');
            refreshRef.current();
          }, 1200);
        }
      } catch (error: any) {
        if (error.message !== 'cancelled') {
          setUploadPhase('failed');
          setUploadModalVisible(true);
        }
      }
    }, 600);
  }, []);

  const handleTypeSelect = useCallback((type: RoundType) => {
    if (type === 'sparring') {
      setShowTypePicker(false);
      setShowFighterSelector(true);
    } else {
      setShowTypePicker(false);
      launchPicker(type);
    }
  }, [launchPicker]);

  const handleFighterSelect = useCallback((position: FighterPosition, description: string) => {
    setShowFighterSelector(false);
    launchPicker('sparring', position, description);
  }, [launchPicker]);

  /** Wraps the upload trigger — checks AI consent before proceeding */
  const handleUploadPress = useCallback(() => {
    if (consented === false) {
      setPendingUploadAction(() => () => setShowTypePicker(true));
      setShowConsentModal(true);
    } else {
      setShowTypePicker(true);
    }
  }, [consented]);

  const handleConsentAccept = useCallback(async () => {
    await grantConsent();
    setShowConsentModal(false);
    // Execute the pending action after consent
    if (pendingUploadAction) {
      pendingUploadAction();
      setPendingUploadAction(null);
    }
  }, [grantConsent, pendingUploadAction]);

  const handleConsentCancel = useCallback(() => {
    setShowConsentModal(false);
    setPendingUploadAction(null);
  }, []);

  const handleUploadDone = useCallback(() => {
    setUploadModalVisible(false);
    setUploadPhase('uploading');
    setCompletedRoundId(null);
  }, []);

  const handleViewResults = useCallback(() => {
    if (completedRoundId) {
      setUploadModalVisible(false);
      setUploadPhase('uploading');
      router.push(`/analyze/${completedRoundId}`);
      setCompletedRoundId(null);
    }
  }, [completedRoundId, router]);

  const processingRound = useMemo(
    () => rounds.find(r => r.status === 'processing' || r.status === 'uploading'),
    [rounds],
  );

  // Video upload analyses (sparring, bag, pad work — not from training sessions)
  const recentVideoCompleted = useMemo(
    () => rounds.find(r => r.status === 'completed' && !r.training_session_id),
    [rounds],
  );

  // Training session analyses (combo, defense, tempo)
  const recentTrainingCompleted = useMemo(
    () => rounds.find(r => r.status === 'completed' && !!r.training_session_id),
    [rounds],
  );

  // Fetch training mode for the latest training round
  const [trainingMode, setTrainingMode] = useState<TrainingMode | null>(null);
  useEffect(() => {
    if (!recentTrainingCompleted?.training_session_id) {
      setTrainingMode(null);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from('training_sessions')
        .select('mode')
        .eq('id', recentTrainingCompleted.training_session_id)
        .single();
      if (data?.mode) setTrainingMode(data.mode as TrainingMode);
    })();
  }, [recentTrainingCompleted?.training_session_id]);

  // Compute training score for latest training round
  const trainingScore = useMemo(() => {
    if (!recentTrainingCompleted?.analysis || !trainingMode) return null;
    return calculateTrainingScore(recentTrainingCompleted.analysis, trainingMode);
  }, [recentTrainingCompleted?.analysis, trainingMode]);

  const videoTier = recentVideoCompleted?.rating ? getRatingTier(recentVideoCompleted.rating) : null;
  const videoDateStr = recentVideoCompleted
    ? new Date(recentVideoCompleted.created_at).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const trainingTier = recentTrainingCompleted?.rating ? getRatingTier(recentTrainingCompleted.rating) : null;
  const trainingDateStr = recentTrainingCompleted
    ? new Date(recentTrainingCompleted.created_at).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Analyze</Text>
            <Text style={styles.subtitle}>AI-powered round breakdown</Text>
          </View>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleUploadPress}
            disabled={uploading}
            activeOpacity={0.8}
          >
            <IconSymbol name="arrow.up.circle.fill" size={16} color="#fff" />
            <Text style={styles.uploadButtonText}>Upload</Text>
          </TouchableOpacity>
        </View>

        {/* How It Works - Collapsible */}
        <CollapsibleCard
          title="HOW IT WORKS"
          icon="questionmark.circle.fill"
          iconColor={Colors.textMuted}
        >
          <View style={styles.guideSteps}>
            <GuideStep
              number="1"
              text="Record from a stable angle capturing your entire body (90+ seconds recommended)"
              color={Colors.accent}
            />
            <GuideStep
              number="2"
              text="Upload and select round type — bag work, sparring, or pad work"
              color={Colors.gold}
            />
            <GuideStep
              number="3"
              text="AI analyzes punches, combos, accuracy, conditioning, and more"
              color={Colors.success}
            />
          </View>
        </CollapsibleCard>

        {/* Scoring Details - Collapsible */}
        <CollapsibleCard
          title="SCORING DETAILS"
          icon="shield.fill"
          iconColor="#007AFF"
          variant="defense"
        >
          <Text style={styles.defenseNoteText}>
            Career rating = 70% video analysis + 30% training sessions. Each round type has a score ceiling based on what it can realistically measure.
          </Text>
          <View style={styles.ceilingNote}>
            <Text style={styles.ceilingTitle}>SCORE CEILINGS</Text>
            <View style={styles.ceilingRow}>
              <View style={[styles.ceilingDot, { backgroundColor: Colors.accent }]} />
              <View style={styles.ceilingContent}>
                <Text style={styles.ceilingLabel}>Bag work — up to ~700</Text>
                <Text style={styles.ceilingDesc}>Scores offense and conditioning. Defense is not counted (no opponent to react to).</Text>
              </View>
            </View>
            <View style={styles.ceilingRow}>
              <View style={[styles.ceilingDot, { backgroundColor: Colors.gold }]} />
              <View style={styles.ceilingContent}>
                <Text style={styles.ceilingLabel}>Pad work — up to ~750</Text>
                <Text style={styles.ceilingDesc}>Better accuracy credit than bag. Defense is not counted — a pad holder isn't throwing back.</Text>
              </View>
            </View>
            <View style={styles.ceilingRow}>
              <View style={[styles.ceilingDot, { backgroundColor: '#007AFF' }]} />
              <View style={styles.ceilingContent}>
                <Text style={styles.ceilingLabel}>Sparring — up to ~950</Text>
                <Text style={styles.ceilingDesc}>Full credit across aggression, defense, and conditioning. The only way to reach the highest ratings.</Text>
              </View>
            </View>
          </View>
        </CollapsibleCard>

        {/* Round Type Guide */}
        <View style={styles.typeGuide}>
          <TypeInfo
            label="BAG"
            desc="Offense + Conditioning"
            color={Colors.accent}
          />
          <TypeInfo
            label="SPARRING"
            desc="Aggression + Defense + Conditioning"
            color="#007AFF"
          />
          <TypeInfo
            label="PAD WORK"
            desc="Accuracy + Combos + Conditioning"
            color={Colors.gold}
          />
        </View>

        {/* Processing Round */}
        {processingRound && (
          <View style={styles.processingCard}>
            <ActivityIndicator size="small" color={Colors.accent} />
            <View style={styles.processingInfo}>
              <Text style={styles.processingText}>
                Analyzing your {processingRound.type} round...
              </Text>
              <Text style={styles.processingSubtext}>Usually takes 30-60 seconds</Text>
            </View>
          </View>
        )}

        {/* Latest Analysis — video uploads only */}
        {recentVideoCompleted && videoTier && (
          <TouchableOpacity
            style={styles.latestCard}
            onPress={() => router.push(`/analyze/${recentVideoCompleted.id}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.latestLabel}>LATEST ANALYSIS</Text>

            {/* Type + Date Row */}
            <View style={styles.latestMeta}>
              <View style={[styles.latestTypeBadge, { borderColor: videoTier.color + '30' }]}>
                <Text style={styles.latestTypeText}>{recentVideoCompleted.type.toUpperCase()}</Text>
              </View>
              <Text style={styles.latestDate}>{videoDateStr}</Text>
            </View>

            {/* Rating */}
            <View style={styles.latestRatingRow}>
              <Text style={[styles.latestRating, { color: videoTier.color }]}>
                {recentVideoCompleted.rating}
              </Text>
              <View style={[styles.latestTierBadge, { backgroundColor: videoTier.color + '18' }]}>
                <Text style={[styles.latestTierText, { color: videoTier.color }]}>
                  {videoTier.label}
                </Text>
              </View>
            </View>

            {/* Stats */}
            {recentVideoCompleted.rating_breakdown && (() => {
              const bd = normalizeBreakdown(recentVideoCompleted.rating_breakdown);
              return bd ? (
                <View style={styles.latestStats}>
                  <LatestStat label="Offense" value={String(bd.groups.offense)} />
                  <View style={styles.latestStatDivider} />
                  <LatestStat label="Defense" value={String(bd.groups.defense)} />
                  <View style={styles.latestStatDivider} />
                  <LatestStat label="Conditioning" value={String(bd.groups.conditioning)} />
                </View>
              ) : null;
            })()}

            {/* CTA */}
            <View style={styles.latestCta}>
              <Text style={styles.latestCtaText}>View Full Breakdown</Text>
              <IconSymbol name="chevron.right" size={12} color={Colors.accent} />
            </View>
          </TouchableOpacity>
        )}

        {/* Latest Training Analysis — from training sessions only */}
        {recentTrainingCompleted && (trainingScore || trainingTier) && (
          <TouchableOpacity
            style={styles.latestCard}
            onPress={() => router.push(`/analyze/training/${recentTrainingCompleted.id}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.latestLabel}>LATEST TRAINING ANALYSIS</Text>

            {/* Mode + Date Row */}
            <View style={styles.latestMeta}>
              <View style={[styles.trainingModeBadge, {
                backgroundColor: (TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold) + '15',
                borderColor: (TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold) + '25',
              }]}>
                <Text style={[styles.trainingModeBadgeText, {
                  color: TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold,
                }]}>
                  {TRAINING_MODE_LABELS[trainingMode || 'combo'] || 'Training'}
                </Text>
              </View>
              <Text style={styles.latestDate}>{trainingDateStr}</Text>
            </View>

            {/* Training Score (0-100) or fallback to fighter rating */}
            {trainingScore ? (
              <>
                <View style={styles.trainingScoreRow}>
                  <Text style={[styles.trainingScoreValue, {
                    color: TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold,
                  }]}>
                    {trainingScore.score}
                  </Text>
                  <Text style={styles.trainingScoreSuffix}>/100</Text>
                  <View style={[styles.trainingGradeBadge, {
                    backgroundColor: (TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold) + '18',
                  }]}>
                    <Text style={[styles.trainingGradeBadgeText, {
                      color: TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold,
                    }]}>
                      {getMetricGrade(trainingScore.score)}
                    </Text>
                  </View>
                </View>

                {/* Metric Bars */}
                {trainingScore.metrics.map((metric) => (
                  <View key={metric.key} style={styles.trainingMetricRow}>
                    <View style={styles.trainingMetricLabelRow}>
                      <Text style={styles.trainingMetricLabel}>{metric.label}</Text>
                      <Text style={styles.trainingMetricValue}>{metric.value}</Text>
                    </View>
                    <View style={styles.trainingMetricTrack}>
                      <View style={[styles.trainingMetricFill, {
                        width: `${Math.min(metric.value, 100)}%`,
                        backgroundColor: TRAINING_MODE_COLORS[trainingMode || 'combo'] || Colors.gold,
                      }]} />
                    </View>
                  </View>
                ))}
              </>
            ) : trainingTier ? (
              <View style={styles.latestRatingRow}>
                <Text style={[styles.latestRating, { color: trainingTier.color }]}>
                  {recentTrainingCompleted.rating}
                </Text>
                <View style={[styles.latestTierBadge, { backgroundColor: trainingTier.color + '18' }]}>
                  <Text style={[styles.latestTierText, { color: trainingTier.color }]}>
                    {trainingTier.label}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* CTA */}
            <View style={styles.latestCta}>
              <Text style={styles.latestCtaText}>View Full Breakdown</Text>
              <IconSymbol name="chevron.right" size={12} color={Colors.accent} />
            </View>
          </TouchableOpacity>
        )}

        {/* Empty State */}
        {!recentVideoCompleted && !recentTrainingCompleted && !processingRound && (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconBg}>
              <IconSymbol name="chart.bar.fill" size={28} color={Colors.accent} />
            </View>
            <Text style={styles.emptyTitle}>No rounds analyzed yet</Text>
            <Text style={styles.emptySubtitle}>
              Upload your first round to get AI-powered insights
            </Text>
            <TouchableOpacity
              style={styles.emptyCta}
              onPress={handleUploadPress}
              disabled={uploading}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyCtaText}>Upload Your First Round</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Tip */}
        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <IconSymbol name="lightbulb.fill" size={14} color={Colors.gold} />
          </View>
          <Text style={styles.tipText}>
            For best results, use a stable camera angle that captures your entire body.
            Good lighting helps AI accuracy.
          </Text>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Round Type Picker Modal */}
      <VideoPicker
        visible={showTypePicker}
        onSelect={handleTypeSelect}
        onCancel={() => setShowTypePicker(false)}
      />

      {/* Fighter Selector Modal (sparring only) */}
      <FighterSelector
        visible={showFighterSelector}
        onSelect={handleFighterSelect}
        onBack={() => {
          setShowFighterSelector(false);
          setShowTypePicker(true);
        }}
      />

      {/* AI Consent Modal */}
      <AIConsentModal
        visible={showConsentModal}
        onAccept={handleConsentAccept}
        onCancel={handleConsentCancel}
      />

      {/* Upload Progress Modal */}
      <Modal
        visible={uploadModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={uploadPhase === 'complete' || uploadPhase === 'failed' ? handleUploadDone : undefined}
      >
        <View style={styles.uploadBackdrop}>
          <View style={styles.uploadCard}>
            {uploadPhase === 'uploading' && (
              <>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.uploadTitle}>Uploading video...</Text>
                <Text style={styles.uploadSubtitle}>
                  This may take a moment depending on file size
                </Text>
              </>
            )}

            {uploadPhase === 'analyzing' && (
              <>
                <View style={styles.uploadIconBg}>
                  <IconSymbol name="arrow.up.circle.fill" size={32} color={Colors.accent} />
                </View>
                <Text style={styles.uploadTitle}>Sent for analysis</Text>
                <Text style={styles.uploadSubtitle}>
                  AI is breaking down your round now
                </Text>
              </>
            )}

            {uploadPhase === 'complete' && (
              <>
                <View style={styles.checkIconBg}>
                  <IconSymbol name="checkmark" size={32} color={Colors.success} />
                </View>
                <Text style={styles.uploadTitle}>Video analyzed!</Text>
                <Text style={styles.uploadSubtitle}>
                  Your round has been uploaded and sent for AI analysis
                </Text>
                <TouchableOpacity
                  style={styles.doneButton}
                  onPress={handleViewResults}
                  activeOpacity={0.8}
                >
                  <Text style={styles.doneButtonText}>View</Text>
                </TouchableOpacity>
              </>
            )}

            {uploadPhase === 'failed' && (
              <>
                <View style={styles.failIconBg}>
                  <IconSymbol name="xmark" size={28} color={Colors.accent} />
                </View>
                <Text style={styles.uploadTitle}>Upload failed</Text>
                <Text style={styles.uploadSubtitle}>
                  Something went wrong. Please try again.
                </Text>
                <TouchableOpacity
                  style={[styles.doneButton, { backgroundColor: Colors.accent }]}
                  onPress={handleUploadDone}
                  activeOpacity={0.8}
                >
                  <Text style={styles.doneButtonText}>Dismiss</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function CollapsibleCard({
  title,
  icon,
  iconColor,
  variant,
  children,
}: {
  title: string;
  icon: string;
  iconColor: string;
  variant?: 'defense';
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(rotateAnim, {
      toValue: expanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setExpanded(!expanded);
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const isDefense = variant === 'defense';

  return (
    <View
      style={[
        styles.collapsibleCard,
        isDefense && styles.collapsibleCardDefense,
      ]}
    >
      <TouchableOpacity
        style={styles.collapsibleHeader}
        onPress={toggle}
        activeOpacity={0.7}
      >
        <View style={styles.collapsibleHeaderLeft}>
          <View style={[styles.collapsibleIconBg, isDefense && { backgroundColor: 'rgba(0,122,255,0.12)' }]}>
            <IconSymbol name={icon as any} size={14} color={iconColor} />
          </View>
          <Text style={[styles.collapsibleTitle, isDefense && { color: '#007AFF' }]}>
            {title}
          </Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <IconSymbol name="chevron.down" size={14} color={Colors.textMuted} />
        </Animated.View>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.collapsibleBody}>
          {children}
        </View>
      )}
    </View>
  );
}

function GuideStep({ number, text, color }: { number: string; text: string; color: string }) {
  return (
    <View style={styles.guideStep}>
      <View style={[styles.guideStepNumber, { backgroundColor: color + '15' }]}>
        <Text style={[styles.guideStepNumberText, { color }]}>{number}</Text>
      </View>
      <Text style={styles.guideStepText}>{text}</Text>
    </View>
  );
}

function TypeInfo({ label, desc, color }: { label: string; desc: string; color: string }) {
  return (
    <View style={styles.typeInfoRow}>
      <View style={[styles.typeInfoDot, { backgroundColor: color }]} />
      <Text style={styles.typeInfoLabel}>{label}</Text>
      <Text style={styles.typeInfoDesc}>{desc}</Text>
    </View>
  );
}

function LatestStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.latestStatItem}>
      <Text style={styles.latestStatValue}>{value}</Text>
      <Text style={styles.latestStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  uploadButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  // Collapsible
  collapsibleCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  collapsibleCardDefense: {
    backgroundColor: 'rgba(0,122,255,0.06)',
    borderColor: 'rgba(0,122,255,0.12)',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  collapsibleHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  collapsibleIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapsibleTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  collapsibleBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // Guide
  guideSteps: {
    gap: 12,
  },
  guideStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  guideStepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideStepNumberText: {
    fontSize: 12,
    fontWeight: '800',
  },
  guideStepText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  // Scoring Note
  scoringNote: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    gap: 8,
  },
  scoringNoteTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  scoringNoteText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  scoringHighlight: {
    color: Colors.text,
    fontWeight: '700',
  },

  // Defense Note
  defenseNoteText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  defenseHighlight: {
    color: '#007AFF',
    fontWeight: '700',
  },

  // Score Ceiling Note
  ceilingNote: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  ceilingTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  ceilingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ceilingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  ceilingContent: {
    flex: 1,
  },
  ceilingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  ceilingDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },

  // Type Guide
  typeGuide: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: Spacing.md,
    gap: 10,
  },
  typeInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeInfoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  typeInfoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 1,
    width: 72,
  },
  typeInfoDesc: {
    flex: 1,
    fontSize: 12,
    color: Colors.textMuted,
  },

  // Processing
  processingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,59,48,0.06)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.12)',
    padding: 16,
    marginBottom: Spacing.md,
  },
  processingInfo: {
    flex: 1,
  },
  processingText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  processingSubtext: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Latest Analysis
  latestCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 20,
    marginBottom: Spacing.md,
    gap: 14,
  },
  latestLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  latestMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  latestTypeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  latestTypeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  latestDate: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  trainingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,215,0,0.10)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.20)',
  },
  trainingBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.gold,
    letterSpacing: 1,
  },
  latestRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  latestRating: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
  },
  latestTierBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  latestTierText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  latestStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 14,
  },
  latestStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  latestStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  latestStatLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  latestStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignSelf: 'center',
  },
  latestCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,59,48,0.08)',
    borderRadius: 12,
  },
  latestCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
  },

  // Empty
  emptyCard: {
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 32,
    marginBottom: Spacing.md,
    gap: 10,
  },
  emptyIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,59,48,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  emptyCta: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 6,
  },
  emptyCtaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },

  // Tip
  tipCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.1)',
    padding: 14,
    alignItems: 'flex-start',
  },
  tipIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,215,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  // Upload Progress Modal
  uploadBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  uploadCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Glass.border,
    gap: 12,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginTop: 4,
  },
  uploadSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  uploadIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,59,48,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(52,199,89,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  failIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    backgroundColor: Colors.success,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 48,
    marginTop: 8,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  // Training-specific card styles
  trainingModeBadge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  trainingModeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  trainingScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 4,
  },
  trainingScoreValue: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
  },
  trainingScoreSuffix: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  trainingGradeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginLeft: 10,
  },
  trainingGradeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  trainingMetricRow: {
    marginBottom: 10,
  },
  trainingMetricLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  trainingMetricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  trainingMetricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  trainingMetricTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  trainingMetricFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
});
