import * as Speech from 'expo-speech';

export function speakText(text: string) {
  Speech.stop();
  Speech.speak(text, { rate: 0.9, pitch: 1 });
}

/** Speak, then run a callback once the sentence has finished playing. */
export function speakTextThen(text: string, onDone: () => void) {
  Speech.stop();
  Speech.speak(text, { rate: 0.9, pitch: 1, onDone });
}
