import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, Switch, Platform, Keyboard, KeyboardEvent, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAppStore } from '../store';

interface AddTaskModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function AddTaskModal({ visible, onClose }: AddTaskModalProps) {
  const { addNewTask, categories, allTasks } = useAppStore();
  const [title, setTitle] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [priority, setPriority] = useState(0);
  
  // New State for global add
  const [selectedCategory, setSelectedCategory] = useState<string | null>(categories.length > 0 ? categories[0].id : null);
  const [selectedParent, setSelectedParent] = useState<string | null>(null);
  
  const cyclePriority = () => setPriority((p) => (p + 1) % 3);
  const priorityColors = ['transparent', '#eab308', '#ef4444'];
  const priorityLabels = ['Low', 'Medium', 'High'];
  
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Set default category when modal opens if not set
  useEffect(() => {
    if (visible && !selectedCategory && categories.length > 0) {
      setSelectedCategory(categories[0].id);
    }
  }, [visible, categories]);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e: KeyboardEvent) => setKeyboardHeight(e.endCoordinates.height)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardHeight(0)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSave = () => {
    if (title.trim()) {
      const formattedDate = date.toISOString().split('T')[0];
      const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      addNewTask(title, selectedCategory, formattedDate, formattedTime, isRecurring, selectedParent, priority);
      setTitle('');
      setIsRecurring(false);
      setPriority(0);
      setDate(new Date());
      setSelectedCategory(categories.length > 0 ? categories[0].id : null);
      setSelectedParent(null);
      onClose();
    }
  };

  // Only tasks that are not already sub-tasks can be parents
  const potentialParents = allTasks.filter(t => !t.parent_id && t.completed === 0);

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View className="flex-1 justify-end bg-[#000000aa]">
        <View 
          className="bg-surface rounded-t-3xl p-6 border-t border-border"
          style={{ paddingBottom: keyboardHeight > 0 ? keyboardHeight + 24 : 24, maxHeight: '90%' }}
        >
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-text text-2xl font-bold">New Task</Text>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <TextInput
              className="bg-background text-text text-xl p-4 rounded-xl mb-4 border border-border"
              placeholder="What do you want to do?"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
              autoFocus
            />

            {categories.length > 0 && (
              <View className="mb-4">
                <Text className="text-muted text-sm font-bold mb-2 ml-1 uppercase">Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {categories.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      className={`flex-row items-center px-4 py-2 rounded-full mr-2 border ${selectedCategory === cat.id ? 'bg-primary border-primary' : 'bg-background border-border'}`}
                    >
                      <Feather name={cat.icon as any} size={16} color={selectedCategory === cat.id ? '#000' : '#888'} style={{ marginRight: 6 }} />
                      <Text className={selectedCategory === cat.id ? 'text-background font-bold' : 'text-text'}>{cat.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {potentialParents.length > 0 && (
              <View className="mb-4">
                <Text className="text-muted text-sm font-bold mb-2 ml-1 uppercase">Sub-Task Of (Optional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    onPress={() => setSelectedParent(null)}
                    className={`px-4 py-2 rounded-full mr-2 border ${selectedParent === null ? 'bg-primary border-primary' : 'bg-background border-border'}`}
                  >
                    <Text className={selectedParent === null ? 'text-background font-bold' : 'text-text'}>None</Text>
                  </TouchableOpacity>
                  {potentialParents.map(task => (
                    <TouchableOpacity
                      key={task.id}
                      onPress={() => setSelectedParent(task.id)}
                      className={`px-4 py-2 rounded-full mr-2 border ${selectedParent === task.id ? 'bg-primary border-primary' : 'bg-background border-border'}`}
                    >
                      <Text className={selectedParent === task.id ? 'text-background font-bold' : 'text-text'}>{task.title}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View className="flex-row items-center justify-between bg-background p-4 rounded-xl mb-4 border border-border">
              <View>
                <Text className="text-text font-bold">Every Day</Text>
                <Text className="text-muted text-xs">Build a habit streak</Text>
              </View>
              <Switch 
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: '#333', true: '#ffffff' }}
                thumbColor={isRecurring ? '#000000' : '#888'}
              />
            </View>

            <View className="flex-row items-center justify-between bg-background p-4 rounded-xl mb-4 border border-border">
              <View>
                <Text className="text-text font-bold">Priority</Text>
                <Text className="text-muted text-xs">Urgency level</Text>
              </View>
              <TouchableOpacity onPress={cyclePriority} className="flex-row items-center px-3 py-1 rounded-full border border-border">
                <View className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: priorityColors[priority] || '#888' }} />
                <Text className="text-text font-bold text-sm">{priorityLabels[priority]}</Text>
              </TouchableOpacity>
            </View>

            {!isRecurring && (
              <View className="flex-row justify-between mb-8">
                <TouchableOpacity 
                  onPress={() => setShowDatePicker(true)}
                  className="flex-1 bg-background p-4 rounded-xl border border-border mr-2 flex-row items-center"
                >
                  <Feather name="calendar" size={20} color="#888" style={{ marginRight: 8 }} />
                  <Text className="text-text">{date.toLocaleDateString()}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  onPress={() => setShowTimePicker(true)}
                  className="flex-1 bg-background p-4 rounded-xl border border-border ml-2 flex-row items-center"
                >
                  <Feather name="clock" size={20} color="#888" style={{ marginRight: 8 }} />
                  <Text className="text-text">{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setDate(selectedDate);
              }}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={date}
              mode="time"
              display="default"
              onChange={(event, selectedDate) => {
                setShowTimePicker(false);
                if (selectedDate) setDate(selectedDate);
              }}
            />
          )}

          <TouchableOpacity 
            onPress={handleSave}
            className="bg-primary p-4 rounded-xl items-center mt-2"
          >
            <Text className="text-background font-bold text-lg">Save Task</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
