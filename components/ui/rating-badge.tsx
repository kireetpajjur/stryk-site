import { View, Text, StyleSheet } from 'react-native';
import { getRatingTier } from '@/lib/rating';

interface RatingBadgeProps {
  rating: number;
  size?: 'small' | 'medium' | 'large';
}

export function RatingBadge({ rating, size = 'medium' }: RatingBadgeProps) {
  const tier = getRatingTier(rating);

  const sizeConfig = {
    small: { fontSize: 18, padding: 6, labelSize: 10 },
    medium: { fontSize: 28, padding: 10, labelSize: 12 },
    large: { fontSize: 48, padding: 16, labelSize: 16 },
  };

  const config = sizeConfig[size];

  return (
    <View style={[styles.container, { padding: config.padding }]}>
      <Text style={[styles.rating, { fontSize: config.fontSize, color: tier.color }]}>
        {rating}
      </Text>
      <Text style={[styles.tier, { fontSize: config.labelSize, color: tier.color }]}>
        {tier.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  rating: {
    fontWeight: '900',
    letterSpacing: -1,
  },
  tier: {
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 2,
  },
});
