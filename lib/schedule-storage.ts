import AsyncStorage from '@react-native-async-storage/async-storage';
import { WeeklySchedule } from './schedule';

const STORAGE_KEY = 'stryk_weekly_schedule';

export async function loadCachedSchedule(): Promise<WeeklySchedule | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveSchedule(schedule: WeeklySchedule): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(schedule));
}

export async function clearSchedule(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
