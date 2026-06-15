import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { historyItems } from '../constants/mockData';
import { radius } from '../constants/spacing';

const filters = ['all', 'detections', 'navigation', 'scenes'] as const;

export function HistoryScreen() {
  const navigation = useNavigation<any>();
  const [filter, setFilter] = useState<typeof filters[number]>('all');
  const items = filter === 'all' ? historyItems : historyItems.filter((item) => item.type === filter);
  const today = items.filter((item) => item.day === 'Today');
  const yesterday = items.filter((item) => item.day === 'Yesterday');

  const group = (title: string, data: typeof historyItems[number][]) => data.length ? (
    <View style={styles.group}>
      <Text style={styles.heading}>{title}</Text>
      <View style={styles.card}>
        {data.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.row}
            onPress={() => item.title === 'Coffee Mug' ? navigation.navigate('ObjectDetail') : navigation.navigate('HomeTab')}
            accessibilityLabel={`${item.title}, ${item.time}`}
          >
            <View style={[styles.icon, { backgroundColor: item.icon === 'car' ? colors.redSoft : colors.blueSoft }]}>
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={20} color={item.icon === 'car' ? colors.danger : colors.primary} />
            </View>
            <View style={styles.copy}><Text style={styles.title}>{item.title}</Text><Text style={styles.sub}>{item.type === 'navigation' ? 'Navigation' : 'Simulation event'}</Text></View>
            <Text style={styles.time}>{item.time}</Text><Ionicons name="chevron-forward" size={17} color={colors.muted} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  ) : null;

  return (
    <Screen>
      <AppHeader title="History" back={false} right={<Ionicons name="calendar-outline" size={22} color={colors.text} />} />
      <View style={styles.filters}>
        {filters.map((item) => (
          <TouchableOpacity key={item} style={[styles.chip, filter === item && styles.activeChip]} onPress={() => setFilter(item)} accessibilityState={{ selected: filter === item }}>
            <Text style={[styles.chipText, filter === item && styles.activeText]}>{item.charAt(0).toUpperCase() + item.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {items.length ? <>{group('Today', today as any)}{group('Yesterday', yesterday as any)}</> : (
        <View style={styles.empty}><Ionicons name="time-outline" size={58} color={colors.muted} /><Text style={styles.emptyTitle}>No activity yet</Text><Text style={styles.emptyBody}>Try another filter or start a simulation from Home.</Text></View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  chip: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  activeChip: { borderColor: '#A9CFFF', backgroundColor: colors.blueSoft },
  chipText: { color: colors.textSecondary, fontSize: 9, fontWeight: '700' },
  activeText: { color: colors.primary },
  group: { marginBottom: 18 },
  heading: { color: colors.text, fontSize: 12, fontWeight: '700', marginLeft: 3, marginBottom: 8 },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  icon: { width: 39, height: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1 },
  title: { color: colors.text, fontSize: 12, fontWeight: '700' },
  sub: { color: colors.textSecondary, fontSize: 9, marginTop: 3 },
  time: { color: colors.textSecondary, fontSize: 9 },
  empty: { minHeight: 400, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 15 },
  emptyBody: { maxWidth: 250, color: colors.textSecondary, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
});
