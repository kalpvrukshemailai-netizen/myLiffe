import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, TextInput, Alert, Switch, Modal, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppStore } from '../store';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import DateTimePicker from '@react-native-community/datetimepicker';
import { exportDataToJSON, importDataFromJSON } from '../db/importExport';

export default function Settings() {
  const router = useRouter();
  const { categories, addNewCategory, enabledFeatures, toggleFeature, userProfile, updateUserProfile, loadTasks } = useAppStore();
  const [newCatName, setNewCatName] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Profile Edit State
  const [editName, setEditName] = useState(userProfile?.name || '');
  const [editDob, setEditDob] = useState(userProfile?.birthdate ? new Date(userProfile.birthdate) : new Date(2000, 0, 1));
  const [showDobPicker, setShowDobPicker] = useState(false);

  // ChatGPT Sync State
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');

  // Update local state when userProfile loads
  React.useEffect(() => {
    if (userProfile) {
      setEditName(userProfile.name || '');
      if (userProfile.birthdate) setEditDob(new Date(userProfile.birthdate));
    }
  }, [userProfile]);

  const handleSaveProfile = async () => {
    await updateUserProfile(editName, editDob.toISOString().split('T')[0]);
    Alert.alert('Success', 'Profile updated!');
  };

  const handleExportChatGPT = async () => {
    try {
      const jsonStr = await exportDataToJSON();
      const path = FileSystem.cacheDirectory + 'MyLife_ChatGPT_Export.txt';
      await FileSystem.writeAsStringAsync(path, jsonStr);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(path, { dialogTitle: 'Export ChatGPT JSON' });
      } else {
        Alert.alert('Error', 'Sharing not available');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to export JSON');
    }
  };

  const handleImportChatGPT = async () => {
    if (!importJsonText.trim()) return;
    const success = await importDataFromJSON(importJsonText);
    if (success) {
      Alert.alert('Success', 'Data imported from ChatGPT!');
      setImportJsonText('');
      setShowImportModal(false);
      loadTasks(); // Refresh app state
    } else {
      Alert.alert('Error', 'Invalid JSON format. Check ChatGPT output.');
    }
  };

  const handleExportData = async () => {
    try {
      const dbDir = FileSystem.documentDirectory + 'SQLite/';
      const dbPath = dbDir + 'mylife.db';
      const fileInfo = await FileSystem.getInfoAsync(dbPath);
      
      if (!fileInfo.exists) {
        Alert.alert('Error', 'Database file not found.');
        return;
      }

      const backupPath = FileSystem.cacheDirectory + 'MyLife_Backup.db';
      await FileSystem.copyAsync({ from: dbPath, to: backupPath });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(backupPath, {
          mimeType: 'application/x-sqlite3',
          dialogTitle: 'Export MyLife Backup',
        });
      } else {
        Alert.alert('Error', 'Sharing is not available on this device.');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Export Failed', 'Something went wrong exporting data.');
    }
  };

  const handleAddCategory = () => {
    if (newCatName.trim()) {
      const icons = ['star', 'zap', 'target', 'compass', 'flag', 'award', 'coffee', 'book'];
      const randomIcon = icons[Math.floor(Math.random() * icons.length)];
      addNewCategory(newCatName, randomIcon);
      setNewCatName('');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="p-6 flex-row items-center border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Feather name="arrow-left" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-text text-2xl font-bold">Settings</Text>
      </View>

      <ScrollView className="p-6 pb-20">

        {/* USER PROFILE */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">My Profile</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
          <View className="mb-4">
            <Text className="text-muted text-sm font-bold mb-2">Name</Text>
            <TextInput
              className="bg-background border border-border rounded-xl text-text p-3 text-base"
              value={editName}
              onChangeText={setEditName}
              placeholder="Your Name"
              placeholderTextColor="#666"
            />
          </View>
          <View className="mb-4">
            <Text className="text-muted text-sm font-bold mb-2">Date of Birth</Text>
            <TouchableOpacity 
              className="bg-background border border-border rounded-xl p-3"
              onPress={() => setShowDobPicker(true)}
            >
              <Text className="text-text text-base">{editDob.toLocaleDateString()}</Text>
            </TouchableOpacity>
            {showDobPicker && (
              <DateTimePicker
                value={editDob}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                onChange={(event, selectedDate) => {
                  setShowDobPicker(Platform.OS === 'ios');
                  if (selectedDate) setEditDob(selectedDate);
                }}
              />
            )}
          </View>
          <TouchableOpacity onPress={handleSaveProfile} className="bg-primary rounded-xl py-3 items-center">
            <Text className="text-background font-bold text-base">Save Profile</Text>
          </TouchableOpacity>
        </View>
        
        {/* CATEGORY MANAGER */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">Category Manager</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
          {categories.map(cat => (
            <View key={cat.id} className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <Feather name={cat.icon as any} size={20} color="#888" style={{ marginRight: 12 }} />
                <Text className="text-text font-bold text-lg capitalize">{cat.name}</Text>
              </View>
            </View>
          ))}
          
          <View className="h-[1px] w-full bg-border mb-4" />
          
          <View className="flex-row items-center">
            <Feather name="plus" size={20} color="#888" style={{ marginRight: 12 }} />
            <TextInput
              className="flex-1 text-text text-base"
              placeholder="Add custom category..."
              placeholderTextColor="#666"
              value={newCatName}
              onChangeText={setNewCatName}
              onSubmitEditing={handleAddCategory}
            />
            {newCatName.trim().length > 0 && (
              <TouchableOpacity onPress={handleAddCategory} className="bg-primary px-3 py-1 rounded-full">
                <Text className="text-background font-bold">Add</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* THEME CONFIGURATION */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">Appearance</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-text font-bold text-lg">Dark Mode</Text>
              <Text className="text-muted text-sm mt-1">Sleek AMOLED black aesthetic</Text>
            </View>
            <Switch 
              value={isDarkMode}
              onValueChange={setIsDarkMode}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={isDarkMode ? '#000000' : '#888'}
            />
          </View>
        </View>

        {/* FEATURE TOGGLES */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">Features</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-lg">Goals</Text>
              <Text className="text-muted text-sm mt-1">Enable goals tracking</Text>
            </View>
            <Switch 
              value={enabledFeatures.goals}
              onValueChange={() => toggleFeature('goals')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={enabledFeatures.goals ? '#000000' : '#888'}
            />
          </View>
          <View className="h-[1px] w-full bg-border mb-4" />
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-lg">Health</Text>
              <Text className="text-muted text-sm mt-1">Enable health tracking</Text>
            </View>
            <Switch 
              value={enabledFeatures.health}
              onValueChange={() => toggleFeature('health')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={enabledFeatures.health ? '#000000' : '#888'}
            />
          </View>
          <View className="h-[1px] w-full bg-border mb-4" />
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-lg">Calendar</Text>
              <Text className="text-muted text-sm mt-1">Enable calendar view</Text>
            </View>
            <Switch 
              value={enabledFeatures.calendar}
              onValueChange={() => toggleFeature('calendar')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={enabledFeatures.calendar ? '#000000' : '#888'}
            />
          </View>
          <View className="h-[1px] w-full bg-border mb-4" />
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-lg">Stats</Text>
              <Text className="text-muted text-sm mt-1">Enable statistics view</Text>
            </View>
            <Switch 
              value={enabledFeatures.stats}
              onValueChange={() => toggleFeature('stats')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={enabledFeatures.stats ? '#000000' : '#888'}
            />
          </View>
          <View className="h-[1px] w-full bg-border mb-4" />
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-text font-bold text-lg">Life Stats</Text>
              <Text className="text-muted text-sm mt-1">Live lifespan countdown</Text>
            </View>
            <Switch 
              value={enabledFeatures.lifeStats}
              onValueChange={() => toggleFeature('lifeStats')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={enabledFeatures.lifeStats ? '#000000' : '#888'}
            />
          </View>
        </View>

        {/* WIDGET CONFIGURATION */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">Android Widget</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-lg">Auto-Sync</Text>
              <Text className="text-muted text-sm mt-1">Background refresh interval</Text>
            </View>
            <Text className="text-primary font-bold">1 Hour</Text>
          </View>
          <View className="h-[1px] w-full bg-border mb-4" />
          <TouchableOpacity className="flex-row items-center justify-between">
            <View>
              <Text className="text-text font-bold text-lg">Force Sync Widget</Text>
              <Text className="text-muted text-sm mt-1">Push latest tasks to home screen</Text>
            </View>
            <Feather name="refresh-cw" size={20} color="#888" />
          </TouchableOpacity>
        </View>

        {/* DATA & PRIVACY */}
        <Text className="text-primary font-bold tracking-widest text-xs uppercase mb-4">Data & Sync</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border mb-10">
          
          <Text className="text-muted text-sm font-bold mb-3 uppercase">ChatGPT Integration</Text>
          <TouchableOpacity onPress={handleExportChatGPT} className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-base">Export JSON for ChatGPT</Text>
              <Text className="text-muted text-sm mt-1">Copy goals & tasks to AI</Text>
            </View>
            <Feather name="code" size={20} color="#6366f1" />
          </TouchableOpacity>
          <View className="h-[1px] w-full bg-border mb-4" />
          <TouchableOpacity onPress={() => setShowImportModal(true)} className="flex-row items-center justify-between mb-6">
            <View>
              <Text className="text-text font-bold text-base">Import from ChatGPT</Text>
              <Text className="text-muted text-sm mt-1">Paste JSON generated by AI</Text>
            </View>
            <Feather name="download" size={20} color="#10b981" />
          </TouchableOpacity>

          <Text className="text-muted text-sm font-bold mb-3 uppercase">Local Backup</Text>
          <TouchableOpacity onPress={handleExportData} className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-text font-bold text-base">Export Full Backup (.db)</Text>
              <Text className="text-muted text-sm mt-1">Save your SQLite database</Text>
            </View>
            <Feather name="database" size={20} color="#888" />
          </TouchableOpacity>
          <View className="h-[1px] w-full bg-border mb-4" />
          <TouchableOpacity className="flex-row items-center justify-between">
            <View>
              <Text className="text-red-500 font-bold text-lg">Wipe All Data</Text>
              <Text className="text-muted text-sm mt-1">Permanently delete everything</Text>
            </View>
            <Feather name="trash-2" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>

        <View className="h-20" />
      </ScrollView>

      {/* ChatGPT Import Modal */}
      <Modal visible={showImportModal} animationType="slide" presentationStyle="formSheet">
        <SafeAreaView className="flex-1 bg-background">
          <View className="p-4 border-b border-border flex-row items-center justify-between">
            <Text className="text-text font-bold text-lg">Import JSON</Text>
            <TouchableOpacity onPress={() => setShowImportModal(false)}>
              <Feather name="x" size={24} color="#888" />
            </TouchableOpacity>
          </View>
          <View className="p-4 flex-1">
            <Text className="text-muted mb-4">Paste the JSON code generated by ChatGPT here. It must contain "tasks" or "goals" arrays.</Text>
            <TextInput
              className="flex-1 bg-surface border border-border rounded-xl text-text p-4 mb-4"
              multiline
              textAlignVertical="top"
              placeholder='{ "tasks": [ ... ], "goals": [ ... ] }'
              placeholderTextColor="#444"
              value={importJsonText}
              onChangeText={setImportJsonText}
              style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}
            />
            <TouchableOpacity onPress={handleImportChatGPT} className="bg-primary rounded-xl py-4 items-center">
              <Text className="text-background font-bold text-lg">Sync Data</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}
