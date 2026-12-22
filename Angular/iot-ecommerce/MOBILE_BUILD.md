# Native Android and iOS builds

The responsive Angular PWA is wrapped with Capacitor. Native packages use the same tested chat UI and API, including native address-book contact selection and OS-level foreground/local chat notifications, with the public API host configured at build time. The call hub supplies temporary TURN credentials after admission.

## Prerequisites

- Android: Android Studio and an Android SDK supported by Capacitor 7.
- iOS: macOS, Xcode and CocoaPods/SPM tooling supported by Capacitor 7.
- A publicly trusted HTTPS API endpoint. Localhost HTTP is accepted only for emulator development.
- Firebase/APNs credentials for background push notifications; see `API/PUSH_GATEWAY_SETUP.md`.

## Configure and synchronize

PowerShell:

```powershell
$env:PRISTA_API_BASE_URL = 'https://api.example.com/api'
npm run mobile:sync
node ../../tools/verify-release.mjs --mobile dist/iot-ecommerce
```

Run the release check before signing. It requires the selected HTTPS endpoint and rejects server bundles, source maps and extra runtime credentials. An HTTP loopback build is for local development only.

`PRISTA_API_BASE_URL` is mandatory. Configure the optional TURN relay on the API using the [WebRTC settings](README.md#webrtc-call-relay-configuration). Rotate any static credentials previously distributed in an app bundle. The generated runtime configuration is written only into `dist/`.

Open a platform project after synchronization:

```powershell
npm run mobile:android
npm run mobile:ios
```

Use Node 24 and run `npm ci` in this directory. Keep the project `.npmrc` and `tools/native-plist` adapter with the lockfile. The adapter preserves binary iOS pairing records when using the patched plist parser. Verify it with `node --test tools/native-plist.test.mjs`.

The iOS command must run on macOS. Configure signing identities, application icons, provisioning profiles, push credentials and store metadata in Android Studio/Xcode before creating release packages.

## Deep links

Register `https://<your-web-host>/qr-login` as an Android App Link and iOS Universal Link for production QR approval. The app also handles the same route inside its Capacitor origin.

The generated projects additionally register `pristatech://qr-login` for controlled deployments. Accepted native routes are deliberately restricted to QR approval, chat, My Apps, products and orders.
