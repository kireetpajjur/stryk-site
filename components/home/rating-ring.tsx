import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { getRatingTier } from '@/lib/rating';

interface RatingRingProps {
  rating: number;
  size?: number;
}

export function RatingRing({ rating, size = 190 }: RatingRingProps) {
  const tier = getRatingTier(rating);
  const strokeWidth = 5;
  const center = size / 2;
  const radius = (size - strokeWidth * 4) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(rating / 1000, 1);
  const dashOffset = circumference * (1 - progress);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* Outer glow */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={tier.color}
          strokeWidth={strokeWidth + 16}
          strokeOpacity={0.06}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
        {/* Inner glow */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={tier.color}
          strokeWidth={strokeWidth + 8}
          strokeOpacity={0.1}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
        {/* Track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress arc */}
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
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.rating, { color: tier.color }]}>{rating}</Text>
        <Text style={[styles.tier, { color: tier.color }]}>{tier.label.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  rating: {
    fontSize: 54,
    fontWeight: '900',
    letterSpacing: -2,
  },
  tier: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 4,
    marginTop: 2,
  },
});
