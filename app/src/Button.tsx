import { Pressable, StyleSheet, Text } from 'react-native';

import { color } from './theme';

type Props = { label: string; onPress: () => void; tone?: 'ink' | 'remove' | 'plain'; disabled?: boolean };

export function Button({ label, onPress, tone = 'ink', disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        tone === 'ink' && { backgroundColor: color.ink },
        tone === 'remove' && { backgroundColor: color.remove },
        (pressed || disabled) && { opacity: 0.6 },
      ]}>
      <Text
        style={[
          styles.label,
          tone === 'plain' && { color: color.ink },
          tone === 'remove' && { color: color.ink },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  label: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
