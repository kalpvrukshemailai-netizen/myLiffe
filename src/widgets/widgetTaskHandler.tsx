"use no memo";
import React from 'react';
import { registerWidgetTaskHandler, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { TodayWidget } from './TodayWidget';
import { LargeTaskWidget } from './LargeTaskWidget';
import { DashboardWidget } from './DashboardWidget';
import { getTasksForDate, toggleTaskCompletion } from '../db/queries';
import { getTotalPoints, getHealthStats } from '../db/healthQueries';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  try {
    if (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === 'TOGGLE_TASK' && props.clickActionData) {
      const id = String(props.clickActionData.id);
      const status = Number(props.clickActionData.status);
      await toggleTaskCompletion(id, status);
    }
    
    if (props.widgetInfo?.widgetName === 'DashboardWidget') {
      const points = await getTotalPoints();
      const stats = await getHealthStats();
      props.renderWidget(<DashboardWidget totalPoints={points} currentStreak={stats.currentStreak} daysFullyCompleted={stats.daysFullyCompleted} />);
      return;
    }

    // Always render the task widgets
    const today = new Date().toISOString().split('T')[0];
    const tasks = await getTasksForDate(today);
    
    if (props.widgetInfo?.widgetName === 'LargeTaskWidget') {
      props.renderWidget(<LargeTaskWidget tasks={tasks || []} />);
    } else {
      props.renderWidget(<TodayWidget tasks={tasks || []} streak={0} />);
    }
  } catch (e: any) {
    console.error("=== WIDGET CRASH ===", e.message, e.stack);
    if (props.widgetInfo?.widgetName === 'DashboardWidget') {
      props.renderWidget(<DashboardWidget totalPoints={0} currentStreak={0} daysFullyCompleted={0} />);
    } else if (props.widgetInfo?.widgetName === 'LargeTaskWidget') {
      props.renderWidget(<LargeTaskWidget tasks={[]} />);
    } else {
      props.renderWidget(<TodayWidget tasks={[]} streak={0} />);
    }
  }
}

registerWidgetTaskHandler(widgetTaskHandler);
