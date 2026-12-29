import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { color } from './theme';

const TINTS = [color.remove, color.keep, color.ink, '#FFFFFF'];

/** Little photo prints raining down once. */
export function Confetti() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      {Array.from({ length: 44 }, (_, i) => (
        <Print key={i} index={i} />
      ))}
    </View>
  );
}

function Print({ index }: { index: number }) {
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  const [r] = useState(() => ({
    left: Math.random() * width,
    drift: (Math.random() - 0.5) * 140,
    spin: (Math.random() - 0.5) * 900,
    size: 12 + Math.random() * 14,
    delay: Math.random() * 900,
    time: 2200 + Math.random() * 1600,
  }));

  useEffect(() => {
    t.value = withDelay(r.delay, withTiming(1, { duration: r.time, easing: Easing.in(Easing.quad) }));
  }, [r, t]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: r.drift * t.value },
      { translateY: -40 + (height + 80) * t.value },
      { rotate: `${r.spin * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: r.left, width: r.size, height: r.size * 1.25, borderRadius: 3 },
        { backgroundColor: TINTS[index % TINTS.length] },
        style,
      ]}
    />
  );
}
