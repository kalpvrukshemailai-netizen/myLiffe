import { getDb } from './db';
import { getTasksForDate } from './queries';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface HealthTask {
  id: string;
  title: string;
  icon: string;
  created_at: string;
}

export interface HealthLog {
  id: string;
  health_task_id: string;
  date: string;
  completed: number;
}

export interface WeightLog {
  id: string;
  date: string;
  weight_kg: number;
}

export interface HealthProfile {
  id: string;
  height_cm: number | null;
  updated_at: string;
}

export interface HealthPoint {
  id: string;
  date: string;
  delta: number;
  reason: string;
}

// ─── Health Tasks ─────────────────────────────────────────────────────────────

export const getHealthTasks = async (): Promise<HealthTask[]> => {
  const db = await getDb();
  const native = await db.getAllAsync<HealthTask>(`SELECT * FROM health_tasks ORDER BY created_at ASC`);
  const generic = await db.getAllAsync<{ id: string, title: string, created_at: string, icon: string }>(`
    SELECT t.id, t.title, c.icon, t.date as created_at
    FROM tasks t
    JOIN categories c ON t.category_id = c.id
    WHERE LOWER(c.name) = 'health'
  `);
  return [...native, ...generic];
};

export const addHealthTask = async (title: string, icon: string = 'heart'): Promise<string> => {
  const db = await getDb();
  const id = 'ht_' + Math.random().toString(36).substring(2, 11);
  await db.runAsync(
    `INSERT INTO health_tasks (id, title, icon) VALUES (?, ?, ?)`,
    [id, title.trim(), icon]
  );
  return id;
};

export const deleteHealthTask = async (id: string): Promise<void> => {
  const db = await getDb();
  await db.runAsync(`DELETE FROM health_tasks WHERE id = ?`, [id]);
};

// ─── Health Logs ──────────────────────────────────────────────────────────────

export const getHealthLogsForDate = async (date: string): Promise<HealthLog[]> => {
  const db = await getDb();
  const logs = await db.getAllAsync<HealthLog>(
    `SELECT * FROM health_logs WHERE date = ?`,
    [date]
  );

  const genericTasks = await db.getAllAsync<{ id: string, completed: number }>(`
    SELECT t.id, t.completed
    FROM tasks t
    JOIN categories c ON t.category_id = c.id
    WHERE LOWER(c.name) = 'health'
  `);

  const fakeLogs = genericTasks.map(t => ({
    id: 'fake_' + t.id,
    health_task_id: t.id,
    date: date,
    completed: t.completed
  }));

  return [...logs, ...fakeLogs];
};

export const toggleHealthLog = async (
  taskId: string,
  date: string,
  currentCompleted: number
): Promise<number> => {
  const db = await getDb();
  const newState = currentCompleted === 1 ? 0 : 1;
  const delta = newState === 1 ? 1 : -1;

  if (!taskId.startsWith('ht_')) {
    await db.runAsync(`UPDATE tasks SET completed = ? WHERE id = ?`, [newState, taskId]);
  } else {
    // Upsert the log for native health tasks only
    const existing = await db.getFirstAsync<HealthLog>(
      `SELECT * FROM health_logs WHERE health_task_id = ? AND date = ?`,
      [taskId, date]
    );

    if (existing) {
      await db.runAsync(
        `UPDATE health_logs SET completed = ? WHERE health_task_id = ? AND date = ?`,
        [newState, taskId, date]
      );
    } else {
      const logId = 'hl_' + Math.random().toString(36).substring(2, 11);
      await db.runAsync(
        `INSERT INTO health_logs (id, health_task_id, date, completed) VALUES (?, ?, ?, ?)`,
        [logId, taskId, date, newState]
      );
    }
  }

  // Record point delta
  await addHealthPoint(date, delta, newState === 1 ? `Completed task` : `Unchecked task`);

  return newState;
};

// ─── Points ───────────────────────────────────────────────────────────────────

export const addHealthPoint = async (date: string, delta: number, reason: string): Promise<void> => {
  const db = await getDb();
  const id = 'hp_' + Math.random().toString(36).substring(2, 11);
  await db.runAsync(
    `INSERT INTO health_points (id, date, delta, reason) VALUES (?, ?, ?, ?)`,
    [id, date, delta, reason]
  );
};

export const getTotalPoints = async (): Promise<number> => {
  const db = await getDb();
  const result = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(delta), 0) as total FROM health_points`
  );
  return result?.total ?? 0;
};

export const getPointsForDate = async (date: string): Promise<number> => {
  const db = await getDb();
  const result = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(delta), 0) as total FROM health_points WHERE date = ?`,
    [date]
  );
  return result?.total ?? 0;
};

// ─── Weight Logs ──────────────────────────────────────────────────────────────

export const logWeight = async (date: string, weight_kg: number): Promise<void> => {
  const db = await getDb();
  const id = 'wl_' + Math.random().toString(36).substring(2, 11);
  await db.runAsync(
    `INSERT INTO weight_logs (id, date, weight_kg) VALUES (?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET weight_kg = excluded.weight_kg`,
    [id, date, weight_kg]
  );
};

export const getWeightLogs = async (period: 'week' | 'month' | 'quarter'): Promise<WeightLog[]> => {
  const db = await getDb();
  const days = period === 'week' ? 7 : period === 'month' ? 30 : 90;
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().split('T')[0];
  return await db.getAllAsync<WeightLog>(
    `SELECT * FROM weight_logs WHERE date >= ? ORDER BY date ASC`,
    [sinceStr]
  );
};

export const getLatestWeight = async (): Promise<WeightLog | null> => {
  const db = await getDb();
  return await db.getFirstAsync<WeightLog>(
    `SELECT * FROM weight_logs ORDER BY date DESC LIMIT 1`
  );
};

// ─── Health Profile ───────────────────────────────────────────────────────────

export const getHealthProfile = async (): Promise<HealthProfile | null> => {
  const db = await getDb();
  return await db.getFirstAsync<HealthProfile>(`SELECT * FROM health_profile WHERE id = 'me'`);
};

export const saveHealthProfile = async (height_cm: number): Promise<void> => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO health_profile (id, height_cm, updated_at) VALUES ('me', ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET height_cm = excluded.height_cm, updated_at = CURRENT_TIMESTAMP`,
    [height_cm]
  );
};

// ─── Health Stats ─────────────────────────────────────────────────────────────

export const getHealthStats = async (): Promise<{
  totalPoints: number;
  daysFullyCompleted: number;
  currentStreak: number;
  avgCompletionRate: number;
}> => {
  const db = await getDb();

  const totalPoints = await getTotalPoints();

  // Get all distinct dates that have logs
  const dates = await db.getAllAsync<{ date: string }>(
    `SELECT DISTINCT date FROM health_logs ORDER BY date DESC`
  );

  const healthTasks = await getHealthTasks();
  const taskCount = healthTasks.length;

  let daysFullyCompleted = 0;
  let totalCompletionRate = 0;
  let daysWithData = 0;

  for (const { date } of dates) {
    const completed = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM health_logs WHERE date = ? AND completed = 1`,
      [date]
    );
    const completedCount = completed?.count ?? 0;
    if (taskCount > 0) {
      const rate = completedCount / taskCount;
      totalCompletionRate += rate;
      daysWithData++;
      if (completedCount > 0) {
        daysFullyCompleted++;
      }
    }
  }

  // Calculate current streak (consecutive days with >= 75% tasks done)
  let currentStreak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    const tasks = await getTasksForDate(dateStr);
    const total = tasks.length;
    const completed = tasks.filter((t: any) => t.completed === 1).length;
    const rate = total > 0 ? completed / total : 0;

    if (rate >= 0.75) {
      currentStreak++;
    } else if (i > 0) {
      break; // Missed a day in the past, streak breaks
    }
    // if i === 0 and rate < 0.75, we don't break the streak since today is not over yet
  }

  const avgCompletionRate = daysWithData > 0
    ? Math.round((totalCompletionRate / daysWithData) * 100)
    : 0;

  return { totalPoints, daysFullyCompleted, currentStreak, avgCompletionRate };
};
