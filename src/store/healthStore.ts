import { create } from 'zustand';
import {
  HealthTask, HealthLog, WeightLog, HealthProfile,
  getHealthTasks, addHealthTask, deleteHealthTask,
  getHealthLogsForDate, toggleHealthLog,
  logWeight, getWeightLogs, getLatestWeight,
  getHealthProfile, saveHealthProfile,
  getTotalPoints, getHealthStats,
} from '../db/healthQueries';

interface HealthState {
  healthTasks: HealthTask[];
  logsForToday: HealthLog[];
  totalPoints: number;
  weightLogs: WeightLog[];
  latestWeight: WeightLog | null;
  healthProfile: HealthProfile | null;
  stats: {
    totalPoints: number;
    daysFullyCompleted: number;
    currentStreak: number;
    avgCompletionRate: number;
  };
  lastPointDelta: number | null; // for flash animation

  loadHealthData: () => Promise<void>;
  loadWeightLogs: (period: 'week' | 'month' | 'quarter') => Promise<void>;
  toggleTask: (taskId: string, currentCompleted: number) => Promise<void>;
  addTask: (title: string, icon?: string) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  saveWeight: (date: string, weight_kg: number) => Promise<void>;
  updateProfile: (height_cm: number) => Promise<void>;
  clearPointDelta: () => void;
}

export const useHealthStore = create<HealthState>((set, get) => ({
  healthTasks: [],
  logsForToday: [],
  totalPoints: 0,
  weightLogs: [],
  latestWeight: null,
  healthProfile: null,
  stats: { totalPoints: 0, daysFullyCompleted: 0, currentStreak: 0, avgCompletionRate: 0 },
  lastPointDelta: null,

  loadHealthData: async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [tasks, logs, points, profile, latest, stats] = await Promise.all([
        getHealthTasks(),
        getHealthLogsForDate(today),
        getTotalPoints(),
        getHealthProfile(),
        getLatestWeight(),
        getHealthStats(),
      ]);
      set({
        healthTasks: tasks,
        logsForToday: logs,
        totalPoints: points,
        healthProfile: profile,
        latestWeight: latest,
        stats,
      });

      try {
        const { requestWidgetUpdate } = await import('react-native-android-widget');
        const { DashboardWidget } = await import('../widgets/DashboardWidget');
        const React = await import('react');
        
        await requestWidgetUpdate({
          widgetName: 'DashboardWidget',
          renderWidget: () => React.createElement(DashboardWidget, { 
            totalPoints: points, 
            currentStreak: stats.currentStreak, 
            daysFullyCompleted: stats.daysFullyCompleted 
          }),
          widgetNotFound: () => {}
        });
      } catch (widgetError) {
        console.warn("Dashboard widget update failed", widgetError);
      }
    } catch (e) {
      console.error('loadHealthData error', e);
    }
  },

  loadWeightLogs: async (period) => {
    try {
      const logs = await getWeightLogs(period);
      set({ weightLogs: logs });
    } catch (e) {
      console.error('loadWeightLogs error', e);
    }
  },

  toggleTask: async (taskId, currentCompleted) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const newState = await toggleHealthLog(taskId, today, currentCompleted);
      const delta = newState === 1 ? 1 : -1;

      // Check if all tasks are now completed for bonus
      const allLogs = await getHealthLogsForDate(today);
      const tasks = get().healthTasks;
      const allDone = tasks.length > 0 && tasks.every(t =>
        allLogs.find(l => l.health_task_id === t.id && l.completed === 1)
      );

      let finalDelta = delta;
      if (allDone && newState === 1) {
        const { addHealthPoint } = await import('../db/healthQueries');
        await addHealthPoint(today, 3, 'All tasks completed bonus!');
        finalDelta = 4; // +1 task + +3 bonus
      }

      set({ lastPointDelta: finalDelta });
      await get().loadHealthData();
    } catch (e) {
      console.error('toggleTask error', e);
    }
  },

  addTask: async (title, icon = 'heart') => {
    try {
      await addHealthTask(title, icon);
      await get().loadHealthData();
    } catch (e) {
      console.error('addTask error', e);
    }
  },

  removeTask: async (id) => {
    try {
      await deleteHealthTask(id);
      await get().loadHealthData();
    } catch (e) {
      console.error('removeTask error', e);
    }
  },

  saveWeight: async (date, weight_kg) => {
    try {
      await logWeight(date, weight_kg);
      const latest = await getLatestWeight();
      set({ latestWeight: latest });
    } catch (e) {
      console.error('saveWeight error', e);
    }
  },

  updateProfile: async (height_cm) => {
    try {
      await saveHealthProfile(height_cm);
      const profile = await getHealthProfile();
      set({ healthProfile: profile });
    } catch (e) {
      console.error('updateProfile error', e);
    }
  },

  clearPointDelta: () => set({ lastPointDelta: null }),
}));
