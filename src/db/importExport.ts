import { getDb } from './db';
import { Task, Goal } from './queries';

export const exportDataToJSON = async (): Promise<string> => {
  const db = await getDb();
  const tasks = await db.getAllAsync<Task>(`SELECT * FROM tasks`);
  const goals = await db.getAllAsync<Goal>(`SELECT * FROM goals`);
  
  return JSON.stringify({ tasks, goals }, null, 2);
};

export const importDataFromJSON = async (jsonString: string): Promise<boolean> => {
  try {
    const data = JSON.parse(jsonString);
    if (!data.tasks && !data.goals) return false;

    const db = await getDb();
    
    if (data.tasks && Array.isArray(data.tasks)) {
      for (const t of data.tasks) {
        const id = t.id || Math.random().toString(36).substring(2, 15);
        await db.runAsync(
          `INSERT OR REPLACE INTO tasks (id, title, category_id, priority, completed, date, time, is_recurring, parent_id, notes) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id, 
            t.title ?? 'Untitled', 
            t.category_id ?? null, 
            t.priority ?? 0, 
            t.completed ?? 0, 
            t.date ?? null, 
            t.time ?? null, 
            t.is_recurring ?? 0, 
            t.parent_id ?? null, 
            t.notes ?? null
          ]
        );
      }
    }

    if (data.goals && Array.isArray(data.goals)) {
      for (const g of data.goals) {
        const id = g.id || 'goal_' + Math.random().toString(36).substring(2, 9);
        await db.runAsync(
          `INSERT OR REPLACE INTO goals (id, title, target, current, deadline) VALUES (?, ?, ?, ?, ?)`,
          [
            id, 
            g.title ?? 'Untitled Goal', 
            g.target ?? 100, 
            g.current ?? 0, 
            g.deadline ?? null
          ]
        );
      }
    }
    
    return true;
  } catch (e) {
    console.error("Import JSON failed", e);
    return false;
  }
};
