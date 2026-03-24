import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ReactNode } from 'react';

interface ModeCardProps {
  title: string;
  description: string;
  duration: string;
  icon?: string;
  customIcon?: ReactNode;
  color: string;
  onPress: () => void;
}

export function ModeCard({ title, description, duration, icon, customIcon, color, onPress }: ModeCardProps) {
  return (
    <TouchableOpacity
      style={[styles.container, { borderColor: color }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Top row */}
      <View style={styles.topRow}>
        <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
          {customIcon || <IconSymbol name={icon as any} size={22} color={color} />}
        </View>
        <View style={[styles.durationBadge, { backgroundColor: color + '20' }]}>
          <IconSymbol name="clock.fill" size={12} color={color} />
          <Text style={[styles.durationText, { color }]}>{duration}</Text>
        </View>
      </View>

      {/* Content */}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description} numberOfLines={2}>{description}</Text>

      {/* CTA */}
      <View style={[styles.ctaButton, { backgroundColor: color }]}>
        <Text style={styles.ctaText}>START</Text>
        <IconSymbol name="arrow.right" size={14} color="#fff" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    backgroundColor: 'rgba(18,18,18,0.9)',
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 18,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
});
