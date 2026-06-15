import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { speakText } from '../services/speechService';

export function ObjectDetailScreen() {
  const actions = [
    ['checkmark-circle', 'Safe to use', 'The mug appears stable on the table.', colors.success],
    ['warning', 'Contains hot liquid', 'Use caution before touching.', colors.warning],
    ['arrow-forward-circle', 'Handle on the right', 'Reach toward the right side.', colors.primary],
  ] as const;
  return (
    <Screen>
      <AppHeader title="Object Detail" />
      <View style={styles.summary}>
        <Image source={require('../../assets/coffee-mug.png')} style={styles.thumb} accessibilityLabel="Coffee mug thumbnail" />
        <View><Text style={styles.muted}>Recognized object</Text><Text style={styles.name}>Coffee Mug</Text><View style={styles.confidenceRow}><Ionicons name="checkmark-circle" size={14} color={colors.success} /><Text style={styles.confidence}>98% confidence</Text></View></View>
      </View>
      <View style={styles.card}>
        <View style={styles.label}><Ionicons name="information-circle" size={19} color={colors.primary} /><Text>Description</Text></View>
        <Text style={styles.body}>A white ceramic coffee mug with a handle on the right side. It is placed on a wooden table.</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.label}><Ionicons name="checkmark-done-circle" size={19} color={colors.primary} /><Text>Possible Actions</Text></View>
        {actions.map(([icon, title, detail, tint]) => (
          <View style={styles.action} key={title}>
            <Ionicons name={icon} size={21} color={tint} />
            <View><Text style={styles.actionTitle}>{title}</Text><Text style={styles.actionDetail}>{detail}</Text></View>
          </View>
        ))}
      </View>
      <AppButton label="Listen" icon={<Ionicons name="volume-high" size={20} color={colors.white} />} onPress={() => speakText('Coffee mug. Safe to use. Contains hot liquid. Handle on the right.')} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { minHeight: 128, flexDirection: 'row', alignItems: 'center', gap: 15, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 13 },
  thumb: { width: 100, height: 100, borderRadius: radius.md },
  muted: { color: colors.textSecondary, fontSize: 10 },
  name: { color: colors.text, fontSize: 21, fontWeight: '700', marginVertical: 6 },
  confidence: { color: colors.success, fontSize: 10, fontWeight: '700' },
  confidenceRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 16, marginTop: 13 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  body: { color: colors.text, fontSize: 14, lineHeight: 23, marginTop: 11 },
  action: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  actionTitle: { color: colors.text, fontSize: 12, fontWeight: '700' },
  actionDetail: { color: colors.textSecondary, fontSize: 10, marginTop: 3 },
  button: { marginTop: 13 },
});
