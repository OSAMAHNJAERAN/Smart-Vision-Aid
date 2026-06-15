import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { useApp } from '../context/AppContext';

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: 'home',
  HistoryTab: 'time',
  EarphonesTab: 'headset',
  ProfileTab: 'person',
};

const labels: Record<string, string> = {
  HomeTab: 'Home',
  HistoryTab: 'History',
  EarphonesTab: 'Earphones',
  ProfileTab: 'Profile',
};

export function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const { openVoice } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        if (route.name === 'VoiceTab') {
          return (
            <TouchableOpacity
              key={route.key}
              style={styles.voiceSlot}
              onPress={openVoice}
              accessibilityRole="button"
              accessibilityLabel="Open voice assistant"
            >
              <View style={styles.voiceButton}><Ionicons name="mic" size={28} color={colors.white} /></View>
              <Text style={styles.label}>Voice</Text>
            </TouchableOpacity>
          );
        }
        const focused = state.index === index;
        return (
          <TouchableOpacity
            key={route.key}
            style={styles.item}
            onPress={() => navigation.navigate(route.name)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={labels[route.name]}
          >
            <Ionicons name={focused ? icons[route.name] : `${String(icons[route.name])}-outline` as keyof typeof Ionicons.glyphMap} size={22} color={focused ? colors.primary : colors.textSecondary} />
            <Text style={[styles.label, focused && styles.active]}>{labels[route.name]}</Text>
            {focused && <View style={styles.indicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 76, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.borderLight, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 12, paddingTop: 7 },
  item: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  voiceSlot: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  voiceButton: { width: 60, height: 60, marginTop: -35, marginBottom: 2, borderRadius: 30, borderWidth: 5, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 },
  label: { color: colors.textSecondary, fontSize: 9, fontWeight: '600' },
  active: { color: colors.primary },
  indicator: { position: 'absolute', bottom: 0, width: 18, height: 3, borderRadius: 2, backgroundColor: colors.primary },
});
