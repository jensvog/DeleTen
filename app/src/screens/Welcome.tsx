import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../Button';
import { color, display } from '../theme';

type Props = { denied: boolean; onStart: () => void; onOpenSettings: () => void };

export function Welcome({ denied, onStart, onOpenSettings }: Props) {
  const inset = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: inset.top + 48, paddingBottom: inset.bottom + 20 }]}>
      <Text style={styles.title} adjustsFontSizeToFit numberOfLines={1}>
        DeleTen
      </Text>
      <Text style={styles.lead}>
        {denied
          ? 'DeleTen needs access to your photos. Allow it in the iPhone settings, then come back.'
          : 'Ten random photos a day. Swipe until your gallery feels like yours again.'}
      </Text>
      <View style={{ flex: 1 }} />
      {!denied && (
        <View style={styles.rules}>
          <Rule mark="←" tint={color.remove} text="Swipe left to delete" />
          <Rule mark="→" tint={color.keep} text="Swipe right to keep" />
          <Text style={styles.note}>
            Deleted photos go to Recently Deleted first, so you can get them back. Your photos are never uploaded.
          </Text>
        </View>
      )}
      <Button label={denied ? 'Open settings' : 'Choose photo access'} onPress={denied ? onOpenSettings : onStart} />
    </View>
  );
}

function Rule({ mark, tint, text }: { mark: string; tint: string; text: string }) {
  return (
    <View style={styles.rule}>
      <View style={[styles.mark, { backgroundColor: tint }]}>
        <Text style={styles.markText}>{mark}</Text>
      </View>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.yellow, paddingHorizontal: 24 },
  title: { fontFamily: display, fontSize: 72, color: color.ink },
  lead: { fontSize: 22, lineHeight: 30, color: color.ink, marginTop: 12, fontWeight: '500' },
  rules: { gap: 14, marginBottom: 28 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  mark: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 24, fontWeight: '800', color: color.ink },
  ruleText: { fontSize: 19, fontWeight: '700', color: color.ink },
  note: { fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 6 },
});
