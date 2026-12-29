import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../Button';
import type { Decision, Photo, Session } from '../session';
import { color, display } from '../theme';

type Props = {
  session: Session;
  onChange: (id: string, d: Decision) => void;
  onConfirm: () => Promise<boolean>;
};

export function Review({ session, onChange, onConfirm }: Props) {
  // Fixed on arrival, so a rescued photo stays visible and can be marked again.
  const [shown] = useState<Photo[]>(() =>
    session.photos.filter((_, i) => i >= session.settled && session.decisions[i] === 'delete'),
  );
  const [busy, setBusy] = useState(false);
  const [stopped, setStopped] = useState(false);
  const marked = new Set(
    session.photos.filter((_, i) => session.decisions[i] === 'delete').map((p) => p.id),
  );
  const count = shown.filter((p) => marked.has(p.id)).length;

  const confirm = async () => {
    setBusy(true);
    setStopped(false);
    const moved = await onConfirm();
    if (!moved) {
      setBusy(false);
      setStopped(true);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Last look</Text>
      <Text style={styles.lead}>
        {stopped
          ? 'Nothing was deleted. Try again, or tap photos to keep them.'
          : 'These go to Recently Deleted. Tap a photo to keep it.'}
      </Text>
      <ScrollView contentContainerStyle={styles.grid}>
        {shown.map((p) => {
          const on = marked.has(p.id);
          return (
            <Pressable
              key={p.id}
              disabled={busy}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel="Delete this photo"
              onPress={() => onChange(p.id, on ? 'keep' : 'delete')}
              style={styles.cell}>
              <Image source={p.id} style={[styles.thumb, !on && { opacity: 0.45 }]} contentFit="cover" />
              <View style={[styles.tag, { backgroundColor: on ? color.remove : color.keep }]}>
                <Text style={styles.tagText}>{on ? 'Delete' : 'Keep'}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.foot}>
        <Button
          tone="remove"
          disabled={busy}
          onPress={confirm}
          label={count === 0 ? 'Keep them all' : `Delete ${count} ${count === 1 ? 'photo' : 'photos'}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: { fontFamily: display, fontSize: 34, color: color.darkText, paddingHorizontal: 20 },
  lead: { fontSize: 17, lineHeight: 24, color: color.darkMuted, paddingHorizontal: 20, marginTop: 6, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingBottom: 20 },
  cell: { width: '31%', aspectRatio: 0.8, borderRadius: 14, overflow: 'hidden', backgroundColor: color.darkRaised },
  thumb: { flex: 1 },
  tag: { position: 'absolute', left: 6, bottom: 6, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: color.ink, fontSize: 13, fontWeight: '700' },
  foot: { paddingHorizontal: 16, paddingTop: 10 },
});
