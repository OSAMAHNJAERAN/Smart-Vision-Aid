/**
 * Smart Vision Aid — API Client
 * ================================
 * Centralized client for communicating with the Python FastAPI backend.
 *
 * The backend URL is read from the EXPO_PUBLIC_API_URL environment variable.
 * Set it in frontend/.env to your machine's LAN IP, e.g.:
 *   EXPO_PUBLIC_API_URL=http://192.168.1.100:8000
 */

const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.1:8000';

// ── Types ─────────────────────────────────────────────────────────────

export interface SceneObject {
  name: string;
  distance_meters: number;
  horizontal_position: string;
  vertical_position: string;
  danger_score: number;
  danger_label: string;
  confidence: number;
}

export interface SceneSummary {
  total_objects: number;
  path_clear: boolean;
  overall_danger: string;
}

export interface SceneJSON {
  scene_summary: SceneSummary;
  objects: SceneObject[];
}

export interface AnalysisResult {
  scene: SceneJSON;
  guidance: string;
  processing_time_seconds: number;
}

export interface HealthCheckResult {
  status: string;
  device: string;
}

// ── Helpers ───────────────────────────────────────────────────────────

const TIMEOUT_MS = 15_000;

/**
 * Fetch with a timeout so the app doesn't hang when the backend is down.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(id);
  }
}

// ── Public API ────────────────────────────────────────────────────────

/**
 * Health-check — returns backend status or throws.
 */
export async function healthCheck(): Promise<HealthCheckResult> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return res.json();
}

/**
 * Upload a local image file (from camera or gallery) for analysis.
 * `imageUri` is the local file URI returned by Expo Camera / ImagePicker.
 */
export async function analyzeImage(imageUri: string): Promise<AnalysisResult> {
  const formData = new FormData();

  // React Native's FormData accepts { uri, name, type } objects
  formData.append('file', {
    uri: imageUri,
    name: 'photo.jpg',
    type: 'image/jpeg',
  } as any);

  const res = await fetchWithTimeout(`${API_BASE_URL}/analyze`, {
    method: 'POST',
    body: formData,
    // Do NOT set Content-Type — fetch will set it with the correct boundary
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Analysis failed (${res.status}): ${text}`);
  }
  return res.json();
}

/**
 * Analyze an image from a public URL.
 */
export async function analyzeImageUrl(url: string): Promise<AnalysisResult> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/analyze-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`URL analysis failed (${res.status}): ${text}`);
  }
  return res.json();
}

/**
 * Quick check whether the backend is reachable.
 */
export async function isBackendAvailable(): Promise<boolean> {
  try {
    await healthCheck();
    return true;
  } catch {
    return false;
  }
}
