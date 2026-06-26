import React, { useEffect, useState } from 'react';
import { View, Text, SafeAreaView, ScrollView } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useAppStore } from '../../store';
import TaskItem from '../../components/TaskItem';

export default function CalendarScreen() {
  const { allTasks, loadTasks, toggleTask } = useAppStore();
  const [markedDates, setMarkedDates] = useState<any>({});
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    const dates: any = {};
    // Mark today
    const today = new Date().toISOString().split('T')[0];
    dates[today] = { marked: true, dotColor: '#ffffff' };
    
    // Mark tasks
    allTasks.forEach(task => {
      if (task.date) {
        dates[task.date] = { ...dates[task.date], marked: true, dotColor: '#ffffff' };
      }
    });

    // Mark selected
    dates[selectedDate] = { ...dates[selectedDate], selected: true, selectedColor: '#ffffff', selectedTextColor: '#000000' };
    
    setMarkedDates(dates);
  }, [allTasks, selectedDate]);

  const displayTasks = allTasks.filter(t => {
    const isExactDate = t.date === selectedDate || (!t.date && selectedDate === new Date().toISOString().split('T')[0]);
    const isRecurringMatch = t.is_recurring === 1 && t.date && t.date <= selectedDate;
    return isExactDate || isRecurringMatch;
  });

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-4 pt-8">
        <Text className="text-text text-4xl font-bold mb-6 tracking-tight">Calendar</Text>
        
        <View className="bg-surface rounded-2xl overflow-hidden border border-border pb-4 mb-8">
          <Calendar
            theme={{
              backgroundColor: '#111111',
              calendarBackground: '#111111',
              textSectionTitleColor: '#888888',
              selectedDayBackgroundColor: '#ffffff',
              selectedDayTextColor: '#000000',
              todayTextColor: '#ffffff',
              dayTextColor: '#ffffff',
              textDisabledColor: '#333333',
              dotColor: '#ffffff',
              selectedDotColor: '#000000',
              arrowColor: '#ffffff',
              monthTextColor: '#ffffff',
              indicatorColor: '#ffffff',
            }}
            markedDates={markedDates}
            onDayPress={(day: any) => setSelectedDate(day.dateString)}
          />
        </View>

        <Text className="text-text text-xl font-bold mb-4">Scheduled for {selectedDate}</Text>
        
        {displayTasks.length === 0 ? (
          <Text className="text-muted italic text-center py-8">No tasks scheduled for this date.</Text>
        ) : (
          <View className="bg-surface rounded-2xl overflow-hidden border border-border mb-8">
            {displayTasks.map(task => (
              <TaskItem 
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task.id, task.completed)}
              />
            ))}
          </View>
        )}
        
        <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
