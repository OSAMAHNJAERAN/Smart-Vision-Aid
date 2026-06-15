import { AppNavigator } from './AppNavigator';
import { AuthNavigator } from './AuthNavigator';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { Toast } from '../components/Toast';
import { VoiceAssistantModal } from '../components/VoiceAssistantModal';
import { useApp } from '../context/AppContext';

export function RootNavigator() {
  const { booting, session, onboarded } = useApp();
  if (booting) return <SplashScreen />;

  return (
    <>
      {!session ? <AuthNavigator /> : !onboarded ? <OnboardingScreen /> : <AppNavigator />}
      <VoiceAssistantModal />
      <Toast />
    </>
  );
}
