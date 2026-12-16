# 🪐 Orbit Share

Share photos, videos, files and text between **Windows, Mac, Android and iPhone**, in any direction, **with no internet**.
All you need is the same Wi-Fi, or a hotspot from a phone or computer.

| Piece | Folder | What it is |
|---|---|---|
| Hub | `server/` | Tiny offline server (Node.js). Built into the desktop app. |
| App UI | `web/` | The animated app every device uses (browser, desktop, mobile). |
| Windows + Mac app | `desktop/` | Electron app: runs the hub, shows a QR code for phones. |
| Android + iPhone apps | `mobile/` | Capacitor apps (same UI plus native file saving and the share sheet). |
| Website | `web/about.html` | Landing page, served at `/about`. |
| Online deploy | `Dockerfile`, `render.yaml` | Host the website so people can share over the internet. |

## Two ways to share
- **Offline (local network):** run Orbit Share on a PC or Mac. Every device on the same Wi-Fi or hotspot sees the others. No internet is needed.
- **Online (website):** host it (see below), then anyone opens the website. Devices on the same network appear automatically, and anyone else connects with a **6-digit code** or QR code. Files go through the server and are deleted as soon as they're delivered, or after 1 hour. Online files are limited to 1 GB each by default (`MAX_FILE_MB`).

## Host the website (online sharing)
- **Render (free):** push this repo to GitHub, then in Render choose **New → Blueprint** and pick the repo. `render.yaml` sets everything up.
- **Any Docker host** (Fly.io, Railway, a VPS):
  `docker build -t orbit-share . && docker run -p 8080:8080 orbit-share`
- Put your site's address in `web/config.js` (`publicUrl`) so the phone apps get an **Online** button.

The online server needs a host that keeps connections open (Render, Fly, Railway, a VPS). Serverless hosts such as Vercel and Netlify won't work.

## How it works
1. Open **Orbit Share** on a PC or Mac. This is the hub.
2. On phones: **scan the QR code** with the camera, which opens it in the browser with nothing to install, or open the Orbit Share app and type the address shown.
3. Every device shows up as a planet. **Tap one → choose photos/files/text → sent.** Drag and drop works on computers.

Files go device → hub → device over the local network only. Each incoming file must be accepted, unless you turn on auto-accept.

## Run it now (developer)
```bash
cd server && npm install && node hub.js      # offline mode: http://localhost:8765
MODE=public node hub.js                       # online mode (what the website runs)
cd desktop && npm install && npm start       # desktop app window
```

## Build installers
Push a tag such as `v1.0.0`, or run the **Build all apps** workflow in GitHub Actions. It produces:
- `Orbit Share Setup.exe` + portable `.exe` (Windows), `.dmg` (Mac), `.AppImage` (Linux)
- `app-debug.apk` (Android, can be installed directly)
- `OrbitShare-unsigned.ipa` (iOS, which compiles but needs signing)

Local builds:
- Windows: `cd desktop && npm run dist:win` on Windows. From Linux without Wine: `npx electron-builder --win portable --x64`, then compile `desktop/installer/installer.nsi` with `makensis` for the installer.
- Mac: `cd desktop && npm run dist:mac` on a Mac (signed .dmg). Builds made on Linux are unsigned zips.
- Android signed APK: `KEYSTORE=… KEYPASS=… mobile/build-apk.sh`. **Keep your keystore safe**: every app update must be signed with the same key.
Android: `cd mobile && npm install && npm run android` (needs Android Studio).
iPhone: on a Mac run `mobile/setup-ios.sh`, then `npx cap open ios` and press ▶ in Xcode with your Apple ID.

## Notes
- **A computer is the hub.** Phone ↔ phone transfers work too (iPhone ⇄ Android), but a PC or Mac running Orbit Share must be on the same network.
- No internet at all? Turn on the computer's **Mobile Hotspot** (Windows) or **Internet Sharing** (Mac), or a phone's hotspot, and join everything to it.
- Windows may ask to allow Orbit Share through the firewall the first time. Click **Allow** (Private networks).
- Publishing to the App Store / Play Store needs your own developer accounts and signing keys.
