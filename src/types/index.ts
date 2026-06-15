export type Session = {
  name: string;
  email: string;
  provider: 'email' | 'google-mock';
};

export type AppSettings = {
  hazardAlert: boolean;
  objectRecognition: boolean;
  sceneDescription: boolean;
  voiceGuidance: boolean;
  vibration: boolean;
};

export type PermissionKind = 'camera' | 'location' | 'microphone';
export type PermissionState = 'idle' | 'requesting' | 'granted' | 'denied';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
  Onboarding: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  HistoryTab: undefined;
  VoiceTab: undefined;
  EarphonesTab: undefined;
  ProfileTab: undefined;
};

export type AppStackParamList = {
  MainTabs: undefined;
  HazardDetection: undefined;
  NavigationGuidance: undefined;
  SceneDescription: undefined;
  RecognizeObject: undefined;
  ObjectDetail: undefined;
  Settings: undefined;
};
