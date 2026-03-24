import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';

interface ComparisonBarProps {
  label: string;
  valueA: number;
  valueB: number;
  maxValue: number;
  unit?: string;
  invertBetter?: boolean; // true = lower is better (fatigue drop)
}

export function ComparisonBar({ label, valueA, valueB, maxValue, unit = '', invertBetter = false }: ComparisonBarProps) {
  const delta = valueB - valueA;
  const improved = invertBetter ? delta < 0 : delta > 0;
  const barMax = maxValue || 100;
  const pctA = Math.min((valueA / barMax) * 100, 100);
  const pctB = Math.min((valueB / barMax) * 100, 100);

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        {delta !== 0 && (
          <Text style={[styles.delta, { color: improved ? Colors.success : Colors.error }]}>
            {delta > 0 ? '+' : ''}{delta}{unit}
          </Text>
        )}
      </View>
      <View style={styles.barsRow}>
        {/* Round A */}
        <View style={styles.barSide}>
          <Text style={styles.barValue}>{valueA}{unit}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFillA, { width: `${pctA}%` }]} />
          </View>
        </View>
        {/* Divider */}
        <View style={styles.divider} />
        {/* Round B */}
        <View style={styles.barSide}>
          <View style={[styles.barTrack, { transform: [{ scaleX: 1 }] }]}>
            <View style={[styles.barFillB, { width: `${pctB}%` }]} />
          </View>
          <Text style={styles.barValue}>{valueB}{unit}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  delta: {
    fontSize: 12,
    fontWeight: '700',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFillA: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  barFillB: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#007AFF',
  },
  divider: {
    width: 1,
    height: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  barValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    minWidth: 40,
    textAlign: 'center',
  },
});
