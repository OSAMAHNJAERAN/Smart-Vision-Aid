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

import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';

const GROQ_KEY: string = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const WHISPER_MODEL = 'whisper-large-v3-turbo';

export function hasVoiceSupport(): boolean {
  return GROQ_KEY.length > 0;
}

/** Send a recorded audio file to Whisper and get the spoken text back. */
export async function transcribeAudio(uri: string): Promise<string> {
  // Expo's File implements the Blob interface, which expo/fetch can
  // upload as multipart — the old {uri, name, type} trick is not
  // supported by this SDK's networking layer.
  const form = new FormData();
  form.append('file', new File(uri) as any, 'speech.m4a');
  form.append('model', WHISPER_MODEL);
  form.append('response_format', 'json');
  // English only — fixing the language improves transcription accuracy
  form.append('language', 'en');

  const res = await expoFetch(TRANSCRIBE_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${GROQ_KEY}` },
    body: form as any,
  });
  if (!res.ok) {
    const text = await res.text();
    console.error('[voice] transcription HTTP error:', res.status, text.slice(0, 300));
    throw new Error(`Transcription failed (${res.status}): ${text}`);
  }
  const data = await res.json();
  console.log('[voice] transcript:', data.text);
  return (data.text ?? '').trim();
}

// Phrases that come before the destination.
const COMMAND_PREFIXES = [
  'i want to go to', 'i wanna go to', 'i would like to go to',
  'take me to', 'bring me to', 'navigate to', 'walk to', 'go to',
  'find me', 'find', 'where is',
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

  // "to the coffee shop" → "coffee shop" (search engines match better without filler)
  if (text.startsWith('to ')) text = text.slice(3);
  if (text.startsWith('the ')) text = text.slice(4);
  return text.trim();
}

/**
 * Turn a spoken destination into a clean place-search query using
 * Groq's fast LLM: "MMU Malacca branch" → "Multimedia University Melaka".
 * Falls back to the raw phrase if the call fails.
 */
export async function normalizeDestination(spoken: string): Promise<string> {
  try {
    const res = await expoFetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        max_tokens: 30,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content:
              'Convert the spoken destination into a short place-name search query ' +
              'for OpenStreetMap. Expand obvious abbreviations (for example, MMU = ' +
              'Multimedia University). Fix likely speech-to-text mishearings of ' +
              'well-known brand or place names (for example, "Zeus Coffee" is ' +
              'probably "ZUS Coffee" in Malaysia). Drop filler words like "branch" ' +
              'or "please". Reply with only the query text, nothing else. If the ' +
              'input is not a place, reply with the input unchanged.',
          },
          { role: 'user', content: spoken },
        ],
      }),
    });
    if (!res.ok) return spoken;
    const data = await res.json();
    let cleaned: string = (data.choices?.[0]?.message?.content ?? '').trim().replace(/["'.]/g, '');
    // Guard against the model chatting instead of answering
    if (!cleaned || cleaned.length > 50 || /\b(sorry|i need|i cannot|i can't|please provide)\b/i.test(cleaned)) {
      return spoken;
    }
    console.log('[voice] query cleaned:', spoken, '→', cleaned);
    return cleaned;
  } catch {
    return spoken;
  }
}

// ── App-wide voice intents ────────────────────────────────────────────

export type VoiceIntent =
  | { kind: 'navigate'; destination?: string }
  | { kind: 'hazard' }
  | { kind: 'scene' }
  | { kind: 'object' }
  | { kind: 'history' }
  | { kind: 'home' }
  | { kind: 'stop' }
  | { kind: 'unknown'; text: string };

/**
 * Understand what the user asked for:
 * "take me to the pharmacy" → navigate to "pharmacy"
 * "detect hazards" → hazard detection, "describe the scene" → scene…
 */
// Saying "take me to navigation" means the feature, not a place.
const FEATURE_WORDS = new Set([
  'navigation', 'navigate', 'map',
  'hazard', 'hazards', 'hazard detection', 'detection',
  'scene', 'describe scene', 'scene description',
  'object', 'objects', 'recognize object',
  'history',
]);

export function isFeatureWord(text: string): boolean {
  return FEATURE_WORDS.has(text.toLowerCase().trim());
}

/** Does the phrase start a destination request ("take me to…")? */
export function hasCommandPrefix(text: string): boolean {
  const lower = text.toLowerCase();
  return COMMAND_PREFIXES.some((p) => lower.includes(p));
}

/** "stop", "cancel", "go back", "go out of…" — the user wants out. */
export function isStopCommand(text: string): boolean {
  return /\b(stop|cancel|exit|quit|leave|go back|go out|get out|never mind|end navigation|nothing)\b/i.test(text);
}

/** Match feature keywords anywhere in a phrase ("the describing" → scene). */
function featureFrom(text: string): VoiceIntent | null {
  const contains = (words: string[]) => words.some((w) => text.includes(w));
  if (contains(['home screen', 'main menu', 'home page', 'main screen'])) return { kind: 'home' };
  // 'deduction' = a common speech-to-text mishearing of 'detection'
  if (contains(['hazard', 'detect', 'detection', 'deduction', 'scan'])) return { kind: 'hazard' };
  if (contains(['describe', 'describing', 'description', 'scene', 'around me'])) return { kind: 'scene' };
  if (contains(['recognize', 'recognise', 'object', 'identify'])) return { kind: 'object' };
  if (contains(['history'])) return { kind: 'history' };
  if (contains(['navigation', 'navigate', 'directions', 'route'])) return { kind: 'navigate' };
  return null;
}

export function parseIntent(transcript: string): VoiceIntent {
  const text = transcript.toLowerCase().replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim();

  // A destination phrase wins: "go to the coffee shop" — unless the
  // "destination" is actually a feature ("take me to the describing")
  if (COMMAND_PREFIXES.some((p) => text.includes(p))) {
    const destination = extractDestination(text);
    const feature = featureFrom(destination);
    if (feature) return feature;
    if (destination.length > 1) return { kind: 'navigate', destination };
  } else if (isStopCommand(text)) {
    return { kind: 'stop' };
  }

  return featureFrom(text) ?? { kind: 'unknown', text };
}
