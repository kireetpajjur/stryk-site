import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { RoundType } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { ReactNode } from 'react';

interface VideoPickerProps {
  visible: boolean;
  onSelect: (type: RoundType) => void;
  onCancel: () => void;
}

const ROUND_TYPES: { type: RoundType; label: string; icon?: string; customIcon?: ReactNode; color: string; desc: string }[] = [
  { type: 'bag', label: 'Bag Work', customIcon: <FlameIcon size={24} />, color: Colors.accent, desc: 'Heavy bag\nSpeed bag' },
  { type: 'sparring', label: 'Sparring', icon: 'person.2.fill', color: '#007AFF', desc: 'Live sparring\nrounds' },
  { type: 'padwork', label: 'Pad Work', icon: 'hands.clap.fill', color: Colors.gold, desc: 'Mitt work\nPad drills' },
];

export function VideoPicker({ visible, onSelect, onCancel }: VideoPickerProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>What type of round?</Text>
          <Text style={styles.subtitle}>Choose the format for accurate analysis</Text>

          <View style={styles.options}>
            {ROUND_TYPES.map((rt) => (
              <TouchableOpacity
                key={rt.type}
                style={styles.option}
                onPress={() => onSelect(rt.type)}
                activeOpacity={0.7}
              >
                <View style={[styles.optionIcon, { backgroundColor: rt.color + '14' }]}>
                  {rt.customIcon || <IconSymbol name={rt.icon as any} size={24} color={rt.color} />}
                </View>
                <Text style={styles.optionLabel}>{rt.label}</Text>
                <Text style={styles.optionDesc}>{rt.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.cancel} onPress={onCancel} activeOpacity={0.7}>
            <Text style={styles.cancelText}>Cancel</Text>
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
  options: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  optionIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  optionDesc: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  cancel: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
