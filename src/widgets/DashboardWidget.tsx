"use no memo";
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

interface DashboardWidgetProps {
  totalPoints: number;
  currentStreak: number;
  daysFullyCompleted: number;
}

export function DashboardWidget({ totalPoints = 0, currentStreak = 0, daysFullyCompleted = 0 }: DashboardWidgetProps) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#0a0a0a',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <TextWidget
        text="MyLife Stats"
        style={{
          fontSize: 20,
          color: '#ffffff',
          fontWeight: 'bold',
          marginBottom: 12,
        }}
      />
      
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
        <FlexWidget style={{ flexDirection: 'column', alignItems: 'center', backgroundColor: '#1a140a', borderRadius: 12, padding: 12, flex: 1, marginRight: 8 }}>
          <TextWidget text="Total Points" style={{ fontSize: 12, color: '#888888', marginBottom: 4 }} />
          <TextWidget text={`${totalPoints}`} style={{ fontSize: 24, color: '#f59e0b', fontWeight: 'bold' }} />
        </FlexWidget>
        
        <FlexWidget style={{ flexDirection: 'column', alignItems: 'center', backgroundColor: '#0d0d1a', borderRadius: 12, padding: 12, flex: 1, marginLeft: 8 }}>
          <TextWidget text="Current Streak" style={{ fontSize: 12, color: '#888888', marginBottom: 4 }} />
          <TextWidget text={`${currentStreak} days`} style={{ fontSize: 20, color: '#6366f1', fontWeight: 'bold' }} />
        </FlexWidget>
      </FlexWidget>
      
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <TextWidget text={`You have fully completed your tasks on ${daysFullyCompleted} days!`} style={{ fontSize: 12, color: '#10b981', textAlign: 'center' }} />
      </FlexWidget>
    </FlexWidget>
  );
}
