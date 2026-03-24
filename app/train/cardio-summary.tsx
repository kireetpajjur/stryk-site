import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius, GroupColors } from '@/constants/theme';
import { Button } from '@/components/ui/button';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { supabase } from '@/lib/supabase';
import { TrainingSession } from '@/lib/types';

const ACTIVITY_LABELS: Record<string, string> = {
  jump_rope: 'Jump Rope',
  shadow_boxing: 'Shadow Boxing',
  running: 'Running',
  treadmill: 'Treadmill',
  cycling: 'Cycling',
  burpees: 'Burpees',
  other: 'Other',
};

const ACTIVITY_ICONS: Record<string, string> = {
  jump_rope: 'figure.jumprope',
  shadow_boxing: 'figure.boxing',
  running: 'figure.run',
  treadmill: 'figure.run',
  cycling: 'figure.outdoor.cycle',
  burpees: 'figure.highintensity.intervaltraining',
  other: 'heart.fill',
};

export default function CardioSummaryScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    (async () => {
      const { data } = await supabase
        .from('training_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();
      if (data) setSession(data as TrainingSession);
      setLoading(false);
    })();
  }, [sessionId]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={GroupColors.conditioning} />
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={20} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cardio Summary</Text>
          <View style={styles.backBtn} />
        </View>
        <View style={styles.loading}>
          <Text style={styles.errorText}>Session not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const activityType = session.activity_type || 'other';
  const activityLabel = ACTIVITY_LABELS[activityType] || activityType;
  const activityIcon = ACTIVITY_ICONS[activityType] || 'heart.fill';
  const minutes = Math.floor(session.duration_seconds / 60);
  const seconds = session.duration_seconds % 60;
  const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  const date = new Date(session.created_at);
  const dateStr = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const isManual = session.manual_entry === true;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cardio Summary</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.content}>
        {/* Activity icon + label */}
        <View style={styles.hero}>
          <View style={styles.iconCircle}>
            <IconSymbol name={activityIcon as any} size={32} color={GroupColors.conditioning} />
          </View>
          <Text style={styles.activityLabel}>{activityLabel}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{durationStr}</Text>
            <Text style={styles.statLabel}>DURATION</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {dateStr}
            </Text>
            <Text style={styles.statLabel}>DATE</Text>
          </View>
        </View>

        {/* Details card */}
        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Time</Text>
            <Text style={styles.detailValue}>{timeStr}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Entry Method</Text>
            <View style={[styles.entryBadge, isManual ? styles.entryManual : styles.entryTimer]}>
              <IconSymbol
                name={isManual ? 'pencil' : 'timer'}
                size={11}
                color={isManual ? Colors.gold : GroupColors.conditioning}
              />
              <Text style={[styles.entryText, { color: isManual ? Colors.gold : GroupColors.conditioning }]}>
                {isManual ? 'Manual' : 'Timer'}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Activity</Text>
            <Text style={styles.detailValue}>{activityLabel}</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <IconSymbol name="checkmark.circle.fill" size={18} color={GroupColors.conditioning} />
          <Text style={styles.footerText}>Session Logged</Text>
        </View>

        <Button
          title="Done"
          onPress={() => router.back()}
          variant="primary"
          style={{ marginTop: Spacing.lg }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  content: {
    padding: Spacing.lg,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: 12,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: GroupColors.conditioning + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityLabel: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 2,
  },
  card: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  divider: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  entryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  entryTimer: {
    backgroundColor: GroupColors.conditioning + '14',
  },
  entryManual: {
    backgroundColor: Colors.gold + '14',
  },
  entryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: Spacing.md,
  },
  footerText: {
    fontSize: 15,
    fontWeight: '700',
    color: GroupColors.conditioning,
  },
});
