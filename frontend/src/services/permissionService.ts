import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';
import { PermissionKind } from '../types';

export async function requestPermission(kind: PermissionKind): Promise<boolean> {
  if (kind === 'camera') {
    return (await Camera.requestCameraPermissionsAsync()).granted;
  }
  if (kind === 'location') {
    return (await Location.requestForegroundPermissionsAsync()).granted;
  }
  return (await requestRecordingPermissionsAsync()).granted;
}

/** Check quietly whether a permission is already granted — no dialogs. */
export async function checkPermission(kind: PermissionKind): Promise<boolean> {
  if (kind === 'camera') {
    return (await Camera.getCameraPermissionsAsync()).granted;
  }
  if (kind === 'location') {
    return (await Location.getForegroundPermissionsAsync()).granted;
  }
  return (await getRecordingPermissionsAsync()).granted;
}
