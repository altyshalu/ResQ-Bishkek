# ResQ Bishkek

**[Open the interactive demo ↗](https://altyshalu.github.io/ResQ-Bishkek/)** · English / Русский · No install or sign-in

ResQ is an Android prototype for sending an SOS by SMS to contacts you choose. When location data is available, the message includes a Google Maps link. A separate tracking mode periodically shares location updates.

## Try the browser demo

1. Choose **Edit** to select fictional contacts.
2. Tap **SOS** or **Simulate device button**. Cancel during the three-second countdown or let it finish to preview a message with coordinates.
3. Tap **I’m safe** and then **Back to SOS**.
4. Select **Start tracking** on the map. Open **SMS** to see the latest position, distance and recipients. Use the reset arrow in the header to start over.

The browser runs a simulation in memory. It does not access contacts, Bluetooth or GPS, send messages or call emergency services. The walk uses synthetic waypoints in central Bishkek. The demo samples a point every second and sums segment lengths in projected metres. The Android source uses a different timing and location implementation.

## Android app

> **Android caution** — A tap on SOS can send real messages. A long press simulates the hardware trigger but calls the same SMS code. Tracking can send repeated messages. Use an isolated emulator with synthetic contacts and mock coordinates. Never use emergency numbers or real personal data for a demo.

## Project history

The starting point is an exact snapshot of [altyshalu/ResQ001 at c08c9f1](https://github.com/altyshalu/ResQ001/tree/c08c9f184c1a9f5c451ac63e2da91e807918c609), imported on 17 December 2026. The Android app predates this repository. The [original design notes](https://github.com/altyshalu/ResQ001/blob/c08c9f184c1a9f5c451ac63e2da91e807918c609/README.md) describe additional ideas beyond the implemented features.

## Build locally

Use JDK 17 and Android SDK Platform 34. Open the project root in Android Studio and sync Gradle, or set the Android SDK path and run the Gradle wrapper.

```sh
./gradlew :app:assembleDebug :app:testDebugUnitTest
```

The debug APK goes to `app/build/outputs/apk/debug/app-debug.apk`. The minimum supported Android version is 7.0 (API 24). The bundled example unit test only checks arithmetic. It does not verify SMS, GPS or Bluetooth behavior.

## Code map

| Component | What to inspect |
| --- | --- |
| [ContactsActivity](app/src/main/java/com/example/resq_android/ContactsActivity.kt) | Selecting emergency contacts |
| [MainActivity](app/src/main/java/com/example/resq_android/MainActivity.kt) | SMS permissions, current and last-known location, SOS and tracking |
| [BluetoothService](app/src/main/java/com/example/resq_android/BluetoothService.kt) | Paired devices, serial commands and responses |

The on-screen SOS path uses Android's `SmsManager`. A Bluetooth connection alone does not demonstrate that a modem sent a message or that a recipient received it.

## Checks for the next contribution

On an isolated emulator, start with no selected contacts and tap SOS. The app should prompt you to select a contact. Select a synthetic contact and deny SMS permission. Check that the app requests permission before attempting to send. Record the emulator API level, expected behavior and observed result in the pull request. Redact contact details and coordinates from logs and screenshots.

Create a branch from `main`, commit your own changes and open a pull request. Contributors without write access can submit a pull request from a fork.

## Web development

GitHub Pages serves [docs](docs/) from the main branch. Run `python3 -m http.server 8182 --directory docs --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8182/). No build step is needed.

To run the browser checks with Node.js, keep the server running and execute these commands from the repository root in another terminal.

```sh
npm install --prefix web-tests --no-save --package-lock=false playwright
web-tests/node_modules/.bin/playwright install chromium
node web-tests/smoke.cjs
```

The checks exercise cancellation, timed alerts, contact changes, tracking, SMS previews and reset at three viewport sizes. They test the web simulation only.

The static map uses [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License. The page bundles [Inter](docs/Inter-LICENSE.txt) and [Lucide icons](docs/Lucide-LICENSE.txt).
