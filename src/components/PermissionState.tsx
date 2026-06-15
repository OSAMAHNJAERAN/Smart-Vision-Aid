import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { requestPermission } from '../services/permissionService';
import { PermissionKind, PermissionState as PermissionStatus } from '../types';
import { AppButton } from './AppButton';

type Props = {
  kind: PermissionKind;
  visible: boolean;
  onClose: () => void;
  onContinue: (granted: boolean) => void;
};

const content = {
  camera: {
    title: 'Camera access',
    icon: 'camera' as const,
    body: 'Camera access will support live hazard and object detection. The prototype can continue with a sample image if access is denied.',
  },
  location: {
    title: 'Location access',
    icon: 'location' as const,
    body: 'Location access will support walking routes. The prototype can continue with a simulated map if access is denied.',
  },
  microphone: {
    title: 'Microphone access',
    icon: 'mic' as const,
    body: 'Microphone access will support “Hey Vision” commands. The prototype can continue with sample commands if access is denied.',
  },
};

export function PermissionState({ kind, visible, onClose, onContinue }: Props) {
  const [status, setStatus] = useState<PermissionStatus>('idle');
  const item = content[kind];

  const ask = async () => {
    setStatus('requesting');
    try {
      const granted = await requestPermission(kind);
      setStatus(granted ? 'granted' : 'denied');
      setTimeout(() => onContinue(granted), 450);
    } catch {
      setStatus('denied');
    }
  };

  const close = () => {
    setStatus('idle');
    onClose();
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <TouchableOpacity style={styles.close} onPress={close} accessibilityLabel="Close permission dialog">
            <Ionicons name="close" size={23} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.icon}>
            <Ionicons name={item.icon} size={34} color={colors.primary} />
          </View>
          <Text style={styles.eyebrow}>Permission request</Text>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body}>{item.body}</Text>
          <View style={styles.points}>
            <Text style={styles.point}>✓ Friendly denied-state fallback</Text>
            <Text style={styles.point}>✓ No camera, location, or audio is uploaded</Text>
          </View>
          {status === 'requesting' ? (
            <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text>Requesting permission…</Text></View>
          ) : (
            <>
              <AppButton label="Allow for this session" onPress={ask} />
              <AppButton
                label="Continue with simulation only"
                variant="secondary"
                onPress={() => {
                  setStatus('denied');
                  onContinue(false);
                }}
                style={{ marginTop: 10 }}
              />
            </>
          )}
          {status === 'denied' && <Text style={styles.denied}>Permission denied. Simulation fallback is active.</Text>}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay },
  card: { backgroundColor: colors.background, borderRadius: radius.xl, padding: 22 },
  close: { position: 'absolute', right: 12, top: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  icon: { width: 66, height: 66, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft, marginBottom: 18 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 23, fontWeight: '700', marginTop: 6 },
  body: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 10 },
  points: { gap: 8, marginVertical: 18 },
  point: { color: '#245D4A', fontSize: 12, fontWeight: '600' },
  loading: { height: 54, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  denied: { color: colors.danger, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 12 },
});
