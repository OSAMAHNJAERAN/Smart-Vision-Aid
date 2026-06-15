import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';

type Props = {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: readonly [string, string];
  onPress: () => void;
};

export function FeatureCard({ title, subtitle, icon, colors: gradient, onPress }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start()}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
      >
        <LinearGradient colors={gradient} style={styles.card}>
          <View style={styles.icon}><Ionicons name={icon} size={25} color={colors.white} /></View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Ionicons name="arrow-forward" size={18} color={colors.white} style={styles.arrow} />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '48.5%' },
  card: { minHeight: 132, borderRadius: radius.lg, padding: 14, overflow: 'hidden' },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
  title: { color: colors.white, fontSize: 14, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.86)', fontSize: 10, marginTop: 3 },
  arrow: { position: 'absolute', right: 13, bottom: 13 },
});
