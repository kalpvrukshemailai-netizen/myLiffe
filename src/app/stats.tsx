import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, SafeAreaView, Dimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ContributionGraph } from 'react-native-chart-kit';
import { useAppStore } from '../store';

const screenWidth = Dimensions.get("window").width;

export default function StatsScreen() {
  const { allTasks } = useAppStore();
  const [wins, setWins] = useState(0);
  const [misses, setMisses] = useState(0);
  const [heatmapData, setHeatmapData] = useState<{date: string, count: number}[]>([]);

  useEffect(() => {
    // Crunch Analytics Data
    const today = new Date().toISOString().split('T')[0];
    
    // Weekly Review: Wins (completed High Priority) vs Misses (overdue incomplete)
    const highPriorityWins = allTasks.filter(t => t.completed === 1 && t.priority === 2).length;
    const overdueMisses = allTasks.filter(t => t.completed === 0 && t.date && t.date < today && t.is_recurring === 0).length;
    
    setWins(highPriorityWins);
    setMisses(overdueMisses);

    // Heatmap: Count completed tasks per date
    const dateCounts: Record<string, number> = {};
    allTasks.forEach(t => {
      if (t.completed === 1 && t.date) {
        dateCounts[t.date] = (dateCounts[t.date] || 0) + 1;
      }
    });

    const graphData = Object.entries(dateCounts).map(([date, count]) => ({ date, count }));
    // Add today implicitly with 0 if it doesn't exist so the graph always ends on today correctly
    if (!dateCounts[today]) {
      graphData.push({ date: today, count: 0 });
    }
    setHeatmapData(graphData);
  }, [allTasks]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-6 pt-8">
        <Text className="text-text text-4xl font-bold mb-8 tracking-tight">Analytics</Text>
        
        <View className="flex-row justify-between mb-8">
          <View className="bg-surface p-4 rounded-2xl flex-1 mr-2 border border-border items-center">
            <Feather name="clock" size={24} color="#888" className="mb-2" />
            <Text className="text-text text-xl font-bold">2.4m</Text>
            <Text className="text-muted text-xs text-center mt-1">Minutes Lived</Text>
          </View>
          <View className="bg-surface p-4 rounded-2xl flex-1 mx-2 border border-border items-center">
            <Feather name="sunrise" size={24} color="#eab308" className="mb-2" />
            <Text className="text-text text-xl font-bold">14,200</Text>
            <Text className="text-muted text-xs text-center mt-1">Days Left</Text>
          </View>
          <View className="bg-surface p-4 rounded-2xl flex-1 ml-2 border border-border items-center">
            <Feather name="activity" size={24} color="#10b981" className="mb-2" />
            <Text className="text-text text-xl font-bold">25%</Text>
            <Text className="text-muted text-xs text-center mt-1">Life Progress</Text>
          </View>
        </View>

        {/* Heatmap */}
        <Text className="text-text text-xl font-bold mb-4">Habit Heatmap</Text>
        <View className="bg-surface p-4 rounded-2xl border border-border mb-8 overflow-hidden items-center justify-center">
          <ContributionGraph
            values={heatmapData}
            endDate={new Date()}
            numDays={90}
            width={screenWidth - 80}
            height={220}
            chartConfig={{
              backgroundColor: '#1a1a1a',
              backgroundGradientFrom: '#1a1a1a',
              backgroundGradientTo: '#1a1a1a',
              color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
            }}
            tooltipDataAttrs={(value) => ({ 'data-tooltip': "Count: " + (value?.count || 0) })}
          />
        </View>

        <Text className="text-text text-xl font-bold mb-4">Weekly Review</Text>
        <View className="bg-surface p-6 rounded-2xl border border-border mb-12">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <View className="w-3 h-3 rounded-full bg-green-500 mr-3" />
              <Text className="text-text font-medium text-lg">High-Priority Wins</Text>
            </View>
            <Text className="text-text font-bold text-xl">{wins}</Text>
          </View>
          
          <View className="h-[1px] bg-border w-full my-2" />
          
          <View className="flex-row items-center justify-between mt-4">
            <View className="flex-row items-center">
              <View className="w-3 h-3 rounded-full bg-red-500 mr-3" />
              <Text className="text-text font-medium text-lg">Missed Tasks</Text>
            </View>
            <Text className="text-text font-bold text-xl">{misses}</Text>
          </View>
        </View>
        
        <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
