import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';

export function StatusChip({ label, tone = 'blue' }: { label: string; tone?: 'blue' | 'green' | 'red' }) {
  const tint = tone === 'green' ? colors.success : tone === 'red' ? colors.danger : colors.primary;
  return (
    <View style={[styles.container, { borderColor: `${tint}44`, backgroundColor: `${tint}12` }]}>
      <View style={[styles.dot, { backgroundColor: tint }]} />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 10, fontWeight: '700' },
});
