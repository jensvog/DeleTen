import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Decision, Photo, Session } from '../session';
import { canUndo } from '../session';
import { SwipeCard, type SwipeCardHandle } from '../SwipeCard';
import { color } from '../theme';

type Props = { session: Session; onDecide: (d: Decision) => void; onUndo: () => void };

export function Deck({ session, onDecide, onUndo }: Props) {
  const top = useRef<SwipeCardHandle>(null);
  const index = session.decisions.length;
  const undoable = canUndo(session);
  // Decided cards stay mounted until they have slid off, so the next swipe never has to wait.
  const [leaving, setLeaving] = useState<Photo[]>([]);
  // Bumped on undo, so a photo that comes back gets a fresh, centred card.
  const [returns, setReturns] = useState<Record<string, number>>({});

  const decide = (photo: Photo, d: Decision) => {
    setLeaving((l) => [...l, photo]);
    onDecide(d);
  };
  const gone = (photo: Photo) => setLeaving((l) => l.filter((p) => p.id !== photo.id));
  const undo = () => {
    const { id } = session.photos[index - 1];
    setLeaving((l) => l.filter((p) => p.id !== id));
    setReturns((r) => ({ ...r, [id]: (r[id] ?? 0) + 1 }));
    onUndo();
  };

  const waiting = session.photos.slice(index, index + 2);
  const cards = [...[...waiting].reverse(), ...leaving.filter((l) => !waiting.some((w) => w.id === l.id))];

  return (
    <View style={styles.root}>
      <View
        style={styles.strip}
        accessible
        accessibilityLabel={`Photo ${index + 1} of ${session.photos.length}`}>
        {session.photos.map((p, i) => (
          <View
            key={p.id}
            style={[
              styles.frame,
              i === index && { backgroundColor: color.yellow },
              session.decisions[i] === 'delete' && { backgroundColor: color.remove },
              session.decisions[i] === 'keep' && { backgroundColor: color.keep },
            ]}
          />
        ))}
      </View>
      <View style={styles.stack}>
        {cards.map((p) => {
          const active = p.id === waiting[0]?.id;
          return (
            <SwipeCard
              key={`${p.id}:${returns[p.id] ?? 0}`}
              ref={active ? top : undefined}
              photo={p}
              active={active}
              onDecide={decide}
              onGone={gone}
            />
          );
        })}
      </View>
      <View style={styles.actions}>
        <Action label="Delete" mark="←" tint={color.remove} onPress={() => top.current?.fling('delete')} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !undoable }}
          disabled={!undoable}
          onPress={undo}
          style={[styles.undo, !undoable && { opacity: 0.35 }]}>
          <Text style={styles.undoText}>Undo</Text>
        </Pressable>
        <Action label="Keep" mark="→" tint={color.keep} onPress={() => top.current?.fling('keep')} />
      </View>
    </View>
  );
}

function Action({ label, mark, tint, onPress }: { label: string; mark: string; tint: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: tint }, pressed && { opacity: 0.7 }]}>
      <Text style={styles.actionText}>{label === 'Delete' ? `${mark}  ${label}` : `${label}  ${mark}`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  strip: { flexDirection: 'row', gap: 3, paddingHorizontal: 16, marginBottom: 14 },
  frame: { flex: 1, height: 10, borderRadius: 3, backgroundColor: color.darkRaised },
  stack: { flex: 1, marginHorizontal: 16 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  action: { flex: 1, minHeight: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 17, fontWeight: '800', color: color.ink },
  undo: { minHeight: 58, paddingHorizontal: 14, justifyContent: 'center' },
  undoText: { color: color.darkText, fontSize: 16, fontWeight: '600' },
});
