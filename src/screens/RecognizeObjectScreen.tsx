import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { recognizeObject } from '../services/aiMockService';
import { speakText } from '../services/speechService';

export function RecognizeObjectScreen({ navigation }: any) {
  const [object, setObject] = useState<any>(null);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    recognizeObject().then(setObject);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.025, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Screen>
      <AppHeader title="Recognize Object" right={<StatusChip label="Mock result" />} />
      <View style={styles.imageWrap}>
        <Image source={require('../../assets/coffee-mug.png')} style={styles.image} accessibilityLabel="White coffee mug on a wooden table" />
        <Animated.View style={[styles.box, { transform: [{ scale: pulse }] }]}><Text style={styles.boxLabel}>MUG - 98%</Text></Animated.View>
        <TouchableOpacity style={styles.speaker} onPress={() => speakText('Coffee mug detected with 98 percent confidence')} accessibilityLabel="Speak object recognition result">
          <Ionicons name="volume-high" size={23} color={colors.white} />
        </TouchableOpacity>
      </View>
      <View style={styles.card}>
        <View style={styles.label}><Ionicons name="scan" size={18} color={colors.primary} /><Text>Object</Text></View>
        <Text style={styles.name}>{object?.name || 'Analyzing…'}</Text>
        <View style={styles.confidence}>
          <View><Text style={styles.muted}>Confidence</Text><Text style={styles.percent}>{object ? '98%' : '—'}</Text></View>
          <View style={styles.meter}><View style={[styles.fill, { width: object ? '98%' : '8%' }]} /></View>
          <View style={styles.high}><View /><Text>High</Text></View>
        </View>
      </View>
      <AppButton label="More Details" icon={<Ionicons name="arrow-forward" size={20} color={colors.white} />} onPress={() => navigation.navigate('ObjectDetail')} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  imageWrap: { height: 430, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  box: { position: 'absolute', left: '16%', top: '15%', width: '68%', height: '70%', borderWidth: 3, borderColor: colors.primary },
  boxLabel: { alignSelf: 'flex-start', backgroundColor: colors.primary, color: colors.white, fontSize: 10, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 4 },
  speaker: { position: 'absolute', right: 12, bottom: 12, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.primary },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 16, marginTop: 13 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: { color: colors.text, fontSize: 22, fontWeight: '700', marginVertical: 10 },
  confidence: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  muted: { color: colors.textSecondary, fontSize: 9 },
  percent: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meter: { flex: 1, height: 8, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.borderLight },
  fill: { height: '100%', backgroundColor: colors.primary },
  high: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  button: { marginTop: 13 },
});
