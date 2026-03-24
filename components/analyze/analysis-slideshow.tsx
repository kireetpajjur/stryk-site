import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  ViewToken,
  ScrollView,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, {
  Rect,
  Circle,
  Line,
  Polyline,
  Path,
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Colors, Spacing, Glass, GroupColors, BorderRadius } from '@/constants/theme';
import { AnalysisResult, RatingBreakdown, RoundType, RoundRatingBreakdown, PunchBreakdown, GroupBreakdown, CareerBreakdown, DetailedBreakdown } from '@/lib/types';
import { getRatingTier, getMetricGrade, normalizeBreakdown, getImprovementTips } from '@/lib/rating';
import { DETAIL_LABELS, GROUP_LABELS, getDetailLabel } from '@/lib/scoring';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { getTechniqueById } from '@/constants/technique-details';
import { ShareableScoreCard } from '@/components/analyze/shareable-score-card';
import { useShareCard } from '@/hooks/use-share-card';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_WIDTH;
const CHART_WIDTH = SCREEN_WIDTH - 64;
const CHART_HEIGHT = 180;
const BAR_RADIUS = 4;

interface CareerRatingData {
  rating: number;
  breakdown: CareerBreakdown;
}

interface AnalysisSlideshowProps {
  analysis: AnalysisResult;
  rating: number;
  ratingBreakdown: RatingBreakdown | RoundRatingBreakdown | null;
  roundType: RoundType;
  durationSeconds: number | null;
  onClose: () => void;
  onTrain?: () => void;
  afterCareer?: CareerRatingData | null;
  beforeCareer?: CareerRatingData | null;
  roundDate?: string;
  variant?: 'onboarding';
}

interface SlideConfig {
  key: string;
  title: string;
  subtitle?: string;
  accentColor: string;
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────

export function AnalysisSlideshow({
  analysis,
  rating,
  ratingBreakdown,
  roundType,
  durationSeconds,
  onClose,
  onTrain,
  afterCareer,
  beforeCareer,
  roundDate,
  variant,
}: AnalysisSlideshowProps) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showFullResults, setShowFullResults] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const hasRingIQData = analysis.timing_score != null ||
    analysis.ring_generalship_score != null ||
    analysis.pressure_score != null ||
    analysis.defensive_responsibility != null ||
    analysis.stance_switches != null;

  // Coaching data exists if any of the new fields have content
  const hasCoachingData = (analysis.strengths && analysis.strengths.length > 0) ||
    (analysis.improvements && analysis.improvements.length > 0);

  const normalized = useMemo(() => normalizeBreakdown(ratingBreakdown), [ratingBreakdown]);

  const slides = useMemo(() => {
    const s: SlideConfig[] = [];

    if (hasCoachingData) {
      // 1. Score hero — the hook
      s.push({ key: 'score', title: 'YOUR FIGHTER SCORE', accentColor: getRatingTier(rating).color });
      // 2. Judge's narrative take
      s.push({ key: 'debrief', title: "JUDGE'S TAKE", accentColor: Colors.gold });
      // 3. Offense spotlight — punch count + accuracy + mix
      s.push({ key: 'offenseSpotlight', title: 'OFFENSE SPOTLIGHT', accentColor: GroupColors.offense });
      // 4. Defense (sparring) — right after offense numbers
      if (roundType === 'sparring' && (analysis.defense_slips !== null || analysis.defense_guard_drops !== null)) {
        s.push({ key: 'defense', title: 'YOUR DEFENSE', accentColor: '#007AFF' });
      }
      // 5. Conditioning story — fatigue curve + energy narrative
      s.push({ key: 'conditioningCheck', title: 'CONDITIONING CHECK', accentColor: GroupColors.conditioning });
      // 6. What worked — strengths
      if (analysis.strengths && analysis.strengths.length > 0) {
        s.push({ key: 'strengths', title: 'WHAT WORKED', accentColor: Colors.success });
      }
      // 7. What to work on — improvements + drill links
      if (analysis.improvements && analysis.improvements.length > 0) {
        s.push({ key: 'improvements', title: 'WHAT TO WORK ON', accentColor: Colors.accent });
      }
      // 8. Ring IQ — last slide
      if (hasRingIQData) {
        s.push({ key: 'ringiq', title: 'YOUR RING IQ', accentColor: '#5AC8FA' });
      }
    } else {
      // Legacy slide order for old rounds without coaching data
      s.push(
        { key: 'score', title: 'YOUR FIGHTER SCORE', accentColor: getRatingTier(rating).color },
        { key: 'punches', title: 'YOUR PUNCH COUNT', subtitle: `${analysis.punch_count} total punches thrown`, accentColor: Colors.success },
        { key: 'accuracy', title: 'YOUR ACCURACY', subtitle: `${analysis.accuracy_pct}% punch accuracy`, accentColor: '#007AFF' },
        { key: 'conditioning', title: 'YOUR CONDITIONING', accentColor: analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error },
        { key: 'combos', title: 'YOUR COMBOS', subtitle: `${analysis.combo_count} combinations landed`, accentColor: '#AF52DE' },
      );

      if (roundType === 'sparring' && (analysis.defense_slips !== null || analysis.defense_guard_drops !== null)) {
        s.push({ key: 'defense', title: 'YOUR DEFENSE', accentColor: '#007AFF' });
      }

      if (hasRingIQData) {
        s.push({ key: 'ringiq', title: 'YOUR RING IQ', accentColor: '#5AC8FA' });
      }

      s.push({ key: 'summary', title: "JUDGE'S ASSESSMENT", accentColor: Colors.gold });
    }

    return s;
  }, [analysis, rating, roundType, hasRingIQData, hasCoachingData, normalized]);

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      setCurrentIndex(viewableItems[0].index);
    }
  }, []);

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const goToSlide = useCallback((index: number) => {
    if (index >= 0 && index < slides.length) {
      flatListRef.current?.scrollToIndex({ index, animated: true });
    }
  }, [slides.length]);

  const goNext = useCallback(() => {
    if (currentIndex < slides.length - 1) {
      goToSlide(currentIndex + 1);
    } else {
      onClose();
    }
  }, [currentIndex, slides.length, goToSlide, onClose]);

  const renderSlide = useCallback(({ item }: { item: SlideConfig }) => {
    return (
      <View style={styles.slide}>
        <ScrollView
          style={styles.slideScroll}
          contentContainerStyle={styles.slideScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <Text style={styles.slideTitle}>{item.title}</Text>
          {item.subtitle && (
            <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
          )}

          {/* Slide-specific content */}
          <View style={styles.slideBody}>
            {item.key === 'score' && (
              <ScoreContent rating={rating} ratingBreakdown={ratingBreakdown} />
            )}
            {item.key === 'debrief' && (
              <CoachDebriefContent analysis={analysis} />
            )}
            {item.key === 'offenseSpotlight' && (
              <OffenseSpotlightContent analysis={analysis} normalized={normalized} />
            )}
            {item.key === 'conditioningCheck' && (
              <ConditioningCheckContent analysis={analysis} normalized={normalized} />
            )}
            {item.key === 'strengths' && (
              <StrengthsContent strengths={analysis.strengths || []} />
            )}
            {item.key === 'improvements' && (
              <ImprovementsContent improvements={analysis.improvements || []} />
            )}
            {item.key === 'numbers' && (
              <NumbersContent analysis={analysis} durationSeconds={durationSeconds} />
            )}
            {item.key === 'punches' && (
              <PunchCountContent analysis={analysis} durationSeconds={durationSeconds} />
            )}
            {item.key === 'accuracy' && (
              <AccuracyContent analysis={analysis} />
            )}
            {item.key === 'conditioning' && (
              <ConditioningContent analysis={analysis} />
            )}
            {item.key === 'combos' && (
              <ComboContent analysis={analysis} />
            )}
            {item.key === 'defense' && (
              <DefenseContent analysis={analysis} />
            )}
            {item.key === 'ringiq' && (
              <RingIQContent analysis={analysis} roundType={roundType} />
            )}
            {item.key === 'summary' && (
              <SummaryContent analysis={analysis} rating={rating} onTrain={onTrain} />
            )}
          </View>
        </ScrollView>
      </View>
    );
  }, [analysis, rating, ratingBreakdown, durationSeconds, onTrain, roundType, normalized]);

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top navigation: X (left) + Next (right) */}
      <View style={styles.topNav}>
        {variant === 'onboarding' ? (
          <View style={styles.closeButton} />
        ) : (
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <IconSymbol name="xmark" size={14} color={Colors.text} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.topNextButton, isLastSlide && styles.topNextButtonDone]}
          onPress={goNext}
          activeOpacity={0.7}
        >
          <Text style={[styles.topNextText, isLastSlide && styles.topNextTextDone]}>
            {isLastSlide ? (variant === 'onboarding' ? 'Continue' : 'Done') : 'Next'}
          </Text>
          {!isLastSlide && (
            <IconSymbol name="chevron.right" size={12} color={Colors.textSecondary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Progress bars */}
      <View style={styles.progressBarContainer}>
        {slides.map((slide, i) => (
          <View
            key={slide.key}
            style={[
              styles.progressBarSegment,
              i <= currentIndex && styles.progressBarActive,
              i <= currentIndex && { backgroundColor: 'rgba(255,255,255,0.9)' },
            ]}
          />
        ))}
      </View>

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.key}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: SLIDE_WIDTH,
          offset: SLIDE_WIDTH * index,
          index,
        })}
        style={styles.flatList}
      />

      {/* Bottom action button */}
      {variant !== 'onboarding' && (
        <View style={styles.bottomBar}>
          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={styles.fullResultsButton}
              onPress={() => setShowFullResults(true)}
              activeOpacity={0.7}
            >
              <IconSymbol name="chevron.up" size={12} color={Colors.text} />
              <Text style={styles.fullResultsText}>Full Results</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Full Results Modal */}
      <Modal
        visible={showFullResults}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowFullResults(false)}
      >
        <FullResultsContent
          analysis={analysis}
          rating={rating}
          ratingBreakdown={ratingBreakdown}
          roundType={roundType}
          durationSeconds={durationSeconds}
          onClose={() => setShowFullResults(false)}
          onTrain={onTrain}
          afterCareer={afterCareer}
          beforeCareer={beforeCareer}
          roundDate={roundDate}
        />
      </Modal>
    </SafeAreaView>
  );
}

// ─── COACH'S DEBRIEF SLIDE ──────────────────────────────────────────────────────

function CoachDebriefContent({ analysis }: { analysis: AnalysisResult }) {
  const fullText = analysis.judge_summary || '';
  // Show first 2-3 sentences as a teaser
  const sentences = fullText.match(/[^.!?]+[.!?]+/g) || [fullText];
  const preview = sentences.slice(0, 3).join(' ').trim();
  const isTruncated = sentences.length > 3;

  return (
    <View style={styles.debriefContainer}>
      <View style={styles.debriefIconRow}>
        <View style={styles.debriefIconBg}>
          <IconSymbol name="text.quote" size={20} color={Colors.gold} />
        </View>
      </View>
      <View style={styles.debriefCard}>
        <Text style={styles.debriefText}>{preview}{isTruncated ? '..' : ''}</Text>
        {isTruncated && (
          <Text style={styles.debriefMoreHint}>See full summary in Full Results</Text>
        )}
      </View>
    </View>
  );
}

// ─── STRENGTHS SLIDE ────────────────────────────────────────────────────────────

function StrengthsContent({ strengths }: { strengths: string[] }) {
  // Truncate each point to first sentence for concise slideshow view
  const concise = strengths.map(s => {
    const firstSentence = s.match(/^[^.!?]+[.!?]/);
    return firstSentence ? firstSentence[0] : (s.length > 100 ? s.slice(0, 100).trimEnd() + '...' : s);
  });

  return (
    <View style={styles.slideCardList}>
      {concise.map((item, i) => (
        <View key={i} style={[styles.slideCardItem, styles.slideCardItemSuccess]}>
          <View style={styles.slideCardAccentSuccess} />
          <View style={styles.slideCardNumberBg}>
            <Text style={[styles.slideCardNumber, { color: Colors.success }]}>{i + 1}</Text>
          </View>
          <Text style={styles.slideCardItemText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── OFFENSE SPOTLIGHT SLIDE ─────────────────────────────────────────────────────

function OffenseSpotlightContent({ analysis, normalized }: { analysis: AnalysisResult; normalized: RoundRatingBreakdown | null }) {
  const offenseScore = normalized?.groups.offense ?? 0;
  const tier = getRatingTier(offenseScore * 10); // approximate for color
  const accColor = analysis.accuracy_pct >= 70 ? Colors.success : analysis.accuracy_pct >= 50 ? Colors.warning : Colors.error;
  const breakdown = analysis.punch_breakdown;
  const total = analysis.punch_count || 1;
  const punchTypes = breakdown ? [
    { label: 'JAB', count: breakdown.jabs },
    { label: 'CROSS', count: breakdown.crosses },
    { label: 'HOOK', count: breakdown.hooks },
    { label: 'UPPER', count: breakdown.uppercuts },
    { label: 'BODY', count: breakdown.body_shots },
  ].filter(p => p.count > 0) : [];

  return (
    <View style={styles.spotlightContainer}>
      {/* Hero stat row — punches + PPM */}
      <View style={styles.spotlightHeroRow}>
        <View style={styles.spotlightHeroPrimary}>
          <Text style={styles.spotlightHeroValue}>{analysis.punch_count}</Text>
          <Text style={styles.spotlightHeroLabel}>PUNCHES</Text>
        </View>
        <View style={styles.spotlightHeroDivider} />
        <View style={styles.spotlightHeroPrimary}>
          <Text style={[styles.spotlightHeroValue, { color: Colors.success }]}>{analysis.punches_per_minute.toFixed(0)}</Text>
          <Text style={styles.spotlightHeroLabel}>PPM</Text>
        </View>
      </View>

      {/* Accuracy + Clean Contact side by side */}
      <View style={styles.spotlightStatCards}>
        <View style={styles.spotlightStatCard}>
          <Text style={[styles.spotlightStatValue, { color: accColor }]}>{analysis.accuracy_pct}%</Text>
          <Text style={styles.spotlightStatLabel}>ACCURACY</Text>
        </View>
        <View style={styles.spotlightStatCard}>
          <Text style={[styles.spotlightStatValue, { color: analysis.clean_contact_rate >= 60 ? Colors.success : Colors.warning }]}>{analysis.clean_contact_rate}%</Text>
          <Text style={styles.spotlightStatLabel}>CLEAN CONTACT</Text>
        </View>
        <View style={styles.spotlightStatCard}>
          <Text style={[styles.spotlightStatValue, { color: '#AF52DE' }]}>{analysis.combo_count}</Text>
          <Text style={styles.spotlightStatLabel}>COMBOS</Text>
        </View>
      </View>

      {/* Punch mix — compact horizontal bars */}
      {punchTypes.length > 0 && (
        <View style={styles.spotlightPunchMix}>
          <Text style={styles.spotlightSectionLabel}>PUNCH MIX</Text>
          {punchTypes.map((p) => {
            const pct = Math.round((p.count / total) * 100);
            return (
              <View key={p.label} style={styles.spotlightPunchRow}>
                <Text style={styles.spotlightPunchLabel}>{p.label}</Text>
                <View style={styles.spotlightPunchTrack}>
                  <View style={[styles.spotlightPunchFill, { width: `${pct}%` }]} />
                </View>
                <Text style={styles.spotlightPunchPct}>{pct}%</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ─── CONDITIONING CHECK SLIDE ───────────────────────────────────────────────────

function ConditioningCheckContent({ analysis, normalized }: { analysis: AnalysisResult; normalized: RoundRatingBreakdown | null }) {
  const dropColor = analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error;
  const dropLabel = analysis.fatigue_drop_pct <= 15 ? 'STRONG' : analysis.fatigue_drop_pct <= 30 ? 'MODERATE' : 'FADING';
  const curve = analysis.fatigue_curve || [];
  const hasCurve = curve.length > 0;

  // Half averages
  const midpoint = Math.floor(curve.length / 2) || 1;
  const firstHalfAvg = hasCurve ? curve.slice(0, midpoint).reduce((a, b) => a + b, 0) / midpoint : 0;
  const secondHalfAvg = hasCurve ? curve.slice(midpoint).reduce((a, b) => a + b, 0) / (curve.length - midpoint || 1) : 0;

  // Mini sparkline points for the fatigue curve
  const maxPPM = Math.max(...curve, 1);
  const minPPM = Math.min(...curve, 0);
  const range = maxPPM - minPPM || 1;
  const sparkW = SCREEN_WIDTH - 96;
  const sparkH = 80;
  const sparkPoints = curve
    .map((ppm, i) => {
      const x = (i / Math.max(curve.length - 1, 1)) * sparkW;
      const y = sparkH - ((ppm - minPPM) / range) * sparkH;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <View style={styles.condCheckContainer}>
      {/* Big fatigue badge */}
      <View style={[styles.condCheckBadge, { backgroundColor: dropColor + '15', borderColor: dropColor + '30' }]}>
        <Text style={[styles.condCheckBadgeLabel, { color: dropColor }]}>{dropLabel}</Text>
        <Text style={[styles.condCheckBadgeValue, { color: dropColor }]}>{analysis.fatigue_drop_pct}% drop</Text>
      </View>

      {/* Sparkline curve */}
      {curve.length > 1 && (
        <View style={styles.condCheckSparkContainer}>
          <Text style={styles.spotlightSectionLabel}>OUTPUT CURVE</Text>
          <View style={styles.condCheckSparkWrap}>
            <Svg width={sparkW} height={sparkH}>
              <Defs>
                <LinearGradient id="sparkGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={Colors.success} stopOpacity="1" />
                  <Stop offset="1" stopColor={dropColor} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Polyline points={sparkPoints} fill="none" stroke="url(#sparkGrad)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={0} cy={sparkH - ((curve[0] - minPPM) / range) * sparkH} r={3.5} fill={Colors.success} />
              <Circle cx={sparkW} cy={sparkH - ((curve[curve.length - 1] - minPPM) / range) * sparkH} r={3.5} fill={dropColor} />
            </Svg>
          </View>
        </View>
      )}

      {/* First half vs Second half comparison */}
      {hasCurve && curve.length >= 2 && (
        <View style={styles.condCheckComparison}>
          <View style={styles.condCheckHalf}>
            <Text style={[styles.condCheckHalfValue, { color: Colors.success }]}>{firstHalfAvg.toFixed(0)}</Text>
            <Text style={styles.condCheckHalfLabel}>1ST HALF PPM</Text>
          </View>
          <View style={styles.condCheckArrow}>
            <IconSymbol name="arrow.right" size={18} color={Colors.textMuted} />
          </View>
          <View style={styles.condCheckHalf}>
            <Text style={[styles.condCheckHalfValue, { color: dropColor }]}>{secondHalfAvg.toFixed(0)}</Text>
            <Text style={styles.condCheckHalfLabel}>2ND HALF PPM</Text>
          </View>
        </View>
      )}

      {/* Avg PPM */}
      <View style={styles.condCheckAvgRow}>
        <Text style={styles.condCheckAvgLabel}>Average Output</Text>
        <Text style={styles.condCheckAvgValue}>{analysis.punches_per_minute.toFixed(0)} PPM</Text>
      </View>
    </View>
  );
}

// ─── IMPROVEMENTS SLIDE ─────────────────────────────────────────────────────────

function ImprovementsContent({ improvements }: { improvements: string[] }) {
  // Truncate each point to first sentence for concise slideshow view
  const concise = improvements.map(s => {
    const firstSentence = s.match(/^[^.!?]+[.!?]/);
    return firstSentence ? firstSentence[0] : (s.length > 100 ? s.slice(0, 100).trimEnd() + '...' : s);
  });

  return (
    <View style={styles.slideCardList}>
      {concise.map((item, i) => (
        <View key={i} style={[styles.slideCardItem, styles.slideCardItemAccent]}>
          <View style={styles.slideCardAccentRed} />
          <View style={styles.slideCardNumberBgAccent}>
            <Text style={[styles.slideCardNumber, { color: Colors.accent }]}>{i + 1}</Text>
          </View>
          <Text style={styles.slideCardItemText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── CONDENSED NUMBERS SLIDE ────────────────────────────────────────────────────

function NumbersContent({ analysis, durationSeconds }: { analysis: AnalysisResult; durationSeconds: number | null }) {
  const dropColor = analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error;

  return (
    <View style={styles.numbersContainer}>
      {/* Big punch count + PPM */}
      <View style={styles.numbersBigRow}>
        <Text style={styles.numbersBigValue}>{analysis.punch_count}</Text>
        <View style={styles.numbersBigSuffix}>
          <Text style={styles.numbersBigLabel}>PUNCHES</Text>
          <Text style={styles.numbersPpmText}>{analysis.punches_per_minute.toFixed(0)} PPM</Text>
        </View>
      </View>

      {/* Metric bars */}
      <View style={styles.numbersMetrics}>
        <NumbersMetricBar label="Accuracy" value={analysis.accuracy_pct} color={analysis.accuracy_pct >= 70 ? Colors.success : analysis.accuracy_pct >= 50 ? Colors.warning : Colors.error} suffix="%" />
        <NumbersMetricBar label="Clean Contact" value={analysis.clean_contact_rate} color={analysis.clean_contact_rate >= 60 ? Colors.success : Colors.warning} suffix="%" />
        <NumbersMetricBar label="Combos" value={analysis.combo_count} color="#AF52DE" max={Math.max(analysis.combo_count, 20)} suffix="" showRaw />
        <NumbersMetricBar label="Fatigue Drop" value={analysis.fatigue_drop_pct} color={dropColor} suffix="%" invert />
      </View>

      {/* Punch breakdown */}
      {analysis.punch_breakdown && (
        <PunchBreakdownRow breakdown={analysis.punch_breakdown} />
      )}
    </View>
  );
}

function NumbersMetricBar({ label, value, color, suffix, max, invert, showRaw }: {
  label: string; value: number; color: string; suffix: string; max?: number; invert?: boolean; showRaw?: boolean;
}) {
  const displayMax = max ?? 100;
  const pct = invert ? Math.max(0, 100 - value) : Math.min((value / displayMax) * 100, 100);
  return (
    <View style={styles.numbersMetricRow}>
      <Text style={styles.numbersMetricLabel}>{label}</Text>
      <View style={styles.numbersMetricTrack}>
        <View style={[styles.numbersMetricFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.numbersMetricValue, { color }]}>
        {showRaw ? value : `${value}${suffix}`}
      </Text>
    </View>
  );
}

// ─── SCORE SLIDE ────────────────────────────────────────────────────────────────

function ScoreContent({ rating, ratingBreakdown }: { rating: number; ratingBreakdown: RatingBreakdown | RoundRatingBreakdown | null }) {
  const tier = getRatingTier(rating);
  const normalized = normalizeBreakdown(ratingBreakdown);

  const size = 210;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = (size - strokeWidth * 2) / 2 - 16;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(rating / 1000, 1);
  const dashOffset = circumference * (1 - progress);

  const groups = normalized ? [
    { label: 'OFF', value: normalized.groups.offense, color: GroupColors.offense },
    { label: 'DEF', value: normalized.groups.defense, color: GroupColors.defense },
    { label: 'COND', value: normalized.groups.conditioning, color: GroupColors.conditioning },
  ] : [];

  return (
    <View style={styles.scoreContainer}>
      {/* Fighter Score with circular progress */}
      <View style={styles.ringContainer}>
        <Svg width={size} height={size}>
          {/* Background track */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Filled progress arc */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={tier.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        </Svg>
        {/* Score text centered inside the ring */}
        <View style={[styles.ringCenter, { position: 'absolute' }]}>
          <Text style={[styles.scoreRating, { color: tier.color }]}>{rating}</Text>
          <View style={[styles.scoreTierBadge, { backgroundColor: tier.color + '15' }]}>
            <Text style={[styles.scoreTierText, { color: tier.color }]}>{tier.label.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Group score cards */}
      {groups.length > 0 && (
        <View style={styles.groupScoreCards}>
          {groups.map((g) => (
            <View key={g.label} style={styles.groupScoreCard}>
              <View style={[styles.groupScoreAccent, { backgroundColor: g.color }]} />
              <Text style={styles.groupScoreLabel}>{g.label}</Text>
              <Text style={[styles.groupScoreValue, { color: g.color }]}>{g.value}</Text>
              <View style={styles.groupScoreBarTrack}>
                <View style={[styles.groupScoreBarFill, { width: `${g.value}%`, backgroundColor: g.color }]} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── PUNCH COUNT SLIDE (simplified) ─────────────────────────────────────────────

function PunchCountContent({ analysis, durationSeconds }: { analysis: AnalysisResult; durationSeconds: number | null }) {
  const curve = analysis.fatigue_curve || [];
  const maxPPM = Math.max(...curve, 1);
  const barCount = curve.length;

  const chartW = CHART_WIDTH;
  const chartH = CHART_HEIGHT;
  const padding = { top: 30, right: 15, bottom: 35, left: 40 };
  const graphW = chartW - padding.left - padding.right;
  const graphH = chartH - padding.top - padding.bottom;
  const barGap = Math.max(4, graphW * 0.08 / Math.max(barCount, 1));
  const barWidth = barCount > 0 ? (graphW - (barCount + 1) * barGap) / barCount : 0;

  // Y-axis ticks
  const yTicks = [0, Math.round(maxPPM / 2), Math.round(maxPPM)];

  return (
    <View style={styles.chartContainer}>
      {/* Big number */}
      <View style={styles.bigNumberRow}>
        <Text style={styles.bigNumber}>{analysis.punch_count}</Text>
        <Text style={styles.bigNumberUnit}>PUNCHES</Text>
      </View>

      {/* Simple PPM stat */}
      <View style={styles.simplePpmRow}>
        <Text style={styles.simplePpmValue}>{analysis.punches_per_minute.toFixed(0)}</Text>
        <Text style={styles.simplePpmLabel}>punches/min</Text>
      </View>

      {/* Bar chart */}
      {barCount > 0 && (
        <View style={styles.chartWrapper}>
          <Svg width={chartW} height={chartH}>
            <Defs>
              <LinearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#4ADE80" stopOpacity="1" />
                <Stop offset="1" stopColor="#16A34A" stopOpacity="0.8" />
              </LinearGradient>
            </Defs>

            {/* Grid lines */}
            {yTicks.map((tick) => {
              const y = padding.top + graphH - (tick / maxPPM) * graphH;
              return (
                <React.Fragment key={tick}>
                  <Line x1={padding.left} y1={y} x2={chartW - padding.right} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
                  <SvgText x={padding.left - 8} y={y + 4} fontSize={10} fill={Colors.textMuted} textAnchor="end" fontWeight="600">
                    {tick}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {/* Y-axis label */}
            <SvgText x={padding.left - 8} y={padding.top - 12} fontSize={9} fill={Colors.textMuted} textAnchor="end" fontWeight="700" letterSpacing={1}>
              PPM
            </SvgText>

            {/* Bars */}
            {curve.map((ppm, i) => {
              const x = padding.left + barGap + i * (barWidth + barGap);
              const barH = (ppm / maxPPM) * graphH;
              const y = padding.top + graphH - barH;

              return (
                <React.Fragment key={i}>
                  <Rect x={x} y={y} width={barWidth} height={barH} rx={BAR_RADIUS} fill="url(#barGrad)" />
                  {/* Interval label */}
                  <SvgText x={x + barWidth / 2} y={chartH - padding.bottom + 18} fontSize={10} fill={Colors.textMuted} textAnchor="middle" fontWeight="600">
                    {i + 1}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {/* X-axis label */}
            <SvgText x={padding.left + graphW / 2} y={chartH - 2} fontSize={9} fill={Colors.textMuted} textAnchor="middle" fontWeight="700" letterSpacing={1}>
              INTERVAL (15s each)
            </SvgText>
          </Svg>
        </View>
      )}
    </View>
  );
}

// ─── PUNCH BREAKDOWN ROW ────────────────────────────────────────────────────────

function PunchBreakdownRow({ breakdown }: { breakdown: PunchBreakdown }) {
  const items = [
    { label: 'JAB', value: breakdown.jabs, color: '#007AFF' },
    { label: 'CROSS', value: breakdown.crosses, color: Colors.accent },
    { label: 'HOOK', value: breakdown.hooks, color: '#AF52DE' },
    { label: 'UPPER', value: breakdown.uppercuts, color: Colors.gold },
    { label: 'BODY', value: breakdown.body_shots, color: Colors.success },
  ];

  return (
    <View style={styles.punchBreakdownRow}>
      {items.map((item) => (
        <View key={item.label} style={styles.punchBreakdownCard}>
          <Text style={styles.punchBreakdownValue}>{item.value}</Text>
          <Text style={styles.punchBreakdownLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── ACCURACY SLIDE ─────────────────────────────────────────────────────────────

function AccuracyContent({ analysis }: { analysis: AnalysisResult }) {
  const size = 140;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = analysis.accuracy_pct / 100;
  const dashOffset = circumference * (1 - progress);
  const color = analysis.accuracy_pct >= 70 ? Colors.success : analysis.accuracy_pct >= 50 ? Colors.warning : Colors.error;

  return (
    <View style={styles.accuracyContainer}>
      {/* Accuracy ring */}
      <View style={[styles.ringContainer, { width: size, height: size }]}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="accGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="1" />
              <Stop offset="1" stopColor={color} stopOpacity="0.6" />
            </LinearGradient>
          </Defs>
          <Circle cx={center} cy={center} r={radius} stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} fill="none" />
          <Circle cx={center} cy={center} r={radius} stroke="url(#accGrad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" transform={`rotate(-90 ${center} ${center})`} />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={[styles.ringBigText, { color }]}>{analysis.accuracy_pct}%</Text>
          <Text style={styles.ringSmallText}>ACCURACY</Text>
        </View>
      </View>

      {/* Clean contact */}
      <View style={styles.accuracyCards}>
        <View style={styles.accuracyCard}>
          <Text style={styles.accuracyCardValue}>{analysis.accuracy_pct}%</Text>
          <Text style={styles.accuracyCardLabel}>Punch Accuracy</Text>
          <View style={[styles.accuracyIndicator, { backgroundColor: color + '20' }]}>
            <Text style={[styles.accuracyIndicatorText, { color }]}>{getMetricGrade(analysis.accuracy_pct)}</Text>
          </View>
        </View>

        <View style={styles.accuracyCard}>
          <Text style={styles.accuracyCardValue}>{analysis.clean_contact_rate}%</Text>
          <Text style={styles.accuracyCardLabel}>Clean Contact</Text>
          <View style={[styles.accuracyIndicator, { backgroundColor: (analysis.clean_contact_rate >= 60 ? Colors.success : Colors.warning) + '20' }]}>
            <Text style={[styles.accuracyIndicatorText, { color: analysis.clean_contact_rate >= 60 ? Colors.success : Colors.warning }]}>
              {getMetricGrade(analysis.clean_contact_rate)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ─── OUTPUT SLIDE (BAG WORK) ────────────────────────────────────────────────────

function OutputContent({ analysis }: { analysis: AnalysisResult }) {
  const ppm = Math.round(analysis.punches_per_minute);
  const ppmColor = ppm >= 80 ? Colors.success : ppm >= 50 ? Colors.warning : Colors.error;

  // Volume consistency from fatigue curve
  let consistency = 60;
  const curve = analysis.fatigue_curve || [];
  if (curve.length >= 3) {
    const avg = curve.reduce((a, v) => a + v, 0) / curve.length;
    if (avg > 0) {
      const variance = curve.reduce((a, v) => a + Math.pow(v - avg, 2), 0) / curve.length;
      const cv = Math.sqrt(variance) / avg;
      consistency = Math.max(0, Math.min(99, Math.round(99 * (1 - cv * 2))));
    }
  }
  const consistencyColor = consistency >= 70 ? Colors.success : consistency >= 45 ? Colors.warning : Colors.error;

  const size = 140;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(ppm / 110, 1); // 110 PPM = bag ceiling
  const dashOffset = circumference * (1 - progress);

  return (
    <View style={styles.accuracyContainer}>
      {/* PPM ring */}
      <View style={[styles.ringContainer, { width: size, height: size }]}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="outGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={ppmColor} stopOpacity="1" />
              <Stop offset="1" stopColor={ppmColor} stopOpacity="0.6" />
            </LinearGradient>
          </Defs>
          <Circle cx={center} cy={center} r={radius} stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} fill="none" />
          <Circle cx={center} cy={center} r={radius} stroke="url(#outGrad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" transform={`rotate(-90 ${center} ${center})`} />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={[styles.ringBigText, { color: ppmColor }]}>{ppm}</Text>
          <Text style={styles.ringSmallText}>PPM</Text>
        </View>
      </View>

      {/* Stats cards */}
      <View style={styles.accuracyCards}>
        <View style={styles.accuracyCard}>
          <Text style={styles.accuracyCardValue}>{analysis.punch_count}</Text>
          <Text style={styles.accuracyCardLabel}>Total Punches</Text>
          <View style={[styles.accuracyIndicator, { backgroundColor: ppmColor + '20' }]}>
            <Text style={[styles.accuracyIndicatorText, { color: ppmColor }]}>{getMetricGrade(Math.min(99, Math.round(ppm / 110 * 99)))}</Text>
          </View>
        </View>

        <View style={styles.accuracyCard}>
          <Text style={styles.accuracyCardValue}>{consistency}%</Text>
          <Text style={styles.accuracyCardLabel}>Consistency</Text>
          <View style={[styles.accuracyIndicator, { backgroundColor: consistencyColor + '20' }]}>
            <Text style={[styles.accuracyIndicatorText, { color: consistencyColor }]}>
              {getMetricGrade(consistency)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ─── CONDITIONING SLIDE ─────────────────────────────────────────────────────────

function ConditioningContent({ analysis }: { analysis: AnalysisResult }) {
  const curve = analysis.fatigue_curve || [];
  const dropColor = analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error;

  const chartW = CHART_WIDTH;
  const chartH = 160;
  const padding = { top: 20, right: 15, bottom: 30, left: 40 };
  const graphW = chartW - padding.left - padding.right;
  const graphH = chartH - padding.top - padding.bottom;

  const maxPPM = Math.max(...curve, 1);
  const minPPM = Math.min(...curve, 0);
  const range = maxPPM - minPPM || 1;

  const points = curve
    .map((ppm, i) => {
      const x = padding.left + (i / Math.max(curve.length - 1, 1)) * graphW;
      const y = padding.top + (1 - (ppm - minPPM) / range) * graphH;
      return `${x},${y}`;
    })
    .join(' ');

  // Calculate halves
  const midpoint = Math.floor(curve.length / 2);
  const firstHalfAvg = curve.length > 0 ? curve.slice(0, midpoint || 1).reduce((a, b) => a + b, 0) / (midpoint || 1) : 0;
  const secondHalfAvg = curve.length > 0 ? curve.slice(midpoint).reduce((a, b) => a + b, 0) / (curve.length - midpoint || 1) : 0;

  return (
    <View style={styles.conditioningContainer}>
      {/* Drop indicator */}
      <View style={[styles.dropBadge, { backgroundColor: dropColor + '18' }]}>
        <Text style={[styles.dropBadgeText, { color: dropColor }]}>
          {analysis.fatigue_drop_pct <= 15 ? 'STRONG' : analysis.fatigue_drop_pct <= 30 ? 'MODERATE' : 'HIGH'} FATIGUE
        </Text>
        <Text style={[styles.dropBadgeValue, { color: dropColor }]}>
          {analysis.fatigue_drop_pct}% drop
        </Text>
      </View>

      {/* Line chart */}
      {curve.length > 1 && (
        <View style={styles.chartWrapper}>
          <Svg width={chartW} height={chartH}>
            <Defs>
              <LinearGradient id="condLine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={Colors.success} stopOpacity="1" />
                <Stop offset="1" stopColor={dropColor} stopOpacity="1" />
              </LinearGradient>
            </Defs>

            {/* Grid */}
            {[0.25, 0.5, 0.75].map((pct) => (
              <Line key={pct} x1={padding.left} y1={padding.top + pct * graphH} x2={chartW - padding.right} y2={padding.top + pct * graphH} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
            ))}

            {/* Y labels */}
            <SvgText x={padding.left - 8} y={padding.top + 4} fontSize={10} fill={Colors.textMuted} textAnchor="end">{Math.round(maxPPM)}</SvgText>
            <SvgText x={padding.left - 8} y={padding.top + graphH + 4} fontSize={10} fill={Colors.textMuted} textAnchor="end">{Math.round(minPPM)}</SvgText>

            {/* Curve */}
            <Polyline points={points} fill="none" stroke={dropColor} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

            {/* Start/End dots */}
            {curve.length > 0 && (
              <>
                <Circle cx={padding.left} cy={padding.top + (1 - (curve[0] - minPPM) / range) * graphH} r={4} fill={Colors.success} />
                <Circle cx={padding.left + graphW} cy={padding.top + (1 - (curve[curve.length - 1] - minPPM) / range) * graphH} r={4} fill={dropColor} />
              </>
            )}

            {/* X labels */}
            {curve.map((_, i) => (
              <SvgText key={i} x={padding.left + (i / Math.max(curve.length - 1, 1)) * graphW} y={chartH - 5} fontSize={9} fill={Colors.textMuted} textAnchor="middle">
                {(i + 1) * 15}s
              </SvgText>
            ))}
          </Svg>
        </View>
      )}

      {/* Comparison */}
      <View style={styles.comparisonRow}>
        <View style={styles.comparisonBlock}>
          <Text style={styles.comparisonLabel}>FIRST HALF</Text>
          <Text style={[styles.comparisonValue, { color: Colors.success }]}>{firstHalfAvg.toFixed(0)}</Text>
          <Text style={styles.comparisonUnit}>PPM</Text>
        </View>
        <View style={styles.comparisonDivider}>
          <IconSymbol name="arrow.right" size={16} color={Colors.textMuted} />
        </View>
        <View style={styles.comparisonBlock}>
          <Text style={styles.comparisonLabel}>SECOND HALF</Text>
          <Text style={[styles.comparisonValue, { color: dropColor }]}>{secondHalfAvg.toFixed(0)}</Text>
          <Text style={styles.comparisonUnit}>PPM</Text>
        </View>
      </View>
    </View>
  );
}

// ─── COMBO SLIDE ────────────────────────────────────────────────────────────────

function ComboContent({ analysis }: { analysis: AnalysisResult }) {
  const pb = analysis.punch_breakdown;
  const maxPunch = pb ? Math.max(pb.jabs, pb.crosses, pb.hooks, pb.uppercuts, pb.body_shots, 1) : 1;

  const punchTypes = pb ? [
    { label: 'Jab', value: pb.jabs },
    { label: 'Cross', value: pb.crosses },
    { label: 'Hook', value: pb.hooks },
    { label: 'Uppercut', value: pb.uppercuts },
    { label: 'Body', value: pb.body_shots },
  ] : [];

  return (
    <View style={styles.comboContainer}>
      {/* Big combo count */}
      <View style={styles.comboBigDisplay}>
        <Text style={styles.comboBigNumber}>{analysis.combo_count}</Text>
        <Text style={styles.comboBigLabel}>COMBOS THROWN</Text>
      </View>

      {/* Combo stat cards */}
      <View style={styles.comboStatCards}>
        <View style={styles.comboStatCard}>
          <Text style={styles.comboStatValue}>{analysis.avg_combo_length.toFixed(1)}</Text>
          <Text style={styles.comboStatLabel}>AVG LENGTH</Text>
        </View>
        <View style={styles.comboStatCard}>
          <Text style={styles.comboStatValue}>{analysis.punch_count}</Text>
          <Text style={styles.comboStatLabel}>PUNCHES</Text>
        </View>
        <View style={styles.comboStatCard}>
          <Text style={styles.comboStatValue}>{analysis.clean_contact_rate}%</Text>
          <Text style={styles.comboStatLabel}>CLEAN</Text>
        </View>
      </View>

      {/* Punch type breakdown */}
      {punchTypes.length > 0 && (
        <View style={styles.comboPunchBreakdown}>
          <Text style={styles.comboPunchBreakdownTitle}>PUNCH MIX</Text>
          {punchTypes.map((p) => (
            <View key={p.label} style={styles.comboPunchRow}>
              <Text style={styles.comboPunchLabel}>{p.label}</Text>
              <View style={styles.comboPunchBarTrack}>
                <View style={[styles.comboPunchBarFill, { width: `${(p.value / maxPunch) * 100}%` }]} />
              </View>
              <Text style={styles.comboPunchValue}>{p.value}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ComboMetricBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <View style={styles.comboMetricRow}>
      <Text style={styles.comboMetricLabel}>{label}</Text>
      <View style={styles.comboMetricTrack}>
        <View style={[styles.comboMetricFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.comboMetricValue, { color }]}>{typeof value === 'number' && value % 1 !== 0 ? value.toFixed(1) : value}</Text>
    </View>
  );
}

// ─── DEFENSE SLIDE ──────────────────────────────────────────────────────────────

function DefenseContent({ analysis }: { analysis: AnalysisResult }) {
  return (
    <View style={styles.defenseContainer}>
      <View style={styles.defenseCards}>
        {analysis.defense_slips !== null && (
          <View style={styles.defenseCard}>
            <View style={[styles.defenseIconBg, { backgroundColor: 'rgba(0,122,255,0.12)' }]}>
              <IconSymbol name="figure.boxing" size={28} color="#007AFF" />
            </View>
            <Text style={styles.defenseCardValue}>{analysis.defense_slips}</Text>
            <Text style={styles.defenseCardLabel}>SLIPS</Text>
            <Text style={styles.defenseCardDesc}>Head movement evasions</Text>
          </View>
        )}

        {analysis.defense_guard_drops !== null && (
          <View style={styles.defenseCard}>
            <View style={[styles.defenseIconBg, { backgroundColor: GroupColors.defense + '18' }]}>
              <IconSymbol name="shield.fill" size={28} color={GroupColors.defense} />
            </View>
            <Text style={[styles.defenseCardValue, { color: GroupColors.defense }]}>
              {analysis.defense_guard_drops}
            </Text>
            <Text style={styles.defenseCardLabel}>GUARD DROPS</Text>
            <Text style={styles.defenseCardDesc}>Times guard lowered</Text>
          </View>
        )}
      </View>

      {analysis.footwork_score !== null && (
        <View style={styles.footworkRow}>
          <Text style={styles.footworkLabel}>Footwork Score</Text>
          <View style={styles.footworkBarTrack}>
            <View style={[styles.footworkBarFill, { width: `${analysis.footwork_score}%` }]} />
          </View>
          <Text style={styles.footworkValue}>{analysis.footwork_score}</Text>
        </View>
      )}

      {analysis.defensive_responsibility != null && (
        <View style={styles.footworkRow}>
          <Text style={styles.footworkLabel}>Def. Discipline</Text>
          <View style={styles.footworkBarTrack}>
            <View style={[styles.footworkBarFill, { width: `${analysis.defensive_responsibility}%`, backgroundColor: analysis.defensive_responsibility >= 60 ? Colors.success : Colors.warning }]} />
          </View>
          <Text style={[styles.footworkValue, { color: analysis.defensive_responsibility >= 60 ? Colors.success : Colors.warning }]}>{analysis.defensive_responsibility}</Text>
        </View>
      )}
    </View>
  );
}

// ─── RING IQ SLIDE ──────────────────────────────────────────────────────────────

function RingIQContent({ analysis, roundType }: { analysis: AnalysisResult; roundType: RoundType }) {
  return (
    <View style={styles.ringIQContainer}>
      {/* Timing score */}
      {analysis.timing_score != null && (
        <View style={styles.ringIQCard}>
          <View style={styles.ringIQCardHeader}>
            <View style={[styles.ringIQDot, { backgroundColor: '#5AC8FA' }]} />
            <Text style={styles.ringIQCardTitle}>TIMING</Text>
          </View>
          <View style={styles.ringIQScoreRow}>
            <Text style={[styles.ringIQBigValue, { color: '#5AC8FA' }]}>{analysis.timing_score}</Text>
            <View style={styles.ringIQBarTrack}>
              <View style={[styles.ringIQBarFill, { width: `${analysis.timing_score}%`, backgroundColor: '#5AC8FA' }]} />
            </View>
          </View>
          <Text style={styles.ringIQCardDesc}>Shot selection & rhythm</Text>
        </View>
      )}

      {/* Defensive responsibility */}
      {analysis.defensive_responsibility != null && (
        <View style={styles.ringIQCard}>
          <View style={styles.ringIQCardHeader}>
            <View style={[styles.ringIQDot, { backgroundColor: '#4ECDC4' }]} />
            <Text style={styles.ringIQCardTitle}>DEFENSIVE DISCIPLINE</Text>
          </View>
          <View style={styles.ringIQScoreRow}>
            <Text style={[styles.ringIQBigValue, { color: '#4ECDC4' }]}>{analysis.defensive_responsibility}</Text>
            <View style={styles.ringIQBarTrack}>
              <View style={[styles.ringIQBarFill, { width: `${analysis.defensive_responsibility}%`, backgroundColor: '#4ECDC4' }]} />
            </View>
          </View>
          <Text style={styles.ringIQCardDesc}>Guard return & chin protection</Text>
        </View>
      )}

      {/* Sparring-only: Generalship + Pressure */}
      {roundType === 'sparring' && analysis.ring_generalship_score != null && (
        <View style={styles.ringIQCard}>
          <View style={styles.ringIQCardHeader}>
            <View style={[styles.ringIQDot, { backgroundColor: '#70D7FF' }]} />
            <Text style={styles.ringIQCardTitle}>RING GENERALSHIP</Text>
          </View>
          <View style={styles.ringIQScoreRow}>
            <Text style={[styles.ringIQBigValue, { color: '#70D7FF' }]}>{analysis.ring_generalship_score}</Text>
            <View style={styles.ringIQBarTrack}>
              <View style={[styles.ringIQBarFill, { width: `${analysis.ring_generalship_score}%`, backgroundColor: '#70D7FF' }]} />
            </View>
          </View>
          <Text style={styles.ringIQCardDesc}>Ring control & positioning</Text>
        </View>
      )}

      {roundType === 'sparring' && analysis.pressure_score != null && (
        <View style={styles.ringIQCard}>
          <View style={styles.ringIQCardHeader}>
            <View style={[styles.ringIQDot, { backgroundColor: '#48B9C7' }]} />
            <Text style={styles.ringIQCardTitle}>PRESSURE</Text>
          </View>
          <View style={styles.ringIQScoreRow}>
            <Text style={[styles.ringIQBigValue, { color: '#48B9C7' }]}>{analysis.pressure_score}</Text>
            <View style={styles.ringIQBarTrack}>
              <View style={[styles.ringIQBarFill, { width: `${analysis.pressure_score}%`, backgroundColor: '#48B9C7' }]} />
            </View>
          </View>
          <Text style={styles.ringIQCardDesc}>Effective aggression & pace control</Text>
        </View>
      )}

      {/* Stance switches */}
      {analysis.stance_switches != null && analysis.stance_switches > 0 && (
        <View style={styles.stanceSwitchRow}>
          <Text style={styles.stanceSwitchLabel}>Stance Switches</Text>
          <Text style={styles.stanceSwitchValue}>{analysis.stance_switches}</Text>
        </View>
      )}
    </View>
  );
}

// ─── SUMMARY SLIDE ──────────────────────────────────────────────────────────────

function SummaryContent({ analysis, rating, onTrain }: { analysis: AnalysisResult; rating: number; onTrain?: () => void }) {
  const tier = getRatingTier(rating);
  const fullText = analysis.judge_summary || '';
  const briefText = fullText.length > 120 ? fullText.slice(0, 120).trimEnd() + '...' : fullText;

  return (
    <View style={styles.summaryContainer}>
      {/* Final rating */}
      <View style={styles.summaryRating}>
        <Text style={styles.summaryRatingLabel}>FINAL SCORE</Text>
        <Text style={[styles.summaryRatingValue, { color: tier.color }]}>{rating}</Text>
        <View style={[styles.summaryTierBadge, { backgroundColor: tier.color + '18' }]}>
          <Text style={[styles.summaryTierText, { color: tier.color }]}>{tier.label}</Text>
        </View>
      </View>

      {/* Judge assessment text */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryText}>{briefText}</Text>
        {fullText.length > 120 && (
          <Text style={styles.summaryMoreHint}>See full assessment in Full Results</Text>
        )}
      </View>

      {/* Train CTA */}
      {onTrain && (
        <TouchableOpacity style={styles.trainCta} onPress={onTrain} activeOpacity={0.8}>
          <Text style={styles.trainCtaText}>Start Training</Text>
          <IconSymbol name="arrow.right" size={16} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── FULL RESULTS CONTENT ───────────────────────────────────────────────────────

interface FullResultsProps {
  analysis: AnalysisResult;
  rating: number;
  ratingBreakdown: RatingBreakdown | RoundRatingBreakdown | null;
  roundType: RoundType;
  durationSeconds: number | null;
  onClose: () => void;
  onTrain?: () => void;
  afterCareer?: CareerRatingData | null;
  beforeCareer?: CareerRatingData | null;
  roundDate?: string;
}

function OffenseCard({ score, detail, analysis, roundType, drillRecommendations }: { score: number; detail: DetailedBreakdown; analysis: AnalysisResult; roundType: string; drillRecommendations?: string[] }) {
  const router = useRouter();
  const grade = getMetricGrade(score);
  const color = GroupColors.offense;
  const total = analysis.punch_count || 1;
  const breakdown = analysis.punch_breakdown;
  const punchTypes = breakdown ? [
    { label: 'JAB', count: breakdown.jabs },
    { label: 'CROSS', count: breakdown.crosses },
    { label: 'HOOK', count: breakdown.hooks },
    { label: 'UPPER', count: breakdown.uppercuts },
    { label: 'BODY', count: breakdown.body_shots },
  ].filter(p => p.count > 0) : [];

  return (
    <View style={fr.groupCard}>
      <View style={fr.groupCardHeader}>
        <View style={[fr.groupDot, { backgroundColor: color }]} />
        <Text style={fr.groupCardTitle}>OFFENSE</Text>
        <Text style={[fr.groupCardScore, { color }]}>{score}/99</Text>
      </View>

      {/* Score + grade row */}
      <View style={fr.catScoreRow}>
        <View style={[fr.catIconCircle, { backgroundColor: color + '15' }]}>
          <FlameIcon size={18} />
        </View>
        <Text style={[fr.catBigScore, { color }]}>{score}</Text>
        <View style={[fr.catGradeBadge, { backgroundColor: color + '18' }]}>
          <Text style={[fr.catGradeText, { color }]}>{grade}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={fr.catPunchCount}>{analysis.punch_count}</Text>
        <Text style={fr.catPunchLabel}>punches</Text>
      </View>

      {/* Sub-metric breakdown */}
      <View style={fr.subMetricSection}>
        <SubMetricBar label={getDetailLabel('accuracy', roundType as RoundType)} value={detail.accuracy} color={GroupColors.offense} />
        <SubMetricBar label={getDetailLabel('comboDepth', roundType as RoundType)} value={detail.comboDepth} color={GroupColors.offense} />
      </View>

      {/* Punch type distribution — individual bars */}
      {punchTypes.length > 0 && (
        <View style={fr.punchDistribution}>
          {punchTypes.map((p) => {
            const pct = Math.round((p.count / total) * 100);
            return (
              <View key={p.label} style={fr.punchBarRow}>
                <Text style={fr.punchBarLabel}>{p.label}</Text>
                <View style={fr.punchBarTrack}>
                  <View style={[fr.punchBarFill, { width: `${pct}%` }]} />
                </View>
                <Text style={fr.punchBarCount}>{p.count}</Text>
                <Text style={fr.punchBarPct}>{pct}%</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Quick stats */}
      <View style={fr.catQuickStats}>
        <View style={fr.catQuickStat}>
          <Text style={fr.catQuickValue}>{analysis.accuracy_pct}%</Text>
          <Text style={fr.catQuickLabel}>accuracy</Text>
        </View>
        <View style={fr.catQuickDivider} />
        <View style={fr.catQuickStat}>
          <Text style={fr.catQuickValue}>{analysis.combo_count}</Text>
          <Text style={fr.catQuickLabel}>combos</Text>
        </View>
        <View style={fr.catQuickDivider} />
        <View style={fr.catQuickStat}>
          <Text style={fr.catQuickValue}>{analysis.avg_combo_length.toFixed(1)}</Text>
          <Text style={fr.catQuickLabel}>avg combo</Text>
        </View>
        {analysis.power_shots_landed != null && (
          <>
            <View style={fr.catQuickDivider} />
            <View style={fr.catQuickStat}>
              <Text style={[fr.catQuickValue, { color: Colors.accent }]}>{analysis.power_shots_landed}</Text>
              <Text style={fr.catQuickLabel}>power</Text>
            </View>
          </>
        )}
      </View>

      {/* Recommended drills */}
      {drillRecommendations && drillRecommendations.length > 0 && (() => {
        const offenseDrills = drillRecommendations
          .map(id => getTechniqueById(id))
          .filter(t => t && t.category === 'offense');
        if (offenseDrills.length === 0) return null;
        return (
          <View style={fr.drillLinksSection}>
            <Text style={fr.drillLinksLabel}>RECOMMENDED DRILLS</Text>
            {offenseDrills.map(technique => (
              <TouchableOpacity
                key={technique!.id}
                style={fr.drillLinkRow}
                onPress={() => router.push(`/train/technique/${technique!.id}` as any)}
                activeOpacity={0.7}
              >
                <View style={fr.drillLinkIconBg}>
                  <IconSymbol name="book.fill" size={12} color={GroupColors.offense} />
                </View>
                <Text style={fr.drillLinkText}>{technique!.title}</Text>
                <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        );
      })()}
    </View>
  );
}

function DefenseCard({ score, detail, analysis, drillRecommendations }: { score: number; detail: DetailedBreakdown; analysis: AnalysisResult; drillRecommendations?: string[] }) {
  const router = useRouter();
  const grade = getMetricGrade(score);
  const color = GroupColors.defense;

  // Build highlight items from available data
  const highlights: { icon: string; label: string; value: string }[] = [];
  if (analysis.defense_slips != null) {
    highlights.push({ icon: 'arrow.left.arrow.right', label: 'Slips', value: String(analysis.defense_slips) });
  }
  if (analysis.defense_guard_drops != null) {
    highlights.push({ icon: 'hand.raised.fill', label: 'Guard Drops', value: String(analysis.defense_guard_drops) });
  }
  if (analysis.defensive_responsibility != null) {
    highlights.push({ icon: 'checkmark.shield.fill', label: 'Discipline', value: `${analysis.defensive_responsibility}/99` });
  }

  return (
    <View style={fr.groupCard}>
      <View style={fr.groupCardHeader}>
        <View style={[fr.groupDot, { backgroundColor: color }]} />
        <Text style={fr.groupCardTitle}>DEFENSE</Text>
        <Text style={[fr.groupCardScore, { color }]}>{score}/99</Text>
      </View>

      {/* Score + grade row */}
      <View style={fr.catScoreRow}>
        <View style={[fr.catIconCircle, { backgroundColor: color + '15' }]}>
          <IconSymbol name="shield.fill" size={18} color={color} />
        </View>
        <Text style={[fr.catBigScore, { color }]}>{score}</Text>
        <View style={[fr.catGradeBadge, { backgroundColor: color + '18' }]}>
          <Text style={[fr.catGradeText, { color }]}>{grade}</Text>
        </View>
      </View>

      {/* Sub-metric breakdown */}
      <View style={fr.subMetricSection}>
        <SubMetricBar label="Defensive Awareness" value={detail.headMovement} color={GroupColors.defense} />
        <SubMetricBar label="Footwork & Positioning" value={detail.footwork} color={GroupColors.defense} />
      </View>

      {/* Defense highlights */}
      {highlights.length > 0 && (
        <View style={fr.defenseHighlights}>
          {highlights.map((h, i) => (
            <View key={i} style={fr.defenseHighlightRow}>
              <View style={[fr.defenseHighlightIcon, { backgroundColor: color + '12' }]}>
                <IconSymbol name={h.icon as any} size={14} color={color} />
              </View>
              <Text style={fr.defenseHighlightLabel}>{h.label}</Text>
              <Text style={[fr.defenseHighlightValue, { color: Colors.text }]}>{h.value}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Recommended drills */}
      {drillRecommendations && drillRecommendations.length > 0 && (() => {
        const defenseDrills = drillRecommendations
          .map(id => getTechniqueById(id))
          .filter(t => t && t.category === 'defense');
        if (defenseDrills.length === 0) return null;
        return (
          <View style={fr.drillLinksSection}>
            <Text style={fr.drillLinksLabel}>RECOMMENDED DRILLS</Text>
            {defenseDrills.map(technique => (
              <TouchableOpacity
                key={technique!.id}
                style={fr.drillLinkRow}
                onPress={() => router.push(`/train/technique/${technique!.id}` as any)}
                activeOpacity={0.7}
              >
                <View style={fr.drillLinkIconBg}>
                  <IconSymbol name="book.fill" size={12} color={GroupColors.defense} />
                </View>
                <Text style={fr.drillLinkText}>{technique!.title}</Text>
                <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        );
      })()}
    </View>
  );
}

function ConditioningCard({ score, detail, analysis, durationSeconds, drillRecommendations }: { score: number; detail: DetailedBreakdown; analysis: AnalysisResult; durationSeconds: number | null; drillRecommendations?: string[] }) {
  const router = useRouter();
  const grade = getMetricGrade(score);
  const color = GroupColors.conditioning;
  const dropColor = analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error;
  const hasCurve = analysis.fatigue_curve && analysis.fatigue_curve.length > 0;
  // Use first-half and second-half averages (consistent with how fatigue_drop_pct is calculated)
  const startPPM = hasCurve && analysis.fatigue_curve.length >= 2
    ? (() => {
        const half = Math.floor(analysis.fatigue_curve.length / 2) || 1;
        const firstHalf = analysis.fatigue_curve.slice(0, half);
        return firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
      })()
    : hasCurve ? analysis.fatigue_curve[0] : null;
  const endPPM = hasCurve && analysis.fatigue_curve.length >= 2
    ? (() => {
        const half = Math.floor(analysis.fatigue_curve.length / 2);
        const secondHalf = analysis.fatigue_curve.slice(half);
        return secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
      })()
    : hasCurve ? analysis.fatigue_curve[analysis.fatigue_curve.length - 1] : null;

  return (
    <View style={fr.groupCard}>
      <View style={fr.groupCardHeader}>
        <View style={[fr.groupDot, { backgroundColor: color }]} />
        <Text style={fr.groupCardTitle}>CONDITIONING</Text>
        <Text style={[fr.groupCardScore, { color }]}>{score}/99</Text>
      </View>

      {/* Score + grade row */}
      <View style={fr.catScoreRow}>
        <View style={[fr.catIconCircle, { backgroundColor: color + '15' }]}>
          <IconSymbol name="bolt.fill" size={18} color={color} />
        </View>
        <Text style={[fr.catBigScore, { color }]}>{score}</Text>
        <View style={[fr.catGradeBadge, { backgroundColor: color + '18' }]}>
          <Text style={[fr.catGradeText, { color }]}>{grade}</Text>
        </View>
      </View>

      {/* Sub-metric breakdown */}
      <View style={fr.subMetricSection}>
        <SubMetricBar label="Sustained Intensity" value={detail.endurance} color={GroupColors.conditioning} />
        <SubMetricBar label="Activity Level" value={detail.workRate} color={GroupColors.conditioning} />
      </View>

      {/* Fatigue indicator */}
      <View style={[fr.fatigueBadge, { backgroundColor: dropColor + '12' }]}>
        <View style={fr.fatigueLeft}>
          <View style={[fr.fatigueDot, { backgroundColor: dropColor }]} />
          <Text style={[fr.fatigueBadgeText, { color: dropColor }]}>
            {analysis.fatigue_drop_pct <= 15 ? 'STRONG' : analysis.fatigue_drop_pct <= 30 ? 'MODERATE' : 'HIGH'} FATIGUE
          </Text>
        </View>
        <Text style={[fr.fatigueBadgeValue, { color: dropColor }]}>{analysis.fatigue_drop_pct}% drop</Text>
      </View>

      {/* PPM comparison + duration */}
      <View style={fr.catQuickStats}>
        <View style={fr.catQuickStat}>
          <Text style={fr.catQuickValue}>{analysis.punches_per_minute.toFixed(0)}</Text>
          <Text style={fr.catQuickLabel}>avg PPM</Text>
        </View>
        {startPPM != null && endPPM != null && (
          <>
            <View style={fr.catQuickDivider} />
            <View style={fr.catQuickStat}>
              <Text style={[fr.catQuickValue, { color: Colors.success }]}>{startPPM.toFixed(0)}</Text>
              <Text style={fr.catQuickLabel}>1st half</Text>
            </View>
            <View style={fr.ppmArrow}>
              <IconSymbol name="arrow.right" size={12} color={Colors.textMuted} />
            </View>
            <View style={fr.catQuickStat}>
              <Text style={[fr.catQuickValue, { color: dropColor }]}>{endPPM.toFixed(0)}</Text>
              <Text style={fr.catQuickLabel}>2nd half</Text>
            </View>
          </>
        )}
        {durationSeconds != null && (
          <>
            <View style={fr.catQuickDivider} />
            <View style={fr.catQuickStat}>
              <Text style={fr.catQuickValue}>{Math.floor(durationSeconds / 60)}:{(durationSeconds % 60).toString().padStart(2, '0')}</Text>
              <Text style={fr.catQuickLabel}>duration</Text>
            </View>
          </>
        )}
      </View>

      {/* Recommended drills */}
      {drillRecommendations && drillRecommendations.length > 0 && (() => {
        const condDrills = drillRecommendations
          .map(id => getTechniqueById(id))
          .filter(t => t && t.category === 'conditioning');
        if (condDrills.length === 0) return null;
        return (
          <View style={fr.drillLinksSection}>
            <Text style={fr.drillLinksLabel}>RECOMMENDED DRILLS</Text>
            {condDrills.map(technique => (
              <TouchableOpacity
                key={technique!.id}
                style={fr.drillLinkRow}
                onPress={() => router.push(`/train/technique/${technique!.id}` as any)}
                activeOpacity={0.7}
              >
                <View style={fr.drillLinkIconBg}>
                  <IconSymbol name="book.fill" size={12} color={GroupColors.conditioning} />
                </View>
                <Text style={fr.drillLinkText}>{technique!.title}</Text>
                <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        );
      })()}
    </View>
  );
}

function SubMetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  const grade = getMetricGrade(value);
  return (
    <View style={fr.subMetricRow}>
      <Text style={fr.subMetricLabel}>{label}</Text>
      <View style={fr.subMetricBarTrack}>
        <View style={[fr.subMetricBarFill, { width: `${Math.min(value, 99)}%`, backgroundColor: color }]} />
      </View>
      <Text style={[fr.subMetricScore, { color }]}>{value}</Text>
      <View style={[fr.subMetricGradePill, { backgroundColor: color + '18' }]}>
        <Text style={[fr.subMetricGradeText, { color }]}>{grade}</Text>
      </View>
    </View>
  );
}

// ─── SHARE CARD MODAL ─────────────────────────────────────────────────────────

function ShareCardModal({
  visible,
  onClose,
  rating,
  roundType,
  analysis,
  ratingBreakdown,
  roundDate,
  careerRating,
}: {
  visible: boolean;
  onClose: () => void;
  rating: number;
  roundType: RoundType;
  analysis: AnalysisResult;
  ratingBreakdown: any;
  roundDate: string;
  careerRating: number;
}) {
  const { cardRef, shareCard, sharing } = useShareCard();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={shareStyles.backdrop}>
        <View style={shareStyles.container}>
          <View style={shareStyles.header}>
            <Text style={shareStyles.title}>Share Score Card</Text>
            <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
              <IconSymbol name="xmark" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={shareStyles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <ShareableScoreCard
              ref={cardRef}
              rating={rating}
              roundType={roundType}
              analysis={analysis}
              ratingBreakdown={ratingBreakdown}
              roundDate={roundDate}
              careerRating={careerRating}
            />
          </ScrollView>

          <TouchableOpacity
            style={[shareStyles.shareButton, sharing && { opacity: 0.6 }]}
            onPress={shareCard}
            disabled={sharing}
            activeOpacity={0.7}
          >
            <IconSymbol name="square.and.arrow.up" size={16} color="#fff" />
            <Text style={shareStyles.shareButtonText}>
              {sharing ? 'Preparing...' : 'Share'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const shareStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  scrollContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});

// ─── FULL RESULTS ─────────────────────────────────────────────────────────────

function FullResultsContent({
  analysis,
  rating,
  ratingBreakdown,
  roundType,
  durationSeconds,
  onClose,
  onTrain,
  afterCareer,
  beforeCareer,
  roundDate,
}: FullResultsProps) {
  const [showShareModal, setShowShareModal] = useState(false);
  const tier = getRatingTier(rating);
  const normalized = normalizeBreakdown(ratingBreakdown);
  const dropColor = analysis.fatigue_drop_pct <= 15 ? Colors.success : analysis.fatigue_drop_pct <= 30 ? Colors.warning : Colors.error;
  const hasRingIQ = analysis.timing_score != null || analysis.ring_generalship_score != null || analysis.pressure_score != null || analysis.defensive_responsibility != null;
  const hasCoachingFR = (analysis.strengths && analysis.strengths.length > 0) ||
    (analysis.improvements && analysis.improvements.length > 0);
  const careerRating = afterCareer?.rating ?? 0;
  const careerBreakdown = afterCareer?.breakdown ?? null;
  const careerTier = getRatingTier(careerRating);

  return (
    <View style={fr.container}>
      <SafeAreaView style={fr.safeArea} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={fr.header}>
          <View style={fr.headerHandle} />
          <View style={fr.headerRow}>
            <Text style={fr.headerTitle}>Full Results</Text>
            <TouchableOpacity style={fr.headerClose} onPress={onClose} activeOpacity={0.7}>
              <IconSymbol name="xmark" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={fr.scroll}
          contentContainerStyle={fr.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Hero Score ── */}
          <View style={fr.heroCard}>
            <Text style={fr.heroLabel}>ROUND RATING</Text>
            <Text style={[fr.heroRating, { color: tier.color }]}>{rating}</Text>
            <View style={[fr.heroTierBadge, { backgroundColor: tier.color + '15' }]}>
              <Text style={[fr.heroTierText, { color: tier.color }]}>{tier.label}</Text>
            </View>
            {/* Group summary bars inside hero */}
            {normalized && (
              <View style={fr.heroGroups}>
                {([
                  { key: 'offense' as const, label: 'Offense', color: GroupColors.offense },
                  { key: 'defense' as const, label: 'Defense', color: GroupColors.defense },
                  { key: 'conditioning' as const, label: 'Conditioning', color: GroupColors.conditioning },
                ]).map(g => (
                  <View key={g.key} style={fr.heroGroupRow}>
                    <Text style={fr.heroGroupLabel}>{g.label}</Text>
                    <View style={fr.heroGroupBarTrack}>
                      <View style={[fr.heroGroupBarFill, { width: `${normalized.groups[g.key]}%`, backgroundColor: g.color }]} />
                    </View>
                    <Text style={[fr.heroGroupValue, { color: g.color }]}>{normalized.groups[g.key]}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* ── Coach's Debrief (collapsible) ── */}
          {hasCoachingFR && analysis.judge_summary && (
            <CoachDebriefCollapsible summary={analysis.judge_summary} />
          )}

          {/* ── What Worked (collapsible) ── */}
          {hasCoachingFR && analysis.strengths && analysis.strengths.length > 0 && (
            <WhatWorkedCollapsible strengths={analysis.strengths} />
          )}

          {/* ── Improvements + Drill Links ── */}
          {hasCoachingFR && analysis.improvements && analysis.improvements.length > 0 && (
            <FullResultsImprovements analysis={analysis} />
          )}

          {/* ── Category Score Cards ── */}
          {normalized && (
            <OffenseCard score={normalized.groups.offense} detail={normalized.detail} analysis={analysis} roundType={roundType} drillRecommendations={analysis.drill_recommendations || []} />
          )}
          {normalized && (
            <DefenseCard score={normalized.groups.defense} detail={normalized.detail} analysis={analysis} drillRecommendations={analysis.drill_recommendations || []} />
          )}
          {normalized && (
            <ConditioningCard score={normalized.groups.conditioning} detail={normalized.detail} analysis={analysis} durationSeconds={durationSeconds} drillRecommendations={analysis.drill_recommendations || []} />
          )}

          {/* ── Ring IQ ── */}
          {hasRingIQ && (
            <View style={fr.groupCard}>
              <View style={fr.groupCardHeader}>
                <View style={[fr.groupDot, { backgroundColor: '#5AC8FA' }]} />
                <Text style={fr.groupCardTitle}>RING IQ</Text>
              </View>
              <View style={fr.groupStatsRow}>
                {analysis.timing_score != null && (
                  <View style={fr.groupStatPill}>
                    <Text style={[fr.groupStatValue, { color: '#5AC8FA' }]}>{analysis.timing_score}</Text>
                    <Text style={fr.groupStatLabel}>Timing</Text>
                  </View>
                )}
                {analysis.defensive_responsibility != null && (
                  <View style={fr.groupStatPill}>
                    <Text style={[fr.groupStatValue, { color: '#4ECDC4' }]}>{analysis.defensive_responsibility}</Text>
                    <Text style={fr.groupStatLabel}>Discipline</Text>
                  </View>
                )}
                {roundType === 'sparring' && analysis.ring_generalship_score != null && (
                  <View style={fr.groupStatPill}>
                    <Text style={[fr.groupStatValue, { color: '#70D7FF' }]}>{analysis.ring_generalship_score}</Text>
                    <Text style={fr.groupStatLabel}>Generalship</Text>
                  </View>
                )}
                {roundType === 'sparring' && analysis.pressure_score != null && (
                  <View style={fr.groupStatPill}>
                    <Text style={[fr.groupStatValue, { color: '#48B9C7' }]}>{analysis.pressure_score}</Text>
                    <Text style={fr.groupStatLabel}>Pressure</Text>
                  </View>
                )}
              </View>
              {analysis.stance_switches != null && analysis.stance_switches > 0 && (
                <View style={fr.groupStatsRow}>
                  <View style={fr.groupStatPill}>
                    <Text style={fr.groupStatValue}>{analysis.stance_switches}</Text>
                    <Text style={fr.groupStatLabel}>Stance Switches</Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* ── Judge's Assessment (hidden when coaching debrief exists) ── */}
          {!hasCoachingFR && (
            <JudgeCollapsible
              summary={analysis.judge_summary}
              roundWinner={analysis.round_winner}
              roundScore={analysis.round_score}
              winnerReasoning={analysis.winner_reasoning}
            />
          )}

          {/* ── Tips to Improve (hidden when AI improvements exist) ── */}
          {!hasCoachingFR && normalized && (
            <TipsCollapsible breakdown={normalized} roundType={roundType} />
          )}

          {/* ── Fighter Rating Impact ── */}
          {careerBreakdown && (
            <View style={fr.groupCard}>
              <View style={fr.groupCardHeader}>
                <View style={[fr.groupDot, { backgroundColor: careerTier.color }]} />
                <Text style={fr.groupCardTitle}>FIGHTER RATING IMPACT</Text>
              </View>
              <View style={fr.ratingRow}>
                <Text style={[fr.ratingValue, { color: careerTier.color }]}>{careerRating}</Text>
                <View style={[fr.tierBadge, { backgroundColor: careerTier.color + '18' }]}>
                  <Text style={[fr.tierText, { color: careerTier.color }]}>{careerTier.label}</Text>
                </View>
                {beforeCareer && (() => {
                  const delta = careerRating - beforeCareer.rating;
                  if (delta === 0) return null;
                  return (
                    <View style={[fr.deltaBadge, {
                      backgroundColor: delta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
                    }]}>
                      <IconSymbol
                        name={delta > 0 ? 'arrow.up' : 'arrow.down'}
                        size={10}
                        color={delta > 0 ? '#34C759' : '#FF3B30'}
                      />
                      <Text style={[fr.deltaBadgeText, {
                        color: delta > 0 ? '#34C759' : '#FF3B30',
                      }]}>
                        {Math.abs(delta)}
                      </Text>
                    </View>
                  );
                })()}
              </View>
              {(['offense', 'defense', 'conditioning'] as (keyof GroupBreakdown)[]).map((key) => {
                const groupColor = key === 'offense' ? GroupColors.offense : key === 'defense' ? GroupColors.defense : GroupColors.conditioning;
                const score = careerBreakdown.groups[key];
                const prevScore = beforeCareer?.breakdown.groups[key];
                const rawDelta = prevScore != null ? score - prevScore : null;
                const delta = rawDelta != null ? Math.round(rawDelta * 10) / 10 : null;
                return (
                  <View key={key} style={fr.impactGroupRow}>
                    <View style={fr.impactGroupLabelRow}>
                      <View style={fr.impactGroupNameRow}>
                        <View style={[fr.impactGroupDot, { backgroundColor: groupColor }]} />
                        <Text style={fr.impactGroupLabel}>{GROUP_LABELS[key]}</Text>
                      </View>
                      <View style={fr.impactGroupScoreRow}>
                        <Text style={fr.impactGroupScore}>{Math.round(score)}</Text>
                        {delta != null && delta !== 0 && (
                          <View style={fr.impactGroupDeltaRow}>
                            <IconSymbol
                              name={delta > 0 ? 'arrow.up' : 'arrow.down'}
                              size={9}
                              color={delta > 0 ? '#34C759' : '#FF3B30'}
                            />
                            <Text style={[fr.impactGroupDelta, {
                              color: delta > 0 ? '#34C759' : '#FF3B30',
                            }]}>
                              {Math.abs(delta)}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <View style={fr.impactGroupTrack}>
                      <View style={[fr.impactGroupFill, {
                        width: `${Math.min(score, 100)}%`,
                        backgroundColor: groupColor,
                      }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Train CTA */}
          {onTrain && (
            <TouchableOpacity style={[styles.trainCta, { marginTop: 8, marginBottom: 12 }]} onPress={onTrain} activeOpacity={0.8}>
              <Text style={styles.trainCtaText}>Start Training</Text>
              <IconSymbol name="arrow.right" size={16} color="#fff" />
            </TouchableOpacity>
          )}

          {/* Share button */}
          <TouchableOpacity
            style={fr.shareButton}
            onPress={() => setShowShareModal(true)}
            activeOpacity={0.7}
          >
            <IconSymbol name="square.and.arrow.up" size={14} color={Colors.textSecondary} />
            <Text style={fr.shareButtonText}>Share Score Card</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>

      {/* Share Score Card Modal */}
      <ShareCardModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        rating={rating}
        roundType={roundType}
        analysis={analysis}
        ratingBreakdown={ratingBreakdown}
        roundDate={roundDate || new Date().toISOString()}
        careerRating={afterCareer?.rating ?? 0}
      />
    </View>
  );
}

// ─── COLLAPSIBLE COACHING SECTIONS ──────────────────────────────────────────────

function CoachDebriefCollapsible({ summary }: { summary: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={fr.tipsCard}>
      <TouchableOpacity style={fr.tipsHeader} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <View style={fr.tipsHeaderLeft}>
          <View style={[fr.tipsIconBg, { backgroundColor: Colors.gold + '18' }]}>
            <IconSymbol name="text.quote" size={13} color={Colors.gold} />
          </View>
          <Text style={fr.tipsTitle}>Judge's Summary</Text>
        </View>
        <IconSymbol name={expanded ? 'chevron.down' : 'chevron.right'} size={14} color={Colors.textMuted} />
      </TouchableOpacity>
      {expanded && (
        <View style={fr.tipsBody}>
          <Text style={fr.judgeText}>{summary}</Text>
        </View>
      )}
    </View>
  );
}

function WhatWorkedCollapsible({ strengths }: { strengths: string[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={fr.tipsCard}>
      <TouchableOpacity style={fr.tipsHeader} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <View style={fr.tipsHeaderLeft}>
          <View style={[fr.tipsIconBg, { backgroundColor: Colors.success + '18' }]}>
            <IconSymbol name="checkmark.circle.fill" size={13} color={Colors.success} />
          </View>
          <Text style={fr.tipsTitle}>What Worked</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {!expanded && (
            <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textMuted }}>{strengths.length}</Text>
          )}
          <IconSymbol name={expanded ? 'chevron.down' : 'chevron.right'} size={14} color={Colors.textMuted} />
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={fr.tipsBody}>
          {strengths.map((s, i) => (
            <View key={i} style={fr.coachingItemRow}>
              <View style={[fr.coachingDot, { backgroundColor: Colors.success }]} />
              <Text style={fr.coachingItemText}>{s}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function FullResultsImprovements({ analysis }: { analysis: AnalysisResult }) {
  const [expanded, setExpanded] = useState(false);
  const router = useRouter();
  const improvements = analysis.improvements || [];
  const drills = analysis.drill_recommendations || [];

  return (
    <View style={fr.tipsCard}>
      <TouchableOpacity style={fr.tipsHeader} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <View style={fr.tipsHeaderLeft}>
          <View style={[fr.tipsIconBg, { backgroundColor: Colors.accent + '18' }]}>
            <IconSymbol name="arrow.up.circle" size={13} color={Colors.accent} />
          </View>
          <Text style={fr.tipsTitle}>What to Work On</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {!expanded && (
            <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textMuted }}>{improvements.length}</Text>
          )}
          <IconSymbol name={expanded ? 'chevron.down' : 'chevron.right'} size={14} color={Colors.textMuted} />
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={fr.tipsBody}>
          {improvements.map((item, i) => (
            <View key={i} style={fr.coachingItemRow}>
              <View style={[fr.coachingDot, { backgroundColor: Colors.accent }]} />
              <Text style={fr.coachingItemText}>{item}</Text>
            </View>
          ))}
          {drills.length > 0 && (
            <View style={fr.drillLinksSection}>
              <Text style={fr.drillLinksLabel}>RECOMMENDED DRILLS</Text>
              {drills.map((id) => {
                const technique = getTechniqueById(id);
                if (!technique) return null;
                return (
                  <TouchableOpacity
                    key={id}
                    style={fr.drillLinkRow}
                    onPress={() => router.push(`/train/technique/${id}` as any)}
                    activeOpacity={0.7}
                  >
                    <View style={fr.drillLinkIconBg}>
                      <IconSymbol name="book.fill" size={12} color={Colors.accent} />
                    </View>
                    <Text style={fr.drillLinkText}>{technique.title}</Text>
                    <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ─── JUDGE'S ASSESSMENT (collapsible) ─────────────────────────────────────────

function JudgeCollapsible({ summary, roundWinner, roundScore, winnerReasoning }: {
  summary: string;
  roundWinner?: 'selected' | 'opponent' | 'draw' | null;
  roundScore?: string | null;
  winnerReasoning?: string | null;
}) {
  const [expanded, setExpanded] = useState(false);

  const verdictLabel = roundWinner === 'selected' ? 'You Win'
    : roundWinner === 'opponent' ? 'Opponent Wins'
    : roundWinner === 'draw' ? 'Draw' : null;
  const verdictColor = roundWinner === 'selected' ? Colors.success
    : roundWinner === 'opponent' ? Colors.error
    : Colors.gold;

  return (
    <View style={fr.tipsCard}>
      <TouchableOpacity
        style={fr.tipsHeader}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={fr.tipsHeaderLeft}>
          <View style={[fr.tipsIconBg, { backgroundColor: 'rgba(255,215,0,0.12)' }]}>
            <IconSymbol name="text.quote" size={13} color={Colors.gold} />
          </View>
          <Text style={fr.tipsTitle}>Judge's Assessment</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {verdictLabel && !expanded && (
            <View style={{ backgroundColor: verdictColor + '18', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: verdictColor }}>{verdictLabel}</Text>
            </View>
          )}
          <IconSymbol
            name={expanded ? 'chevron.down' : 'chevron.right'}
            size={14}
            color={Colors.textMuted}
          />
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={fr.tipsBody}>
          {verdictLabel && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              marginBottom: 12,
              paddingVertical: 10,
              paddingHorizontal: 12,
              backgroundColor: verdictColor + '0A',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: verdictColor + '20',
            }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: verdictColor }}>{verdictLabel}</Text>
                  {roundScore && (
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary }}>{roundScore}</Text>
                  )}
                </View>
                {winnerReasoning && (
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, lineHeight: 17 }}>{winnerReasoning}</Text>
                )}
              </View>
            </View>
          )}
          <Text style={fr.judgeText}>{summary}</Text>
        </View>
      )}
    </View>
  );
}

// ─── TIPS TO IMPROVE ─────────────────────────────────────────────────────────

function TipsCollapsible({ breakdown, roundType }: { breakdown: RoundRatingBreakdown; roundType: RoundType }) {
  const [expanded, setExpanded] = useState(false);
  const tips = useMemo(() => getImprovementTips(breakdown, roundType), [breakdown, roundType]);

  if (tips.length === 0) return null;

  return (
    <View style={fr.tipsCard}>
      <TouchableOpacity
        style={fr.tipsHeader}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={fr.tipsHeaderLeft}>
          <View style={fr.tipsIconBg}>
            <IconSymbol name="lightbulb.fill" size={13} color={Colors.gold} />
          </View>
          <Text style={fr.tipsTitle}>Tips to Improve</Text>
        </View>
        <IconSymbol
          name={expanded ? 'chevron.down' : 'chevron.right'}
          size={14}
          color={Colors.textMuted}
        />
      </TouchableOpacity>
      {expanded && (
        <View style={fr.tipsBody}>
          {tips.map((tip, i) => (
            <View key={i} style={fr.tipRow}>
              <View style={[fr.tipDot, {
                backgroundColor: Colors.gold,
              }]} />
              <Text style={fr.tipText}>{tip.tip}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── SHARED COMPONENTS ──────────────────────────────────────────────────────────

function DataRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.dataRow}>
      <Text style={styles.dataRowLabel}>{label}</Text>
      <Text style={[styles.dataRowValue, highlight && styles.dataRowHighlight]}>{value}</Text>
    </View>
  );
}

// ─── STYLES ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },

  // Top navigation
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },

  // Progress bars
  progressBarContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 4,
  },
  progressBarSegment: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  progressBarActive: {
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topNextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  topNextButtonDone: {
    backgroundColor: Colors.accent,
  },
  topNextText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  topNextTextDone: {
    color: '#fff',
  },

  // Slides
  flatList: {
    flex: 1,
  },
  slide: {
    width: SLIDE_WIDTH,
    flex: 1,
  },
  slideScroll: {
    flex: 1,
  },
  slideScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  slideTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 1.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  slideSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 24,
    lineHeight: 18,
    textAlign: 'center',
  },
  slideBody: {
    marginTop: 8,
  },

  // Bottom bar
  bottomBar: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingBottom: 4,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fullResultsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  fullResultsText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 0.5,
  },

  // Score slide
  scoreContainer: {
    alignItems: 'center',
    gap: 28,
  },
  scoreGlowOuter: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    top: -30,
  },
  scoreGlowInner: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: 30,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 210,
    height: 210,
  },
  ringCenter: {
    alignItems: 'center',
    gap: 6,
  },
  scoreRating: {
    fontSize: 58,
    fontWeight: '900',
    letterSpacing: -3,
  },
  scoreTierBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  scoreTierText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 3,
  },
  groupScoreCards: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  groupScoreCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  groupScoreAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  groupScoreLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  groupScoreValue: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -1,
  },
  groupScoreBarTrack: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  groupScoreBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metricLabel: {
    width: 90,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  metricBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  metricBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  metricValue: {
    width: 30,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },

  // Ring text (accuracy, etc)
  ringBigText: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
  ringSmallText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginTop: 2,
  },

  // Chart
  chartContainer: {
    gap: 16,
  },
  chartWrapper: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 14,
    paddingVertical: 10,
  },
  bigNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 10,
  },
  bigNumber: {
    fontSize: 44,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -2,
  },
  bigNumberUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
  },

  // Simple PPM stat (punch slide simplified)
  simplePpmRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    marginTop: -8,
  },
  simplePpmValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.success,
  },
  simplePpmLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },

  // Data table
  dataTable: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  dataTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dataTableHeaderText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  dataRowLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  dataRowValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  dataRowHighlight: {
    color: Colors.success,
    fontSize: 16,
  },

  // Accuracy
  accuracyContainer: {
    alignItems: 'center',
    gap: 20,
  },
  accuracyCards: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  accuracyCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  accuracyCardValue: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
  },
  accuracyCardLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  accuracyIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginTop: 4,
  },
  accuracyIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Conditioning
  conditioningContainer: {
    gap: 16,
  },
  dropBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  dropBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  dropBadgeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  comparisonBlock: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  comparisonLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 4,
  },
  comparisonValue: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
  },
  comparisonUnit: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  comparisonDivider: {
    paddingHorizontal: 4,
  },

  // Combos
  comboContainer: {
    gap: 18,
  },
  comboBigDisplay: {
    alignItems: 'center',
    gap: 4,
  },
  comboBigNumber: {
    fontSize: 48,
    fontWeight: '900',
    color: '#AF52DE',
    letterSpacing: -2,
  },
  comboBigLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  comboStatCards: {
    flexDirection: 'row',
    gap: 10,
  },
  comboStatCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  comboStatValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
  },
  comboStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  comboPunchBreakdown: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  comboPunchBreakdownTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 2,
  },
  comboPunchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  comboPunchLabel: {
    width: 62,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  comboPunchBarTrack: {
    flex: 1,
    height: 7,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  comboPunchBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#AF52DE',
  },
  comboPunchValue: {
    width: 28,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'right',
  },

  // Defense
  defenseContainer: {
    gap: 16,
  },
  defenseCards: {
    flexDirection: 'row',
    gap: 12,
  },
  defenseCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 18,
    padding: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  defenseIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defenseCardValue: {
    fontSize: 36,
    fontWeight: '900',
    color: Colors.text,
  },
  defenseCardLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  defenseCardDesc: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  footworkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 14,
  },
  footworkLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 100,
  },
  footworkBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  footworkBarFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#007AFF',
  },
  footworkValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#007AFF',
    width: 30,
    textAlign: 'right',
  },

  // Summary
  summaryContainer: {
    gap: 24,
  },
  summaryCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  summaryText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 26,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  summaryMoreHint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 10,
  },
  summaryRating: {
    alignItems: 'center',
    gap: 4,
  },
  summaryRatingLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  summaryRatingValue: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -2,
  },
  summaryTierBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  summaryTierText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  trainCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
  },
  trainCtaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  // Punch Breakdown
  punchBreakdownRow: {
    flexDirection: 'row',
    gap: 6,
  },
  punchBreakdownCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  punchBreakdownValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  punchBreakdownLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 2,
  },

  // Extra stats row (jab %, power shots)
  extraStatsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  extraStatCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  extraStatValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  extraStatLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 2,
  },

  // Ring IQ
  ringIQContainer: {
    gap: 12,
  },
  ringIQCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 6,
  },
  ringIQCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ringIQDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ringIQCardTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  ringIQScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ringIQBigValue: {
    fontSize: 28,
    fontWeight: '900',
    width: 42,
  },
  ringIQBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  ringIQBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  ringIQCardDesc: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  stanceSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  stanceSwitchLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  stanceSwitchValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },

  // Coach's Debrief
  debriefContainer: {
    gap: 20,
    alignItems: 'center',
  },
  debriefIconRow: {
    alignItems: 'center',
  },
  debriefIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,215,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  debriefCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.15)',
    width: '100%',
  },
  debriefText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 26,
    textAlign: 'center',
  },
  debriefMoreHint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },

  // Slide coaching cards (slideshow)
  slideCardList: {
    gap: 10,
  },
  slideCardItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    padding: 14,
    paddingLeft: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  slideCardItemSuccess: {
    backgroundColor: 'rgba(52,199,89,0.06)',
    borderColor: 'rgba(52,199,89,0.15)',
  },
  slideCardItemAccent: {
    backgroundColor: 'rgba(255,59,48,0.06)',
    borderColor: 'rgba(255,59,48,0.12)',
  },
  slideCardAccentSuccess: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: Colors.success,
  },
  slideCardAccentRed: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: Colors.accent,
  },
  slideCardNumberBg: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(52,199,89,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  slideCardNumberBgAccent: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  slideCardNumber: {
    fontSize: 11,
    fontWeight: '800',
  },
  slideCardItemText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 20,
  },

  // Strengths & Improvements (full-size, used in legacy slides)
  coachingListContainer: {
    gap: 12,
  },
  strengthCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(52,199,89,0.06)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.15)',
  },
  strengthIconBg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(52,199,89,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  strengthText: {
    flex: 1,
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 22,
  },
  improvementCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(255,59,48,0.06)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.12)',
  },
  improvementIconBg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  improvementText: {
    flex: 1,
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 22,
  },
  drillLinksSection: {
    marginTop: 4,
    gap: 8,
  },
  drillLinksLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 2,
  },
  drillLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  drillLinkIconBg: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drillLinkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },

  // Condensed Numbers
  numbersContainer: {
    gap: 20,
  },
  numbersBigRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  numbersBigValue: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -2,
  },
  numbersBigSuffix: {
    gap: 2,
  },
  numbersBigLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  numbersPpmText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.success,
  },
  numbersMetrics: {
    gap: 10,
  },
  numbersMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  numbersMetricLabel: {
    width: 100,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  numbersMetricTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  numbersMetricFill: {
    height: '100%',
    borderRadius: 3,
  },
  numbersMetricValue: {
    width: 38,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },
  comboMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  comboMetricLabel: {
    width: 80,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  comboMetricTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  comboMetricFill: {
    height: '100%',
    borderRadius: 3,
  },
  comboMetricValue: {
    width: 38,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },

  // ── Offense Spotlight Slide ──
  spotlightContainer: {
    gap: 18,
  },
  spotlightHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  spotlightHeroPrimary: {
    alignItems: 'center',
    gap: 4,
  },
  spotlightHeroValue: {
    fontSize: 42,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -2,
  },
  spotlightHeroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  spotlightHeroDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  spotlightStatCards: {
    flexDirection: 'row',
    gap: 8,
  },
  spotlightStatCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    paddingVertical: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  spotlightStatValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  spotlightStatLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  spotlightPunchMix: {
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  spotlightSectionLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 4,
  },
  spotlightPunchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spotlightPunchLabel: {
    width: 42,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  spotlightPunchTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  spotlightPunchFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: GroupColors.offense,
  },
  spotlightPunchPct: {
    width: 30,
    fontSize: 11,
    fontWeight: '700',
    color: GroupColors.offense,
    textAlign: 'right',
  },

  // ── Conditioning Check Slide ──
  condCheckContainer: {
    gap: 18,
  },
  condCheckBadge: {
    alignItems: 'center',
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  condCheckBadgeLabel: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },
  condCheckBadgeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  condCheckSparkContainer: {
    gap: 4,
  },
  condCheckSparkWrap: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  condCheckComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  condCheckHalf: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 4,
  },
  condCheckHalfValue: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -1,
  },
  condCheckHalfLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  condCheckArrow: {
    paddingHorizontal: 4,
  },
  condCheckAvgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  condCheckAvgLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  condCheckAvgValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
});

// ─── FULL RESULTS STYLES ────────────────────────────────────────────────────────

const fr = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  headerClose: {
    position: 'absolute',
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },

  // ── Hero Card ──
  heroCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 8,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  heroRating: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -3,
  },
  heroTierBadge: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
  },
  heroTierText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heroGroups: {
    width: '100%',
    gap: 8,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  heroGroupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroGroupLabel: {
    width: 85,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  heroGroupBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  heroGroupBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  heroGroupValue: {
    width: 28,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },

  // ── Group Cards ──
  groupCard: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    gap: 12,
  },
  groupCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  groupCardTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 2,
  },
  groupCardScore: {
    fontSize: 14,
    fontWeight: '800',
  },
  groupCardBody: {
    gap: 10,
    paddingTop: 4,
  },

  // Sub-metric rows
  subMetricSection: {
    gap: 6,
    paddingTop: 4,
    paddingBottom: 4,
  },
  subMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  subMetricLabel: {
    width: 90,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subMetricBarTrack: {
    flex: 1,
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  subMetricBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  subMetricScore: {
    width: 30,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  subMetricGradePill: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    width: 68,
    alignItems: 'center',
  },
  subMetricGradeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Stat pills within group cards
  groupStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  groupStatPill: {
    flex: 1,
    minWidth: 65,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 2,
  },
  groupStatValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  groupStatLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },

  // Category card shared styles
  catScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  catIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBigScore: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -1,
  },
  catGradeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  catGradeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  catPunchCount: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  catPunchLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.3,
  },
  catBarContainer: {
    paddingTop: 2,
  },
  scoreBarTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  catQuickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  catQuickStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  catQuickValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  catQuickLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  catQuickDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 4,
  },
  ppmArrow: {
    paddingHorizontal: 2,
    paddingTop: 0,
  },

  // Offense - punch distribution (individual bars)
  punchDistribution: {
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12,
    padding: 12,
  },
  punchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  punchBarLabel: {
    width: 42,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  punchBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  punchBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  punchBarCount: {
    width: 24,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'right',
  },
  punchBarPct: {
    width: 32,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
    textAlign: 'right',
  },

  // Defense highlights
  defenseHighlights: {
    gap: 8,
  },
  defenseHighlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  defenseHighlightIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defenseHighlightLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  defenseHighlightValue: {
    fontSize: 15,
    fontWeight: '800',
  },

  // Conditioning fatigue extras
  fatigueLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fatigueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Fatigue badge inside conditioning
  fatigueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  fatigueBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  fatigueBadgeValue: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Rating impact
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  ratingValue: {
    fontSize: 40,
    fontWeight: '900',
  },
  tierBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  deltaBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  impactGroupRow: {
    marginBottom: 12,
  },
  impactGroupLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  impactGroupNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  impactGroupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  impactGroupLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  impactGroupScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  impactGroupScore: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  impactGroupDeltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  impactGroupDelta: {
    fontSize: 13,
    fontWeight: '700',
  },
  impactGroupTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  impactGroupFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

  // Share button in full results
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 24,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // Judge card in full results
  judgeCard: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    gap: 12,
  },
  judgeSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  judgeText: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 24,
    fontStyle: 'italic',
  },

  // Tips to Improve
  tipsCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  tipsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipsIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,215,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  tipsBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 20,
  },

  // Coaching items in full results
  coachingItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  coachingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
  },
  coachingItemText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 21,
  },
  drillLinksSection: {
    marginTop: 8,
    gap: 6,
  },
  drillLinksLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 2,
  },
  drillLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  drillLinkIconBg: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drillLinkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },

  // Improvement items (numbered)
  improvementItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    marginBottom: 8,
  },
  improvementNumberBg: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.accent + '18',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  improvementNumber: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.accent,
  },
  improvementText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 21,
    fontWeight: '500',
  },
});
