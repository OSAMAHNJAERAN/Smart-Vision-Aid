/**
 * Smart Vision Aid — AI Service (Real API + Mock Fallback)
 * ==========================================================
 * Each function tries the real backend first. If the backend
 * is unreachable or returns an error, it falls back to the
 * original hardcoded mock data so the app always works in
 * demo / offline mode.
 */

import {
  analyzeImage,
  analyzeImageUrl,
  isBackendAvailable,
  type AnalysisResult,
} from './apiClient';

// ── Helpers ───────────────────────────────────────────────────────────

const wait = (ms = 550) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Attempt to analyze an image via the backend.
 * Returns the full result on success, or null on failure.
 */
async function tryBackendAnalysis(imageUri?: string, imageUrl?: string): Promise<AnalysisResult | null> {
  try {
    if (imageUri) return await analyzeImage(imageUri);
    if (imageUrl) return await analyzeImageUrl(imageUrl);
    return null;
  } catch {
    return null;
  }
}

// ── Public Functions (same signatures as before) ──────────────────────

/**
 * Detect hazards in the current camera frame.
 * Pass `imageUri` (from camera) to send to the real backend.
 */
export async function detectHazards(imageUri?: string) {
  if (imageUri) {
    const result = await tryBackendAnalysis(imageUri);
    if (result && result.scene.objects.length > 0) {
      const topDanger = result.scene.objects.reduce((a, b) =>
        b.danger_score > a.danger_score ? b : a,
      );
      return {
        label: topDanger.name,
        distance: `${topDanger.distance_meters.toFixed(1)} meters ${topDanger.horizontal_position}`,
        confidence: topDanger.confidence,
        dangerLevel: topDanger.danger_label,
        guidance: result.guidance,
        allObjects: result.scene.objects,
        simulation: false,
      };
    }
  }

  // Mock fallback
  await wait();
  return {
    label: 'Car Approaching',
    distance: '5 meters ahead',
    confidence: 0.92,
    dangerLevel: 'high',
    guidance: 'A car is approaching from ahead. Move to the right side for safety.',
    allObjects: [],
    simulation: true,
  };
}

/**
 * Recognize an object in view.
 * Pass `imageUri` (from camera/gallery) to send to the real backend.
 */
export async function recognizeObject(imageUri?: string) {
  if (imageUri) {
    const result = await tryBackendAnalysis(imageUri);
    if (result && result.scene.objects.length > 0) {
      const top = result.scene.objects.reduce((a, b) =>
        b.confidence > a.confidence ? b : a,
      );
      return {
        name: top.name,
        confidence: top.confidence,
        status: top.danger_label === 'high' ? 'Danger' : 'Safe',
        description: result.guidance,
        actions: result.scene.objects.map(
          (o) => `${o.name} at ${o.distance_meters.toFixed(1)}m (${o.horizontal_position})`,
        ),
        simulation: false,
      };
    }
  }

  // Mock fallback
  await wait();
  return {
    name: 'Coffee Mug',
    confidence: 0.98,
    status: 'High',
    description:
      'A white ceramic coffee mug with a handle on the right side. It is placed on a wooden table.',
    actions: ['Safe to use', 'Contains hot liquid', 'Handle on the right'],
    simulation: true,
  };
}

/**
 * Describe the current scene.
 * Pass `imageUri` to send to the real backend.
 */
export async function describeScene(imageUri?: string) {
  if (imageUri) {
    const result = await tryBackendAnalysis(imageUri);
    if (result) {
      return {
        description: result.guidance,
        scene: result.scene,
        processingTime: result.processing_time_seconds,
        simulation: false,
      };
    }
  }

  // Mock fallback
  await wait();
  return {
    description:
      'You are in a living room. There is a sofa in front of you, a coffee table, a plant on the left, and a painting on the wall.',
    scene: null,
    processingTime: 0,
    simulation: true,
  };
}

/**
 * Start navigation guidance.
 * Navigation is still mock for now — the backend doesn't have a map/routing system.
 */
export async function startNavigation() {
  await wait();
  return {
    instruction: 'Turn right in 50 meters',
    nextInstruction: 'Then go straight for 120 meters',
    duration: '12 min',
    distance: '1.1 km',
    eta: '2:45 PM',
    simulation: true,
  };
}

/**
 * Process a camera frame — delegates to detectHazards.
 */
export async function processCameraFrame(imageUri?: string) {
  return detectHazards(imageUri);
}

/**
 * Check if the backend server is running and reachable.
 */
export { isBackendAvailable };
