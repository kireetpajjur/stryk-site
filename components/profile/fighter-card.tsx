import { View, StyleSheet } from 'react-native';
import { Spacing } from '@/constants/theme';
import { GroupColors } from '@/constants/theme';
import { Card } from '@/components/ui/card';
import { RatingBadge } from '@/components/ui/rating-badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { CareerBreakdown, GroupBreakdown } from '@/lib/types';

interface FighterCardProps {
  rating: number;
  breakdown: CareerBreakdown;
}

const GROUP_CONFIG: { key: keyof GroupBreakdown; label: string; color: string }[] = [
  { key: 'offense', label: 'Offense', color: GroupColors.offense },
  { key: 'defense', label: 'Defense', color: GroupColors.defense },
  { key: 'conditioning', label: 'Conditioning', color: GroupColors.conditioning },
];

export function FighterCard({ rating, breakdown }: FighterCardProps) {
  return (
    <Card style={styles.container}>
      <RatingBadge rating={rating} size="large" />

      <View style={styles.breakdown}>
        {GROUP_CONFIG.map(({ key, label, color }) => (
          <ProgressBar
            key={key}
            label={label}
            value={breakdown.groups[key]}
            color={color}
          />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  breakdown: {
    width: '100%',
    marginTop: Spacing.lg,
  },
});
