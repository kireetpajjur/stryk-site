import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';

interface NameScreenProps {
  name: string;
  onNameChange: (name: string) => void;
}

export function NameScreen({ name, onNameChange }: NameScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>What should we call you?</Text>
        <Text style={styles.subtitle}>
          This is how you'll appear in the app
        </Text>
      </View>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={onNameChange}
        placeholder="Enter your name"
        placeholderTextColor={Colors.textMuted}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={30}
        returnKeyType="done"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  input: {
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Glass.border,
    padding: Spacing.md,
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
});
