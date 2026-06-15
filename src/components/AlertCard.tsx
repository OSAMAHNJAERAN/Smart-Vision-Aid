import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';

export function AlertCard({ title, subtitle, onSpeak }: { title: string; subtitle: string; onSpeak?: () => void }) {
  return (
    <View style={styles.card} accessibilityRole="alert">
      <View style={styles.icon}><Ionicons name="warning" size={24} color={colors.white} /></View>
      <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text></View>
      {onSpeak && (
        <TouchableOpacity style={styles.speak} onPress={onSpeak} accessibilityLabel="Speak hazard alert">
          <Ionicons name="volume-high" size={23} color={colors.danger} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: '#F06C66', backgroundColor: colors.redSoft },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.danger },
  copy: { flex: 1, gap: 4 },
  title: { color: '#C32821', fontSize: 14, fontWeight: '700' },
  subtitle: { color: colors.text, fontSize: 11 },
  speak: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
