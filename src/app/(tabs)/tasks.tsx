import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TaskItem from '../../components/TaskItem';
import AddTaskModal from '../../components/AddTaskModal';
import { HamburgerButton } from '../../components/Sidebar';
import { useAppStore } from '../../store';

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const { allTasks, categories, loadTasks, toggleTask, isDbReady } = useAppStore();
  
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (isDbReady) {
      loadTasks();
    }
  }, [isDbReady]);

  const dateString = selectedDate.toISOString().split('T')[0];
  const activeTasks = allTasks.filter(t => 
    t.date === dateString || (t.is_recurring === 1 && t.date && t.date <= dateString)
  );

  // Check if selectedDate matches 'yesterday', 'today', or 'tomorrow'
  const today = new Date();
  const getRelativeName = (d: Date) => {
    const dStr = d.toISOString().split('T')[0];
    const todayStr = today.toISOString().split('T')[0];
    const yest = new Date(today); yest.setDate(today.getDate() - 1);
    const tom = new Date(today); tom.setDate(today.getDate() + 1);
    if (dStr === todayStr) return 'Today';
    if (dStr === yest.toISOString().split('T')[0]) return 'Yesterday';
    if (dStr === tom.toISOString().split('T')[0]) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleDateSelect = (type: 'yesterday' | 'today' | 'tomorrow') => {
    const d = new Date();
    if (type === 'yesterday') d.setDate(d.getDate() - 1);
    if (type === 'tomorrow') d.setDate(d.getDate() + 1);
    setSelectedDate(d);
    setShowDropdown(false);
  };

  const onDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
    }
  };

  if (!isDbReady) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading tasks...</Text>
      </View>
    );
  }

  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter(t => t.completed === 1).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <HamburgerButton />
        
        <View style={styles.headerCenter}>
          <TouchableOpacity 
            style={styles.dropdownBtn} 
            onPress={() => setShowDropdown(!showDropdown)}
          >
            <Text style={styles.dropdownText}>{getRelativeName(selectedDate)}</Text>
            <Feather name={showDropdown ? "chevron-up" : "chevron-down"} size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.calendarBtn}
          onPress={() => setShowDatePicker(true)}
        >
          <Feather name="calendar" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Dropdown Menu Overlay */}
      {showDropdown && (
        <View style={styles.dropdownMenu}>
          <TouchableOpacity style={styles.dropdownItem} onPress={() => handleDateSelect('yesterday')}>
            <Text style={styles.dropdownItemText}>Yesterday</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.dropdownItem} onPress={() => handleDateSelect('today')}>
            <Text style={styles.dropdownItemText}>Today</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.dropdownItem} onPress={() => handleDateSelect('tomorrow')}>
            <Text style={styles.dropdownItemText}>Tomorrow</Text>
          </TouchableOpacity>
        </View>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      {totalTasks > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Daily Progress</Text>
            <Text style={styles.progressText}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
      )}

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {categories.map(category => {
          const catTasks = activeTasks
            .filter(t => t.category_id === category.id && !t.parent_id)
            .sort((a, b) => {
              if (a.completed !== b.completed) return a.completed - b.completed;
              return b.priority - a.priority;
            });
          if (catTasks.length === 0) return null;
          return (
            <View key={category.id} style={{ marginBottom: 20 }}>
              <View style={styles.catHeader}>
                <Feather name={category.icon as any} size={18} color="#fff" />
                <Text style={styles.catName}>{category.name}</Text>
              </View>
              <View style={styles.taskGroup}>
                {catTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => toggleTask(task.id, task.completed)}
                  />
                ))}
              </View>
            </View>
          );
        })}

        {activeTasks.filter(t => !t.category_id && !t.parent_id).length > 0 && (
          <View style={{ marginBottom: 20 }}>
            <Text style={styles.catName}>Others</Text>
            <View style={styles.taskGroup}>
              {activeTasks
                .filter(t => !t.category_id && !t.parent_id)
                .sort((a, b) => {
                  if (a.completed !== b.completed) return a.completed - b.completed;
                  return b.priority - a.priority;
                })
                .map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => toggleTask(task.id, task.completed)}
                  />
              ))}
            </View>
          </View>
        )}

        {activeTasks.length === 0 && (
          <View style={styles.emptyTasks}>
            <Feather name="inbox" size={40} color="#1a1a1a" />
            <Text style={styles.emptyText}>No tasks for {getRelativeName(selectedDate)}</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => setIsAddModalVisible(true)}
      >
        <Feather name="plus" size={28} color="#000" />
      </TouchableOpacity>

      {isAddModalVisible && (
        <AddTaskModal
          visible={isAddModalVisible}
          onClose={() => setIsAddModalVisible(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', position: 'relative' },
  loading: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#333', fontSize: 15, fontWeight: '600' },
  scroll: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 16, zIndex: 10,
    borderBottomWidth: 1, borderBottomColor: '#111', backgroundColor: '#000'
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  dropdownBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#111', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: '#222'
  },
  dropdownText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  calendarBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center'
  },
  
  dropdownMenu: {
    position: 'absolute', top: 90, alignSelf: 'center', zIndex: 20,
    backgroundColor: '#111', borderWidth: 1, borderColor: '#222',
    borderRadius: 12, width: 160,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 10,
  },
  dropdownItem: { paddingVertical: 14, alignItems: 'center' },
  dropdownItemText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#222' },

  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  catName: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },
  taskGroup: { backgroundColor: '#0d0d0d', borderRadius: 16, borderWidth: 1, borderColor: '#1a1a1a', overflow: 'hidden' },
  
  emptyTasks: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { color: '#444', fontSize: 15, fontWeight: '600' },
  emptySub: { color: '#666', marginTop: 8, fontSize: 14 },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: '600',
  },
  progressText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },

  fab: {
    position: 'absolute', bottom: 24, right: 24, zIndex: 10,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#fff', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 10,
  }
});
