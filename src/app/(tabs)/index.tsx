import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, Dimensions, Image
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HamburgerButton } from '../../components/Sidebar';
import { useAppStore } from '../../store';
import { useHealthStore } from '../../store/healthStore';
import { Goal, getGoals } from '../../db/queries';

const { width: SW } = Dimensions.get('window');

// ─── Mini circular ring ────────────────────────────────────────────────────────

function MiniRing({ percent, size = 72, color = '#10b981' }: { percent: number; size?: number; color?: string }) {
  const bw = 6;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: bw, borderColor: '#1a1a1a',
      }} />
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: bw, borderColor: color,
        borderRightColor: percent > 25 ? color : '#1a1a1a',
        borderBottomColor: percent > 50 ? color : '#1a1a1a',
        borderLeftColor: percent > 75 ? color : '#1a1a1a',
        transform: [{ rotate: '-90deg' }],
      }} />
      <Text style={{ color: '#fff', fontSize: size === 72 ? 14 : 11, fontWeight: '800' }}>{percent}%</Text>
    </View>
  );
}

// ─── Quick Stat Card ──────────────────────────────────────────────────────────

function QuickStat({ icon, value, label, color }: {
  icon: string; value: string | number; label: string; color: string;
}) {
  return (
    <View style={styles.quickStat}>
      <View style={[styles.quickStatIcon, { backgroundColor: color + '18' }]}>
        <Feather name={icon as any} size={15} color={color} />
      </View>
      <Text style={styles.quickStatValue}>{value}</Text>
      <Text style={styles.quickStatLabel}>{label}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDbReady, loadTasks, enabledFeatures, userProfile } = useAppStore();
  const {
    healthTasks, logsForToday, totalPoints, weightLogs, stats, latestWeight, healthProfile,
    loadHealthData, loadWeightLogs,
  } = useHealthStore();

  const [goals, setGoals] = useState<Goal[]>([]);

  // Live ticking life stats
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [lifeProgress, setLifeProgress] = useState(0);

  useEffect(() => {
    if (isDbReady) {
      loadTasks(); // Preload tasks in background
      loadHealthData();
      loadWeightLogs('week');
      getGoals().then(setGoals).catch(console.error);
    }
  }, [isDbReady]);

  useEffect(() => {
    if (!userProfile?.birthdate || !enabledFeatures.lifeStats) return;

    const dobDate = new Date(userProfile.birthdate);
    const endDate = new Date(dobDate);
    endDate.setFullYear(endDate.getFullYear() + 80);

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = endDate.getTime() - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, mins: 0, secs: 0 });
        setLifeProgress(100);
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ days: d, hours: h, mins: m, secs: s });

      const totalLifeMs = endDate.getTime() - dobDate.getTime();
      const livedMs = now - dobDate.getTime();
      setLifeProgress(Math.min(100, Math.max(0, (livedMs / totalLifeMs) * 100)));
    }, 1000);

    return () => clearInterval(interval);
  }, [userProfile?.birthdate, enabledFeatures.lifeStats]);

  // Health stats
  const healthCompleted = healthTasks.filter(t =>
    logsForToday.find(l => l.health_task_id === t.id && l.completed === 1)
  ).length;
  const healthPercent = healthTasks.length > 0
    ? Math.round((healthCompleted / healthTasks.length) * 100) : 0;

  // Weight chart data
  const chartLabels: string[] = [];
  const chartData: number[] = [];
  if (weightLogs.length >= 2) {
    const last7 = weightLogs.slice(-7);
    last7.forEach(log => {
      const d = new Date(log.date);
      chartLabels.push(`${d.getDate()}/${d.getMonth() + 1}`);
      chartData.push(log.weight_kg);
    });
  }

  // Calculate BMI if data is available
  const currentWeight = latestWeight?.weight_kg;
  let bmiObj = null;
  if (currentWeight && healthProfile?.height_cm) {
    const h = healthProfile.height_cm / 100;
    const bmi = currentWeight / (h * h);
    let label = 'Normal';
    let color = '#10b981';
    if (bmi < 18.5) { label = 'Underweight'; color = '#6366f1'; }
    else if (bmi >= 25 && bmi < 30) { label = 'Overweight'; color = '#f59e0b'; }
    else if (bmi >= 30) { label = 'Obese'; color = '#ef4444'; }
    bmiObj = { value: parseFloat(bmi.toFixed(1)), label, color };
  }

  const today = new Date();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  if (!isDbReady) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Initializing MyLife OS...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <HamburgerButton />
        <View style={styles.headerCenter}>
          <Image 
            source={require('../../../assets/images/mylife-logo.png')} 
            style={{ width: 120, height: 40, resizeMode: 'contain', marginBottom: 2 }}
          />
          <Text style={styles.headerDate}>
            {dayNames[today.getDay()]}, {today.getDate()} {monthNames[today.getMonth()]}
          </Text>
        </View>
        <View style={{ width: 40 }} /> {/* Spacer to balance the hamburger */}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Life Stats Row ── */}
        {enabledFeatures.lifeStats && userProfile?.birthdate && (
          <View style={{ marginVertical: 16 }}>
            <View style={styles.lifeStatsContainer}>
              <View style={styles.lifeStatCard}>
                <Feather name="sunrise" size={20} color="#eab308" style={{ marginBottom: 6 }} />
                <Text style={styles.lifeStatValue}>{timeLeft.days}</Text>
                <Text style={styles.lifeStatLabel}>Days Left</Text>
              </View>
              <View style={styles.lifeStatCard}>
                <Feather name="clock" size={20} color="#6366f1" style={{ marginBottom: 6 }} />
                <Text style={styles.lifeStatValue}>{timeLeft.hours}</Text>
                <Text style={styles.lifeStatLabel}>Hours Left</Text>
              </View>
              <View style={styles.lifeStatCard}>
                <Feather name="clock" size={20} color="#f43f5e" style={{ marginBottom: 6 }} />
                <Text style={styles.lifeStatValue}>{timeLeft.mins}</Text>
                <Text style={styles.lifeStatLabel}>Mins Left</Text>
              </View>
            </View>
            
            <View style={styles.lifeStatsContainer}>
              <View style={styles.lifeStatCard}>
                <Feather name="activity" size={20} color="#10b981" style={{ marginBottom: 6 }} />
                <Text style={styles.lifeStatValue}>{lifeProgress.toFixed(4)}%</Text>
                <Text style={styles.lifeStatLabel}>Life Progress</Text>
              </View>
              <View style={styles.lifeStatCard}>
                <Feather name="zap" size={20} color="#8b5cf6" style={{ marginBottom: 6 }} />
                <Text style={styles.lifeStatValue}>{timeLeft.secs}</Text>
                <Text style={styles.lifeStatLabel}>Secs Left</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── Quick Stats Row ── */}
        <View style={styles.quickStatsRow}>
          <QuickStat icon="star"    value={totalPoints}            label="Points"  color="#f59e0b" />
          <QuickStat icon="zap"     value={`${stats.currentStreak}d`} label="Streak"  color="#6366f1" />
          <QuickStat icon="heart"   value={`${healthPercent}%`}   label="Health"  color="#ef4444" />
          <QuickStat icon="target"  value={goals.length}           label="Goals"   color="#10b981" />
        </View>

        {/* ── Health Snapshot ── */}
        {enabledFeatures.health && (
          <TouchableOpacity
            style={styles.healthSnapshot}
            onPress={() => router.push('/(tabs)/health')}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.snapshotLabel}>HEALTH TODAY</Text>
              <Text style={styles.snapshotValue}>
                {healthCompleted}/{healthTasks.length} tasks done
              </Text>
              {healthTasks.length === 0 && (
                <Text style={styles.snapshotSub}>Tap to add health tasks →</Text>
              )}
            </View>
            <MiniRing percent={healthPercent} size={52} color="#10b981" />
          </TouchableOpacity>
        )}

        {/* ── Weight Dashboard Mini ── */}
        {enabledFeatures.health && (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push('/(tabs)/health')}
            activeOpacity={0.85}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Weight Analysis</Text>
              <Text style={styles.cardLink}>Details →</Text>
            </View>

            <View style={styles.weightSummaryRow}>
              <View style={styles.weightSummaryItem}>
                <Text style={styles.weightSummaryValue}>{currentWeight ? `${currentWeight} kg` : '—'}</Text>
                <Text style={styles.weightSummaryLabel}>Current Weight</Text>
              </View>
              <View style={styles.weightSummaryDivider} />
              <View style={styles.weightSummaryItem}>
                <Text style={[styles.weightSummaryValue, bmiObj ? { color: bmiObj.color } : {}]}>
                  {bmiObj ? bmiObj.value : '—'}
                </Text>
                <Text style={styles.weightSummaryLabel}>BMI</Text>
              </View>
            </View>

            {chartData.length >= 2 ? (
              <LineChart
                data={{
                  labels: chartLabels,
                  datasets: [{ data: chartData, color: () => '#6366f1', strokeWidth: 2 }],
                }}
                width={SW - 72}
                height={120}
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
                  labelColor: () => '#333',
                  propsForDots: { r: '3', strokeWidth: '2', stroke: '#6366f1' },
                }}
                style={{ borderRadius: 10, marginTop: 16 }}
              />
            ) : (
              <View style={{ marginTop: 12, alignItems: 'center' }}>
                <Text style={{ color: '#444', fontSize: 12 }}>Log more weights to see the chart.</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {/* ── Goals Overview ── */}
        {goals.length > 0 && (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push('/(tabs)/goals')}
            activeOpacity={0.85}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Goals</Text>
              <Text style={styles.cardLink}>All →</Text>
            </View>
            {goals.slice(0, 3).map(goal => {
              const pct = goal.target > 0
                ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                : 0;
              return (
                <View key={goal.id} style={styles.goalRow}>
                  <Text style={styles.goalTitle} numberOfLines={1}>{goal.title}</Text>
                  <View style={styles.goalBar}>
                    <View style={[styles.goalFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.goalPct}>{pct}%</Text>
                </View>
              );
            })}
          </TouchableOpacity>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  loading: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#333', fontSize: 15, fontWeight: '600' },
  scroll: { flex: 1, paddingHorizontal: 20 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#111',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerBrand: { color: '#333', fontSize: 10, fontWeight: '900', letterSpacing: 3 },
  headerDate: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Life Stats
  lifeStatsContainer: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginHorizontal: 4, gap: 8
  },
  lifeStatCard: {
    flex: 1, backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
    borderRadius: 14, padding: 12, alignItems: 'center'
  },
  lifeStatValue: { color: '#fff', fontSize: 16, fontWeight: '800' },
  lifeStatLabel: { color: '#555', fontSize: 10, fontWeight: '600', marginTop: 2 },

  // Quick Stats
  quickStatsRow: {
    flexDirection: 'row', gap: 8, marginBottom: 14, marginHorizontal: 4,
  },
  quickStat: {
    flex: 1, backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
    borderRadius: 14, padding: 12, alignItems: 'center', gap: 4,
  },
  quickStatIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  quickStatValue: { color: '#fff', fontSize: 14, fontWeight: '800' },
  quickStatLabel: { color: '#333', fontSize: 9, fontWeight: '600', letterSpacing: 0.5 },

  // Health Snapshot
  healthSnapshot: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 4,
    backgroundColor: '#0a1a10', borderWidth: 1, borderColor: '#10b98130',
    borderRadius: 16, padding: 16, marginBottom: 20,
  },
  snapshotLabel: { color: '#10b981', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  snapshotValue: { color: '#fff', fontSize: 16, fontWeight: '800' },
  snapshotSub: { color: '#10b98180', fontSize: 12, marginTop: 2 },

  // Cards
  card: {
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
    borderRadius: 18, padding: 16, marginBottom: 14, marginHorizontal: 4,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  cardLink: { color: '#555', fontSize: 12, fontWeight: '600' },

  // Weight Summary
  weightSummaryRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', borderRadius: 12, padding: 12 },
  weightSummaryItem: { flex: 1, alignItems: 'center' },
  weightSummaryValue: { color: '#fff', fontSize: 18, fontWeight: '800' },
  weightSummaryLabel: { color: '#555', fontSize: 11, fontWeight: '600' },
  weightSummaryDivider: { width: 1, height: 30, backgroundColor: '#222' },

  // Goals
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  goalTitle: { color: '#888', fontSize: 13, fontWeight: '600', width: 100 },
  goalBar: { flex: 1, height: 4, backgroundColor: '#1a1a1a', borderRadius: 4, overflow: 'hidden' },
  goalFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
  goalPct: { color: '#555', fontSize: 11, fontWeight: '700', width: 32, textAlign: 'right' },
});
