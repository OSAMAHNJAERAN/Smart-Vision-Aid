import * as Speech from 'expo-speech';

/**
 * Speech output with automatic voice upgrade: Android ships several
 * TTS voices and the default is the most robotic one. On first use we
 * scan the installed voices and prefer Google's neural "network"
 * voices, which sound far smoother. Falls back gracefully.
 */

let selectedVoice: string | undefined;
let scanned = false;

async function pickBestVoice() {
  if (scanned) return;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!voices.length) return; // engine not ready yet — try again next time
    scanned = true;

    const english = voices.filter((v) => v.language?.toLowerCase().startsWith('en'));
    const best =
      // Google neural voices stream higher quality ("network" variants)
      english.find((v) => v.identifier?.includes('network') && v.language === 'en-US') ??
      english.find((v) => v.identifier?.includes('network')) ??
      english.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ??
      english[0];

    selectedVoice = best?.identifier;
    console.log(`[speech] ${voices.length} voices on device, selected:`, selectedVoice);
  } catch {
    // keep default voice
  }
}

// Scan as soon as the app loads so the greeting already sounds good
pickBestVoice();

function speechOptions(extra?: Partial<Speech.SpeechOptions>): Speech.SpeechOptions {
  return { voice: selectedVoice, rate: 1.0, pitch: 1.0, ...extra };
}

export function speakText(text: string) {
  pickBestVoice(); // no-op once a voice is chosen
  Speech.stop();
  Speech.speak(text, speechOptions());
}

/** Speak, then run a callback once the sentence has finished playing. */
export function speakTextThen(text: string, onDone: () => void) {
  pickBestVoice();
  Speech.stop();
  Speech.speak(text, speechOptions({ onDone }));
}
