import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { Card } from '@/components/ui/card';
import { StatRow } from '@/components/ui/stat-row';
import { AnalysisResult } from '@/lib/types';

interface PunchStatsProps {
  analysis: AnalysisResult;
}

export function PunchStats({ analysis }: PunchStatsProps) {
  return (
    <Card style={styles.container}>
      <Text style={styles.title}>Punch Stats</Text>
      <StatRow label="Total Punches" value={analysis.punch_count} />
      <StatRow label="Punches/Minute" value={analysis.punches_per_minute.toFixed(1)} unit="PPM" />
      <StatRow
        label="Accuracy"
        value={`${analysis.accuracy_pct}%`}
        color={analysis.accuracy_pct >= 70 ? Colors.success : analysis.accuracy_pct >= 50 ? Colors.warning : Colors.error}
      />
      <StatRow label="Combinations" value={analysis.combo_count} />
      <StatRow label="Avg Combo Length" value={analysis.avg_combo_length.toFixed(1)} unit="punches" />
      <StatRow
        label="Clean Contact"
        value={`${analysis.clean_contact_rate}%`}
        color={analysis.clean_contact_rate >= 60 ? Colors.success : Colors.warning}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
});
