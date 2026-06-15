import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../constants/colors';
import { typography } from '../constants/typography';

type Props = { title: string; right?: React.ReactNode; back?: boolean };

export function AppHeader({ title, right, back = true }: Props) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      {back ? (
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.action}
          accessibilityRole="button"
          accessibilityLabel={`Go back from ${title}`}
        >
          <Ionicons name="chevron-back" size={25} color={colors.text} />
        </TouchableOpacity>
      ) : <View style={styles.action} />}
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      <View style={[styles.action, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: 54, flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  action: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  title: { ...typography.pageTitle, flex: 1, textAlign: 'center', color: colors.text, fontSize: 19 },
});
