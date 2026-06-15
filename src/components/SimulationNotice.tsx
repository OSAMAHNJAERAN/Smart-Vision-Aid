import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';

export function SimulationNotice({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.notice} accessibilityRole="alert">
      <Ionicons name="information-circle" size={19} color={colors.warning} />
      <Text style={styles.text}>
        {compact
          ? 'Simulation mode — AI model integration pending.'
          : 'Training and simulation mode only. Final AI safety validation will be completed after model integration.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.warningLight, borderWidth: 1, borderColor: '#F3CF8D', borderRadius: radius.md, padding: 11, marginBottom: 12 },
  text: { flex: 1, color: '#75571E', fontSize: 11, lineHeight: 16, fontWeight: '600' },
});
