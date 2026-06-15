import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../constants/colors';

export function SplashScreen() {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 7 }),
    ]).start();
  }, [opacity, scale]);
  return (
    <LinearGradient colors={['#FFFBF4', colors.backgroundDeep]} style={styles.container}>
      <Animated.View style={{ opacity, transform: [{ scale }], alignItems: 'center' }}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} />
        <Text style={styles.title}>Smart Vision Aid</Text>
        <Text style={styles.subtitle}>AI-Powered Vision Assistant</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 96, height: 96, borderRadius: 27 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', marginTop: 18 },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
});
