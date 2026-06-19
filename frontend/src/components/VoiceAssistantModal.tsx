import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { voiceCommands } from '../constants/mockData';
import { useApp } from '../context/AppContext';
import { AppButton } from './AppButton';
import { PermissionState } from './PermissionState';

export function VoiceAssistantModal() {
  const { voiceVisible, closeVoice, showToast } = useApp();
  const [permissionVisible, setPermissionVisible] = useState(false);
  const [listening, setListening] = useState(false);
  const [command, setCommand] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (voiceVisible && !listening) setPermissionVisible(true);
  }, [voiceVisible, listening]);

  useEffect(() => {
    if (!listening) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ]),
    );
    animation.start();
    const timer = setInterval(() => setCommand((value) => (value + 1) % voiceCommands.length), 2200);
    return () => {
      animation.stop();
      clearInterval(timer);
    };
  }, [listening, pulse]);

  const stop = () => {
    setListening(false);
    closeVoice();
    showToast('Voice assistant stopped');
  };

  return (
    <>
      <Modal transparent visible={voiceVisible && listening} animationType="slide" onRequestClose={stop}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.eyebrow}>Hey Vision</Text>
            <Text style={styles.title}>Listening…</Text>
            <Animated.View style={[styles.orb, { transform: [{ scale: pulse }] }]}>
              <Ionicons name="mic" size={46} color={colors.white} />
            </Animated.View>
            <View style={styles.wave}>
              {[14, 27, 40, 23, 34, 17, 31, 42, 24, 35, 16].map((height, index) => (
                <View key={`${height}-${index}`} style={[styles.bar, { height }]} />
              ))}
            </View>
            <Text style={styles.sample}>“{voiceCommands[command]}”</Text>
            <View style={styles.commands}>
              {voiceCommands.slice(0, 3).map((item) => <Text key={item}>{item}</Text>)}
            </View>
            <AppButton label="Stop Listening" icon={<Ionicons name="stop" size={19} color={colors.white} />} variant="danger" onPress={stop} style={styles.stop} />
          </View>
        </View>
      </Modal>
      <PermissionState
        kind="microphone"
        visible={voiceVisible && permissionVisible}
        onClose={() => {
          setPermissionVisible(false);
          closeVoice();
        }}
        onContinue={(granted) => {
          setPermissionVisible(false);
          setListening(true);
          showToast(granted ? 'Microphone permission granted' : 'Microphone denied — sample command mode active');
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { minHeight: '76%', alignItems: 'center', borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.background, padding: 18 },
  handle: { width: 48, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginTop: 6 },
  orb: { width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, marginVertical: 34, shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 20, elevation: 12 },
  wave: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: { width: 4, borderRadius: 3, backgroundColor: colors.primary },
  sample: { minHeight: 54, color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: '600', textAlign: 'center', marginTop: 15 },
  commands: { width: '100%', gap: 8 },
  stop: { width: '100%', marginTop: 'auto' },
});
