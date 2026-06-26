import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useHealthStore } from '../store/healthStore';
import { useAppStore } from '../store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;
const ANIMATION_DURATION = 280;

// ─── Context ─────────────────────────────────────────────────────────────────

interface SidebarContextType {
  openSidebar: () => void;
  closeSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType>({
  openSidebar: () => {},
  closeSidebar: () => {},
});

export const useSidebar = () => useContext(SidebarContext);

// ─── Nav Items ────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { label: 'Home',           icon: 'home',      route: '/(tabs)/' },
  { label: 'Tasks',          icon: 'check-square', route: '/(tabs)/tasks' },
  { label: 'Health',         icon: 'heart',     route: '/(tabs)/health' },
  { label: 'Calendar',       icon: 'calendar',  route: '/(tabs)/calendar' },
  { label: 'Goals',          icon: 'target',    route: '/(tabs)/goals' },
  { label: 'Stats',          icon: 'bar-chart-2', route: '/stats' },
];

const BOTTOM_ITEMS = [
  { label: 'Settings',    icon: 'settings',      route: '/settings' },
  { label: 'Export Data', icon: 'download-cloud', route: '/settings' },
];

// ─── Sidebar Component ────────────────────────────────────────────────────────

function SidebarDrawer({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { totalPoints } = useHealthStore();
  const { enabledFeatures } = useAppStore();

  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.65,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -DRAWER_WIDTH,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const navigate = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as any), 120);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: '#000', opacity: backdropOpacity },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Drawer Panel */}
      <Animated.View
        style={[
          styles.drawer,
          { width: DRAWER_WIDTH, transform: [{ translateX }], paddingTop: Math.max(insets.top, 56) },
        ]}
      >
        {/* Header */}
        <View style={styles.drawerHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>ML</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.appName}>MyLife OS</Text>
            <Text style={styles.appSub}>Personal Command Center</Text>
          </View>
          <View style={styles.pointsBadge}>
            <Feather name="star" size={12} color="#f59e0b" />
            <Text style={styles.pointsText}>{totalPoints}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Nav Items */}
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionLabel}>NAVIGATION</Text>
          {NAV_ITEMS.map((item) => {
            if (item.label === 'Goals' && !enabledFeatures.goals) return null;
            if (item.label === 'Health' && !enabledFeatures.health) return null;
            if (item.label === 'Calendar' && !enabledFeatures.calendar) return null;
            if (item.label === 'Stats' && !enabledFeatures.stats) return null;

            const isActive = pathname === item.route || pathname?.startsWith(item.route.replace('/(tabs)', ''));
            return (
              <TouchableOpacity
                key={item.label}
                style={[styles.navItem, isActive && styles.navItemActive]}
                onPress={() => navigate(item.route)}
                activeOpacity={0.7}
              >
                <View style={[styles.navIcon, isActive && styles.navIconActive]}>
                  <Feather
                    name={item.icon as any}
                    size={18}
                    color={isActive ? '#000' : '#888'}
                  />
                </View>
                <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                  {item.label}
                </Text>
                {isActive && <View style={styles.activeIndicator} />}
              </TouchableOpacity>
            );
          })}

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>ACCOUNT</Text>

          {BOTTOM_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.navItem}
              onPress={() => navigate(item.route)}
              activeOpacity={0.7}
            >
              <View style={styles.navIcon}>
                <Feather name={item.icon as any} size={18} color="#888" />
              </View>
              <Text style={styles.navLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Footer */}
        <View style={styles.drawerFooter}>
          <Text style={styles.footerText}>MyLife v1.0 · All data local</Text>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);

  const openSidebar = useCallback(() => setVisible(true), []);
  const closeSidebar = useCallback(() => setVisible(false), []);

  return (
    <SidebarContext.Provider value={{ openSidebar, closeSidebar }}>
      {children}
      <SidebarDrawer visible={visible} onClose={closeSidebar} />
    </SidebarContext.Provider>
  );
}

// ─── Hamburger Button ─────────────────────────────────────────────────────────

export function HamburgerButton() {
  const { openSidebar } = useSidebar();
  return (
    <TouchableOpacity onPress={openSidebar} style={styles.hamburger} activeOpacity={0.7}>
      <Feather name="menu" size={22} color="#ffffff" />
    </TouchableOpacity>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: '#0d0d0d',
    borderRightWidth: 1,
    borderRightColor: '#222',
    paddingTop: 56,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1a1a1a',
    borderWidth: 1.5,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  appName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  appSub: {
    color: '#555',
    fontSize: 11,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a140a',
    borderWidth: 1,
    borderColor: '#3d2e0a',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  pointsText: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#1e1e1e',
    marginHorizontal: 20,
    marginVertical: 12,
  },
  sectionLabel: {
    color: '#444',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    paddingHorizontal: 20,
    marginBottom: 6,
    marginTop: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginHorizontal: 10,
    marginVertical: 2,
    borderRadius: 12,
  },
  navItemActive: {
    backgroundColor: '#1a1a1a',
  },
  navIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#161616',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  navIconActive: {
    backgroundColor: '#ffffff',
  },
  navLabel: {
    color: '#888',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  navLabelActive: {
    color: '#ffffff',
  },
  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    padding: 20,
    paddingBottom: 36,
  },
  footerText: {
    color: '#333',
    fontSize: 11,
    textAlign: 'center',
  },
  hamburger: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
