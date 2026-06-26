import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { getGoals, addGoal, updateGoalProgress, deleteGoal, editGoal, Goal } from '../../db/queries';

export default function GoalsScreen() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitleInput, setEditTitleInput] = useState('');
  const [editTargetInput, setEditTargetInput] = useState('');

  const loadGoals = async () => {
    try {
      const data = await getGoals();
      setGoals(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const handleAdd = async () => {
    if (title && target) {
      await addGoal(title, parseInt(target, 10));
      setTitle('');
      setTarget('');
      setShowAdd(false);
      loadGoals();
    }
  };

  const handleUpdateProgress = async (id: string, current: number, delta: number, target: number) => {
    const newVal = current + delta;
    if (newVal >= 0 && newVal <= target) {
      await updateGoalProgress(id, newVal);
      loadGoals();
    }
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert("Delete Goal", `Are you sure you want to delete "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await deleteGoal(id);
        loadGoals();
      }}
    ]);
  };

  const startEdit = (goal: Goal) => {
    setEditingId(goal.id);
    setEditTitleInput(goal.title);
    setEditTargetInput(String(goal.target));
  };

  const saveEdit = async (id: string) => {
    if (editTitleInput && editTargetInput) {
      await editGoal(id, editTitleInput, parseInt(editTargetInput, 10));
      setEditingId(null);
      loadGoals();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-4 pt-8">
        <View className="flex-row justify-between items-center mb-6">
          <Text className="text-text text-4xl font-bold tracking-tight">Goals</Text>
          <TouchableOpacity onPress={() => setShowAdd(!showAdd)} className="p-3 bg-surface rounded-full border border-border">
            <Feather name={showAdd ? "x" : "plus"} size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {showAdd && (
          <View className="bg-surface rounded-2xl p-6 border border-border mb-6">
            <Text className="text-text font-bold text-lg mb-4">New Goal</Text>
            <TextInput
              placeholder="Goal Title (e.g. Run Marathon)"
              placeholderTextColor="#666"
              className="text-text bg-background p-4 rounded-xl border border-border mb-4"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              placeholder="Target Number (e.g. 26)"
              placeholderTextColor="#666"
              keyboardType="numeric"
              className="text-text bg-background p-4 rounded-xl border border-border mb-4"
              value={target}
              onChangeText={setTarget}
            />
            <TouchableOpacity onPress={handleAdd} className="bg-primary p-4 rounded-xl items-center">
              <Text className="text-background font-bold text-lg">Save</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {goals.map(goal => {
          const progress = goal.target > 0 ? Math.round((goal.current / goal.target) * 100) : 0;
          const isEditing = editingId === goal.id;

          return (
            <View key={goal.id} className="bg-surface rounded-2xl p-6 border border-border mb-4">
              {isEditing ? (
                <View>
                  <TextInput
                    placeholder="Goal Title"
                    placeholderTextColor="#666"
                    className="text-text bg-background p-3 rounded-xl border border-border mb-3"
                    value={editTitleInput}
                    onChangeText={setEditTitleInput}
                  />
                  <TextInput
                    placeholder="Target Number"
                    placeholderTextColor="#666"
                    keyboardType="numeric"
                    className="text-text bg-background p-3 rounded-xl border border-border mb-4"
                    value={editTargetInput}
                    onChangeText={setEditTargetInput}
                  />
                  <View className="flex-row justify-end space-x-2">
                    <TouchableOpacity onPress={() => setEditingId(null)} className="p-3 bg-background rounded-xl">
                      <Text className="text-text">Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => saveEdit(goal.id)} className="p-3 bg-primary rounded-xl ml-2">
                      <Text className="text-background font-bold">Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View>
                  <View className="flex-row justify-between items-start mb-2">
                    <View className="flex-1 pr-2">
                      <Text className="text-text text-lg font-bold">{goal.title}</Text>
                      <Text className="text-muted text-sm">{goal.current} / {goal.target}</Text>
                    </View>
                    <View className="flex-row space-x-3">
                      <TouchableOpacity onPress={() => startEdit(goal)} className="p-1">
                        <Feather name="edit-2" size={18} color="#888" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(goal.id, goal.title)} className="p-1 ml-2">
                        <Feather name="trash-2" size={18} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <View className="flex-row items-center my-3 space-x-4">
                    <TouchableOpacity 
                      onPress={() => handleUpdateProgress(goal.id, goal.current, -1, goal.target)}
                      className="w-10 h-10 rounded-full bg-background border border-border items-center justify-center"
                      disabled={goal.current <= 0}
                    >
                      <Feather name="minus" size={20} color={goal.current <= 0 ? "#333" : "#fff"} />
                    </TouchableOpacity>
                    
                    <View className="flex-1 h-4 bg-[#1a1a1a] rounded-full overflow-hidden mx-3">
                      <View className="h-full bg-primary" style={{ width: `${progress}%` }} />
                    </View>
                    
                    <TouchableOpacity 
                      onPress={() => handleUpdateProgress(goal.id, goal.current, 1, goal.target)}
                      className="w-10 h-10 rounded-full bg-primary items-center justify-center"
                      disabled={goal.current >= goal.target}
                    >
                      <Feather name="plus" size={20} color={goal.current >= goal.target ? "#888" : "#000"} />
                    </TouchableOpacity>
                  </View>
                  
                  <Text className="text-primary font-bold text-center mt-1">{progress}% Complete</Text>
                </View>
              )}
            </View>
          );
        })}

        {goals.length === 0 && !showAdd && (
          <Text className="text-muted text-center mt-10">No goals yet. Tap the + to add one!</Text>
        )}

        <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
