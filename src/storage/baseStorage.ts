import AsyncStorage from "@react-native-async-storage/async-storage";

export interface BaseStorage<T extends { id: string }> {
  getAll: () => Promise<T[]>;
  getById: (id: string) => Promise<T | undefined>;
  create: (item: T) => Promise<T>;
  update: (id: string, item: Partial<T>) => Promise<T | undefined>;
  remove: (id: string) => Promise<void>;
}

export function createStorage<T extends { id: string }>(
  key: string
): BaseStorage<T> {
  const getAll = async (): Promise<T[]> => {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as T[];
  };

  const getById = async (id: string): Promise<T | undefined> => {
    const all = await getAll();
    return all.find((item) => item.id === id);
  };

  const create = async (item: T): Promise<T> => {
    const all = await getAll();
    const updated = [...all, item];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return item;
  };

  const update = async (
    id: string,
    partial: Partial<T>
  ): Promise<T | undefined> => {
    const all = await getAll();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...partial };
    await AsyncStorage.setItem(key, JSON.stringify(all));
    return all[index];
  };

  const remove = async (id: string): Promise<void> => {
    const all = await getAll();
    const updated = all.filter((item) => item.id !== id);
    await AsyncStorage.setItem(key, JSON.stringify(updated));
  };

  return { getAll, getById, create, update, remove };
}
