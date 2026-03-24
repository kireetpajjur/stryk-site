import { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Modal, Pressable, FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, GroupColors } from '@/constants/theme';
import { useRounds, useRound } from '@/hooks/use-rounds';
import { getRatingTier, normalizeBreakdown } from '@/lib/rating';
import { Round, RoundRatingBreakdown } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function CompareRoundsScreen() {
  const router = useRouter();
  const { rounds } = useRounds();
  const [selectedA, setSelectedA] = useState<Round | null>(null);
  const [selectedB, setSelectedB] = useState<Round | null>(null);
  const [pickerSlot, setPickerSlot] = useState<'A' | 'B' | null>(null);

  const comparableRounds = useMemo(() =>
    rounds.filter((r) => r.status === 'completed' && r.rating != null && !r.training_session_id),
    [rounds],
  );

  const a = selectedA;
  const b = selectedB;
  const ready = a && b && a.analysis && b.analysis;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Compare Rounds</Text>
        <View style={s.backBtn} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Round Picker Slots */}
        <View style={s.slotsRow}>
          <RoundSlot
            label="A"
            round={a}
            color={Colors.accent}
            onPress={() => setPickerSlot('A')}
          />
          <View style={s.vsCircle}>
            <Text style={s.vsText}>VS</Text>
          </View>
          <RoundSlot
            label="B"
            round={b}
            color="#007AFF"
            onPress={() => setPickerSlot('B')}
          />
        </View>

        {/* Comparison Results */}
        {ready ? (
          <ComparisonResults a={a!} b={b!} />
        ) : (
          <View style={s.emptyState}>
            <View style={s.emptyIconCircle}>
              <IconSymbol name="arrow.left.arrow.right" size={28} color={Colors.textMuted} />
            </View>
            <Text style={s.emptyTitle}>Select two rounds</Text>
            <Text style={s.emptySubtitle}>
              Tap the slots above to pick rounds and see how your performance has changed
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Round Picker Modal */}
      <Modal visible={pickerSlot !== null} transparent animationType="slide" onRequestClose={() => setPickerSlot(null)}>
        <View style={pk.overlay}>
          <Pressable style={pk.overlayTap} onPress={() => setPickerSlot(null)} />
          <View style={pk.sheet}>
            <View style={pk.handleBar} />
            <Text style={pk.title}>Select Round {pickerSlot}</Text>

            {comparableRounds.length === 0 ? (
              <View style={pk.emptyPicker}>
                <Text style={pk.emptyPickerText}>No analyzed rounds yet</Text>
              </View>
            ) : (
              <FlatList
                data={comparableRounds}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
                renderItem={({ item }) => {
                  const otherId = pickerSlot === 'A' ? selectedB?.id : selectedA?.id;
                  const isOther = otherId === item.id;
                  const tier = getRatingTier(item.rating || 0);
                  const date = new Date(item.created_at).toLocaleDateString([], {
                    month: 'short', day: 'numeric', year: 'numeric',
                  });
                  return (
                    <TouchableOpacity
                      style={[pk.row, isOther && pk.rowDisabled]}
                      activeOpacity={isOther ? 1 : 0.7}
                      onPress={() => {
                        if (isOther) return;
                        if (pickerSlot === 'A') setSelectedA(item);
                        else setSelectedB(item);
                        setPickerSlot(null);
                      }}
                    >
                      <View style={[pk.dot, { backgroundColor: pickerSlot === 'A' ? Colors.accent : '#007AFF' }]} />
                      <View style={pk.rowInfo}>
                        <View style={pk.rowTop}>
                          <Text style={pk.rowType}>{item.type.toUpperCase()}</Text>
                          {isOther && <Text style={pk.otherLabel}>Selected as {pickerSlot === 'A' ? 'B' : 'A'}</Text>}
                        </View>
                        <Text style={pk.rowDate}>{date}</Text>
                      </View>
                      <Text style={[pk.rowRating, { color: tier.color }]}>{item.rating}</Text>
                      <View style={[pk.tierPill, { backgroundColor: tier.color + '18' }]}>
                        <Text style={[pk.tierText, { color: tier.color }]}>{tier.label}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Round Slot ───────────────────────────────────────────────────────────

function RoundSlot({ label, round, color, onPress }: {
  label: string;
  round: Round | null;
  color: string;
  onPress: () => void;
}) {
  const tier = round ? getRatingTier(round.rating || 0) : null;
  const date = round
    ? new Date(round.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })
    : null;

  return (
    <TouchableOpacity
      style={[s.slot, round && { borderColor: color + '30' }]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {round ? (
        <>
          <View style={[s.slotAccent, { backgroundColor: color }]} />
          <Text style={[s.slotRating, { color: tier!.color }]}>{round.rating}</Text>
          <Text style={[s.slotTier, { color: tier!.color }]}>{tier!.label}</Text>
          <View style={s.slotMeta}>
            <Text style={s.slotType}>{round.type.toUpperCase()}</Text>
            <Text style={s.slotDate}>{date}</Text>
          </View>
          <Text style={s.slotTap}>Tap to change</Text>
        </>
      ) : (
        <>
          <View style={s.slotEmptyCircle}>
            <IconSymbol name="plus" size={20} color={color} />
          </View>
          <Text style={s.slotEmptyLabel}>Round {label}</Text>
          <Text style={s.slotEmptyHint}>Tap to select</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// ─── Comparison Results ──────────────────────────────────────────────────

function MetricBar({ label, a, b, max, unit, invert, color }: {
  label: string; a: number; b: number; max: number; unit?: string; invert?: boolean; color?: string;
}) {
  const delta = Math.round(b) - Math.round(a);
  const improved = invert ? delta < 0 : delta > 0;
  const maxVal = Math.max(max, 1);
  const pctA = Math.min((a / maxVal) * 100, 100);
  const pctB = Math.min((b / maxVal) * 100, 100);

  return (
    <View style={r.metricRow}>
      <View style={r.metricHeader}>
        <Text style={r.metricLabel}>{label}</Text>
        {delta !== 0 && (
          <Text style={[r.metricDelta, { color: improved ? Colors.success : Colors.error }]}>
            {delta > 0 ? '+' : ''}{delta}{unit || ''}
          </Text>
        )}
      </View>
      <View style={r.metricBars}>
        <View style={r.metricBarRow}>
          <View style={[r.metricDot, { backgroundColor: Colors.accent }]} />
          <View style={r.metricTrack}>
            <View style={[r.metricFillA, { width: `${pctA}%`, backgroundColor: color ? color + '90' : Colors.accent }]} />
          </View>
          <Text style={r.metricVal}>{Math.round(a)}{unit || ''}</Text>
        </View>
        <View style={r.metricBarRow}>
          <View style={[r.metricDot, { backgroundColor: '#007AFF' }]} />
          <View style={r.metricTrack}>
            <View style={[r.metricFillB, { width: `${pctB}%`, backgroundColor: color ? color + '70' : '#007AFF' }]} />
          </View>
          <Text style={r.metricVal}>{Math.round(b)}{unit || ''}</Text>
        </View>
      </View>
    </View>
  );
}

function ComparisonResults({ a, b }: { a: Round; b: Round }) {
  const tierA = getRatingTier(a.rating || 0);
  const tierB = getRatingTier(b.rating || 0);
  const ratingDelta = (b.rating || 0) - (a.rating || 0);

  const bdA = normalizeBreakdown(a.rating_breakdown as any);
  const bdB = normalizeBreakdown(b.rating_breakdown as any);
  const anlA = a.analysis!;
  const anlB = b.analysis!;

  const groups: { key: string; label: string; color: string; subs: { label: string; a: number; b: number }[] }[] = bdA && bdB ? [
    {
      key: 'offense', label: 'Offense', color: GroupColors.offense,
      subs: [
        { label: 'Shot Selection', a: bdA.detail.accuracy, b: bdB.detail.accuracy },
        { label: 'Combo Quality', a: bdA.detail.comboDepth, b: bdB.detail.comboDepth },
      ],
    },
    {
      key: 'defense', label: 'Defense', color: GroupColors.defense,
      subs: [
        { label: 'Defensive Awareness', a: bdA.detail.headMovement, b: bdB.detail.headMovement },
        { label: 'Footwork & Positioning', a: bdA.detail.footwork, b: bdB.detail.footwork },
      ],
    },
    {
      key: 'conditioning', label: 'Conditioning', color: GroupColors.conditioning,
      subs: [
        { label: 'Sustained Intensity', a: bdA.detail.endurance, b: bdB.detail.endurance },
        { label: 'Activity Level', a: bdA.detail.workRate, b: bdB.detail.workRate },
      ],
    },
  ] : [];

  const rawStats: { label: string; a: number; b: number; unit?: string; invert?: boolean }[] = [
    { label: 'Punches / Min', a: anlA.punches_per_minute, b: anlB.punches_per_minute },
    { label: 'Punch Count', a: anlA.punch_count, b: anlB.punch_count },
    { label: 'Combos', a: anlA.combo_count, b: anlB.combo_count },
    { label: 'Fatigue Drop', a: anlA.fatigue_drop_pct, b: anlB.fatigue_drop_pct, unit: '%', invert: true },
  ];

  return (
    <>
      {/* Rating Hero */}
      <View style={r.heroCard}>
        <View style={r.heroRow}>
          <View style={r.heroCol}>
            <Text style={[r.heroRating, { color: tierA.color }]}>{a.rating}</Text>
            <View style={[r.heroPill, { backgroundColor: tierA.color + '18' }]}>
              <Text style={[r.heroPillText, { color: tierA.color }]}>{tierA.label}</Text>
            </View>
          </View>

          <View style={r.heroDeltaCol}>
            {ratingDelta !== 0 && (
              <View style={[r.deltaBadge, {
                backgroundColor: ratingDelta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
              }]}>
                <Text style={[r.deltaText, {
                  color: ratingDelta > 0 ? Colors.success : Colors.error,
                }]}>
                  {ratingDelta > 0 ? '+' : ''}{ratingDelta}
                </Text>
              </View>
            )}
            <IconSymbol name="arrow.right" size={14} color={Colors.textMuted} />
          </View>

          <View style={r.heroCol}>
            <Text style={[r.heroRating, { color: tierB.color }]}>{b.rating}</Text>
            <View style={[r.heroPill, { backgroundColor: tierB.color + '18' }]}>
              <Text style={[r.heroPillText, { color: tierB.color }]}>{tierB.label}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Skills Comparison by Group */}
      {groups.length > 0 && (
        <View style={r.metricsCard}>
          <Text style={r.metricsTitle}>SKILLS COMPARISON</Text>
          {groups.map((g) => {
            const grpA = bdA!.groups[g.key as keyof RoundRatingBreakdown['groups']];
            const grpB = bdB!.groups[g.key as keyof RoundRatingBreakdown['groups']];
            return (
              <View key={g.key} style={r.groupSection}>
                <View style={r.groupHeader}>
                  <View style={[r.groupDot, { backgroundColor: g.color }]} />
                  <Text style={[r.groupLabel, { color: g.color }]}>{g.label}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={[r.groupScore, { color: g.color }]}>
                    {Math.round(grpA)} → {Math.round(grpB)}
                  </Text>
                </View>
                {g.subs.map((sub) => (
                  <MetricBar key={sub.label} label={sub.label} a={sub.a} b={sub.b} max={99} color={g.color} />
                ))}
              </View>
            );
          })}
        </View>
      )}

      {/* Raw Stats */}
      <View style={r.metricsCard}>
        <Text style={r.metricsTitle}>RAW STATS</Text>
        {rawStats.map((m) => (
          <MetricBar
            key={m.label}
            label={m.label}
            a={m.a}
            b={m.b}
            max={m.unit === '%' ? 100 : Math.max(m.a, m.b, 1) * 1.2}
            unit={m.unit}
            invert={m.invert}
          />
        ))}
      </View>

      {/* Summary */}
      {ratingDelta !== 0 && (
        <View style={r.summaryCard}>
          <Text style={r.summaryTitle}>
            {ratingDelta > 0 ? 'IMPROVEMENT' : 'CHANGE'}
          </Text>
          <Text style={r.summaryText}>
            {ratingDelta > 0
              ? `Your round score improved by ${ratingDelta} points. Keep pushing — consistency builds champions.`
              : `Your round score dropped by ${Math.abs(ratingDelta)} points. Everyone has off days — review the metrics above to find areas to sharpen.`}
          </Text>
        </View>
      )}
    </>
  );
}

// ─── Main Styles ─────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },

  // Slots
  slotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  slot: {
    flex: 1,
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    alignItems: 'center',
    gap: 6,
    minHeight: 160,
    justifyContent: 'center',
  },
  slotAccent: {
    width: 32,
    height: 3,
    borderRadius: 1.5,
    marginBottom: 4,
  },
  slotRating: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -2,
  },
  slotTier: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  slotMeta: {
    alignItems: 'center',
    marginTop: 6,
    gap: 1,
  },
  slotType: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1.5,
  },
  slotDate: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  slotTap: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
  },
  slotEmptyCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Glass.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  slotEmptyLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  slotEmptyHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // VS
  vsCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Glass.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.textMuted,
    letterSpacing: 2,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Glass.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 260,
  },
});

// ─── Results Styles ──────────────────────────────────────────────────────

const r = StyleSheet.create({
  heroCard: {
    backgroundColor: Glass.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 28,
    marginBottom: Spacing.md,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCol: { alignItems: 'center', gap: 6 },
  heroRating: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -2,
  },
  heroPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  heroDeltaCol: { alignItems: 'center', gap: 8 },
  deltaBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  deltaText: {
    fontSize: 17,
    fontWeight: '800',
  },

  // Group headers
  groupSection: {
    marginBottom: 4,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 10,
  },
  groupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  groupLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  groupScore: {
    fontSize: 12,
    fontWeight: '700',
  },

  // Metrics
  metricsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 22,
    marginBottom: Spacing.md,
  },
  metricsTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 18,
  },
  metricRow: {
    marginBottom: 18,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  metricDelta: {
    fontSize: 12,
    fontWeight: '800',
  },
  metricBars: { gap: 5 },
  metricBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  metricFillA: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  metricFillB: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#007AFF',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    minWidth: 44,
    textAlign: 'right',
  },

  // Summary
  summaryCard: {
    backgroundColor: Glass.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 20,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textSecondary,
  },
});

// ─── Picker Styles ───────────────────────────────────────────────────────

const pk = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  overlayTap: { flex: 1 },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingHorizontal: 22,
    paddingBottom: 34,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 18,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 16,
  },
  emptyPicker: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyPickerText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    marginBottom: 4,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  rowDisabled: { opacity: 0.3 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowInfo: { flex: 1, gap: 2 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowType: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  otherLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  rowDate: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  rowRating: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tierPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tierText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
