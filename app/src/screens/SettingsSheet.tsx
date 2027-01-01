import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { askForReminders } from '../reminders';
import { AMOUNTS, type Settings } from '../storage';
import { color, display } from '../theme';
import { formatTime } from '../time';

type Props = { visible: boolean; settings: Settings; onChange: (s: Settings) => void; onClose: () => void };

export function SettingsSheet({ visible, settings, onChange, onClose }: Props) {
  const [blocked, setBlocked] = useState(false);
  const time = new Date(2026, 0, 1, settings.hour, settings.minute);
  const setTime = (d?: Date) => {
    if (d) onChange({ ...settings, hour: d.getHours(), minute: d.getMinutes() });
  };

  const toggle = async (on: boolean) => {
    if (!on) return onChange({ ...settings, reminderOn: false });
    const allowed = await askForReminders();
    setBlocked(!allowed);
    if (allowed) onChange({ ...settings, reminderOn: true });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Text style={styles.title}>Settings</Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={14}>
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>Photos per day</Text>
        <View style={styles.amounts} accessibilityRole="radiogroup">
          {AMOUNTS.map((n) => {
            const on = n === settings.amount;
            return (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => onChange({ ...settings, amount: n })}
                style={[styles.amount, on && styles.amountOn]}>
                <Text style={styles.amountText}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>A change also applies to today’s round.</Text>

        <Text style={styles.section}>Reminder</Text>
        <View style={styles.group}>
          <View style={styles.row}>
            <Text style={styles.rowText}>Remind me every day</Text>
            <Switch
              accessibilityLabel="Remind me every day"
              value={settings.reminderOn}
              onValueChange={toggle}
              trackColor={{ true: color.keep }}
              style={{ alignSelf: 'center' }}
            />
          </View>
          {settings.reminderOn && (
            <View style={[styles.row, styles.rowLine]}>
              <Text style={styles.rowText}>Time</Text>
              {Platform.OS === 'ios' ? (
                <DateTimePicker
                  mode="time"
                  display="compact"
                  themeVariant="light"
                  value={time}
                  onChange={(_, d) => setTime(d)}
                />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    DateTimePickerAndroid.open({
                      mode: 'time',
                      value: time,
                      onChange: (e, d) => e.type === 'set' && setTime(d),
                    })
                  }>
                  <Text style={styles.done}>{formatTime(settings.hour, settings.minute)}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
        {settings.reminderOn && (
          <Text style={styles.hint}>You won’t be reminded on days you’ve already finished.</Text>
        )}
        {blocked && (
          <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()}>
            <Text style={styles.hint}>
              Notifications are off for DeleTen. <Text style={styles.link}>Open settings to allow them</Text>
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper },
  content: { padding: 20, paddingTop: 26 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: display, fontSize: 30, color: color.ink },
  done: { fontSize: 17, fontWeight: '700', color: color.ink },
  section: { fontSize: 17, fontWeight: '700', color: color.ink, marginTop: 32, marginBottom: 10 },
  amounts: { flexDirection: 'row', gap: 8 },
  amount: {
    flex: 1,
    minHeight: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
  },
  amountOn: { backgroundColor: color.yellow, borderColor: color.yellow },
  amountText: { fontFamily: display, fontSize: 20, color: color.ink },
  hint: { fontSize: 15, lineHeight: 21, color: color.muted, marginTop: 10 },
  link: { color: color.ink, fontWeight: '700', textDecorationLine: 'underline' },
  group: { backgroundColor: color.card, borderRadius: 16, borderWidth: 1, borderColor: color.line, paddingHorizontal: 16 },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLine: { borderTopWidth: 1, borderTopColor: color.line },
  rowText: { fontSize: 17, color: color.ink },
});
