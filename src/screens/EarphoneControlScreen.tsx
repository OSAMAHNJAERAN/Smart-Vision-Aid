import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { speakText } from '../services/speechService';

export function EarphoneControlScreen() {
  const { showToast } = useApp();
  const [expanded, setExpanded] = useState(true);
  const [testing, setTesting] = useState(false);
  const controls = [
    ['Single Tap', 'Play / Pause'],
    ['Double Tap', 'Next'],
    ['Triple Tap', 'Previous'],
    ['Long Press', 'Voice Assistant'],
  ];

  const testAudio = () => {
    setTesting(true);
    speakText('Smart Vision Aid audio test. Your earphones are ready.');
    showToast('Test audio sent to the current output device');
    setTimeout(() => setTesting(false), 1200);
  };

  return (
    <Screen>
      <AppHeader title="Earphone Control" back={false} right={<StatusChip label="Connected" tone="green" />} />
      <View style={styles.device}>
        <View style={styles.deviceCopy}>
          <View style={styles.connectionLabel}>
            <Ionicons name="bluetooth" size={15} color={colors.textSecondary} />
            <Text style={styles.kicker}>Connection Status</Text>
          </View>
          <Text style={styles.name}>Vision Audio</Text>
          <View style={styles.connectionLabel}>
            <Ionicons name="checkmark-circle" size={14} color={colors.success} />
            <Text style={styles.connected}>Connected and ready</Text>
          </View>
        </View>
        <View style={styles.headphones}><Ionicons name="headset" size={68} color={colors.primary} /></View>
      </View>
      <View style={styles.battery}>
        {[['Left', '100%'], ['Right', '100%'], ['Case', '80%']].map(([label, value]) => (
          <View key={label}><Ionicons name="battery-full" size={22} color={colors.success} /><Text style={styles.batteryLabel}>{label}</Text><Text style={styles.batteryValue}>{value}</Text></View>
        ))}
      </View>
      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlsHeader} onPress={() => setExpanded((value) => !value)} accessibilityLabel="Toggle gesture controls">
          <View style={styles.controlsTitle}><Ionicons name="options" size={20} color={colors.primary} /><Text>Gesture Controls</Text></View>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        {expanded && controls.map(([gesture, action]) => (
          <View style={styles.controlRow} key={gesture}><Text style={styles.gesture}>{gesture}</Text><Text style={styles.action}>{action}</Text></View>
        ))}
      </View>
      <AppButton label="Test Audio" loading={testing} icon={<Ionicons name="volume-high" size={20} color={colors.white} />} onPress={testAudio} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  device: { minHeight: 170, flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 18 },
  deviceCopy: { flex: 1 },
  connectionLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  kicker: { color: colors.textSecondary, fontSize: 10 },
  name: { color: colors.text, fontSize: 21, fontWeight: '700', marginVertical: 9 },
  connected: { color: colors.success, fontSize: 10, fontWeight: '700' },
  headphones: { width: 112, height: 112, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  battery: { flexDirection: 'row', gap: 9, marginVertical: 13 },
  batteryLabel: { color: colors.textSecondary, fontSize: 9, marginTop: 4 },
  batteryValue: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 2 },
  controls: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden', marginBottom: 13 },
  controlsHeader: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  controlsTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  controlRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: colors.borderLight },
  gesture: { color: colors.text, fontSize: 11, fontWeight: '700' },
  action: { color: colors.textSecondary, fontSize: 10 },
});
