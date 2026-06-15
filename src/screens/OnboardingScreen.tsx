import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';

export function OnboardingScreen() {
  const { completeOnboarding, showToast } = useApp();
  const benefits = [
    ['warning-outline', 'Detect hazards', 'in real-time'],
    ['navigate-outline', 'Navigate safely', 'with voice guidance'],
    ['scan-outline', 'Recognize objects', 'and describe scenes'],
  ] as const;

  return (
    <Screen scroll={false} contentStyle={styles.container}>
      <Text style={styles.eyebrow}>Your everyday vision assistant</Text>
      <Text style={styles.title}>Hey, I'm here{'\n'}to help you.</Text>
      <Image source={require('../../assets/hero.png')} style={styles.hero} resizeMode="cover" accessibilityLabel="Smart Vision Aid assistant illustration" />
      <View style={styles.benefits}>
        {benefits.map(([icon, title, body]) => (
          <View style={styles.benefit} key={title}>
            <View style={styles.icon}><Ionicons name={icon} size={23} color={colors.primary} /></View>
            <Text><Text style={styles.bold}>{title}</Text>{'\n'}<Text style={styles.muted}>{body}</Text></Text>
          </View>
        ))}
      </View>
      <View style={styles.dots}><View style={styles.activeDot} /><View style={styles.dot} /><View style={styles.dot} /></View>
      <AppButton
        label="Get Started"
        icon={<Ionicons name="arrow-forward" size={20} color={colors.white} />}
        onPress={async () => {
          await completeOnboarding();
          showToast('Smart Vision Aid is ready');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 26, paddingBottom: 22 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '700', marginTop: 7 },
  hero: { width: '100%', flex: 1, minHeight: 270, marginVertical: 4 },
  benefits: { gap: 8 },
  benefit: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.surface, padding: 9 },
  icon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.blueSoft },
  bold: { color: colors.text, fontSize: 13, fontWeight: '700' },
  muted: { color: colors.textSecondary, fontSize: 11 },
  dots: { height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  activeDot: { width: 22, height: 7, borderRadius: 4, backgroundColor: colors.primary },
});
