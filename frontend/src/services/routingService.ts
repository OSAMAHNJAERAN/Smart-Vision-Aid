/**
 * Smart Vision Aid — Routing Service
 * ====================================
 * Free, key-less destination search and walking directions:
 *  - Search: Nominatim (OpenStreetMap geocoder)
 *  - Routes: FOSSGIS OSRM walking profile (the router behind osm.org)
 *
 * Both are public services with fair-use policies, suitable for a
 * prototype. A production release should self-host or use a paid tier.
 */

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
};

export type RouteStep = {
  /** Human instruction, e.g. "Turn right onto Persiaran Apec" */
  instruction: string;
  /** Where this maneuver happens */
  latitude: number;
  longitude: number;
  /** Distance to walk after this maneuver until the next one (metres) */
  distanceMeters: number;
};

export type WalkingRoute = {
  /** Full path as [latitude, longitude] pairs for drawing on the map */
  coordinates: [number, number][];
  steps: RouteStep[];
  distanceMeters: number;
  durationSeconds: number;
};

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OSRM_FOOT_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving';
const USER_AGENT = 'SmartVisionAid/1.0 (student prototype)';

/** Distance between two coordinates in metres (haversine formula). */
export function distanceBetween(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Search for places by name. If a current position is given, results
 * are sorted nearest-first so "pharmacy" finds the one nearby.
 * With `boundedKm` set, only places inside that radius are returned —
 * ideal for spoken queries like "MMU", which should mean the local one.
 */
export async function searchPlaces(
  query: string,
  near?: { latitude: number; longitude: number },
  options?: { boundedKm?: number },
): Promise<Place[]> {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: '5',
  });
  if (near && options?.boundedKm) {
    const deg = options.boundedKm / 111; // ~111 km per degree
    params.set(
      'viewbox',
      `${near.longitude - deg},${near.latitude + deg},${near.longitude + deg},${near.latitude - deg}`,
    );
    params.set('bounded', '1');
  }
  const res = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const data: any[] = await res.json();

  const places: Place[] = data.map((item) => ({
    name: item.display_name?.split(',').slice(0, 3).join(',') ?? item.name,
    latitude: parseFloat(item.lat),
    longitude: parseFloat(item.lon),
  }));

  if (near) {
    places.sort(
      (a, b) =>
        distanceBetween(near.latitude, near.longitude, a.latitude, a.longitude) -
        distanceBetween(near.latitude, near.longitude, b.latitude, b.longitude),
    );
  }
  return places;
}

/** Build a spoken-style instruction from an OSRM maneuver. */
function buildInstruction(step: any): string {
  const type: string = step.maneuver?.type ?? '';
  const modifier: string = step.maneuver?.modifier ?? '';
  const road: string = step.name ? ` onto ${step.name}` : '';

  if (type === 'depart') return `Start walking${road}`;
  if (type === 'arrive') return 'You have arrived at your destination';
  if (type === 'roundabout' || type === 'rotary') return `Take the roundabout${road}`;
  if (type === 'continue' || type === 'new name') return `Continue straight${road}`;

  // turn / end of road / fork — use the modifier ("left", "slight right"…)
  if (modifier) {
    const turn = modifier === 'straight' ? 'Continue straight' : `Turn ${modifier}`;
    return `${turn}${road}`;
  }
  return `Continue${road}`;
}

/** Fetch a walking route between two points. */
export async function getWalkingRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): Promise<WalkingRoute> {
  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url = `${OSRM_FOOT_URL}/${coords}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Routing failed (${res.status})`);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('No walking route found.');
  }

  const route = data.routes[0];
  return {
    // GeoJSON is [lon, lat]; the map wants [lat, lon]
    coordinates: route.geometry.coordinates.map(
      ([lon, lat]: [number, number]) => [lat, lon] as [number, number],
    ),
    steps: (route.legs?.[0]?.steps ?? []).map((step: any) => ({
      instruction: buildInstruction(step),
      latitude: step.maneuver.location[1],
      longitude: step.maneuver.location[0],
      distanceMeters: step.distance ?? 0,
    })),
    distanceMeters: route.distance ?? 0,
    durationSeconds: route.duration ?? 0,
  };
}
