import { create } from 'zustand';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Task, Category, getTasksForDate, getAllTasks, rolloverTasks, getCategories, toggleTaskCompletion, addTask } from '../db/queries';

interface AppState {
  isDbReady: boolean;
  tasksYesterday: Task[];
  tasksToday: Task[];
  tasksTomorrow: Task[];
  allTasks: Task[];
  categories: Category[];
  setDbReady: (ready: boolean) => void;
  loadTasks: () => Promise<void>;
  toggleTask: (id: string, currentStatus: number) => Promise<void>;
  addNewTask: (title: string, categoryId?: string | null, date?: string | null, time?: string | null, is_recurring?: boolean, parentId?: string | null, priority?: number) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  updateTaskNotes: (id: string, notes: string) => Promise<void>;
  updateTaskPriority: (id: string, priority: number) => Promise<void>;
  addNewCategory: (name: string, icon: string) => Promise<void>;
  enabledFeatures: {
    goals: boolean;
    health: boolean;
    calendar: boolean;
    stats: boolean;
    lifeStats: boolean;
  };
  toggleFeature: (feature: keyof AppState['enabledFeatures']) => void;
  userProfile: { name: string | null; birthdate: string | null } | null;
  loadUserProfile: () => Promise<void>;
  updateUserProfile: (name: string, dob: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  isDbReady: false,
  tasksYesterday: [],
  tasksToday: [],
  tasksTomorrow: [],
  allTasks: [],
  categories: [],
  enabledFeatures: {
    goals: true,
    health: true,
    calendar: true,
    stats: true,
    lifeStats: true,
  },
  userProfile: null,
  toggleFeature: (feature) => set((state) => ({
    enabledFeatures: {
      ...state.enabledFeatures,
      [feature]: !state.enabledFeatures[feature]
    }
  })),
  setDbReady: (isDbReady: boolean) => set({ isDbReady }),
  loadUserProfile: async () => {
    const { getUserProfile } = await import('../db/userQueries');
    const profile = await getUserProfile();
    set({ userProfile: profile });
  },
  updateUserProfile: async (name, dob) => {
    const { saveUserProfile } = await import('../db/userQueries');
    await saveUserProfile(name, dob);
    get().loadUserProfile();
  },
  loadTasks: async () => {
    await rolloverTasks();
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const strYesterday = yesterday.toISOString().split('T')[0];
    const strToday = today.toISOString().split('T')[0];
    const strTomorrow = tomorrow.toISOString().split('T')[0];

    const [tYest, tTod, tTom, allT, cats] = await Promise.all([
      getTasksForDate(strYesterday),
      getTasksForDate(strToday),
      getTasksForDate(strTomorrow),
      getAllTasks(),
      getCategories()
    ]);
    
    set({ 
      tasksYesterday: tYest, 
      tasksToday: tTod, 
      tasksTomorrow: tTom, 
      allTasks: allT,
      categories: cats 
    });
    try {
      const { requestWidgetUpdate } = await import('react-native-android-widget');
      const { TodayWidget } = await import('../widgets/TodayWidget');
      const { LargeTaskWidget } = await import('../widgets/LargeTaskWidget');
      const React = await import('react');
      
      await requestWidgetUpdate({
        widgetName: 'TodayWidget',
        renderWidget: () => React.createElement(TodayWidget, { tasks: tTod, streak: 0 }),
        widgetNotFound: () => {}
      });

      await requestWidgetUpdate({
        widgetName: 'LargeTaskWidget',
        renderWidget: () => React.createElement(LargeTaskWidget, { tasks: tTod }),
        widgetNotFound: () => {}
      });
    } catch (e) {
      console.warn("Widget update failed", e);
    }
  },
  toggleTask: async (id, currentStatus) => {
    await toggleTaskCompletion(id, currentStatus);
    get().loadTasks();
  },
  addNewTask: async (title, categoryId = null, date = null, time = null, is_recurring = false, parentId = null, priority = 0) => {
    if (title.trim()) {
      const { addTask } = await import('../db/queries');
      const id = await addTask(title.trim(), categoryId, date, time, is_recurring ? 1 : 0, parentId, priority);
      
      if (date && time) {
        try {
          const Notifications = await import('expo-notifications');
          let triggerDate = new Date(date);
          const parts = time.split(' ');
          if (parts.length === 2) {
            let [hours, minutes] = parts[0].split(':');
            let hrs = parseInt(hours, 10);
            if (hrs === 12) hrs = 0;
            if (parts[1] === 'PM') hrs += 12;
            triggerDate.setHours(hrs);
            triggerDate.setMinutes(parseInt(minutes, 10));
            triggerDate.setSeconds(0);
            
            if (triggerDate.getTime() > Date.now() || is_recurring) {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'MyLife Reminder',
                  body: `Time for: ${title}`,
                  sound: true,
                },
                trigger: is_recurring ? {
                  hour: triggerDate.getHours(),
                  minute: triggerDate.getMinutes(),
                  repeats: true,
                } : {
                  date: triggerDate,
                },
              });
            }
          }
        } catch (e) {
          console.error('Failed to schedule notification', e);
        }
      }

      get().loadTasks();
    }
  },
  updateTaskNotes: async (id, notes) => {
    const { updateTaskNotes: dbUpdateNotes } = await import('../db/queries');
    await dbUpdateNotes(id, notes);
    get().loadTasks();
  },
  updateTaskPriority: async (id, priority) => {
    const { updateTaskPriority: dbUpdatePriority } = await import('../db/queries');
    await dbUpdatePriority(id, priority);
    get().loadTasks();
  },
  removeTask: async (id) => {
    const { deleteTask } = await import('../db/queries');
    await deleteTask(id);
    get().loadTasks();
  },
  addNewCategory: async (name, icon) => {
    const { addCategory } = await import('../db/queries');
    await addCategory(name.trim().toLowerCase(), icon);
    get().loadTasks();
  }
}));
