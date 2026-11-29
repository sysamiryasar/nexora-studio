## What's new in 1.9.0

- Auto-edit to music (right-click a music clip): cuts the video clips on the timeline to the beat, a shot every 2 beats and every beat where the song is loud, with each clip's loudest moments on the loudest parts. Undo puts the timeline back
- Velocity presets (right-click a clip › Velocity): Velocity, Aura, Phonk and Smooth add zoom punches, flashes, shake, glow and colour split on the beat, as keyframes and effects you can still edit
- Edit by text (right-click a clip with speech): read the transcript, click words to cut them, strike every "um" and "uh" or every long pause in one click, then Apply closes the gaps

## Download
| File | For |
|---|---|
| **NEXORA-Studio-Setup-win-x64.exe** | Windows 10 / 11, 64-bit **installer**: Start menu and desktop shortcuts, uninstall from Settings > Apps. Includes FFmpeg. |
| NEXORA-Studio-win-x64.zip | Windows portable: unzip anywhere and run `NEXORA Studio.exe`, nothing is installed. |
| NEXORA-Studio-mac-arm64.zip | macOS, Apple silicon |
| NEXORA-Studio-mac-x64.zip | macOS, Intel |
| NEXORA-Studio-linux-x64.zip | Linux x64 |

**Windows:** not code-signed yet, so SmartScreen may say "Windows protected your PC". Choose **More info -> Run anyway** (for the installer and the portable app).
**macOS:** unsigned; follow README-MAC.txt inside the zip once. macOS and Linux use an installed FFmpeg (`brew install ffmpeg`, `sudo apt install ffmpeg`) for ProRes / DNxHR / audio export.

Full history: CHANGELOG.md. MIT licensed. FFmpeg (in the Windows zip) is GPL v3; see THIRD_PARTY_NOTICES.md.