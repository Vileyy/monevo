+++
id = "TODO-014"
title = "Add voice dictation to the transaction note field"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "Transactions"
agent = "Vileyy"
commit = "f982c96"
created = "2026-12-13"
updated = "2026-12-14"
+++
# TODO-014 · Add voice dictation to the transaction note field

## Context

Feature idea from the user (13/12/2026): on the Add transaction screen the user wants to
speak instead of typing into the note, and have the speech land in the note input. Today
the field is a plain `Input` in `frontend/src/app/add-transaction.tsx` (line ~403,
`note` state + `noteFocusedRef` keyboard flow); `src/components/ui/Input.tsx` already
exposes a `rightIcon` slot, so a mic button fits there without new layout work.

Nothing exists for audio today: no microphone permission in `frontend/app.json`
(only `USE_BIOMETRIC` / `USE_FINGERPRINT`), no `expo-audio`/`expo-av`, no speech package.

### Tech options checked (13/12/2026)

| Option                                                     | Verdict                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`expo-speech-recognition`** (jamsch, MIT)                | **Recommended.** Wraps Android `SpeechRecognizer` + iOS `SFSpeechRecognizer`; installs on SDK 57 via `expo-speech-recognition@^57.1.1` (57.1.1 is the SDK 57 release); ships an Expo config plugin that adds the mic/speech permissions and the Android package-visibility queries; needs a native rebuild (we already prebuild). No API key, no per-request cost, works offline where the OS has a model, interim results + volume metering available. |
| `@react-native-voice/voice`                                | Older, no Expo config plugin, needs hand-edited native config, poorer RN 0.86 support. Agent rejected.                                                                                                                                                                                                                  |
| Cloud STT (OpenAI Whisper / Google STT) behind a new API    | Best accuracy on jargon, but needs a new backend endpoint, audio upload, an API key + cost per minute, retention/privacy policy, and a bigger Play Data safety story. Agent rejected for this small feature.                                                                                                            |
| On-device Whisper (`whisper.rn`)                            | Fully offline and private, but a 40–150 MB model download, slow on `t3.micro`-era phones, big APK, extra model-licensing work. Agent rejected.                                                                                                                                                                          |

### What the integration has to respect

- Vietnamese is the primary audience: recognition language must follow the app language
  (`useTranslation()` returns `locale` = `vi-VN` / `en-US`). Google's recognizer handles
  `vi-VN`, but on-device models may need downloading (`androidTriggerOfflineModelDownload`);
  network-based recognition needs the Google app / Speech Services present on the phone.
- Expo Go cannot load a native module: testing needs a dev build / the release AAB.
- Play Store: adds `android.permission.RECORD_AUDIO`, and the voice is processed by the
  device's speech service. Data safety + the privacy policy wording must mention it before
  the next production release.

## Acceptance criteria

- [ ] **AC-1 —** The note field shows a mic button in its `rightIcon` slot (`mic-outline` → `mic` while listening), reachable by screen readers with a localized accessibility label and role.
- [ ] **AC-2 —** Tapping the mic requests microphone + speech permissions on first use; if the user denies, an explanatory localized message appears and the button stays visible (no silent failure, no crash).
- [ ] **AC-3 —** While listening, interim results stream into the note field so the user sees text appear; on stop, the final transcript is kept.
- [ ] **AC-4 —** Dictation appends to a note the user already typed (e.g. existing `"ăn trưa "` + `"cà phê"`), never silently replaces existing text.
- [ ] **AC-5 —** The recognition language follows the app language (`vi` → `vi-VN`, `en` → `en-US`); switching app language changes the recognizer locale.
- [ ] **AC-6 —** Recognition errors (`no-speech`, `network`, `language-not-supported`, `service-not-allowed`) surface a short localized hint instead of a crash, and the button returns to idle.
- [ ] **AC-7 —** The screen still saves the same payload (note trimmed, empty → `undefined`); a dictation in progress is stopped when the screen is left or the transaction is saved.
- [ ] **AC-8 —** Unit tests cover: result → note text mapping (interim then final), append-to-existing-note behaviour, denied permission path, error-code → message mapping (`*.test.ts` / `*.test.tsx` under `frontend/test`), with `expo-speech-recognition` mocked.
- [ ] **AC-9 —** `app.json` registers the config plugin with Vietnamese permission copy, and `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test` stay clean.

## Notes

- Files: `frontend/app.json` (plugin + permission strings), `frontend/package.json`
  (`expo-speech-recognition@^57.1.1`), new `frontend/src/hooks/use-note-dictation.ts`,
  `frontend/src/app/add-transaction.tsx` (wire the hook + mic button),
  `frontend/src/i18n/locales/{vi,en}/transactions.ts` (labels/hints), new
  `frontend/test/hooks/use-note-dictation.test.tsx`.
- Suggested flow: tap-to-start, tap-to-stop (friendlier than press-and-hold for one-handed
  use); `interimResults: true`, `continuous: false` on Android 12, `volumechange` only if
  the UI wants a pulse.
- Testing needs a physical Android device with Google Speech Services enabled; an emulator
  without the service will return `service-not-allowed`.
- Before production: update Play Console Data safety (microphone / voice) and
  `frontend/src/lib/legal-pages` privacy text if the policy enumerates permissions.
- Ship behind `EXPO_PUBLIC_VOICE_NOTE_ENABLED` if the mic must be hidden until Play review
  approves, mirroring `EXPO_PUBLIC_GUEST_LOGIN_ENABLED`.
