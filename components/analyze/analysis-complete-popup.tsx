import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Colors, Glass } from '@/constants/theme';
import { RoundType } from '@/lib/types';
import { getRatingTier } from '@/lib/rating';

interface AnalysisCompletePopupProps {
  visible: boolean;
  roundId: string;
  rating: number;
  roundType: RoundType;
  onView: () => void;
  onDismiss: () => void;
}

const TYPE_COLORS: Record<RoundType, string> = {
  bag: Colors.accent,
  sparring: '#007AFF',
  padwork: Colors.gold,
};

export function AnalysisCompletePopup({
  visible,
  rating,
  roundType,
  onView,
  onDismiss,
}: AnalysisCompletePopupProps) {
  const tier = getRatingTier(rating);
  const typeColor = TYPE_COLORS[roundType] || Colors.accent;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              {/* Title */}
              <View style={[styles.accentLine, { backgroundColor: tier.color }]} />
              <Text style={styles.title}>Analysis Complete</Text>

              {/* Type badge */}
              <View style={[styles.typeBadge, { borderColor: typeColor + '30' }]}>
                <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                  {roundType.toUpperCase()}
                </Text>
              </View>

              {/* Rating */}
              <Text style={[styles.rating, { color: tier.color }]}>{rating}</Text>
              <View style={[styles.tierBadge, { backgroundColor: tier.color + '18' }]}>
                <Text style={[styles.tierText, { color: tier.color }]}>{tier.label}</Text>
              </View>

              {/* Actions */}
              <TouchableOpacity style={styles.viewButton} onPress={onView} activeOpacity={0.8}>
                <Text style={styles.viewButtonText}>View Full Breakdown</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.dismissButton} onPress={onDismiss} activeOpacity={0.7}>
                <Text style={styles.dismissText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  accentLine: {
    width: 40,
    height: 3,
    borderRadius: 2,
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 0.5,
  },
  typeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  rating: {
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: -3,
    marginTop: 4,
  },
  tierBadge: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 14,
  },
  tierText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  viewButton: {
    width: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  viewButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  dismissButton: {
    paddingVertical: 8,
  },
  dismissText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
