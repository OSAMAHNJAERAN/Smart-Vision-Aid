import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { describeScene } from '../services/aiMockService';
import { speakText } from '../services/speechService';

export function SceneDescriptionScreen() {
  const { showToast } = useApp();
  const [description, setDescription] = useState('Analyzing the sample scene…');
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => { describeScene().then((result) => setDescription(result.description)); }, []);

  const listen = () => {
    speakText(description);
    setSpeaking(true);
    showToast('Reading scene description aloud');
    setTimeout(() => setSpeaking(false), 1500);
  };

  return (
    <Screen>
      <AppHeader title="Scene Description" right={<StatusChip label="AI preview" />} />
      <View style={styles.imageWrap}>
        <Image source={require('../../assets/living-room.png')} style={styles.image} accessibilityLabel="Living room with a sofa, coffee table, plant, and wall art" />
        <View style={styles.badge}><Ionicons name="image" size={15} color={colors.white} /><Text>Sample scene</Text></View>
      </View>
      <View style={styles.card}>
        <View style={styles.label}><Ionicons name="sparkles" size={18} color={colors.primary} /><Text>Description</Text></View>
        <Text style={styles.description}>{description}</Text>
        <View style={styles.ready}><Ionicons name="checkmark-circle" size={18} color={colors.success} /><Text>Mock scene response ready</Text></View>
      </View>
      <AppButton
        label={speaking ? 'Speaking…' : 'Listen Again'}
        icon={<Ionicons name="volume-high" size={20} color={colors.white} />}
        onPress={listen}
        style={styles.button}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  imageWrap: { height: 330, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  badge: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 9, backgroundColor: 'rgba(18,18,18,0.66)', padding: 7 },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 16, marginTop: 13 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  description: { color: colors.text, fontSize: 14, lineHeight: 23, marginVertical: 12 },
  ready: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: { marginTop: 13 },
});
