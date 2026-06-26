import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, SafeAreaView, TouchableOpacity,
  TextInput, StyleSheet, Animated, Alert, Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHealthStore } from '../../store/healthStore';
import { HamburgerButton } from '../../components/Sidebar';

const TASK_ICONS = ['heart', 'zap', 'sun', 'wind', 'coffee', 'moon', 'droplet', 'trending-up'];
const { width: SW } = Dimensions.get('window');

type Period = 'week' | 'month' | 'quarter';

// ─── BMI Calculator ────────────────────────────────────────────────────────────

function getBMI(weight: number, heightCm: number): { value: number; label: string; color: string } {
  const h = heightCm / 100;
  const bmi = weight / (h * h);
  let label = 'Normal';
  let color = '#10b981';
  if (bmi < 18.5) { label = 'Underweight'; color = '#6366f1'; }
  else if (bmi >= 25 && bmi < 30) { label = 'Overweight'; color = '#f59e0b'; }
  else if (bmi >= 30) { label = 'Obese'; color = '#ef4444'; }
  return { value: parseFloat(bmi.toFixed(1)), label, color };
}

// ─── Point Flash Component ────────────────────────────────────────────────────

function PointFlash({ delta, onDone }: { delta: number; onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 900, delay: 300, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -40, duration: 900, useNativeDriver: true }),
    ]).start(onDone);
  }, []);

  const isPositive = delta > 0;
  return (
    <Animated.View
      style={[
        styles.pointFlash,
        { opacity, transform: [{ translateY }] },
        isPositive ? styles.pointFlashGreen : styles.pointFlashRed,
      ]}
    >
      <Text style={[styles.pointFlashText, { color: isPositive ? '#10b981' : '#ef4444' }]}>
        {isPositive ? `+${delta}` : `${delta}`}
      </Text>
    </Animated.View>
  );
}

// ─── Circular Progress ────────────────────────────────────────────────────────

function CircularProgress({ percent }: { percent: number }) {
  const size = 110;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: strokeWidth, borderColor: '#1a1a1a',
      }} />
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: strokeWidth, borderColor: '#10b981',
        borderRightColor: percent > 25 ? '#10b981' : '#1a1a1a',
        borderBottomColor: percent > 50 ? '#10b981' : '#1a1a1a',
        borderLeftColor: percent > 75 ? '#10b981' : '#1a1a1a',
        transform: [{ rotate: '-90deg' }],
      }} />
      <Text style={styles.ringPercent}>{percent}%</Text>
      <Text style={styles.ringLabel}>done</Text>
    </View>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, color }: {
  icon: string; value: string | number; label: string; color: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Feather name={icon as any} size={16} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HealthScreen() {
  const insets = useSafeAreaInsets();
  const {
    healthTasks, logsForToday, totalPoints, lastPointDelta,
    healthProfile, latestWeight, weightLogs, stats,
    loadHealthData, toggleTask, addTask, removeTask, clearPointDelta,
    loadWeightLogs, saveWeight, updateProfile,
  } = useHealthStore();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('heart');
  const [showAdd, setShowAdd] = useState(false);
  const [showFlash, setShowFlash] = useState(false);

  // Analysis State
  const [period, setPeriod] = useState<Period>('week');
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(new Date().toISOString().split('T')[0]);
  const [editingHeight, setEditingHeight] = useState(false);

  useEffect(() => {
    loadHealthData();
    loadWeightLogs('week');
  }, []);

  useEffect(() => {
    if (lastPointDelta !== null) {
      setShowFlash(true);
    }
  }, [lastPointDelta]);

  useEffect(() => {
    loadWeightLogs(period);
  }, [period]);

  useEffect(() => {
    if (healthProfile?.height_cm) {
      setHeightInput(String(healthProfile.height_cm));
    }
  }, [healthProfile]);

  // Tasks Logic
  const getLogForTask = (taskId: string) => logsForToday.find(l => l.health_task_id === taskId);
  const completedCount = healthTasks.filter(t => getLogForTask(t.id)?.completed === 1).length;
  const completionPercent = healthTasks.length > 0 ? Math.round((completedCount / healthTasks.length) * 100) : 0;

  const handleToggle = async (taskId: string) => {
    const log = getLogForTask(taskId);
    await toggleTask(taskId, log?.completed ?? 0);
  };

  const handleAddTask = async () => {
    if (newTaskTitle.trim()) {
      await addTask(newTaskTitle.trim(), selectedIcon);
      setNewTaskTitle('');
      setShowAdd(false);
    }
  };

  const handleDeleteTask = (id: string, title: string) => {
    Alert.alert('Remove Task', `Remove "${title}" from health monitor?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeTask(id) },
    ]);
  };

  // Profile Logic
  const handleSaveWeight = async () => {
    const w = parseFloat(weightInput);
    if (isNaN(w) || w < 20 || w > 300) {
      Alert.alert('Invalid', 'Please enter a valid weight (20–300 kg)');
      return;
    }
    await saveWeight(weightDate, w);
    await loadWeightLogs(period);
    setWeightInput('');
    Alert.alert('✅ Saved', `Weight ${w} kg logged for ${weightDate}`);
  };

  const handleSaveHeight = async () => {
    const h = parseFloat(heightInput);
    if (isNaN(h) || h < 50 || h > 300) {
      Alert.alert('Invalid', 'Please enter a valid height (50–300 cm)');
      return;
    }
    await updateProfile(h);
    setEditingHeight(false);
  };

  // Chart Logic
  const chartLabels: string[] = [];
  const chartData: number[] = [];
  if (weightLogs.length > 0) {
    const maxPoints = period === 'week' ? 7 : period === 'month' ? 10 : 12;
    const step = Math.max(1, Math.floor(weightLogs.length / maxPoints));
    const sampled = weightLogs.filter((_, i) => i % step === 0 || i === weightLogs.length - 1);
    sampled.forEach(log => {
      const d = new Date(log.date);
      chartLabels.push(period === 'quarter'
        ? `${d.getDate()}/${d.getMonth() + 1}`
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).split(' ').join('\n')
      );
      chartData.push(log.weight_kg);
    });
  }

  const hasChart = chartData.length >= 2;
  const currentWeight = latestWeight?.weight_kg;
  const bmi = currentWeight && healthProfile?.height_cm
    ? getBMI(currentWeight, healthProfile.height_cm)
    : null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <HamburgerButton />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={styles.headerSub}>Tracking & Analysis</Text>
          <Text style={styles.headerTitle}>Health Central</Text>
        </View>
        <View style={styles.pointsBadge}>
          <Feather name="star" size={14} color="#f59e0b" />
          <Text style={styles.pointsValue}>{totalPoints}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* ── Section: Daily Monitor ── */}
        <View style={styles.statsRow}>
          <CircularProgress percent={completionPercent} />
          <View style={styles.statsRight}>
            <View style={styles.statMiniCard}>
              <Feather name="check-circle" size={16} color="#10b981" />
              <Text style={styles.statNum}>{completedCount}</Text>
              <Text style={styles.statMiniLabel}>Done Today</Text>
            </View>
            <View style={styles.statMiniCard}>
              <Feather name="list" size={16} color="#6366f1" />
              <Text style={styles.statNum}>{healthTasks.length}</Text>
              <Text style={styles.statMiniLabel}>Total Tasks</Text>
            </View>
          </View>
        </View>

        {completionPercent === 100 && healthTasks.length > 0 && (
          <View style={styles.bonusBanner}>
            <Feather name="award" size={18} color="#f59e0b" />
            <Text style={styles.bonusText}>All tasks done! +3 bonus points earned 🎉</Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Daily Checklist</Text>
          <TouchableOpacity onPress={() => setShowAdd(!showAdd)}>
            <Feather name={showAdd ? 'x' : 'plus'} size={20} color="#888" />
          </TouchableOpacity>
        </View>

        {showAdd && (
          <View style={styles.addForm}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Drink 2L Water, Morning Run..."
              placeholderTextColor="#444"
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              autoFocus
            />
            <Text style={styles.iconPickerLabel}>Choose icon:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {TASK_ICONS.map(icon => (
                <TouchableOpacity
                  key={icon}
                  onPress={() => setSelectedIcon(icon)}
                  style={[styles.iconOption, selectedIcon === icon && styles.iconOptionActive]}
                >
                  <Feather name={icon as any} size={18} color={selectedIcon === icon ? '#000' : '#888'} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.saveButton, !newTaskTitle.trim() && { opacity: 0.4 }]}
              onPress={handleAddTask}
              disabled={!newTaskTitle.trim()}
            >
              <Text style={styles.saveButtonText}>Add Task</Text>
            </TouchableOpacity>
          </View>
        )}

        {healthTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No health tasks yet.</Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {healthTasks.map((task) => {
              const log = getLogForTask(task.id);
              const isDone = log?.completed === 1;

              return (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.taskCard, isDone && styles.taskCardDone]}
                  onPress={() => handleToggle(task.id)}
                  onLongPress={() => handleDeleteTask(task.id, task.title)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.taskIconWrap, isDone && styles.taskIconWrapDone]}>
                    <Feather name={task.icon as any} size={18} color={isDone ? '#000' : '#888'} />
                  </View>
                  <Text style={[styles.taskTitle, isDone && styles.taskTitleDone]}>
                    {task.title}
                  </Text>
                  <View style={[styles.checkbox, isDone && styles.checkboxDone]}>
                    {isDone && <Feather name="check" size={14} color="#000" />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.divider} />

        {/* ── Section: Analysis & Profile ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Body Profile</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.profileRow}>
            <View style={styles.profileItem}>
              <Feather name="arrow-up" size={14} color="#6366f1" />
              <Text style={styles.profileValue}>
                {healthProfile?.height_cm ? `${healthProfile.height_cm} cm` : '—'}
              </Text>
              <Text style={styles.profileLabel}>Height</Text>
              <TouchableOpacity onPress={() => setEditingHeight(!editingHeight)} style={styles.editBtn}>
                <Feather name="edit-2" size={12} color="#555" />
              </TouchableOpacity>
            </View>
            <View style={styles.profileDivider} />
            <View style={styles.profileItem}>
              <Feather name="user" size={14} color="#10b981" />
              <Text style={styles.profileValue}>
                {currentWeight ? `${currentWeight} kg` : '—'}
              </Text>
              <Text style={styles.profileLabel}>Current Weight</Text>
            </View>
            <View style={styles.profileDivider} />
            <View style={styles.profileItem}>
              <Feather name="activity" size={14} color={bmi?.color ?? '#555'} />
              <Text style={[styles.profileValue, bmi ? { color: bmi.color } : {}]}>
                {bmi ? bmi.value : '—'}
              </Text>
              <Text style={[styles.profileLabel, bmi ? { color: bmi.color } : {}]}>
                {bmi ? bmi.label : 'BMI'}
              </Text>
            </View>
          </View>

          {editingHeight && (
            <View style={styles.inlineEdit}>
              <TextInput
                style={styles.inlineInput}
                placeholder="Height in cm (e.g. 175)"
                placeholderTextColor="#444"
                keyboardType="numeric"
                value={heightInput}
                onChangeText={setHeightInput}
              />
              <TouchableOpacity style={styles.inlineSave} onPress={handleSaveHeight}>
                <Text style={styles.inlineSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Log Today's Weight</Text>
          <View style={styles.weightRow}>
            <TextInput
              style={[styles.weightInput, { flex: 1 }]}
              placeholder="Weight (kg)"
              placeholderTextColor="#444"
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <TextInput
              style={[styles.weightInput, { width: 120, marginLeft: 10 }]}
              placeholder="Date"
              placeholderTextColor="#444"
              value={weightDate}
              onChangeText={setWeightDate}
            />
          </View>
          <TouchableOpacity
            style={[styles.saveWeightBtn, !weightInput && { opacity: 0.4 }]}
            onPress={handleSaveWeight}
            disabled={!weightInput}
          >
            <Feather name="save" size={16} color="#000" />
            <Text style={styles.saveWeightText}>Save Weight</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <Text style={styles.cardTitle}>Weight Trend</Text>
            <View style={styles.periodToggle}>
              {(['week', 'month', 'quarter'] as Period[]).map(p => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                >
                  <Text style={[styles.periodBtnText, period === p && styles.periodBtnTextActive]}>
                    {p === 'week' ? 'Week' : p === 'month' ? 'Month' : '3M'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {hasChart ? (
            <LineChart
              data={{
                labels: chartLabels,
                datasets: [{ data: chartData, color: () => '#6366f1', strokeWidth: 2.5 }],
              }}
              width={SW - 72}
              height={200}
              withDots={true}
              withShadow={false}
              withInnerLines={false}
              withOuterLines={false}
              bezier
              chartConfig={{
                backgroundColor: '#0d0d0d',
                backgroundGradientFrom: '#0d0d0d',
                backgroundGradientTo: '#0d0d0d',
                decimalPlaces: 1,
                color: () => '#6366f1',
                labelColor: () => '#444',
                propsForDots: { r: '4', strokeWidth: '2', stroke: '#6366f1' },
              }}
              style={{ borderRadius: 12, marginTop: 12 }}
            />
          ) : (
            <View style={styles.emptyChart}>
              <Feather name="bar-chart-2" size={32} color="#1a1a1a" />
              <Text style={styles.emptyChartText}>Log at least 2 days of weight data</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Health Stats</Text>
          <View style={styles.statsGrid}>
            <StatCard icon="star"       value={stats.totalPoints}         label="Total Points"  color="#f59e0b" />
            <StatCard icon="check-circle" value={stats.daysFullyCompleted}  label="Days Completed" color="#10b981" />
            <StatCard icon="zap"        value={`${stats.currentStreak}d`}  label="Streak"        color="#6366f1" />
            <StatCard icon="percent"    value={`${stats.avgCompletionRate}%`} label="Avg Rate"   color="#ec4899" />
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Point Flash Animation */}
      {showFlash && lastPointDelta !== null && (
        <View style={styles.flashContainer} pointerEvents="none">
          <PointFlash
            delta={lastPointDelta}
            onDone={() => {
              setShowFlash(false);
              clearPointDelta();
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: '#111',
  },
  headerSub: { color: '#555', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  pointsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#1a140a', borderWidth: 1, borderColor: '#3d2e0a',
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
  },
  pointsValue: { color: '#f59e0b', fontSize: 15, fontWeight: '800' },
  scroll: { flex: 1, paddingHorizontal: 20 },

  // Monitor
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 24, gap: 16 },
  statsRight: { flex: 1, gap: 8 },
  statMiniCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  statNum: { color: '#fff', fontSize: 16, fontWeight: '800', flex: 1 },
  statMiniLabel: { color: '#444', fontSize: 11, fontWeight: '600' },
  ringPercent: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  ringLabel: { color: '#555', fontSize: 11, fontWeight: '600', marginTop: -2 },
  bonusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#1a140a', borderWidth: 1, borderColor: '#3d2e0a',
    borderRadius: 12, padding: 14, marginBottom: 20,
  },
  bonusText: { color: '#f59e0b', fontSize: 13, fontWeight: '700', flex: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 10 },
  sectionTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#111', marginVertical: 24 },
  taskList: { gap: 8 },
  taskCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
    borderRadius: 14, padding: 16, gap: 14,
  },
  taskCardDone: { backgroundColor: '#0a1a10', borderColor: '#10b981' },
  taskIconWrap: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: '#1a1a1a', alignItems: 'center', justifyContent: 'center',
  },
  taskIconWrapDone: { backgroundColor: '#10b981' },
  taskTitle: { flex: 1, color: '#ccc', fontSize: 15, fontWeight: '600' },
  taskTitleDone: { color: '#10b981', textDecorationLine: 'line-through' },
  checkbox: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: '#333',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxDone: { backgroundColor: '#10b981', borderColor: '#10b981' },
  emptyState: { alignItems: 'center', paddingVertical: 20 },
  emptyText: { color: '#333', fontSize: 14, fontWeight: '600' },
  addForm: { backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1e1e1e', borderRadius: 16, padding: 16, marginBottom: 16 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#222', borderRadius: 10, padding: 12, color: '#fff', fontSize: 15, marginBottom: 14 },
  iconPickerLabel: { color: '#555', fontSize: 12, fontWeight: '600', marginBottom: 8 },
  iconOption: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#111', borderWidth: 1, borderColor: '#222', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  iconOptionActive: { backgroundColor: '#fff', borderColor: '#fff' },
  saveButton: { backgroundColor: '#fff', borderRadius: 10, padding: 14, alignItems: 'center' },
  saveButtonText: { color: '#000', fontSize: 15, fontWeight: '800' },

  // Analysis Cards
  card: { backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a', borderRadius: 18, padding: 18, marginBottom: 16 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: '800', marginBottom: 14 },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  profileItem: { flex: 1, alignItems: 'center', gap: 4 },
  profileValue: { color: '#fff', fontSize: 18, fontWeight: '800' },
  profileLabel: { color: '#444', fontSize: 11, fontWeight: '600' },
  profileDivider: { width: 1, height: 48, backgroundColor: '#1a1a1a' },
  editBtn: { padding: 4 },
  inlineEdit: { flexDirection: 'row', marginTop: 14, gap: 10 },
  inlineInput: { flex: 1, backgroundColor: '#111', borderWidth: 1, borderColor: '#222', borderRadius: 10, padding: 10, color: '#fff', fontSize: 14 },
  inlineSave: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  inlineSaveText: { color: '#000', fontWeight: '800', fontSize: 14 },
  weightRow: { flexDirection: 'row', marginBottom: 12 },
  weightInput: { backgroundColor: '#111', borderWidth: 1, borderColor: '#222', borderRadius: 10, padding: 12, color: '#fff', fontSize: 15 },
  saveWeightBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  saveWeightText: { color: '#000', fontWeight: '800', fontSize: 15 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  periodToggle: { flexDirection: 'row', backgroundColor: '#111', borderRadius: 10, padding: 3 },
  periodBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8 },
  periodBtnActive: { backgroundColor: '#fff' },
  periodBtnText: { color: '#555', fontSize: 12, fontWeight: '700' },
  periodBtnTextActive: { color: '#000' },
  emptyChart: { alignItems: 'center', paddingVertical: 32, gap: 10 },
  emptyChartText: { color: '#333', fontSize: 13 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: (SW - 72 - 10) / 2, backgroundColor: '#111', borderWidth: 1, borderColor: '#1a1a1a', borderRadius: 12, padding: 14, alignItems: 'flex-start', gap: 6 },
  statIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  statValue: { color: '#fff', fontSize: 20, fontWeight: '800' },
  statLabel: { color: '#444', fontSize: 11, fontWeight: '600' },

  // Flash
  flashContainer: { position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center', pointerEvents: 'none' },
  pointFlash: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, borderWidth: 1 },
  pointFlashGreen: { backgroundColor: '#0a1a10', borderColor: '#10b981' },
  pointFlashRed: { backgroundColor: '#1a0a0a', borderColor: '#ef4444' },
  pointFlashText: { fontSize: 22, fontWeight: '900' },
});
