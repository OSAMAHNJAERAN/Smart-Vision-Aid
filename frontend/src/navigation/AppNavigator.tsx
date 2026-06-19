import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabBar } from '../components/BottomTabBar';
import { EarphoneControlScreen } from '../screens/EarphoneControlScreen';
import { HazardDetectionScreen } from '../screens/HazardDetectionScreen';
import { HelpAboutScreen } from '../screens/HelpAboutScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NavigationScreen } from '../screens/NavigationScreen';
import { ObjectDetailScreen } from '../screens/ObjectDetailScreen';
import { RecognizeObjectScreen } from '../screens/RecognizeObjectScreen';
import { SceneDescriptionScreen } from '../screens/SceneDescriptionScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AppStackParamList, MainTabParamList } from '../types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<AppStackParamList>();

function VoicePlaceholder() {
  return null;
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, animation: 'shift' }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} />
      <Tab.Screen name="HistoryTab" component={HistoryScreen} />
      <Tab.Screen name="VoiceTab" component={VoicePlaceholder} listeners={{ tabPress: (event) => event.preventDefault() }} />
      <Tab.Screen name="EarphonesTab" component={EarphoneControlScreen} />
      <Tab.Screen name="ProfileTab" component={HelpAboutScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="HazardDetection" component={HazardDetectionScreen} />
      <Stack.Screen name="NavigationGuidance" component={NavigationScreen} />
      <Stack.Screen name="SceneDescription" component={SceneDescriptionScreen} />
      <Stack.Screen name="RecognizeObject" component={RecognizeObjectScreen} />
      <Stack.Screen name="ObjectDetail" component={ObjectDetailScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}
