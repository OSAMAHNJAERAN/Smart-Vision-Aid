import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings } from '../types';
import { Place } from './routingService';

const SETTINGS_KEY = 'smart-vision-aid.settings';
const ONBOARDED_KEY = 'smart-vision-aid.onboarded';
const FAVORITES_KEY = 'smart-vision-aid.favorite-places';

export const defaultSettings: AppSettings = {
  hazardAlert: true,
  objectRecognition: true,
  sceneDescription: true,
  voiceGuidance: true,
  vibration: false,
};

export async function loadSettings(): Promise<AppSettings> {
  const value = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!value) return defaultSettings;
  try {
    return { ...defaultSettings, ...JSON.parse(value) };
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(settings: AppSettings) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadFavorites(): Promise<Place[]> {
  const value = await AsyncStorage.getItem(FAVORITES_KEY);
  if (!value) return [];
  try {
    return JSON.parse(value) as Place[];
  } catch {
    return [];
  }
}

export async function saveFavorites(favorites: Place[]) {
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

export async function getOnboarded() {
  return (await AsyncStorage.getItem(ONBOARDED_KEY)) === 'true';
}

export async function setOnboarded() {
  await AsyncStorage.setItem(ONBOARDED_KEY, 'true');
}
