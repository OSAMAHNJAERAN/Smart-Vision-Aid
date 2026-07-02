import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../constants/colors';
import { GpsFix } from '../services/locationService';

/**
 * Live map rendered with Leaflet + OpenStreetMap inside a WebView.
 * Free and key-less, so it works in Expo Go. GPS fixes come from
 * expo-location on the native side and are pushed into the page.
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
      map.panTo([lat, lng]);
    }
  };
  true;
</script>
</body>
</html>`;

type Props = { fix: GpsFix | null };

export function LiveMap({ fix }: Props) {
  const webRef = useRef<WebView>(null);
  const latestFix = useRef<GpsFix | null>(null);

  const push = (f: GpsFix) => {
    webRef.current?.injectJavaScript(
      `if (window.updatePosition) window.updatePosition(${f.latitude}, ${f.longitude}, ${f.accuracy ?? 'null'}); true;`,
    );
  };

  useEffect(() => {
    latestFix.current = fix;
    if (fix) push(fix);
  }, [fix]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        source={{ html: MAP_HTML }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => {
          // The page may finish loading after the first GPS fix arrived
          if (latestFix.current) push(latestFix.current);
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
