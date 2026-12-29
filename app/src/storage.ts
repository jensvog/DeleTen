import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyStats, type Session, type Stats } from './session';

export const AMOUNTS = [10, 20, 30, 50] as const;

export type Settings = {
  onboarded: boolean;
  amount: number;
  reminderOn: boolean;
  hour: number;
  minute: number;
};

export type Saved = { settings: Settings; session: Session | null; stats: Stats; kept: string[] };

const defaults: Settings = { onboarded: false, amount: 10, reminderOn: false, hour: 19, minute: 0 };

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function loadAll(): Promise<Saved> {
  const [settings, session, stats, kept] = await Promise.all([
    read<Partial<Settings>>('settings', {}),
    read<Session | null>('session', null),
    read<Stats>('stats', emptyStats),
    read<string[]>('kept', []),
  ]);
  return { settings: { ...defaults, ...settings }, session, stats, kept };
}

export function save<K extends keyof Saved>(key: K, value: Saved[K]): void {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch((e) =>
    console.warn(`Could not save ${key}`, e),
  );
}
