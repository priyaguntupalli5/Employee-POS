import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // private browsing
  }
};

/** Small key/value store: the phone's keychain/keystore, or localStorage in a browser. */
export const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return web()?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === 'web') return void web()?.setItem(key, value);
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string) {
    if (Platform.OS === 'web') return void web()?.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  },
  async getJson<T>(key: string, fallback: T): Promise<T> {
    const raw = await storage.get(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  setJson(key: string, value: unknown) {
    return storage.set(key, JSON.stringify(value));
  },
};
