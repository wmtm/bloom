# Bloom

*Becoming me again.* A gentle, private fitness and wellness companion: a 90-day programme, a guided gym mode, and a garden that only ever grows. React, TypeScript, installable PWA. No server, no account, no tracking.

```bash
npm install
npm run dev       # develop
npm run build     # production build in dist/
npm test          # unit tests
npm run e2e       # browser tests (run the build first)
```

`dist/` is a static site; any HTTPS host works. `render.yaml` configures Render.

## Privacy

- **This repository is public, so no personal details belong in it.** The first screen accepts a profile file (`{"app":"bloom-profile","settings":{…}}`; fields are in `src/lib/types.ts`). `personal/` and `*.local.json` are git-ignored.
- For a build that is hosted *privately*, the same file saved as `src/personal.local.json` is baked in.
- Data lives in IndexedDB on the device, with a synchronous copy in localStorage so the latest tap survives a crash. Photos are re-encoded on import, which removes location metadata, and can be encrypted with a passcode (AES-GCM, PBKDF2). There is no passcode recovery.
- Backups are plain JSON and are not encrypted.
- A Content-Security-Policy stops production builds contacting any other origin.

## Platform limits

- **Reminders:** no push server, so notifications only appear while Bloom is open. The calendar export covers a closed app.
- **iPhone:** web apps can't vibrate, and a timer can't sound while the phone is locked (the screen is kept awake during a session where supported). The Home Screen app has separate storage from Safari: install first, or move across with a backup.
- **Sync:** none. Use export and restore to change device.

## Map

`src/lib/programme.ts` holds sessions, phases, scheduling and the swim plans; `progression.ts` the weight rules; `garden.ts` points, unlocks and achievements; `review.ts` the weekly summary. `src/components/ExerciseArt.tsx` draws and animates every exercise, `Botany.tsx` every plant.
