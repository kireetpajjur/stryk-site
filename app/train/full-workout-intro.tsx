import { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { buildWorkoutConfig, formatWorkoutTime } from '@/lib/full-workout';

const MODE_COLORS: Record<string, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
};

const MODE_ICONS: Record<string, { name: string; isFlame?: boolean }> = {
  combo: { name: 'flame.fill', isFlame: true },
  tempo: { name: 'bolt.fill' },
  defense: { name: 'shield.fill' },
};

const MODE_LABELS: Record<string, string> = {
  combo: 'Combos',
  tempo: 'Tempo',
  defense: 'Defense',
};

export default function FullWorkoutIntroScreen() {
  const router = useRouter();
  const {
    careerRating,
    comboOffenseRating,
    tempoEnduranceRating,
    defenseDrillRating,
  } = useFighterRating();

  const config = useMemo(() => {
    return buildWorkoutConfig(
      { comboOffenseRating, tempoEnduranceRating, defenseDrillRating },
      careerRating,
    );
  }, [comboOffenseRating, tempoEnduranceRating, defenseDrillRating, careerRating]);

  const handleStart = () => {
    router.push({
      pathname: '/train/full-workout',
      params: { configJson: JSON.stringify(config) },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <IconSymbol name="chevron.left" size={20} color={Colors.text} />
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={styles.title}>Full Workout</Text>
          <Text style={styles.subtitle}>
            {config.blocks.length} blocks with warm-up and cool-down
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatWorkoutTime(config.totalDuration)}</Text>
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{config.blocks.length}</Text>
            <Text style={styles.statLabel}>Blocks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>~{config.estimatedCal}</Text>
            <Text style={styles.statLabel}>cal</Text>
          </View>
        </View>

        {/* Workout breakdown */}
        <View style={styles.breakdownCard}>
          {/* Warmup */}
          <View style={styles.phaseRow}>
            <View style={[styles.phaseIcon, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <IconSymbol name="figure.walk" size={14} color={Colors.textSecondary} />
            </View>
            <View style={styles.phaseInfo}>
              <Text style={styles.phaseName}>Warm Up</Text>
              <Text style={styles.phaseDuration}>{formatWorkoutTime(config.warmupDuration)}</Text>
            </View>
          </View>

          {/* Blocks */}
          {config.blocks.map((block, i) => {
            const color = MODE_COLORS[block.mode] || Colors.text;
            const icon = MODE_ICONS[block.mode];
            return (
              <View key={i}>
                {/* Rest indicator between blocks */}
                {i > 0 && (
                  <View style={styles.restIndicator}>
                    <View style={styles.restLine} />
                    <Text style={styles.restLabel}>{config.restDuration}s rest</Text>
                    <View style={styles.restLine} />
                  </View>
                )}
                <View style={styles.phaseRow}>
                  <View style={[styles.phaseIcon, { backgroundColor: color + '14' }]}>
                    {icon?.isFlame ? (
                      <FlameIcon size={14} />
                    ) : (
                      <IconSymbol name={(icon?.name || 'circle.fill') as any} size={14} color={color} />
                    )}
                  </View>
                  <View style={styles.phaseInfo}>
                    <Text style={styles.phaseName}>{block.label}</Text>
                    <Text style={styles.phaseDuration}>
                      {formatWorkoutTime(block.duration)} · {MODE_LABELS[block.mode] || block.mode}
                    </Text>
                  </View>
                  <View style={[styles.blockDot, { backgroundColor: color }]} />
                </View>
              </View>
            );
          })}

          {/* Cooldown */}
          <View style={styles.phaseRow}>
            <View style={[styles.phaseIcon, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <IconSymbol name="wind" size={14} color={Colors.textSecondary} />
            </View>
            <View style={styles.phaseInfo}>
              <Text style={styles.phaseName}>Cool Down</Text>
              <Text style={styles.phaseDuration}>{formatWorkoutTime(config.cooldownDuration)}</Text>
            </View>
          </View>
        </View>

        {/* Start button */}
        <TouchableOpacity style={styles.startButton} activeOpacity={0.8} onPress={handleStart}>
          <Text style={styles.startButtonText}>Start Workout</Text>
          <IconSymbol name="arrow.right" size={16} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Each block creates a separate training session. Your ratings will update for each mode.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Glass.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSection: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    backgroundColor: Glass.border,
  },
  breakdownCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    gap: 4,
    marginBottom: Spacing.lg,
  },
  phaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  phaseIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseInfo: {
    flex: 1,
    gap: 2,
  },
  phaseName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  phaseDuration: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  blockDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  restIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  restLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  restLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  footerNote: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
