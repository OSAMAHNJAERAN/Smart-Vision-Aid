import * as Speech from 'expo-speech';

export function speakText(text: string) {
  Speech.stop();
  Speech.speak(text, { rate: 0.9, pitch: 1 });
}
