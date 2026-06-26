import * as SQLite from 'expo-sqlite';
import { getDb } from './db';
import { addHealthPoint } from './healthQueries';

export interface Task {
  id: string;
  title: string;
  category_id: string | null;
  priority: number;
  completed: number;
  date: string | null;
  time: string | null;
  is_recurring: number;
  parent_id: string | null;
  notes: string | null;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export const getCategories = async (): Promise<Category[]> => {
  const db = await getDb();
  return await db.getAllAsync<Category>(`SELECT * FROM categories`);
};

export const addCategory = async (name: string, icon: string) => {
  const db = await getDb();
  const id = 'cat_' + Math.random().toString(36).substring(2, 9);
  await db.runAsync(`INSERT INTO categories (id, name, icon) VALUES (?, ?, ?)`, [id, name, icon]);
};

export const rolloverTasks = async () => {
  const db = await getDb();
  const today = new Date().toISOString().split('T')[0];
  // Transfer any uncompleted non-recurring past tasks to today
  await db.runAsync(
    `UPDATE tasks SET date = ? WHERE date < ? AND completed = 0 AND is_recurring = 0`,
    [today, today]
  );
};

export const getTasksForDate = async (targetDate: string): Promise<Task[]> => {
  try {
    const db = await getDb();
    return await db.getAllAsync<Task>(
      `SELECT * FROM tasks WHERE date = ? OR date IS NULL ORDER BY completed ASC, priority DESC`,
      [targetDate ?? null]
    );
  } catch(e) {
    console.error("getTasksForDate CRASH", e);
    return [];
  }
};

export const getAllTasks = async (): Promise<Task[]> => {
  try {
    const db = await getDb();
    return await db.getAllAsync<Task>(`SELECT * FROM tasks ORDER BY completed ASC, priority DESC`);
  } catch(e) {
    console.error("getAllTasks CRASH", e);
    return [];
  }
};

export const addTask = async (title: string, category_id: string | null = null, date: string | null = null, time: string | null = null, is_recurring: number = 0, parent_id: string | null = null, priority: number = 0) => {
  try {
    const db = await getDb();
    const id = Math.random().toString(36).substring(2, 15);
    
    // STRICTLY sanitize all variables to prevent `undefined` crashing the Native Module
    const safe_title = title ?? "Untitled";
    const safe_category = category_id ?? null;
    const safe_date = date ?? null;
    const safe_time = time ?? null;
    const safe_parent = parent_id ?? null;
    const safe_priority = priority ?? 0;
    const safe_recurring = is_recurring ?? 0;

    console.log("INSERTING TASK:", { id, safe_title, safe_category, safe_priority, safe_date, safe_time, safe_recurring, safe_parent });

    await db.runAsync(
      `INSERT INTO tasks (id, title, category_id, priority, completed, date, time, is_recurring, parent_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, safe_title, safe_category, safe_priority, 0, safe_date, safe_time, safe_recurring, safe_parent]
    );
    return id;
  } catch (e) {
    console.error("addTask CRASH", e);
    throw e;
  }
};

export const deleteTask = async (id: string) => {
  const db = await getDb();
  await db.runAsync(`DELETE FROM tasks WHERE id = ?`, [id]);
};

export interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  deadline: string | null;
}

export const getGoals = async (): Promise<Goal[]> => {
  const db = await getDb();
  return await db.getAllAsync<Goal>(`SELECT * FROM goals`);
};

export const addGoal = async (title: string, target: number, deadline: string | null = null) => {
  const db = await getDb();
  const id = 'goal_' + Math.random().toString(36).substring(2, 9);
  await db.runAsync(`INSERT INTO goals (id, title, target, deadline) VALUES (?, ?, ?, ?)`, [id, title, target, deadline]);
};

export const updateGoalProgress = async (id: string, current: number) => {
  const db = await getDb();
  await db.runAsync(`UPDATE goals SET current = ? WHERE id = ?`, [current, id]);
};

export const deleteGoal = async (id: string) => {
  const db = await getDb();
  await db.runAsync(`DELETE FROM goals WHERE id = ?`, [id]);
};

export const editGoal = async (id: string, title: string, target: number) => {
  const db = await getDb();
  await db.runAsync(`UPDATE goals SET title = ?, target = ? WHERE id = ?`, [title, target, id]);
};

export const updateTaskNotes = async (id: string, notes: string) => {
  const db = await getDb();
  await db.runAsync(`UPDATE tasks SET notes = ? WHERE id = ?`, [notes, id]);
};

export const updateTaskPriority = async (id: string, priority: number) => {
  const db = await getDb();
  await db.runAsync(`UPDATE tasks SET priority = ? WHERE id = ?`, [priority, id]);
};

export const getSubtasks = async (parentId: string): Promise<Task[]> => {
  const db = await getDb();
  return await db.getAllAsync<Task>(`SELECT * FROM tasks WHERE parent_id = ?`, [parentId]);
};

export const toggleTaskCompletion = async (id: string, currentStatus: number) => {
  const db = await getDb();
  const newStatus = currentStatus === 1 ? 0 : 1;
  const delta = newStatus === 1 ? 1 : -1;
  await db.runAsync(
    `UPDATE tasks SET completed = ? WHERE id = ?`,
    [newStatus, id]
  );
  
  const today = new Date().toISOString().split('T')[0];
  await addHealthPoint(today, delta, newStatus === 1 ? 'Completed task' : 'Unchecked task');

  // Only sync to health_logs if this task is a health task (foreign key constraint)
  const isHealthTask = await db.getFirstAsync<{id: string}>(
    `SELECT id FROM health_tasks WHERE id = ?`, [id]
  );

  if (isHealthTask) {
    const existing = await db.getFirstAsync<{id: string}>(`SELECT id FROM health_logs WHERE health_task_id = ? AND date = ?`, [id, today]);
    if (existing) {
      await db.runAsync(`UPDATE health_logs SET completed = ? WHERE health_task_id = ? AND date = ?`, [newStatus, id, today]);
    } else {
      const logId = 'hl_' + Math.random().toString(36).substring(2, 11);
      await db.runAsync(`INSERT INTO health_logs (id, health_task_id, date, completed) VALUES (?, ?, ?, ?)`, [logId, id, today, newStatus]);
    }
  }
};

