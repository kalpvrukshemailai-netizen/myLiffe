import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Modal, TouchableWithoutFeedback } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Task } from '../db/queries';
import { useAppStore } from '../store';

interface TaskItemProps {
  task: Task;
  onToggle: () => void;
  isSubtask?: boolean;
}

export default function TaskItem({ task, onToggle, isSubtask = false }: TaskItemProps) {
  const [expanded, setExpanded] = useState(false); // Used for showing subtasks
  const [menuVisible, setMenuVisible] = useState(false);
  const [notesModalVisible, setNotesModalVisible] = useState(false);
  const [noteText, setNoteText] = useState(task.notes || '');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  
  const { allTasks, addNewTask, updateTaskNotes, updateTaskPriority, toggleTask, removeTask } = useAppStore();

  const toggleExpand = () => {
    setExpanded(!expanded);
  };

  const handleDelete = () => {
    setMenuVisible(false);
    removeTask(task.id);
  };

  const handleSaveNotes = () => {
    if (noteText !== task.notes) {
      updateTaskNotes(task.id, noteText);
    }
    setNotesModalVisible(false);
  };

  const handleAddSubtask = () => {
    if (newSubtaskTitle.trim()) {
      addNewTask(newSubtaskTitle, task.category_id, task.date, task.time, false, task.id);
      setNewSubtaskTitle('');
    }
  };

  const cyclePriority = () => {
    const nextPriority = (task.priority + 1) % 3;
    updateTaskPriority(task.id, nextPriority);
  };

  const subtasks = allTasks.filter(t => t.parent_id === task.id);
  const completedSubtasks = subtasks.filter(t => t.completed === 1).length;

  // Visuals
  const priorityColors = ['transparent', '#eab308', '#ef4444'];
  const priorityLabels = ['Low', 'Medium', 'High'];
  const priorityColor = priorityColors[task.priority || 0];

  return (
    <View className={`border-b border-border ${isSubtask ? 'pl-8 bg-[#1a1a1a]' : 'bg-surface'}`}>
      <TouchableOpacity 
        onPress={toggleExpand}
        className="p-4 flex-row items-center justify-between"
      >
        <View className="flex-row items-center flex-1">
          <TouchableOpacity 
            onPress={onToggle}
            className={`w-6 h-6 rounded-full border-2 items-center justify-center mr-4
              ${task.completed ? 'bg-primary border-primary' : 'border-muted'}
            `}
            style={!task.completed && task.priority > 0 ? { borderColor: priorityColor } : {}}
          >
            {task.completed === 1 && <Feather name="check" size={14} color="#000000" />}
          </TouchableOpacity>
          <View className="flex-1">
            <Text className={`text-lg font-medium ${task.completed ? 'text-muted line-through' : 'text-text'}`}>
              {task.title}
            </Text>
            {(task.time || subtasks.length > 0) && (
              <View className="flex-row items-center mt-1">
                {task.time && (
                  <Text className="text-primary text-xs mr-3 font-bold">{task.time}</Text>
                )}
                {subtasks.length > 0 && (
                  <Text className="text-muted text-xs">
                    {completedSubtasks}/{subtasks.length} subtasks
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        <View className="flex-row items-center">
          {task.priority > 0 && !task.completed && (
            <View className="w-2 h-2 rounded-full mr-3" style={{ backgroundColor: priorityColor }} />
          )}
          <TouchableOpacity onPress={() => setMenuVisible(true)} className="p-2">
            <Feather name="more-vertical" size={20} color="#888" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Subtasks are always visible below the parent task */}
      {!isSubtask && (subtasks.length > 0 || expanded) && (
        <View className="bg-background overflow-hidden border-t border-[#333]">
          {subtasks.map(sub => (
            <TaskItem 
              key={sub.id} 
              task={sub} 
              onToggle={() => toggleTask(sub.id, sub.completed)} 
              isSubtask={true} 
            />
          ))}
          {expanded && (
            <View className="flex-row items-center px-4 py-3 bg-surface border-[#333]">
              <Feather name="plus" size={16} color="#888" className="mr-3" />
              <TextInput 
                className="flex-1 text-text ml-2"
                placeholder="Add a subtask..."
                placeholderTextColor="#555"
                value={newSubtaskTitle}
                onChangeText={setNewSubtaskTitle}
                onSubmitEditing={handleAddSubtask}
                returnKeyType="done"
              />
            </View>
          )}
        </View>
      )}

      {/* 3-Dot Dropdown Menu Modal */}
      <Modal visible={menuVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
          <View className="flex-1 bg-black/50 justify-end">
            <TouchableWithoutFeedback>
              <View className="bg-surface rounded-t-3xl p-6 pb-10">
                <Text className="text-text font-bold text-lg mb-4">{task.title}</Text>
                
                <TouchableOpacity 
                  onPress={() => {
                    setMenuVisible(false);
                    setNotesModalVisible(true);
                  }}
                  className="flex-row items-center py-4 border-b border-border"
                >
                  <Feather name="edit-3" size={20} color="#888" style={{ width: 30 }} />
                  <Text className="text-text text-base">Edit Notes</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={cyclePriority}
                  className="flex-row items-center py-4 border-b border-border"
                >
                  <Feather name="flag" size={20} color={priorityColor === 'transparent' ? '#888' : priorityColor} style={{ width: 30 }} />
                  <Text className="text-text text-base">Priority: <Text className="font-bold" style={{ color: priorityColor === 'transparent' ? '#888' : priorityColor }}>{priorityLabels[task.priority || 0]}</Text></Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={handleDelete}
                  className="flex-row items-center py-4"
                >
                  <Feather name="trash-2" size={20} color="#ef4444" style={{ width: 30 }} />
                  <Text className="text-red-500 text-base font-bold">Delete Task</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Edit Notes Modal */}
      <Modal visible={notesModalVisible} transparent animationType="slide">
        <View className="flex-1 bg-background pt-16 px-4">
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-white font-bold text-2xl">Notes</Text>
            <TouchableOpacity onPress={handleSaveNotes} className="bg-primary px-4 py-2 rounded-full">
              <Text className="text-black font-bold">Save</Text>
            </TouchableOpacity>
          </View>
          <Text className="text-muted mb-4">{task.title}</Text>
          <TextInput
            className="flex-1 bg-surface text-text p-4 rounded-xl text-lg align-top border border-border"
            placeholder="Type your notes here..."
            placeholderTextColor="#555"
            multiline
            autoFocus
            value={noteText}
            onChangeText={setNoteText}
          />
        </View>
      </Modal>
    </View>
  );
}
