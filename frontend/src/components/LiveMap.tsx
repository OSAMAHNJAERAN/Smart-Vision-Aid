import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../constants/colors';
import { GpsFix } from '../services/locationService';

/**
 * Live map rendered with Leaflet + OpenStreetMap inside a WebView.
 * Free and key-less, so it works in Expo Go. GPS fixes and routes
 * come from the native side and are pushed into the page.
 */

const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html, body, #map { margin: 0; height: 100%; width: 100%; background: #EAE6DC; }</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  map.setView([0, 0], 2);

  var marker = null;
  var circle = null;
  var routeLine = null;
  var destMarker = null;
  var followUser = true;

  window.updatePosition = function (lat, lng, acc) {
    if (!marker) {
      circle = L.circle([lat, lng], {
        radius: acc || 15, color: '${colors.primary}', weight: 1,
        fillColor: '${colors.primary}', fillOpacity: 0.12
      }).addTo(map);
      marker = L.circleMarker([lat, lng], {
        radius: 8, color: '#fff', weight: 2,
        fillColor: '${colors.primary}', fillOpacity: 1
      }).addTo(map);
      map.setView([lat, lng], 17);
    } else {
      marker.setLatLng([lat, lng]);
      circle.setLatLng([lat, lng]);
      circle.setRadius(acc || 15);
      if (followUser) map.panTo([lat, lng]);
    }
  };

  window.setRoute = function (coords, destLat, destLng) {
    window.clearRoute();
    routeLine = L.polyline(coords, {
      color: '${colors.primary}', weight: 5, opacity: 0.85
    }).addTo(map);
    destMarker = L.circleMarker([destLat, destLng], {
      radius: 9, color: '#fff', weight: 2,
      fillColor: '${colors.danger}', fillOpacity: 1
    }).addTo(map);
    followUser = false;
    map.fitBounds(routeLine.getBounds(), { padding: [36, 36] });
  };

  window.clearRoute = function () {
    if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
    if (destMarker) { map.removeLayer(destMarker); destMarker = null; }
    followUser = true;
  };

  true;
</script>
</body>
</html>`;

type Props = {
  fix: GpsFix | null;
  /** Route path as [latitude, longitude] pairs; null clears the route. */
  route: [number, number][] | null;
  destination: { latitude: number; longitude: number } | null;
};

export function LiveMap({ fix, route, destination }: Props) {
  const webRef = useRef<WebView>(null);
  const latestFix = useRef<GpsFix | null>(null);
  const latestRoute = useRef<Props['route']>(null);
  const latestDest = useRef<Props['destination']>(null);

  const pushFix = (f: GpsFix) => {
    webRef.current?.injectJavaScript(
      `if (window.updatePosition) window.updatePosition(${f.latitude}, ${f.longitude}, ${f.accuracy ?? 'null'}); true;`,
    );
  };

  const pushRoute = (r: Props['route'], d: Props['destination']) => {
    if (r && d) {
      webRef.current?.injectJavaScript(
        `if (window.setRoute) window.setRoute(${JSON.stringify(r)}, ${d.latitude}, ${d.longitude}); true;`,
      );
    } else {
      webRef.current?.injectJavaScript(
        'if (window.clearRoute) window.clearRoute(); true;',
      );
    }
  };

  useEffect(() => {
    latestFix.current = fix;
    if (fix) pushFix(fix);
  }, [fix]);

  useEffect(() => {
    latestRoute.current = route;
    latestDest.current = destination;
    pushRoute(route, destination);
  }, [route, destination]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        source={{ html: MAP_HTML }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => {
          // The page may finish loading after data already arrived
          if (latestFix.current) pushFix(latestFix.current);
          if (latestRoute.current) pushRoute(latestRoute.current, latestDest.current);
        }}
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
