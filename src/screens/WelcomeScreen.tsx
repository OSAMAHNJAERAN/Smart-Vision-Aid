import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { typography } from '../constants/typography';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { AuthStackParamList } from '../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export function WelcomeScreen({ navigation }: Props) {
  return (
    <Screen scroll={false} contentStyle={styles.container}>
      <View style={styles.brand}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} accessibilityLabel="Smart Vision Aid eye scanner logo" />
        <Text style={styles.title}>Smart Vision Aid</Text>
        <Text style={styles.subtitle}>AI-Powered Vision Assistant</Text>
      </View>
      <Image
        source={require('../../assets/hero.png')}
        style={styles.hero}
        resizeMode="cover"
        accessibilityLabel="Illustration of a person wearing sunglasses using the Smart Vision Aid mobile app"
      />
      <View style={styles.bottom}>
        <Text style={styles.tagline}>See the world.{'\n'}Navigate with confidence.</Text>
        <AppButton
          label="Get Started"
          onPress={() => navigation.navigate('SignUp')}
          icon={<Ionicons name="arrow-forward" size={20} color={colors.white} />}
        />
        <TouchableOpacity
          style={styles.link}
          onPress={() => navigation.navigate('Login')}
          accessibilityRole="button"
          accessibilityLabel="Already have an account? Sign in"
        >
          <Text style={styles.linkText}>Already have an account? <Text style={styles.linkStrong}>Sign In</Text></Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 42, paddingBottom: 24 },
  brand: { alignItems: 'center' },
  logo: { width: 82, height: 82, borderRadius: 22 },
  title: { ...typography.hero, color: colors.text, fontSize: 28, marginTop: 15 },
  subtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  hero: { width: '100%', flex: 1, minHeight: 300, marginVertical: 8 },
  bottom: { width: '100%' },
  tagline: { color: colors.text, fontSize: 17, lineHeight: 25, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.textSecondary, fontSize: 12 },
  linkStrong: { color: colors.primary, fontWeight: '700' },
});
