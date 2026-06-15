import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { useApp } from '../context/AppContext';
import { signInWithGoogle, signUp } from '../services/authService';
import { AuthStackParamList } from '../types';
import { validateSignUp } from '../utils/validation';
import { authStyles } from './LoginScreen';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const { setSession, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

  const create = async () => {
    const errors = validateSignUp(name, email, password, confirm);
    const firstError = errors.name || errors.email || errors.password || errors.confirm;
    if (firstError) return setError(firstError);
    setError('');
    setLoading('email');
    const session = await signUp(name.trim(), email.trim(), password);
    setSession(session);
    showToast('Account created');
    setLoading('');
  };

  const google = async () => {
    setLoading('google');
    setSession(await signInWithGoogle());
    showToast('Google sign-up simulation complete');
    setLoading('');
  };

  const field = (label: string, value: string, setValue: (value: string) => void, options?: { password?: boolean; email?: boolean }) => (
    <>
      <Text style={authStyles.label}>{label}</Text>
      <View style={authStyles.inputWrap}>
        <Ionicons name={options?.password ? 'lock-closed-outline' : options?.email ? 'mail-outline' : 'person-outline'} size={20} color={colors.muted} />
        <TextInput
          value={value}
          onChangeText={setValue}
          secureTextEntry={options?.password && !visible}
          keyboardType={options?.email ? 'email-address' : 'default'}
          autoCapitalize={options?.email ? 'none' : 'words'}
          placeholder={label}
          placeholderTextColor={colors.muted}
          style={authStyles.input}
          accessibilityLabel={label}
        />
        {options?.password && (
          <TouchableOpacity style={authStyles.eye} onPress={() => setVisible((v) => !v)} accessibilityLabel={visible ? 'Hide passwords' : 'Show passwords'}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </>
  );

  return (
    <Screen>
      <TouchableOpacity style={authStyles.back} onPress={() => navigation.goBack()} accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={26} color={colors.text} />
      </TouchableOpacity>
      <View style={authStyles.brand}>
        <Image source={require('../../assets/logo.png')} style={authStyles.logo} />
        <View><Text style={authStyles.brandName}>Smart Vision Aid</Text><Text style={authStyles.secure}>Create secure account</Text></View>
      </View>
      <Text style={authStyles.eyebrow}>Create Account</Text>
      <Text style={authStyles.title}>Let's get you started.</Text>
      {field('Full name', name, setName)}
      {field('Email', email, setEmail, { email: true })}
      {field('Password', password, setPassword, { password: true })}
      {field('Confirm password', confirm, setConfirm, { password: true })}
      {error ? <Text style={authStyles.error}>{error}</Text> : null}
      <AppButton label="Create Account" onPress={create} loading={loading === 'email'} style={styles.create} />
      <View style={authStyles.divider}><View style={styles.line} /><Text>or continue with</Text><View style={styles.line} /></View>
      <AppButton label="Continue with Google" variant="secondary" onPress={google} loading={loading === 'google'} icon={<Ionicons name="logo-google" size={20} color="#4285F4" />} />
      <TouchableOpacity style={authStyles.switch} onPress={() => navigation.navigate('Login')}>
        <Text>Already have an account? <Text style={authStyles.link}>Sign In</Text></Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  create: { marginTop: 18 },
  line: { height: 1, flex: 1, backgroundColor: colors.border },
});
