"use no memo";
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

interface Task {
  id: string;
  title: string;
  completed: number;
}

interface LargeTaskWidgetProps {
  tasks: Task[];
}

export function LargeTaskWidget({ tasks = [] }: LargeTaskWidgetProps) {
  const safeTasks = tasks || [];
  const total = safeTasks.length;
  const completed = safeTasks.filter(t => t.completed === 1).length;
  const remaining = total - completed;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#111111',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'column',
      }}
    >
      <TextWidget
        text="All Tasks"
        style={{
          fontSize: 22,
          color: '#ffffff',
          fontWeight: 'bold',
          marginBottom: 8,
        }}
      />

      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <FlexWidget style={{ flex: 1, height: 6, backgroundColor: '#333333', borderRadius: 3, marginRight: 8, flexDirection: 'row' }}>
          {progress > 0 && <FlexWidget style={{ flex: progress, height: 'match_parent', backgroundColor: '#10b981', borderRadius: 3 }} />}
          {progress < 100 && <FlexWidget style={{ flex: 100 - progress, height: 'match_parent' }} />}
        </FlexWidget>
        <TextWidget text={`${progress}%`} style={{ fontSize: 12, color: '#10b981', fontWeight: 'bold' }} />
      </FlexWidget>
      
      {safeTasks.slice(0, 12).map(task => (
        <FlexWidget
          key={task.id}
          clickAction="TOGGLE_TASK"
          clickActionData={{ id: task.id, status: task.completed }}
          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
        >
          <FlexWidget
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              borderWidth: 2,
              borderColor: task.completed ? '#10b981' : '#888888',
              backgroundColor: task.completed ? '#10b981' : '#00000000',
              marginRight: 10,
            }}
          />
          <TextWidget
            text={task.title}
            style={{
              fontSize: 15,
              color: task.completed ? '#888888' : '#ffffff',
            }}
          />
        </FlexWidget>
      ))}

      {safeTasks.length > 12 ? (
        <TextWidget
          text={`+ ${safeTasks.length - 12} more...`}
          style={{ fontSize: 13, color: '#888888', marginTop: 4, marginBottom: 4 }}
        />
      ) : null}

      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        <TextWidget
          text={`${remaining} Tasks Remaining`}
          style={{ fontSize: 13, color: '#10b981', fontWeight: 'bold' }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
