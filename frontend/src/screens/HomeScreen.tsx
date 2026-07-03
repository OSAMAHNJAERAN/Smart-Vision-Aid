import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useEffect } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FeatureCard } from '../components/FeatureCard';
import { Screen } from '../components/Screen';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { useVoiceCommand } from '../hooks/useVoiceCommand';
import { speakText } from '../services/speechService';
import { hasVoiceSupport, parseIntent } from '../services/voiceService';

// Greet out loud only once per app session, not on every visit to Home
let greetedThisSession = false;

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const { session } = useApp();
  const name = session?.name || 'Alex';

  const voice = useVoiceCommand(async (transcript) => {
    const intent = parseIntent(transcript);
    switch (intent.kind) {
      case 'navigate':
        speakText('Okay, navigation.');
        navigation.navigate(
          'NavigationGuidance',
          intent.destination ? { voiceQuery: intent.destination } : undefined,
        );
        break;
      case 'hazard':
        speakText('Okay, hazard detection.');
        navigation.navigate('HazardDetection');
        break;
      case 'scene':
        speakText('Okay, scene description.');
        navigation.navigate('SceneDescription');
        break;
      case 'object':
        speakText('Okay, recognize object.');
        navigation.navigate('RecognizeObject');
        break;
      case 'history':
        speakText('Okay, history.');
        navigation.navigate('HistoryTab');
        break;
      case 'stop':
        speakText('Okay, I will stay quiet. Tap the voice chip at the top whenever you need me.');
        break;
      case 'home':
        speakText('You are already on the home screen.');
        break;
      default:
        speakText(
          'Sorry, I did not understand. You can say: navigation, detect hazards, describe scene, or recognize object.',
        );
    }
  });

  useEffect(() => {
    if (greetedThisSession) return;
    greetedThisSession = true;
    if (hasVoiceSupport()) {
      voice.listen(
        `Hello ${name}. What do you need? You can say: navigation, detect hazards, ` +
          'describe scene, or recognize object. Or say a destination, like: take me to the coffee shop.',
      );
    } else {
      speakText(`Hello ${name}. Welcome to Smart Vision Aid.`);
    }
  }, []);

  const voiceChip =
    voice.state === 'listening'
      ? { label: 'Listening…', tone: 'green' as const }
      : voice.state === 'processing'
        ? { label: 'Thinking…', tone: 'blue' as const }
        : { label: 'Voice ready', tone: 'blue' as const };

  const handleVoicePress = () => {
    if (voice.state === 'listening') voice.finishListening();
    else if (voice.state === 'idle') voice.listen('I am listening.');
  };
  const activities = [
    ['location', 'Destination Home', '2:30 PM', colors.primary],
    ['warning', 'Staircase ahead', '2:28 PM', colors.warning],
    ['car', 'Car approaching', '2:26 PM', colors.danger],
  ] as const;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.profile}>
          <View style={styles.avatar}><Text>{name.charAt(0)}</Text></View>
          <View><Text style={styles.greeting}>Good afternoon</Text><Text style={styles.name}>Hey, {name}!</Text></View>
        </View>
        <TouchableOpacity onPress={handleVoicePress} accessibilityLabel="Talk to the assistant"><StatusChip label={voiceChip.label} tone={voiceChip.tone} /></TouchableOpacity>
      </View>

      <ImageBackground source={require('../../assets/hero.png')} imageStyle={styles.todayImage} style={styles.today}>
        <View><Text style={styles.todayLabel}>Today</Text><Text style={styles.date}>14 June, 2026</Text></View>
        <View style={styles.weather}><Ionicons name="partly-sunny" size={29} color={colors.warning} /><Text style={styles.temp}>29°C</Text><Text style={styles.city}>Singapore</Text></View>
      </ImageBackground>

      <View style={styles.sectionHeader}>
        <View><Text style={styles.kicker}>Explore</Text><Text style={styles.sectionTitle}>Quick Actions</Text></View>
        <TouchableOpacity style={styles.voiceFirstButton} onPress={handleVoicePress} accessibilityLabel="Talk to the assistant">
          <Text style={styles.voiceFirst}>Voice first</Text>
          <Ionicons name="mic" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>
      <View style={styles.grid}>
        <FeatureCard title="Start Detection" subtitle="Scan surroundings" icon="scan" colors={[colors.primaryLight, colors.primaryDark]} onPress={() => navigation.navigate('HazardDetection')} />
        <FeatureCard title="Navigation" subtitle="Get directions" icon="navigate" colors={['#2BCF93', '#008B5A']} onPress={() => navigation.navigate('NavigationGuidance')} />
        <FeatureCard title="Describe Scene" subtitle="What's around me?" icon="image" colors={['#9B88FF', '#6545ED']} onPress={() => navigation.navigate('SceneDescription')} />
        <FeatureCard title="Recognize Object" subtitle="Identify objects" icon="scan-circle" colors={['#FFC74A', '#ED8C00']} onPress={() => navigation.navigate('RecognizeObject')} />
      </View>

      <View style={styles.sectionHeader}><View><Text style={styles.kicker}>Latest updates</Text><Text style={styles.sectionTitle}>Recent Activity</Text></View><TouchableOpacity onPress={() => navigation.navigate('HistoryTab')}><Text style={styles.voiceFirst}>View all</Text></TouchableOpacity></View>
      <View style={styles.activityCard}>
        {activities.map(([icon, title, time, tint]) => (
          <TouchableOpacity key={title} style={styles.activity} onPress={() => navigation.navigate('HistoryTab')} accessibilityLabel={`${title} at ${time}`}>
            <View style={[styles.activityIcon, { backgroundColor: `${tint}16` }]}><Ionicons name={icon} size={20} color={tint} /></View>
            <View style={styles.activityCopy}><Text style={styles.activityTitle}>{title}</Text><Text style={styles.activitySub}>Simulation event</Text></View>
            <Text style={styles.time}>{time}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 16 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#F3A054' },
  greeting: { color: colors.textSecondary, fontSize: 10 },
  name: { color: colors.text, fontSize: 21, fontWeight: '700', marginTop: 2 },
  today: { minHeight: 88, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 15, overflow: 'hidden', backgroundColor: colors.surface },
  todayImage: { opacity: 0.06, resizeMode: 'cover' },
  todayLabel: { color: colors.textSecondary, fontSize: 10 },
  date: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 6 },
  weather: { alignItems: 'flex-end' },
  temp: { color: colors.text, fontSize: 17, fontWeight: '700' },
  city: { color: colors.textSecondary, fontSize: 9 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  kicker: { color: colors.textSecondary, fontSize: 9, textTransform: 'uppercase', letterSpacing: 1 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 2 },
  voiceFirst: { color: colors.primary, fontSize: 10, fontWeight: '700', padding: 8 },
  voiceFirstButton: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  activityCard: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  activity: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  activityIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  activityCopy: { flex: 1 },
  activityTitle: { color: colors.text, fontSize: 12, fontWeight: '700' },
  activitySub: { color: colors.textSecondary, fontSize: 9, marginTop: 3 },
  time: { color: colors.textSecondary, fontSize: 9 },
});
