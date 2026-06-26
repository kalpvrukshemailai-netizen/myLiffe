import { getDb } from './db';

export interface UserProfile {
  id: string;
  name: string | null;
  birthdate: string | null;
}

export const getUserProfile = async (): Promise<UserProfile | null> => {
  const db = await getDb();
  await db.runAsync(`INSERT OR IGNORE INTO users (id) VALUES ('me')`);
  return await db.getFirstAsync<UserProfile>(`SELECT id, name, birthdate FROM users WHERE id = 'me'`);
};

export const saveUserProfile = async (name: string, dob: string): Promise<void> => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO users (id, name, birthdate) VALUES ('me', ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, birthdate = excluded.birthdate`,
    [name, dob]
  );
};
