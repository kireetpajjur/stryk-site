import { useMemo } from 'react';
import { Round, RoundType, AnalysisResult } from '@/lib/types';

export type MetricKey = 'rating' | 'accuracy' | 'ppm' | 'fatigue_drop' | 'combos' | 'clean_contact';

interface MetricConfig {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  getValue: (round: Round) => number | null;
  invertBetter?: boolean; // true = lower is better (e.g. fatigue drop)
}

export const METRIC_CONFIGS: MetricConfig[] = [
  {
    key: 'rating',
    label: 'Rating',
    unit: '',
    color: '#FFD700',
    getValue: (r) => r.rating,
  },
  {
    key: 'accuracy',
    label: 'Accuracy',
    unit: '%',
    color: '#007AFF',
    getValue: (r) => r.analysis?.accuracy_pct ?? null,
  },
  {
    key: 'ppm',
    label: 'PPM',
    unit: '',
    color: '#34C759',
    getValue: (r) => r.analysis?.punches_per_minute ?? null,
  },
  {
    key: 'fatigue_drop',
    label: 'Fatigue Drop',
    unit: '%',
    color: '#FF9500',
    getValue: (r) => r.analysis?.fatigue_drop_pct ?? null,
    invertBetter: true,
  },
  {
    key: 'combos',
    label: 'Combos',
    unit: '',
    color: '#AF52DE',
    getValue: (r) => r.analysis?.combo_count ?? null,
  },
  {
    key: 'clean_contact',
    label: 'Clean Contact',
    unit: '%',
    color: '#FF3B30',
    getValue: (r) => r.analysis?.clean_contact_rate ?? null,
  },
];

export interface MetricDataPoint {
  value: number;
  date: string;
  type: RoundType;
  roundId: string;
}

export function getMetricData(
  rounds: Round[],
  metricKey: MetricKey,
  typeFilter?: RoundType | 'all',
): MetricDataPoint[] {
  const config = METRIC_CONFIGS.find(c => c.key === metricKey);
  if (!config) return [];

  return rounds
    .filter(r => r.status === 'completed' && !r.training_session_id && r.rating !== null)
    .filter(r => !typeFilter || typeFilter === 'all' || r.type === typeFilter)
    .reverse() // chronological
    .map(r => {
      const value = config.getValue(r);
      if (value === null) return null;
      return {
        value,
        date: r.created_at,
        type: r.type,
        roundId: r.id,
      };
    })
    .filter((d): d is MetricDataPoint => d !== null);
}

export function getMetricStats(data: MetricDataPoint[]) {
  if (data.length === 0) return null;
  const values = data.map(d => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const trend = values.length >= 2 ? values[values.length - 1] - values[values.length - 2] : 0;
  return { min, max, avg, trend };
}

export function useMetricTrends(rounds: Round[], metricKey: MetricKey, typeFilter?: RoundType | 'all') {
  const data = useMemo(() => getMetricData(rounds, metricKey, typeFilter), [rounds, metricKey, typeFilter]);
  const stats = useMemo(() => getMetricStats(data), [data]);
  const config = METRIC_CONFIGS.find(c => c.key === metricKey)!;
  return { data, stats, config };
}
