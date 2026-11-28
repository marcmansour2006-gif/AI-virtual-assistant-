# Bedside API key setup

The GitHub repository contains a blank `.env.example` template. Your actual keys belong only in `.env.local`, which Git ignores. Never prefix secret names with `VITE_`, paste keys in chat, or commit them.

## In VS Code

1. Open this repository's folder. Its remote is `https://github.com/marcmansour2006-gif/AI-virtual-assistant-.git`.
2. Open `.env.local` (already prepared on this PC). On another computer, copy `.env.example` to `.env.local` first.
3. Enter the Claude key after `ANTHROPIC_API_KEY=` and the ElevenLabs key after `ELEVENLABS_API_KEY=`. Save the file.
4. Set `ANTHROPIC_MODEL=claude-sonnet-5-5`. Patient replies, scoring and structured feedback use Claude through a server function.
5. Configure the two voice IDs below. A voice ID is not an API key.
6. Confirm `.env.local` does not appear in Source Control. Only the blank template and this guide should be committed.

## Claude Console

- API keys: https://platform.claude.com/settings/keys
- Create a key named `bedside-hackathon` in the intended workspace. Review the linked account and expiration before creating it.
- Copy the newly displayed key directly into `.env.local`. Full keys are shown only once.
- Check the intended organization's API credit balance. A funded dashboard alone does not verify an API request.

## ElevenLabs

- In the app, open Developers, then API Keys.
- Create a restricted key named `bedside-hackathon`. Enable Text to Speech; enable Voices read only if the app needs to list voices. Keep unrelated permissions disabled.
- Set a usage limit appropriate to the event, then copy the key directly into `.env.local`.
- Choose an available voice; we will record its voice ID separately.

## Current integration status

Each session has a Female/Male selector, an audio source choice and a Read reply button. Browser speech is the free default; it does not call ElevenLabs. Installed voices vary by device, and browsers do not expose a standard gender field. Automatic choice uses voice-name hints; the displayed voice name and optional Installed voice selector let you verify or override it. A selected gender cannot be guaranteed if the device lacks a matching voice. Stop audio cancels browser speech.

ElevenLabs remains optional and runs through a server function. Audio is generated only on request; replay uses an in-memory cache. Changing voice changes audio only, not the case or scoring. Browser audio controls allow play/pause. Text remains available if audio fails.

Recommended current stock voices from ElevenLabs' official replacement list (availability must be checked in your account):

```env
ELEVENLABS_VOICE_ID_FEMALE=OZ0L6eISlOejga3XjDFt
ELEVENLABS_VOICE_ID_MALE=6WwXjDDEMyNmFG95zycZ
ELEVENLABS_MODEL=eleven_multilingual_v2
```

Female: Talia - Warm Soft Guide. Male: Eldrin - Crisp British Baritone. Add them to My Voices if required. You can replace either ID with another voice available on your plan. `ELEVENLABS_VOICE_ID` is an unused legacy field; use the separate female/male fields instead.

Live check on 28 November 2026: the current Free account returned HTTP 402 `payment_required` for these library voices: "Free users cannot use library voices via the API." No upgrade was made. Use Browser audio, or replace the IDs with voices your account can use via the API.

Sources: https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices and https://elevenlabs.io/docs/api-reference/text-to-speech/convert

The patient text engine now calls Claude directly on the server. Responses are validated before the score changes. Mistake feedback has separate quote, why and better fields in both the session and report. Clinical content and feedback are drafts requiring expert review.

The key file is not deployed by a Git push; hosting will need the same secrets configured separately. The dev command loads `.env.local` into its server environment; restart it after editing keys. Local URL: http://127.0.0.1:3000/ . The voice selector is inside a session, above the chat; choose a case and Start session first.

Manual export to GitHub does not enable automatic sync back to Lovable.

Clinical case content remains a draft requiring expert review.
