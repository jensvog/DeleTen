import { Image } from 'expo-image';
import { useImperativeHandle, useState, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Decision, Photo } from './session';
import { color } from './theme';

export type SwipeCardHandle = { fling: (d: Decision) => void };

type Props = {
  photo: Photo;
  active: boolean;
  /** Called as soon as the card is released, before it has left the screen. */
  onDecide: (photo: Photo, d: Decision) => void;
  onGone: (photo: Photo) => void;
  ref?: Ref<SwipeCardHandle>;
};

export function SwipeCard({ photo, active, onDecide, onGone, ref }: Props) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const leaving = useSharedValue(false);
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const threshold = width * 0.28;

  const leave = (d: Decision) => {
    'worklet';
    if (leaving.value) return;
    leaving.value = true;
    scheduleOnRN(onDecide, photo, d);
    x.value = withTiming((d === 'delete' ? -1 : 1) * width * 1.5, { duration: reduceMotion ? 0 : 240 }, () => {
      scheduleOnRN(onGone, photo);
    });
  };

  useImperativeHandle(ref, () => ({ fling: leave }));

  const pan = Gesture.Pan()
    .enabled(active)
    .onUpdate((e) => {
      if (leaving.value) return;
      x.value = e.translationX;
      y.value = e.translationY * 0.4;
    })
    .onEnd((e) => {
      if (leaving.value) return;
      // Use the event itself: the animated value can lag a frame behind the finger.
      const dx = e.translationX;
      const flick = Math.abs(e.velocityX) > 900 && e.velocityX * dx > 0 && Math.abs(dx) > 30;
      if (Math.abs(dx) > threshold || flick) {
        leave(dx < 0 ? 'delete' : 'keep');
      } else {
        x.value = withSpring(0, { damping: 18 });
        y.value = withSpring(0, { damping: 18 });
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-width, width], [-14, 14])}deg` },
    ],
  }));
  const removeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-threshold, -20], [1, 0], 'clamp'),
  }));
  const keepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [20, threshold], [0, 1], 'clamp'),
  }));

  const taken = photo.createdAt
    ? new Date(photo.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible={active}
        accessibilityElementsHidden={!active}
        pointerEvents={active ? 'auto' : 'none'}
        accessibilityLabel={taken ? `Photo from ${taken}` : 'Photo'}
        style={[styles.card, cardStyle]}>
        <Image source={photo.id} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
        <View style={[StyleSheet.absoluteFill, styles.dim]} />
        <Image
          source={photo.id}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={120}
          onError={() => setFailed(true)}
        />
        {failed && <Text style={styles.failed}>This photo could not be loaded. Keep it to move on.</Text>}
        {taken && (
          <View style={styles.date}>
            <Text style={styles.dateText}>{taken}</Text>
          </View>
        )}
        <Animated.View style={[styles.stamp, styles.stampRemove, removeStyle]}>
          <Text style={styles.stampText}>Delete</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampKeep, keepStyle]}>
          <Text style={styles.stampText}>Keep</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { ...StyleSheet.absoluteFill, borderRadius: 24, overflow: 'hidden', backgroundColor: color.darkRaised },
  dim: { backgroundColor: 'rgba(0,0,0,0.35)' },
  failed: { color: color.darkText, fontSize: 16, textAlign: 'center', margin: 32, marginTop: 120 },
  date: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  dateText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  stamp: { position: 'absolute', top: 22, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 9 },
  stampRemove: { right: 20, backgroundColor: color.remove },
  stampKeep: { left: 20, backgroundColor: color.keep },
  stampText: { color: color.ink, fontSize: 22, fontWeight: '800' },
});
