# Smart Vision Aid Mobile

Smart Vision Aid is a real **Expo React Native mobile application prototype** for Android and iOS. It is not a website and does not use Vite, React DOM, HTML pages, or CSS as its product implementation.

The app follows the supplied mobile UI reference, project briefs, Huawei ICT Competition proposal, logo, hero illustration, and architecture diagrams. All AI, map, earphone, and safety results are clearly identified as mock or simulation data until trained models are integrated and validated.

## Stack

- Expo SDK 56
- React Native + TypeScript
- React Navigation native stack and bottom tabs
- React Native `StyleSheet`
- Expo SecureStore for the mock session
- AsyncStorage for persistent settings and onboarding
- Expo Camera, Location, and Audio permission APIs
- Expo Speech for text-to-speech feedback
- Expo Linear Gradient and Expo Vector Icons

## Run

```powershell
cd "C:\Semester7\Huawai\Smart Vision Aid App\smart-vision-aid-mobile"
npm install
npm run start
```

Use the Expo terminal controls to open Expo Go or a configured emulator.

### Android emulator

1. Install Android Studio and create an Android Virtual Device.
2. Start the emulator.
3. Run:

```powershell
npm run android
```

### iOS simulator

The iOS Simulator requires macOS and Xcode:

```bash
npm run ios
```

On Windows, use Expo Go on a physical iPhone for development testing, or build through EAS.

## Checks

```powershell
npm test
npm run typecheck
npm run doctor
npm run export:android -- --output-dir dist-android
npx expo export --platform ios --output-dir dist-ios
```

## Project Structure

```text
src/
  components/   reusable native controls, tab bar, permissions, voice modal
  constants/    colors, spacing, typography, proposal/team mock data
  context/      protected session, onboarding, settings, toast, voice state
  navigation/   auth stack, protected app stack, bottom tabs
  screens/      all 14 required mobile screens
  services/     auth, storage, permissions, speech, mock AI
  types/        navigation and app types
  utils/        form validation
assets/         supplied logo, illustration, proposal diagrams, sample scenes
tests/          authentication validation tests
```

## Authentication

Email/password and **Continue with Google** are clean mock flows. Sessions are stored with Expo SecureStore. Replace `src/services/authService.ts` with Firebase Auth, Supabase Auth, or Google OAuth when credentials are available.

Copy `.env.example` to `.env` and set platform-specific public client IDs. Never put client secrets or private API keys in the app.

Huawei ID is not used. Huawei appears only as the planned technology ecosystem:

`Powered by Huawei MindSpore | CANN | ModelArts`

## Mock AI Integration

Mock functions are in `src/services/aiMockService.ts`:

- `detectHazards()`
- `recognizeObject()`
- `describeScene()`
- `startNavigation()`
- `processCameraFrame()`

Speech is isolated in `src/services/speechService.ts`.

To integrate trained models later:

1. Keep screen-facing return types stable.
2. Replace mock service bodies with a native module, API adapter, or MindSpore Lite bridge.
3. Run inference off the UI thread.
4. Add model lifecycle, telemetry consent, offline behavior, and safety monitoring.
5. Do not remove simulation disclaimers until formal safety validation is complete.

## Permissions

`src/services/permissionService.ts` uses Expo APIs for:

- Camera
- Foreground location
- Microphone recording

Every flow includes requesting, granted, denied, friendly explanation, and simulation fallback states. Permission copy is also configured in `app.json`.

## Current Limitations

- AI detection, recognition, segmentation, maps, Bluetooth status, and Google login are simulated.
- No trained MindSpore Lite model or CANN native bridge is included yet.
- No production backend, emergency-contact service, or analytics pipeline is connected.
- A device/emulator accessibility pass is still required before any field testing.
- This prototype must not be used as a real-life safety device.

See [TEST_REPORT.md](./TEST_REPORT.md) for verified results.
