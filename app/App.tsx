import { DelaGothicOne_400Regular, useFonts } from '@expo-google-fonts/dela-gothic-one';
import * as Haptics from 'expo-haptics';
import { getPermissionsAsync, presentPermissionsPicker, requestPermissionsAsync } from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './src/Button';
import { loadLibrary, moveToTrash } from './src/photos';
import { askForReminders, syncReminder } from './src/reminders';
import { Celebration } from './src/screens/Celebration';
import { Deck } from './src/screens/Deck';
import { Review } from './src/screens/Review';
import { SettingsSheet } from './src/screens/SettingsSheet';
import { Welcome } from './src/screens/Welcome';
import * as S from './src/session';
import { loadAll, save, type Saved, type Settings } from './src/storage';
import { color } from './src/theme';
import { formatTime } from './src/time';

type Access = 'unknown' | 'ask' | 'denied' | 'limited' | 'all';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Main />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Main() {
  const inset = useSafeAreaInsets();
  const [fontsLoaded, fontError] = useFonts({ DelaGothicOne_400Regular });
  const [data, setData] = useState<Saved | null>(null);
  const [access, setAccess] = useState<Access>('unknown');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // The current state for async callbacks, which must not act on an old render.
  const latest = useRef<Saved | null>(null);

  const update = useCallback((change: Partial<Saved>) => {
    if (!latest.current) return;
    latest.current = { ...latest.current, ...change };
    setData(latest.current);
    for (const key of Object.keys(change) as (keyof Saved)[]) save(key, latest.current[key]);
  }, []);

  /** Checks access and makes sure the session belongs to today and to photos that still exist. */
  const refresh = useCallback(async () => {
    try {
      latest.current ??= await loadAll();
      setData(latest.current);
      const p = await getPermissionsAsync(false, ['photo']);
      if (!p.granted && p.accessPrivileges !== 'limited') {
        setAccess(p.canAskAgain ? 'ask' : 'denied');
        return;
      }
      const library = await loadLibrary();
      const { session, settings, kept } = latest.current;
      const today = S.dayKey(new Date());
      let next: S.Session;
      if (session?.day === today && session.photos.length > 0) {
        next = S.dropMissing(session, library);
        if (next.photos.length < settings.amount) {
          next = S.resize(next, settings.amount, library, new Set(kept));
        }
      } else {
        next = S.newSession(today, S.pickPhotos(library, settings.amount, new Set(kept)));
      }
      update({ session: next });
      setAccess(p.accessPrivileges === 'limited' ? 'limited' : 'all');
      setLoadFailed(false);
    } catch (e) {
      console.warn('Could not load photos', e);
      setLoadFailed(true);
    }
  }, [update]);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  // Runs on launch, when a reminder setting changes, and when a round is finished or a new one starts.
  const { reminderOn, hour, minute, amount } = data?.settings ?? {};
  const doneDay = data?.session && S.phase(data.session) === 'done' ? data.session.day : null;
  useEffect(() => {
    if (reminderOn === undefined || hour === undefined || minute === undefined || amount === undefined) return;
    syncReminder({ reminderOn, hour, minute, amount }, doneDay).catch((e) =>
      console.warn('Could not schedule the reminder', e),
    );
  }, [reminderOn, hour, minute, amount, doneDay]);

  const start = async () => {
    const p = await requestPermissionsAsync(false, ['photo']);
    if (p.granted || p.accessPrivileges === 'limited') {
      if (latest.current && !latest.current.settings.onboarded) {
        const reminderOn = await askForReminders().catch(() => false);
        await changeSettings({ ...latest.current.settings, onboarded: true, reminderOn });
      }
    }
    await refresh();
  };

  const changeSettings = async (settings: Settings) => {
    const before = latest.current;
    if (!before) return;
    update({ settings });
    if (settings.amount !== before.settings.amount && before.session) {
      const library = await loadLibrary();
      // Read again: the user may have tapped another amount while the library was loading.
      const now = latest.current;
      if (now?.session) finishIfNothingToDelete(S.resize(now.session, now.settings.amount, library, new Set(now.kept)));
    }
  };

  const settleSession = (session: S.Session) => {
    const now = latest.current;
    if (!now) return;
    update({
      stats: S.addToStats(now.stats, session),
      kept: [...new Set([...now.kept, ...S.pendingKeeps(session).map((p) => p.id)])],
      session: S.settle(session),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const finishIfNothingToDelete = (session: S.Session) => {
    if (S.phase(session) === 'review' && S.pendingDeletes(session).length === 0) settleSession(session);
    else update({ session });
  };

  const onDecide = (d: S.Decision) => {
    if (!latest.current?.session) return;
    Haptics.selectionAsync().catch(() => {});
    finishIfNothingToDelete(S.decide(latest.current.session, d));
  };

  const onConfirm = async () => {
    const session = latest.current?.session;
    if (!session) return false;
    try {
      const photos = S.pendingDeletes(session);
      if (photos.length > 0) await moveToTrash(photos);
      settleSession(session);
      return true;
    } catch (e) {
      console.warn('Photos were not moved', e);
      return false;
    }
  };

  if (loadFailed) {
    return (
      <View style={[styles.center, { backgroundColor: color.yellow }]}>
        <Text style={styles.message}>Your photos could not be loaded.</Text>
        <Button label="Try again" onPress={refresh} />
      </View>
    );
  }
  if (!data || access === 'unknown' || (!fontsLoaded && !fontError)) {
    return (
      <View style={[styles.center, { backgroundColor: color.yellow }]}>
        <ActivityIndicator color={color.ink} />
      </View>
    );
  }
  if (access === 'ask' || access === 'denied' || !data.session) {
    return (
      <>
        <StatusBar style="dark" />
        <Welcome denied={access === 'denied'} onStart={start} onOpenSettings={() => Linking.openSettings()} />
      </>
    );
  }

  const { session, settings, stats } = data;
  const phase = S.phase(session);
  const bright = phase === 'done' || phase === 'empty';
  const ink = bright ? color.ink : color.darkText;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: bright ? color.yellow : color.dark,
        paddingTop: inset.top + 6,
        paddingBottom: Math.max(inset.bottom, 16),
      }}>
      <StatusBar style={bright ? 'dark' : 'light'} />
      <View style={styles.bar}>
        <Text style={[styles.barText, { color: ink }]}>
          {phase === 'swipe' ? `${session.decisions.length + 1} of ${session.photos.length}` : ''}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={14} onPress={() => setSettingsOpen(true)}>
          <Text style={[styles.barText, { color: ink }]}>Settings</Text>
        </Pressable>
      </View>

      {phase === 'swipe' && (
        <Deck
          session={session}
          onDecide={onDecide}
          onUndo={() => latest.current?.session && update({ session: S.undo(latest.current.session) })}
        />
      )}
      {phase === 'review' && (
        <Review
          session={session}
          onChange={(id, d) =>
            latest.current?.session && update({ session: S.setDecision(latest.current.session, id, d) })
          }
          onConfirm={onConfirm}
        />
      )}
      {phase === 'done' && (
        <Celebration
          session={session}
          stats={stats}
          reminder={settings.reminderOn ? formatTime(settings.hour, settings.minute) : null}
        />
      )}
      {phase === 'empty' && (
        <View style={styles.center}>
          <Text style={styles.message}>
            {access === 'limited'
              ? 'DeleTen can only see the photos you selected, and there are none left.'
              : 'There are no photos in your library.'}
          </Text>
        </View>
      )}
      {access === 'limited' && bright && (
        <View style={{ paddingHorizontal: 24, paddingTop: 14 }}>
          <Button
            label="Select more photos"
            onPress={() => presentPermissionsPicker(['photo']).then(refresh).catch(() => {})}
          />
        </View>
      )}

      <SettingsSheet
        visible={settingsOpen}
        settings={settings}
        onChange={changeSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  barText: { fontSize: 17, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', padding: 28, gap: 20 },
  message: { fontSize: 20, lineHeight: 28, color: color.ink, textAlign: 'center', fontWeight: '500' },
});
