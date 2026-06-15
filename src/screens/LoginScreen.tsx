import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { signInWithEmail, signInWithGoogle } from '../services/authService';
import { AuthStackParamList } from '../types';
import { validateLogin } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { setSession, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<'email' | 'google' | ''>('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const next = validateLogin(email, password);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const login = async () => {
    if (!validate()) return;
    setLoading('email');
    const session = await signInWithEmail(email.trim(), password);
    setSession(session);
    showToast('Signed in successfully');
    setLoading('');
  };

  const google = async () => {
    setLoading('google');
    const session = await signInWithGoogle();
    setSession(session);
    showToast('Google sign-in simulation complete');
    setLoading('');
  };

  return (
    <Screen>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityLabel="Back to welcome">
        <Ionicons name="chevron-back" size={26} color={colors.text} />
      </TouchableOpacity>
      <View style={styles.brand}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} />
        <View><Text style={styles.brandName}>Smart Vision Aid</Text><Text style={styles.secure}>Secure mobile access</Text></View>
      </View>
      <Text style={styles.eyebrow}>Welcome Back</Text>
      <Text style={styles.title}>Sign in to continue.</Text>
      <Text style={styles.body}>Your prototype session is stored with Expo SecureStore.</Text>

      <Text style={styles.label}>Email</Text>
      <View style={[styles.inputWrap, errors.email && styles.inputError]}>
        <Ionicons name="mail-outline" size={20} color={colors.muted} />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="alex@example.com"
          placeholderTextColor={colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          style={styles.input}
          accessibilityLabel="Email address"
        />
      </View>
      {errors.email && <Text style={styles.error}>{errors.email}</Text>}

      <Text style={styles.label}>Password</Text>
      <View style={[styles.inputWrap, errors.password && styles.inputError]}>
        <Ionicons name="lock-closed-outline" size={20} color={colors.muted} />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 8 characters"
          placeholderTextColor={colors.muted}
          secureTextEntry={!showPassword}
          autoComplete="password"
          style={styles.input}
          accessibilityLabel="Password"
        />
        <TouchableOpacity
          style={styles.eye}
          onPress={() => setShowPassword((value) => !value)}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
      {errors.password && <Text style={styles.error}>{errors.password}</Text>}

      <TouchableOpacity style={styles.forgot} onPress={() => showToast(email ? `Reset instructions sent to ${email}` : 'Enter your email first')}>
        <Text>Forgot Password?</Text>
      </TouchableOpacity>
      <AppButton label="Sign In" onPress={login} loading={loading === 'email'} />
      <View style={styles.divider}><View /><Text>or continue with</Text><View /></View>
      <AppButton
        label="Continue with Google"
        variant="secondary"
        onPress={google}
        loading={loading === 'google'}
        icon={<Ionicons name="logo-google" size={20} color="#4285F4" />}
      />
      <TouchableOpacity style={styles.switch} onPress={() => navigation.navigate('SignUp')}>
        <Text>Don't have an account? <Text style={styles.link}>Sign Up</Text></Text>
      </TouchableOpacity>
      <View style={styles.privacy}>
        <Ionicons name="shield-checkmark" size={18} color={colors.success} />
        <Text>No API keys or passwords are exposed in the mobile app.</Text>
      </View>
    </Screen>
  );
}

export const authStyles = StyleSheet.create({
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, marginVertical: 10 },
  logo: { width: 54, height: 54, borderRadius: 15 },
  brandName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  secure: { color: colors.textSecondary, fontSize: 10, marginTop: 3 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', marginTop: 6 },
  body: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 8, marginBottom: 14 },
  label: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 13, marginBottom: 7 },
  inputWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, color: colors.text, fontSize: 14, minHeight: 52 },
  inputError: { borderColor: colors.danger },
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.danger, fontSize: 11, fontWeight: '600', marginTop: 5 },
  forgot: { minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 20 },
  switch: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  link: { color: colors.primary, fontWeight: '700' },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 11, borderRadius: radius.md, backgroundColor: colors.greenSoft },
});

const styles = authStyles;
