import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { AlertCard } from '../components/AlertCard';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { PermissionState } from '../components/PermissionState';
import { Screen } from '../components/Screen';
import { SimulationNotice } from '../components/SimulationNotice';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { detectHazards } from '../services/aiMockService';
import { speakText } from '../services/speechService';

export function HazardDetectionScreen({ navigation }: any) {
  const { showToast } = useApp();
  const [permissionVisible, setPermissionVisible] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<{ label: string; distance: string } | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    detectHazards().then(setResult);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.04, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Screen>
      <AppHeader title="Hazard Detection" right={<StatusChip label={paused ? 'Paused' : 'Live'} tone={paused ? 'red' : 'blue'} />} />
      <SimulationNotice compact />
      {permissionGranted === false && (
        <View style={styles.denied}><Ionicons name="camera-outline" size={20} color={colors.warning} /><Text>Camera denied. Showing a safe sample feed.</Text></View>
      )}
      <View style={[styles.camera, paused && styles.paused]}>
        <Image source={require('../../assets/hazard-street.png')} style={styles.image} accessibilityLabel="Simulated street camera view with a car approaching" />
        <Animated.View style={[styles.box, { transform: [{ scale: pulse }] }]}><Text style={styles.boxLabel}>CAR - 92%</Text></Animated.View>
        <View style={styles.sample}><Ionicons name="camera" size={15} color={colors.white} /><Text>Simulation feed</Text></View>
      </View>
      <AlertCard title={result?.label || 'Scanning surroundings…'} subtitle={result?.distance || 'Mock AI is checking the sample frame'} onSpeak={() => result && speakText(`${result.label}, ${result.distance}`)} />
      <View style={styles.actions}>
        <AppButton label={paused ? 'Resume' : 'Pause'} variant="secondary" onPress={() => { setPaused(!paused); showToast(paused ? 'Detection resumed' : 'Detection paused'); }} style={styles.action} />
        <AppButton label="Stop" variant="danger" onPress={() => navigation.goBack()} style={styles.action} />
      </View>
      <PermissionState
        kind="camera"
        visible={permissionVisible}
        onClose={() => { setPermissionVisible(false); setPermissionGranted(false); }}
        onContinue={(granted) => { setPermissionVisible(false); setPermissionGranted(granted); showToast(granted ? 'Camera permission granted' : 'Camera denied — sample feed active'); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  denied: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.warningLight, borderRadius: radius.md, padding: 10, marginBottom: 10 },
  camera: { height: 390, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  paused: { opacity: 0.58 },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  box: { position: 'absolute', left: '34%', top: '45%', width: '32%', height: '29%', borderWidth: 3, borderColor: colors.danger },
  boxLabel: { alignSelf: 'flex-start', backgroundColor: colors.danger, color: colors.white, fontSize: 10, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 4 },
  sample: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 9, backgroundColor: 'rgba(20,20,20,0.66)', padding: 7 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  action: { flex: 1 },
});
