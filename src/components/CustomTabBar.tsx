import React from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useAppStore } from '../store';

const TAB_CONFIG: Record<string, { icon: string; label: string }> = {
  tasks:           { icon: 'check-square',label: 'Tasks' },
  health:          { icon: 'heart',       label: 'Health' },
  index:           { icon: 'home',        label: 'Home' },
  calendar:        { icon: 'calendar',    label: 'Calendar' },
  goals:           { icon: 'target',      label: 'Goals' },
};

export default function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { enabledFeatures } = useAppStore();

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          if (route.name === 'goals' && !enabledFeatures.goals) return null;
          if (route.name === 'health' && !enabledFeatures.health) return null;
          if (route.name === 'calendar' && !enabledFeatures.calendar) return null;
          if (route.name === 'stats' && !enabledFeatures.stats) return null;

          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] ?? { icon: 'circle', label: route.name };
          const isCenter = route.name === 'index';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (isCenter) {
            return (
              <TouchableOpacity
                key={route.key}
                onPress={onPress}
                style={styles.centerButtonWrapper}
                activeOpacity={0.85}
              >
                <View style={[styles.centerButton, isFocused && styles.centerButtonActive]}>
                  <Feather name="home" size={26} color={isFocused ? '#000' : '#fff'} />
                </View>
                <Text style={[styles.centerLabel, isFocused && styles.centerLabelActive]}>
                  Home
                </Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.7}
            >
              <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
                <Feather
                  name={config.icon as any}
                  size={20}
                  color={isFocused ? '#ffffff' : '#555'}
                />
              </View>
              <Text style={[styles.label, isFocused && styles.labelActive]}>
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
    paddingTop: 0,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  iconWrap: {
    width: 38,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginBottom: 3,
  },
  iconWrapActive: {
    backgroundColor: '#1a1a1a',
  },
  label: {
    fontSize: 10,
    color: '#444',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  labelActive: {
    color: '#ffffff',
  },
  // ── Center HOME button ──
  centerButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    marginTop: -24,
  },
  centerButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 10,
    marginBottom: 4,
  },
  centerButtonActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
    shadowOpacity: 0.3,
  },
  centerLabel: {
    fontSize: 10,
    color: '#444',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  centerLabelActive: {
    color: '#ffffff',
  },
});
