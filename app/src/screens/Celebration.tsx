import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Confetti } from '../Confetti';
import { countDecisions, type Session, type Stats } from '../session';
import { color, display } from '../theme';

type Props = { session: Session; stats: Stats; reminder: string | null };

export function Celebration({ session, stats, reminder }: Props) {
  const deleted = countDecisions(session, 'delete');
  return (
    <View style={styles.root}>
      <View style={styles.middle}>
        <Animated.Text entering={ZoomIn.springify().damping(12)} style={styles.big} adjustsFontSizeToFit numberOfLines={1}>
          {session.photos.length}
        </Animated.Text>
        <Text style={styles.title}>Done for today!</Text>
        <Text style={styles.lead}>
          {deleted > 0
            ? `${deleted} deleted, ${countDecisions(session, 'keep')} kept.`
            : 'You kept every one. Good photos!'}
        </Text>
      </View>
      <View style={styles.stats}>
        <Stat value={stats.streak} label={stats.streak === 1 ? 'day in a row' : 'days in a row'} />
        <Stat value={stats.deleted} label="deleted so far" />
      </View>
      <Text style={styles.note}>
        {deleted > 0 && 'Changed your mind? Look in Recently Deleted in the Photos app. '}
        {reminder ? `Next reminder tomorrow at ${reminder}.` : 'See you tomorrow.'}
      </Text>
      <Confetti />
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  middle: { flex: 1, justifyContent: 'center' },
  big: { fontFamily: display, fontSize: 190, lineHeight: 230, color: color.ink, textAlign: 'center' },
  title: { fontFamily: display, fontSize: 32, color: color.ink, textAlign: 'center' },
  lead: { fontSize: 19, color: color.ink, textAlign: 'center', marginTop: 8, fontWeight: '500' },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, backgroundColor: color.yellowDeep, borderRadius: 18, padding: 16 },
  statValue: { fontFamily: display, fontSize: 30, color: color.ink },
  statLabel: { fontSize: 15, color: color.ink, marginTop: 2 },
  note: { fontSize: 15, lineHeight: 21, color: color.inkSoft, textAlign: 'center', marginTop: 18 },
});
