import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { PermissionState } from '../components/PermissionState';
import { Screen } from '../components/Screen';
import { SimulationNotice } from '../components/SimulationNotice';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { startNavigation } from '../services/aiMockService';
import { speakText } from '../services/speechService';

export function NavigationScreen({ navigation }: any) {
  const { showToast } = useApp();
  const [permissionVisible, setPermissionVisible] = useState(true);
  const [denied, setDenied] = useState(false);
  const [route, setRoute] = useState<any>(null);
  useEffect(() => { startNavigation().then(setRoute); }, []);

  return (
    <Screen>
      <AppHeader title="Navigation" right={<StatusChip label="Active" />} />
      <SimulationNotice />
      {denied && <View style={styles.denied}><Ionicons name="location-outline" size={20} color={colors.warning} /><Text>Location denied. Using the simulated route.</Text></View>}
      <LinearGradient colors={[colors.primaryLight, colors.primaryDark]} style={styles.direction}>
        <View style={styles.turn}><Ionicons name="return-up-forward" size={33} color={colors.white} /></View>
        <View style={styles.directionCopy}><Text style={styles.directionMeta}>Next direction</Text><Text style={styles.directionTitle}>Turn right</Text><Text style={styles.directionMeta}>in 50 meters</Text></View>
        <Ionicons name="volume-high" size={24} color={colors.white} onPress={() => speakText('Turn right in 50 meters')} />
      </LinearGradient>
      <View style={styles.next}><Ionicons name="navigate" size={23} color={colors.primary} /><View><Text style={styles.muted}>Then</Text><Text style={styles.nextTitle}>Go straight for 120 meters</Text></View></View>
      <View style={styles.map} accessibilityLabel="Mock route map">
        <View style={[styles.road, styles.roadA]} /><View style={[styles.road, styles.roadB]} /><View style={styles.park} />
        <View style={[styles.routeLine, styles.routeOne]} /><View style={[styles.routeLine, styles.routeTwo]} />
        <View style={styles.marker}><Ionicons name="navigate" size={24} color={colors.white} /></View>
        <Text style={styles.mapLabel}>Community Park</Text>
      </View>
      <View style={styles.summary}>
        {[['12 min', 'Time'], ['1.1 km', 'Distance'], ['2:45 PM', 'ETA']].map(([value, label]) => (
          <View key={label}><Text style={styles.summaryValue}>{route ? value : '—'}</Text><Text style={styles.summaryLabel}>{label}</Text></View>
        ))}
      </View>
      <AppButton label="End Navigation" onPress={() => { showToast('Navigation simulation ended'); navigation.goBack(); }} />
      <PermissionState
        kind="location"
        visible={permissionVisible}
        onClose={() => { setPermissionVisible(false); setDenied(true); }}
        onContinue={(granted) => { setPermissionVisible(false); setDenied(!granted); showToast(granted ? 'Location permission granted' : 'Location denied — mock map active'); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  denied: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: radius.md, backgroundColor: colors.warningLight, marginBottom: 10 },
  direction: { minHeight: 108, flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: radius.lg, padding: 15 },
  turn: { width: 56, height: 56, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  directionCopy: { flex: 1 },
  directionMeta: { color: 'rgba(255,255,255,0.82)', fontSize: 10, fontWeight: '700' },
  directionTitle: { color: colors.white, fontSize: 20, fontWeight: '700', marginVertical: 2 },
  next: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 13, marginVertical: 12 },
  muted: { color: colors.textSecondary, fontSize: 10 },
  nextTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 3 },
  map: { height: 280, overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: '#EEE9DF' },
  road: { position: 'absolute', backgroundColor: colors.white, borderWidth: 1, borderColor: '#DED7CC' },
  roadA: { left: -40, top: 125, width: '130%', height: 34, transform: [{ rotate: '-8deg' }] },
  roadB: { left: 180, top: -50, width: 31, height: 390, transform: [{ rotate: '16deg' }] },
  park: { position: 'absolute', right: 20, top: 35, width: 100, height: 75, borderRadius: 24, backgroundColor: '#CCE3BD' },
  routeLine: { position: 'absolute', height: 8, borderRadius: 5, backgroundColor: colors.primary },
  routeOne: { left: 125, top: 190, width: 125, transform: [{ rotate: '-60deg' }] },
  routeTwo: { left: 205, top: 100, width: 105, transform: [{ rotate: '-35deg' }] },
  marker: { position: 'absolute', right: 55, top: 65, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.primary, borderWidth: 4, borderColor: colors.white },
  mapLabel: { position: 'absolute', right: 12, top: 125, padding: 5, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.8)', fontSize: 9 },
  summary: { minHeight: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 12, marginTop: -18, marginBottom: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  summaryValue: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  summaryLabel: { color: colors.textSecondary, fontSize: 9, textAlign: 'center', marginTop: 3 },
});
