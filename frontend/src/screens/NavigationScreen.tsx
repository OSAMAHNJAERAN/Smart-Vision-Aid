import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { LiveMap } from '../components/LiveMap';
import { PermissionState } from '../components/PermissionState';
import { Screen } from '../components/Screen';
import { StatusChip } from '../components/StatusChip';
import { colors } from '../constants/colors';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';
import { GpsFix, watchPosition } from '../services/locationService';
import {
  distanceBetween,
  getWalkingRoute,
  Place,
  searchPlaces,
  WalkingRoute,
} from '../services/routingService';
import { useVoiceCommand } from '../hooks/useVoiceCommand';
import { checkPermission } from '../services/permissionService';
import { speakText } from '../services/speechService';
import { loadFavorites, saveFavorites } from '../services/storageService';
import {
  extractDestination,
  hasVoiceSupport,
  isFeatureWord,
  normalizeDestination,
  parseIntent,
} from '../services/voiceService';

const WALKING_SPEED_MPS = 1.35;
const STEP_ADVANCE_METERS = 18;
const ARRIVAL_METERS = 15;
const PRE_TURN_WARNING_METERS = 60;
const PROGRESS_INTERVAL_METERS = 200;
const MAX_FAVORITES = 4;

// Generic place types worth offering as a nearby fallback when the
// exact spoken name is not in the map ("MMU library" → nearest library)
const GENERIC_PLACES = [
  'library', 'cafe', 'coffee', 'pharmacy', 'clinic', 'hospital',
  'mosque', 'surau', 'restaurant', 'mall', 'bank', 'atm',
  'school', 'park', 'supermarket', 'bakery',
];

// Vibration patterns (milliseconds): pause, buzz, pause, buzz…
const VIBRATE_LEFT = [0, 400];
const VIBRATE_RIGHT = [0, 150, 120, 150];
const VIBRATE_ARRIVAL = [0, 250, 150, 250, 150, 250];

function vibrationFor(instruction: string): number[] {
  const lower = instruction.toLowerCase();
  if (lower.includes('arrived')) return VIBRATE_ARRIVAL;
  if (lower.includes('right')) return VIBRATE_RIGHT;
  if (lower.includes('left')) return VIBRATE_LEFT;
  return [0, 200];
}

/** Distance phrased for speech, e.g. "50 meters" or "1.2 kilometers". */
function spokenDistance(meters: number): string {
  if (meters >= 950) return `${(meters / 1000).toFixed(1)} kilometers`;
  if (meters >= 100) return `${Math.round(meters / 50) * 50} meters`;
  return `${Math.max(10, Math.round(meters / 10) * 10)} meters`;
}

function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function formatEta(remainingMeters: number): string {
  const eta = new Date(Date.now() + (remainingMeters / WALKING_SPEED_MPS) * 1000);
  const hours = eta.getHours() % 12 || 12;
  const minutes = eta.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes} ${eta.getHours() >= 12 ? 'PM' : 'AM'}`;
}

function instructionIcon(instruction: string): keyof typeof Ionicons.glyphMap {
  const lower = instruction.toLowerCase();
  if (lower.includes('arrived')) return 'flag';
  if (lower.includes('right')) return 'return-up-forward';
  if (lower.includes('left')) return 'return-up-back';
  if (lower.includes('roundabout')) return 'sync';
  return 'arrow-up';
}

export function NavigationScreen({ navigation, route: navParams }: any) {
  const { showToast, settings } = useApp();
  const [permissionVisible, setPermissionVisible] = useState(false);
  const [denied, setDenied] = useState(false);
  const [fix, setFix] = useState<GpsFix | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [fetchingRoute, setFetchingRoute] = useState(false);
  const [favorites, setFavorites] = useState<Place[]>([]);

  const [destination, setDestination] = useState<Place | null>(null);
  const [route, setRoute] = useState<WalkingRoute | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  // Destination spoken on the Home screen ("take me to the coffee shop")
  const pendingVoiceQuery = useRef<string | null>(navParams?.params?.voiceQuery ?? null);
  const voiceActive = useRef(false);

  const stopWatch = useRef<(() => void) | null>(null);
  const announcedGps = useRef(false);
  const announcedArrival = useRef(false);
  const warnedStepIndex = useRef(-1);
  const lastProgressBoundary = useRef<number | null>(null);

  useEffect(() => {
    loadFavorites().then(setFavorites);
  }, []);

  // Android remembers the location permission — only show the modal on
  // the very first run. Otherwise go straight into the voice flow.
  useEffect(() => {
    checkPermission('location').then((granted) => {
      if (granted) {
        beginNavigation();
      } else {
        setPermissionVisible(true);
        speakText(
          'Location permission is needed for the live map. Two options are on screen: ' +
            'allow for this session, or continue with simulation only.',
        );
      }
    });
  }, []);

  // Shared start-up: begin GPS tracking and open the voice conversation
  const beginNavigation = () => {
    setDenied(false);
    startTracking();
    if (!pendingVoiceQuery.current && hasVoiceSupport()) {
      voice.listen('Where do you want to go?');
    }
  };

  const vibrate = (pattern: number[]) => {
    if (settings.vibration) Vibration.vibrate(pattern);
  };

  const startTracking = async () => {
    stopWatch.current = await watchPosition((next) => {
      setFix(next);
      if (!announcedGps.current) {
        announcedGps.current = true;
        // Stay quiet if a voice conversation is happening right now
        if (!voiceActive.current && !pendingVoiceQuery.current) {
          speakText('GPS signal locked. Live map is active.');
        }
      }
    });
  };

  useEffect(() => () => stopWatch.current?.(), []);

  // ── Turn-by-turn: advance steps as the user approaches each maneuver ──
  const currentStep = route?.steps[stepIndex] ?? null;
  const distanceToStep =
    fix && currentStep
      ? distanceBetween(fix.latitude, fix.longitude, currentStep.latitude, currentStep.longitude)
      : null;

  const remainingMeters =
    route && distanceToStep != null
      ? distanceToStep +
        route.steps.slice(stepIndex).reduce((sum, s) => sum + s.distanceMeters, 0)
      : null;

  useEffect(() => {
    if (!route || !fix || distanceToStep == null || !currentStep) return;
    const isLastStep = stepIndex >= route.steps.length - 1;

    // While a voice conversation is open, don't talk over it — except
    // for arrival, which always matters most
    const inConversation = voiceActive.current;

    if (!isLastStep && distanceToStep < STEP_ADVANCE_METERS) {
      // Passed the maneuver — announce the next one and buzz its direction
      const next = route.steps[stepIndex + 1];
      setStepIndex(stepIndex + 1);
      if (!inConversation) speakText(next.instruction);
      vibrate(vibrationFor(next.instruction));
    } else if (isLastStep && distanceToStep < ARRIVAL_METERS && !announcedArrival.current) {
      announcedArrival.current = true;
      speakText('You have arrived at your destination.');
      vibrate(VIBRATE_ARRIVAL);
      showToast('Arrived at destination');
    } else if (
      // Early warning while approaching the upcoming turn
      !isLastStep &&
      !inConversation &&
      distanceToStep < PRE_TURN_WARNING_METERS &&
      distanceToStep >= STEP_ADVANCE_METERS &&
      warnedStepIndex.current !== stepIndex
    ) {
      warnedStepIndex.current = stepIndex;
      speakText(`In ${spokenDistance(distanceToStep)}, ${currentStep.instruction}`);
      vibrate(vibrationFor(currentStep.instruction));
    } else if (!inConversation && remainingMeters != null && remainingMeters > 150) {
      // Periodic reassurance: every ~200 m of progress
      const boundary = Math.floor(remainingMeters / PROGRESS_INTERVAL_METERS);
      if (lastProgressBoundary.current == null) {
        lastProgressBoundary.current = boundary;
      } else if (boundary < lastProgressBoundary.current) {
        lastProgressBoundary.current = boundary;
        speakText(`${spokenDistance(remainingMeters)} remaining.`);
      }
    }
  }, [fix, route, stepIndex, distanceToStep, remainingMeters]);

  // ── Actions ───────────────────────────────────────────────────────
  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setResults([]);
    try {
      const places = await searchPlaces(query.trim(), fix ?? undefined);
      setResults(places);
      if (!places.length) {
        showToast('No places found — try another name');
        speakText('No places found. Try another name.');
      } else {
        // Read the choices aloud so no sight is needed to pick one
        const spoken = places
          .slice(0, 3)
          .map((place, i) => {
            const dist = fix
              ? `, ${spokenDistance(
                  distanceBetween(fix.latitude, fix.longitude, place.latitude, place.longitude),
                )} away`
              : '';
            return `Number ${i + 1}: ${place.name.split(',')[0]}${dist}.`;
          })
          .join(' ');
        speakText(
          `Found ${places.length} ${places.length === 1 ? 'place' : 'places'}. ${spoken} ` +
            'The list is below the search box, nearest first.',
        );
      }
    } catch {
      showToast('Search failed — check your connection');
      speakText('Search failed. Please check your connection.');
    } finally {
      setSearching(false);
    }
  };

  /** Fetch a route and make it active — silent; callers do the talking. */
  const fetchAndSetRoute = async (place: Place): Promise<WalkingRoute | null> => {
    if (!fix) {
      showToast('Waiting for a GPS signal first');
      return null;
    }
    setFetchingRoute(true);
    setResults([]);
    try {
      const walkingRoute = await getWalkingRoute(fix, place);
      setDestination(place);
      setRoute(walkingRoute);
      setStepIndex(0);
      announcedArrival.current = false;
      warnedStepIndex.current = -1;
      lastProgressBoundary.current = null;
      return walkingRoute;
    } catch {
      showToast('No walking route found to that place');
      return null;
    } finally {
      setFetchingRoute(false);
    }
  };

  const startRoute = async (place: Place) => {
    const walkingRoute = await fetchAndSetRoute(place);
    if (!walkingRoute) return;
    const minutes = Math.max(1, Math.round(walkingRoute.durationSeconds / 60));
    speakText(
      `Route found. ${formatDistance(walkingRoute.distanceMeters)}, about ${minutes} minutes. ` +
        walkingRoute.steps[0].instruction,
    );
  };

  const endRoute = () => {
    setRoute(null);
    setDestination(null);
    setStepIndex(0);
    announcedArrival.current = false;
    warnedStepIndex.current = -1;
    lastProgressBoundary.current = null;
    showToast('Navigation ended');
  };

  const isFavorite = (place: Place) =>
    favorites.some(
      (f) => f.latitude === place.latitude && f.longitude === place.longitude,
    );

  const saveFavorite = async (place: Place) => {
    if (isFavorite(place)) {
      showToast('Already in saved places');
      return;
    }
    const next = [place, ...favorites].slice(0, MAX_FAVORITES);
    setFavorites(next);
    await saveFavorites(next);
    const shortName = place.name.split(',')[0];
    showToast('Saved to your places');
    speakText(`${shortName} saved to your places.`);
  };

  // ── Voice: "I wanna go to the coffee shop" → route starts itself ──
  // All matches are remembered, and after every answer the mic reopens:
  // the user can say "next one" if the first guess was wrong, name a
  // different place, or stay silent to accept. No dead ends.
  const lastResults = useRef<Place[]>([]);
  const lastResultIndex = useRef(0);
  const followUp = useRef(false);

  const openFollowUp = (prompt: string) => {
    followUp.current = true;
    setTimeout(() => voice.listen(prompt), 400);
  };

  const routeToMatch = async (index: number, announcePrefix = '') => {
    const place = lastResults.current[index];
    if (!place || !fix) return;
    lastResultIndex.current = index;
    const shortName = place.name.split(',')[0];
    const away = distanceBetween(fix.latitude, fix.longitude, place.latitude, place.longitude);
    const walkingRoute = await fetchAndSetRoute(place);
    if (!walkingRoute) {
      openFollowUp(`I could not route to ${shortName}. Say another name, or say stop.`);
      return;
    }
    const minutes = Math.max(1, Math.round(walkingRoute.durationSeconds / 60));
    const farNote = away > 3000 ? ' That is quite far.' : '';
    openFollowUp(
      `${announcePrefix}Found ${shortName}, ${spokenDistance(away)} away.${farNote} ` +
        `Starting navigation: about ${minutes} minutes. ` +
        'If this is the wrong place, say next one, or say a new name.',
    );
  };

  const tryNextResult = async () => {
    const nextIndex = lastResultIndex.current + 1;
    if (nextIndex < lastResults.current.length) {
      await routeToMatch(nextIndex);
    } else {
      openFollowUp('That was the last match I found. Say a different name, or say stop.');
    }
  };

  const voiceSearchAndGo = async (spoken: string) => {
    if (!fix) {
      // GPS not locked yet — remember the wish and act when it arrives
      pendingVoiceQuery.current = spoken;
      speakText(`Okay, ${spoken}. Getting your GPS position first.`);
      return;
    }
    speakText(`Looking for ${spoken}.`);
    try {
      // Clean the spoken phrase into a proper place query, then prefer
      // matches within ~25 km before searching the whole world.
      const query = await normalizeDestination(spoken);
      if (query.replace(/\s/g, '').length < 3) {
        // The cleaner reduced it to noise ("it") — don't search garbage
        askAgain();
        return;
      }
      let places = await searchPlaces(query, fix, { boundedKm: 25 });
      if (!places.length) places = await searchPlaces(query, fix);
      if (!places.length && query.toLowerCase() !== spoken.toLowerCase()) {
        places = await searchPlaces(spoken, fix, { boundedKm: 25 });
      }
      console.log('[voice] found:', places.length, places[0]?.name ?? '(none)');
      if (!places.length) {
        // "MMU library" unknown? Offer the nearest plain "library" instead
        const generic = query
          .toLowerCase()
          .split(/\s+/)
          .reverse()
          .find((w) => GENERIC_PLACES.includes(w));
        if (generic) {
          const alternatives = await searchPlaces(generic, fix, { boundedKm: 10 });
          console.log('[voice] generic fallback:', generic, alternatives.length);
          if (alternatives.length) {
            lastResults.current = alternatives;
            await routeToMatch(0, `I could not find ${spoken} exactly. The nearest ${generic}: `);
            return;
          }
        }
      }
      if (!places.length) {
        if (!voiceRetried.current) {
          voiceRetried.current = true;
          setTimeout(
            () => voice.listen(`Sorry, I could not find ${spoken}. Say the place again, or say stop.`),
            300,
          );
        } else {
          speakText(`Sorry, I could not find ${spoken} nearby. You can also type it, or say stop.`);
        }
        return;
      }
      lastResults.current = places;
      await routeToMatch(0);
    } catch {
      speakText('Sorry, the search failed. Please try again.');
      showToast('Voice search failed — check your connection');
    }
  };

  const voiceRetried = useRef(false);

  const voice = useVoiceCommand(
    async (transcript) => {
      // Reply inside a follow-up window after a route was chosen:
      // "next one" switches to the other match, agreement keeps it,
      // and anything else falls through as a normal command.
      const wasFollowUp = followUp.current;
      followUp.current = false;
      if (wasFollowUp) {
        // Rejection first ("no, the other one") — then natural agreement
        // ("it is the right one", "yes", "perfect")
        if (/\b(next|another|different|other|wrong)\b/i.test(transcript)) {
          await tryNextResult();
          return;
        }
        if (/\b(yes|yeah|yep|ok|okay|good|great|perfect|fine|correct|right|keep it|continue)\b/i.test(transcript)) {
          speakText('Great. Follow my directions.');
          return;
        }
      }

      const intent = parseIntent(transcript);

      // Global commands work here too — the assistant is one brain
      if (intent.kind === 'home' || (intent.kind === 'stop' && !route)) {
        speakText('Okay, going back home.');
        navigation.goBack();
        return;
      }
      if (intent.kind === 'stop') {
        speakText('Okay, navigation ended.');
        endRoute();
        return;
      }
      if (intent.kind === 'hazard') {
        speakText('Okay, hazard detection.');
        navigation.navigate('HazardDetection');
        return;
      }
      if (intent.kind === 'scene') {
        speakText('Okay, scene description.');
        navigation.navigate('SceneDescription');
        return;
      }
      if (intent.kind === 'object') {
        speakText('Okay, recognize object.');
        navigation.navigate('RecognizeObject');
        return;
      }
      if (intent.kind === 'history') {
        speakText('Okay, history.');
        navigation.navigate('MainTabs', { screen: 'HistoryTab' });
        return;
      }
      if (intent.kind === 'navigate' && !intent.destination) {
        // "navigation" — already here; just ask for the place
        setTimeout(() => voice.listen('You are on navigation. Where do you want to go?'), 300);
        return;
      }

      const spoken = intent.kind === 'navigate' && intent.destination
        ? intent.destination
        : extractDestination(transcript);
      // Noise like "so", or feature names ("navigation"), are not places
      if (spoken.length < 3 || isFeatureWord(spoken)) {
        askAgain();
        return;
      }
      voiceRetried.current = false;
      await voiceSearchAndGo(spoken);
    },
    {
      onMiss: () => {
        // Silence during a follow-up window means "the route is fine"
        if (followUp.current) {
          followUp.current = false;
          return;
        }
        askAgain();
      },
    },
  );

  // Heard silence or no destination — a companion asks once more, then
  // points to the alternatives instead of looping forever.
  function askAgain() {
    if (voiceRetried.current) {
      speakText(
        'You can type the destination, or tap the microphone next to the search box to try again.',
      );
      return;
    }
    voiceRetried.current = true;
    setTimeout(() => voice.listen('Sorry, I did not catch that. Where do you want to go?'), 300);
  }

  useEffect(() => {
    voiceActive.current = voice.state !== 'idle';
  }, [voice.state]);

  // Act on a destination that was waiting for the GPS lock
  useEffect(() => {
    if (fix && pendingVoiceQuery.current) {
      const spoken = pendingVoiceQuery.current;
      pendingVoiceQuery.current = null;
      voiceSearchAndGo(spoken);
    }
  }, [fix]);

  const handleMicTap = () => {
    if (voice.state === 'listening') voice.finishListening();
    else if (voice.state === 'idle') voice.listen('Where do you want to go?');
  };

  // ── Status chip ───────────────────────────────────────────────────
  const chip = denied
    ? { label: 'Simulated', tone: 'red' as const }
    : fix
      ? { label: route ? 'Navigating' : 'Live GPS', tone: 'green' as const }
      : { label: 'Locating…', tone: 'blue' as const };

  const speedKmh = fix?.speedMps != null && fix.speedMps >= 0 ? fix.speedMps * 3.6 : null;

  return (
    <Screen>
      <AppHeader title="Navigation" right={<StatusChip label={chip.label} tone={chip.tone} />} />
      {denied && (
        <View style={styles.denied}>
          <Ionicons name="location-outline" size={20} color={colors.warning} />
          <Text style={styles.deniedText}>Location denied. Using the simulated map.</Text>
        </View>
      )}

      {route && currentStep ? (
        // ── Active turn-by-turn card ──────────────────────────────────
        <LinearGradient colors={[colors.primaryLight, colors.primaryDark]} style={styles.direction}>
          <View style={styles.turn}>
            <Ionicons name={instructionIcon(currentStep.instruction)} size={33} color={colors.white} />
          </View>
          <View style={styles.directionCopy}>
            <Text style={styles.directionMeta} numberOfLines={1}>
              To {destination?.name ?? 'destination'}
            </Text>
            <Text style={styles.directionTitle} numberOfLines={2}>{currentStep.instruction}</Text>
            {distanceToStep != null && (
              <Text style={styles.directionMeta}>in {formatDistance(distanceToStep)}</Text>
            )}
          </View>
          <View style={styles.cardActions}>
            <Ionicons
              name="volume-high"
              size={24}
              color={colors.white}
              accessibilityLabel="Repeat instruction"
              onPress={() =>
                speakText(
                  `${currentStep.instruction}, in ${
                    distanceToStep != null ? spokenDistance(distanceToStep) : 'a moment'
                  }. ${remainingMeters != null ? spokenDistance(remainingMeters) + ' remaining.' : ''}`,
                )
              }
            />
            <Ionicons
              name={destination && isFavorite(destination) ? 'star' : 'star-outline'}
              size={23}
              color={colors.white}
              accessibilityLabel="Save this destination"
              onPress={() => destination && saveFavorite(destination)}
            />
          </View>
        </LinearGradient>
      ) : (
        // ── Destination search ────────────────────────────────────────
        <View>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Where do you want to go?"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              returnKeyType="search"
              accessibilityLabel="Destination search"
            />
            <TouchableOpacity
              style={[styles.micSmall, voice.state === 'listening' && styles.micSmallListening]}
              onPress={handleMicTap}
              disabled={voice.state === 'processing'}
              accessibilityLabel={
                voice.state === 'listening'
                  ? 'Listening. Tap when you finish speaking.'
                  : 'Speak your destination'
              }
            >
              {voice.state === 'processing' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons
                  name={voice.state === 'listening' ? 'mic' : 'mic-outline'}
                  size={19}
                  color={voice.state === 'listening' ? colors.white : colors.primary}
                />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.searchButton}
              onPress={runSearch}
              disabled={searching}
              accessibilityLabel="Search for destination"
            >
              {searching ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="arrow-forward" size={18} color={colors.white} />
              )}
            </TouchableOpacity>
          </View>
          {fetchingRoute && (
            <View style={styles.routing}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.routingText}>Finding a walking route…</Text>
            </View>
          )}
          {results.map((place, index) => (
            <TouchableOpacity
              key={`${place.latitude},${place.longitude}`}
              style={styles.result}
              onPress={() => startRoute(place)}
              accessibilityLabel={`Result number ${index + 1}. Navigate to ${place.name}`}
            >
              <View style={styles.resultIndex}>
                <Text style={styles.resultIndexText}>{index + 1}</Text>
              </View>
              <View style={styles.resultCopy}>
                <Text style={styles.resultName} numberOfLines={2}>{place.name}</Text>
                {fix && (
                  <Text style={styles.resultDistance}>
                    {formatDistance(
                      distanceBetween(fix.latitude, fix.longitude, place.latitude, place.longitude),
                    )}{' '}
                    away
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.muted} />
            </TouchableOpacity>
          ))}
          {results.length === 0 && favorites.length > 0 && (
            <View>
              <Text style={styles.sectionTitle}>Saved places</Text>
              {favorites.map((place) => (
                <TouchableOpacity
                  key={`fav-${place.latitude},${place.longitude}`}
                  style={styles.favorite}
                  onPress={() => startRoute(place)}
                  accessibilityLabel={`Navigate to saved place ${place.name.split(',')[0]}`}
                >
                  <Ionicons name="star" size={20} color={colors.warning} />
                  <Text style={styles.favoriteName} numberOfLines={1}>
                    {place.name.split(',')[0]}
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={colors.muted} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.mapWrap} accessibilityLabel={fix ? 'Live map centered on your position' : 'Map is waiting for a GPS signal'}>
        {denied ? (
          <View style={styles.placeholder}>
            <Ionicons name="map-outline" size={40} color={colors.muted} />
            <Text style={styles.placeholderText}>Simulated map — allow location access for the live map.</Text>
          </View>
        ) : (
          <>
            <LiveMap
              fix={fix}
              route={route?.coordinates ?? null}
              destination={destination}
            />
            {!fix && (
              <View style={styles.locating}>
                <Ionicons name="locate" size={15} color={colors.primary} />
                <Text style={styles.locatingText}>Waiting for GPS signal…</Text>
              </View>
            )}
          </>
        )}
      </View>

      <View style={styles.summary}>
        {(route && remainingMeters != null
          ? [
              [formatDistance(remainingMeters), 'Remaining'],
              [formatEta(remainingMeters), 'ETA'],
              [speedKmh != null ? `${speedKmh.toFixed(1)} km/h` : '—', 'Speed'],
            ]
          : [
              [fix ? `${fix.latitude.toFixed(4)}, ${fix.longitude.toFixed(4)}` : '—', 'Position'],
              [fix?.accuracy != null ? `±${Math.round(fix.accuracy)} m` : '—', 'Accuracy'],
              [speedKmh != null ? `${speedKmh.toFixed(1)} km/h` : '—', 'Speed'],
            ]
        ).map(([value, label]) => (
          <View key={label} style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{value}</Text>
            <Text style={styles.summaryLabel}>{label}</Text>
          </View>
        ))}
      </View>

      {route ? (
        <AppButton label="End Navigation" variant="danger" onPress={endRoute} />
      ) : (
        <AppButton
          label="Back to Home"
          variant="secondary"
          onPress={() => {
            stopWatch.current?.();
            navigation.goBack();
          }}
        />
      )}

      <PermissionState
        kind="location"
        visible={permissionVisible}
        onClose={() => { setPermissionVisible(false); setDenied(true); }}
        onContinue={(granted) => {
          setPermissionVisible(false);
          setDenied(!granted);
          showToast(granted ? 'Location permission granted' : 'Location denied — simulated map active');
          if (granted) beginNavigation();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  denied: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: radius.md, backgroundColor: colors.warningLight, marginBottom: 10 },
  deniedText: { flex: 1, color: '#75571E', fontSize: 12, fontWeight: '600' },
  direction: { minHeight: 108, flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: radius.lg, padding: 15 },
  turn: { width: 56, height: 56, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  directionCopy: { flex: 1 },
  directionMeta: { color: 'rgba(255,255,255,0.82)', fontSize: 10, fontWeight: '700' },
  directionTitle: { color: colors.white, fontSize: 18, fontWeight: '700', marginVertical: 2 },
  micSmall: { width: 38, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  micSmallListening: { backgroundColor: colors.danger, borderColor: colors.danger },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingLeft: 12, paddingRight: 6, height: 50 },
  searchInput: { flex: 1, color: colors.text, fontSize: 14 },
  searchButton: { width: 38, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  routing: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  routingText: { color: colors.textSecondary, fontSize: 12 },
  result: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 12, marginTop: 8 },
  resultIndex: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  resultIndexText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  resultCopy: { flex: 1 },
  resultName: { color: colors.text, fontSize: 13, fontWeight: '600' },
  resultDistance: { color: colors.textSecondary, fontSize: 11, marginTop: 2 },
  sectionTitle: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 14, marginBottom: 2 },
  favorite: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, marginTop: 8 },
  favoriteName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  cardActions: { alignItems: 'center', gap: 14 },
  mapWrap: { height: 300, overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginTop: 12 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  placeholderText: { color: colors.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  locating: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.92)' },
  locatingText: { color: colors.text, fontSize: 11, fontWeight: '600' },
  summary: { minHeight: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 12, marginTop: -18, marginBottom: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 8 },
  summaryItem: { flex: 1 },
  summaryValue: { color: colors.text, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  summaryLabel: { color: colors.textSecondary, fontSize: 9, textAlign: 'center', marginTop: 3 },
});
