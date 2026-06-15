import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { useApp } from '../context/AppContext';

export function Toast() {
  const { toast } = useApp();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View style={[styles.container, { top: insets.top + 8 }]} accessibilityRole="alert">
      <Ionicons name="checkmark-circle" size={20} color={colors.success} />
      <Text style={styles.text}>{toast}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', zIndex: 200, left: 18, right: 18, minHeight: 50, borderRadius: 14, backgroundColor: '#EDFCF6', borderWidth: 1, borderColor: '#B9EAD7', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, elevation: 10, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  text: { flex: 1, color: '#176548', fontSize: 12, fontWeight: '600' },
});
