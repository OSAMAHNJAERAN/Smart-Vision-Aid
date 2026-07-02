/**
 * Smart Vision Aid — Voice Command Service
 * ==========================================
 * Turns a recorded voice clip into a destination request:
 *   1. Audio file → text via Groq's Whisper API (free tier, no card)
 *   2. "I wanna go to the coffee shop" → "coffee shop"
 *
 * Needs EXPO_PUBLIC_GROQ_API_KEY in frontend/.env. Without it the UI
 * explains how to enable voice input instead of failing silently.
 * Note: for a store release, move this call behind the backend so the
 * key is not shipped inside the app.
 */

const GROQ_KEY: string = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const WHISPER_MODEL = 'whisper-large-v3-turbo';

export function hasVoiceSupport(): boolean {
  return GROQ_KEY.length > 0;
}

/** Send a recorded audio file to Whisper and get the spoken text back. */
export async function transcribeAudio(uri: string): Promise<string> {
  const form = new FormData();
  // React Native FormData accepts { uri, name, type } for files
  form.append('file', { uri, name: 'speech.m4a', type: 'audio/m4a' } as any);
  form.append('model', WHISPER_MODEL);
  form.append('response_format', 'json');

  const res = await fetch(TRANSCRIBE_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${GROQ_KEY}` },
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Transcription failed (${res.status}): ${text}`);
  }
  const data = await res.json();
  return (data.text ?? '').trim();
}

// Phrases that come before the destination, English and Malay.
const COMMAND_PREFIXES = [
  'i want to go to', 'i wanna go to', 'i would like to go to',
  'take me to', 'bring me to', 'navigate to', 'walk to', 'go to',
  'find me', 'find', 'where is',
  'saya nak pergi ke', 'saya mahu pergi ke', 'bawa saya ke', 'pergi ke', 'cari',
];

/**
 * Extract the destination from a spoken sentence.
 * "I wanna go to the coffee shop, please." → "coffee shop"
 */
export function extractDestination(transcript: string): string {
  let text = transcript.toLowerCase().replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim();
  text = text.replace(/\bplease\b/g, '').trim();

  for (const prefix of COMMAND_PREFIXES) {
    const index = text.indexOf(prefix);
    if (index !== -1) {
      text = text.slice(index + prefix.length).trim();
      break;
    }
  }

  // "the coffee shop" → "coffee shop" (search engines match better without it)
  if (text.startsWith('the ')) text = text.slice(4);
  return text.trim();
}
