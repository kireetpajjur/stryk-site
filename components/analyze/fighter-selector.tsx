import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { FighterPosition } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface FighterSelectorProps {
  visible: boolean;
  onSelect: (position: FighterPosition, description: string) => void;
  onBack: () => void;
}

const SPARRING_BLUE = '#007AFF';

export function FighterSelector({ visible, onSelect, onBack }: FighterSelectorProps) {
  const [position, setPosition] = useState<FighterPosition | null>(null);
  const [description, setDescription] = useState('');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onBack}
    >
      <Pressable style={styles.backdrop} onPress={onBack}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>Which fighter are you?</Text>
          <Text style={styles.subtitle}>
            Select your starting position and describe what you're wearing so the AI can track you
          </Text>

          <View style={styles.cards}>
            <TouchableOpacity
              style={[
                styles.card,
                position === 'left' && styles.cardSelected,
              ]}
              onPress={() => setPosition('left')}
              activeOpacity={0.7}
            >
              <View style={[styles.cardIcon, position === 'left' && styles.cardIconSelected]}>
                <IconSymbol name="arrow.left" size={24} color={position === 'left' ? '#fff' : SPARRING_BLUE} />
              </View>
              <Text style={[styles.cardLabel, position === 'left' && styles.cardLabelSelected]}>LEFT</Text>
              <Text style={styles.cardDesc}>Left side of frame</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.card,
                position === 'right' && styles.cardSelected,
              ]}
              onPress={() => setPosition('right')}
              activeOpacity={0.7}
            >
              <View style={[styles.cardIcon, position === 'right' && styles.cardIconSelected]}>
                <IconSymbol name="arrow.right" size={24} color={position === 'right' ? '#fff' : SPARRING_BLUE} />
              </View>
              <Text style={[styles.cardLabel, position === 'right' && styles.cardLabelSelected]}>RIGHT</Text>
              <Text style={styles.cardDesc}>Right side of frame</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionLabel}>DESCRIBE YOUR APPEARANCE</Text>
            <TextInput
              style={styles.descriptionInput}
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. red gloves, white shirt, black shorts"
              placeholderTextColor={Colors.textMuted}
              maxLength={100}
            />
            <Text style={styles.descriptionHint}>
              Required — helps the AI track you as you move around
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.continueButton, (!position || !description.trim()) && styles.continueButtonDisabled]}
            onPress={() => position && description.trim() && onSelect(position, description)}
            disabled={!position || !description.trim()}
            activeOpacity={0.8}
          >
            <Text style={[styles.continueText, (!position || !description.trim()) && styles.continueTextDisabled]}>Continue</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  container: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  cards: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  card: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cardSelected: {
    borderColor: SPARRING_BLUE,
    backgroundColor: 'rgba(0,122,255,0.08)',
  },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(0,122,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconSelected: {
    backgroundColor: SPARRING_BLUE,
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textSecondary,
    letterSpacing: 3,
  },
  cardLabelSelected: {
    color: SPARRING_BLUE,
  },
  cardDesc: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  descriptionSection: {
    marginBottom: 20,
  },
  descriptionLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 8,
  },
  descriptionInput: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.text,
  },
  descriptionHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
  },
  continueButton: {
    backgroundColor: SPARRING_BLUE,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 8,
  },
  continueButtonDisabled: {
    backgroundColor: 'rgba(0,122,255,0.2)',
  },
  continueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  continueTextDisabled: {
    color: 'rgba(255,255,255,0.3)',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  backText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
