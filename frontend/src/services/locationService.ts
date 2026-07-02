/**
 * Smart Vision Aid — Location Service
 * =====================================
 * Real GPS access via expo-location. Provides one-shot position
 * reads and continuous position watching for live navigation.
 *
 * Foreground location works in Expo Go; permission is requested
 * through permissionService before these functions are called.
 */

import * as Location from 'expo-location';

export type GpsFix = {
  latitude: number;
  longitude: number;
  /** Estimated accuracy radius in metres, if the device reports it. */
  accuracy: number | null;
  /** Ground speed in metres per second, if the device reports it. */
  speedMps: number | null;
  /** Compass heading in degrees (0 = north), if the device reports it. */
  heading: number | null;
};

function toFix(location: Location.LocationObject): GpsFix {
  const { latitude, longitude, accuracy, speed, heading } = location.coords;
  return { latitude, longitude, accuracy, speedMps: speed, heading };
}

/** One-shot GPS read. Assumes foreground permission is already granted. */
export async function getCurrentPosition(): Promise<GpsFix> {
  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return toFix(location);
}

/**
 * Subscribe to continuous GPS updates (roughly every 2 seconds or
 * 2 metres of movement). Returns an unsubscribe function — call it
 * when the screen unmounts to stop the GPS and save battery.
 */
export async function watchPosition(
  onFix: (fix: GpsFix) => void,
): Promise<() => void> {
  const subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 2000,
      distanceInterval: 2,
    },
    (location) => onFix(toFix(location)),
  );
  return () => subscription.remove();
}
