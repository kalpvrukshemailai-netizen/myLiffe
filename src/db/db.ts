import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDb = (): Promise<SQLite.SQLiteDatabase> => {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('mylife.db');

      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT,
          email TEXT,
          birthdate TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          icon TEXT
        );

        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category_id TEXT,
          parent_id TEXT,
          date TEXT,
          completed INTEGER DEFAULT 0,
          priority INTEGER DEFAULT 0,
          FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL,
          FOREIGN KEY(parent_id) REFERENCES tasks(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS habits (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category_id TEXT,
          FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS habit_logs (
          id TEXT PRIMARY KEY,
          habit_id TEXT NOT NULL,
          date TEXT NOT NULL,
          completed INTEGER DEFAULT 0,
          FOREIGN KEY(habit_id) REFERENCES habits(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS goals (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          target INTEGER NOT NULL,
          current INTEGER DEFAULT 0,
          deadline TEXT
        );

        CREATE TABLE IF NOT EXISTS streaks (
          id TEXT PRIMARY KEY,
          habit_id TEXT NOT NULL UNIQUE,
          current_streak INTEGER DEFAULT 0,
          best_streak INTEGER DEFAULT 0,
          FOREIGN KEY(habit_id) REFERENCES habits(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS health_tasks (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          icon TEXT DEFAULT 'heart',
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS health_logs (
          id TEXT PRIMARY KEY,
          health_task_id TEXT NOT NULL,
          date TEXT NOT NULL,
          completed INTEGER DEFAULT 0,
          FOREIGN KEY(health_task_id) REFERENCES health_tasks(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS weight_logs (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL UNIQUE,
          weight_kg REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS health_profile (
          id TEXT PRIMARY KEY DEFAULT 'me',
          height_cm REAL,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS health_points (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL,
          delta INTEGER NOT NULL,
          reason TEXT
        );
      `);

      const { user_version: currentDbVersion } = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');

      if (currentDbVersion < 3) {
        try { await db.execAsync(`ALTER TABLE tasks ADD COLUMN notes TEXT;`); } catch (e) {}
        try { await db.execAsync(`ALTER TABLE tasks ADD COLUMN priority INTEGER DEFAULT 0;`); } catch (e) {}
        await db.execAsync(`PRAGMA user_version = 3;`);
      }

      if (currentDbVersion < 4) {
        try { await db.execAsync(`CREATE TABLE IF NOT EXISTS health_tasks (id TEXT PRIMARY KEY, title TEXT NOT NULL, icon TEXT DEFAULT 'heart', created_at TEXT DEFAULT CURRENT_TIMESTAMP);`); } catch (e) {}
        try { await db.execAsync(`CREATE TABLE IF NOT EXISTS health_logs (id TEXT PRIMARY KEY, health_task_id TEXT NOT NULL, date TEXT NOT NULL, completed INTEGER DEFAULT 0, FOREIGN KEY(health_task_id) REFERENCES health_tasks(id) ON DELETE CASCADE);`); } catch (e) {}
        try { await db.execAsync(`CREATE TABLE IF NOT EXISTS weight_logs (id TEXT PRIMARY KEY, date TEXT NOT NULL UNIQUE, weight_kg REAL NOT NULL);`); } catch (e) {}
        try { await db.execAsync(`CREATE TABLE IF NOT EXISTS health_profile (id TEXT PRIMARY KEY DEFAULT 'me', height_cm REAL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);`); } catch (e) {}
        try { await db.execAsync(`CREATE TABLE IF NOT EXISTS health_points (id TEXT PRIMARY KEY, date TEXT NOT NULL, delta INTEGER NOT NULL, reason TEXT);`); } catch (e) {}
        await db.execAsync(`PRAGMA user_version = 4;`);
      }

      try {
        await db.execAsync(`ALTER TABLE users ADD COLUMN birthdate TEXT;`);
      } catch (e) {}
      try {
        await db.execAsync(`ALTER TABLE tasks ADD COLUMN time TEXT;`);
      } catch (e) {}
      try {
        await db.execAsync(`ALTER TABLE tasks ADD COLUMN is_recurring INTEGER DEFAULT 0;`);
      } catch (e) {}

      await db.execAsync(`
        INSERT OR IGNORE INTO categories (id, name, icon) VALUES ('health', 'Health', 'activity');
        INSERT OR IGNORE INTO categories (id, name, icon) VALUES ('work', 'Work', 'briefcase');
        INSERT OR IGNORE INTO categories (id, name, icon) VALUES ('personal', 'Personal', 'user');
      `);

      return db;
    })();
  }
  return dbPromise;
};

export const initDb = async () => {
  return await getDb();
};
