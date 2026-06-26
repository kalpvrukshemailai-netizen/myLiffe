import React from 'react';
import { View, Text } from 'react-native';

interface ProgressBarProps {
  progress: number; // 0 to 1
  label?: string;
}

export default function ProgressBar({ progress, label }: ProgressBarProps) {
  const percentage = Math.round(progress * 100);
  
  return (
    <View className="my-4">
      {label && (
        <View className="flex-row justify-between mb-2">
          <Text className="text-text font-bold">{label}</Text>
          <Text className="text-muted">{percentage}%</Text>
        </View>
      )}
      <View className="h-3 w-full bg-border rounded-full overflow-hidden">
        <View 
          className="h-full bg-primary rounded-full" 
          style={{ width: `${percentage}%` }}
        />
      </View>
    </View>
  );
}
