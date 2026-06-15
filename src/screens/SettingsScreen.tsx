import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';

export function SettingsScreen() {
  const { settings, updateSetting, showToast } = useApp();
  const rows = [
    ['notifications', 'Hazard Alert', 'hazardAlert'],
    ['scan', 'Object Recognition', 'objectRecognition'],
    ['image', 'Scene Description', 'sceneDescription'],
    ['volume-high', 'Voice Guidance', 'voiceGuidance'],
    ['phone-portrait', 'Vibration', 'vibration'],
  ] as const;

  const settingRow = (icon: keyof typeof Ionicons.glyphMap, label: string, key: keyof typeof settings) => (
    <View style={styles.row} key={key}>
      <View style={styles.icon}><Ionicons name={icon} size={21} color={colors.primary} /></View>
      <View style={styles.copy}><Text style={styles.label}>{label}</Text><Text style={styles.detail}>{settings[key] ? 'Enabled' : 'Disabled'}</Text></View>
      <Switch
        value={settings[key]}
        onValueChange={(value) => updateSetting(key, value)}
        trackColor={{ false: '#D0D5DD', true: colors.primary }}
        thumbColor={colors.white}
        accessibilityLabel={label}
      />
    </View>
  );

  return (
    <Screen>
      <AppHeader title="Accessibility Settings" />
      <View style={styles.group}>
        <Text style={styles.heading}>Voice & Language</Text>
        <TouchableOpacity style={styles.row} onPress={() => showToast('Language selection is ready for localization integration')}>
          <View style={styles.icon}><Ionicons name="language" size={21} color={colors.primary} /></View>
          <View style={styles.copy}><Text style={styles.label}>Language</Text><Text style={styles.detail}>Voice guidance language</Text></View>
          <Text style={styles.value}>English (US)</Text><Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => showToast('Voice selection is ready for TTS integration')}>
          <View style={styles.icon}><Ionicons name="ear" size={21} color={colors.primary} /></View>
          <View style={styles.copy}><Text style={styles.label}>Voice</Text><Text style={styles.detail}>Assistant speaking voice</Text></View>
          <Text style={styles.value}>Warm Female</Text><Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      </View>
      <View style={styles.group}><Text style={styles.heading}>Detection</Text>{rows.slice(0, 3).map(([icon, label, key]) => settingRow(icon, label, key))}</View>
      <View style={styles.group}><Text style={styles.heading}>Navigation</Text>{rows.slice(3).map(([icon, label, key]) => settingRow(icon, label, key))}</View>
      <View style={styles.privacy}><Ionicons name="shield-checkmark" size={24} color={colors.success} /><View><Text style={styles.privacyTitle}>Privacy-first by design</Text><Text style={styles.privacyBody}>Future camera processing is planned to run on-device with MindSpore Lite and CANN.</Text></View></View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden', marginBottom: 16 },
  heading: { color: colors.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 5 },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  copy: { flex: 1 },
  label: { color: colors.text, fontSize: 12, fontWeight: '700' },
  detail: { color: colors.textSecondary, fontSize: 9, marginTop: 3 },
  value: { maxWidth: 85, color: colors.textSecondary, fontSize: 9, textAlign: 'right' },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: radius.md, backgroundColor: colors.greenSoft, padding: 13 },
  privacyTitle: { color: '#245D4A', fontSize: 11, fontWeight: '700' },
  privacyBody: { maxWidth: '92%', color: '#245D4A', fontSize: 9, lineHeight: 14, marginTop: 4 },
});
