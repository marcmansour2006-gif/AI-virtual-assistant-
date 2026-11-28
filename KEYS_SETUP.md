# Bedside API key setup

The GitHub repository contains a blank `.env.example` template. Your actual keys belong only in `.env.local`, which Git ignores. Never prefix secret names with `VITE_`, paste keys in chat, or commit them.

## In VS Code

1. Open this repository's folder. Its remote is `https://github.com/marcmansour2006-gif/AI-virtual-assistant-.git`.
2. Open `.env.local` (already prepared on this PC). On another computer, copy `.env.example` to `.env.local` first.
3. Enter the Claude key after `ANTHROPIC_API_KEY=` and the ElevenLabs key after `ELEVENLABS_API_KEY=`. Save the file.
4. Leave model and voice fields empty until we select supported IDs. A voice ID is not an API key.
5. Confirm `.env.local` does not appear in Source Control. Only the blank template and this guide should be committed.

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

This setup prepares credentials only. The exported application still uses Lovable's AI gateway. Claude and ElevenLabs are not yet wired into the application or verified by a live request. We will implement server-only calls and validate both integrations after local setup. The key file is not deployed by a Git push; hosting will need the same secrets configured separately.

Manual export to GitHub does not enable automatic sync back to Lovable.

Clinical case content remains a draft requiring expert review.
