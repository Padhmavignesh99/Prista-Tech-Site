# Native Android and iOS builds

The responsive Angular PWA is wrapped with Capacitor. Native packages use the same tested chat UI and API, including native address-book contact selection and OS-level foreground/local chat notifications, while the API host and optional TURN relay are injected into the compiled bundle without committing credentials.

## Prerequisites

- Android: Android Studio and an Android SDK supported by Capacitor 7.
- iOS: macOS, Xcode and CocoaPods/SPM tooling supported by Capacitor 7.
- A publicly trusted HTTPS API endpoint. Localhost HTTP is accepted only for emulator development.
- Firebase/APNs credentials for background push notifications; see `API/PUSH_GATEWAY_SETUP.md`.

## Configure and synchronize

PowerShell:

```powershell
$env:PRISTA_API_BASE_URL = 'https://api.example.com/api'
$env:PRISTA_TURN_URL = 'turns:turn.example.com:5349?transport=tcp'
$env:PRISTA_TURN_USERNAME = 'deployment-user'
$env:PRISTA_TURN_CREDENTIAL = 'deployment-secret'
npm run mobile:sync
```

`PRISTA_API_BASE_URL` is mandatory. TURN variables are optional but strongly recommended for production calls. The generated runtime configuration is written only into `dist/`.

Open a platform project after synchronization:

```powershell
npm run mobile:android
npm run mobile:ios
```

The iOS command must run on macOS. Configure signing identities, application icons, provisioning profiles, push credentials and store metadata in Android Studio/Xcode before creating release packages.

## Deep links

Register `https://<your-web-host>/qr-login` as an Android App Link and iOS Universal Link for production QR approval. The app also handles the same route inside its Capacitor origin.

The generated projects additionally register `pristatech://qr-login` for controlled deployments. Accepted native routes are deliberately restricted to QR approval, chat, My Apps, products and orders.
