"use no memo";
import React from 'react';
import { FlexWidget, TextWidget, SvgWidget } from 'react-native-android-widget';

interface Task {
  id: string;
  title: string;
  completed: number;
}

interface TodayWidgetProps {
  tasks: Task[];
  streak?: number;
}

export function TodayWidget({ tasks = [], streak = 0 }: TodayWidgetProps) {
  const safeTasks = tasks || [];
  const remaining = safeTasks.filter(t => t.completed === 0).length;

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
        text="Today's Mission"
        style={{
          fontSize: 20,
          color: '#ffffff',
          fontWeight: 'bold',
          marginBottom: 8,
        }}
      />
      
      {safeTasks.slice(0, 3).map(task => (
        <FlexWidget
          key={task.id}
          clickAction="TOGGLE_TASK"
          clickActionData={{ id: task.id, status: task.completed }}
          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}
        >
          <FlexWidget
            style={{
              width: 16,
              height: 16,
              borderRadius: 4,
              borderWidth: 1,
              borderColor: task.completed ? '#ffffff' : '#888888',
              backgroundColor: task.completed ? '#ffffff' : '#00000000',
              marginRight: 8,
            }}
          />
          <TextWidget
            text={task.title}
            style={{
              fontSize: 14,
              color: task.completed ? '#888888' : '#ffffff',
            }}
          />
        </FlexWidget>
      ))}

      {safeTasks.length > 3 ? (
        <TextWidget
          text={`+ ${safeTasks.length - 3} more...`}
          style={{ fontSize: 12, color: '#888888', marginTop: 4 }}
        />
      ) : null}

      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
        <TextWidget
          text={`${remaining} Remaining`}
          style={{ fontSize: 12, color: '#ffffff', fontWeight: 'bold' }}
        />
        <TextWidget
          text={`Streak: ${streak} Days`}
          style={{ fontSize: 12, color: '#ffffff', fontWeight: 'bold' }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
