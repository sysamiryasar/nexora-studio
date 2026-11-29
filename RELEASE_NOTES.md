## What's new in 1.10.0

- Follow subject (right-click a video clip): in a 9:16 edit of a wide shot, NEXORA finds the person (or what moves) and keeps them in frame with smooth keyframes, never uncovering the frame
- Pin text to a moving point: a new title that follows whatever you click, using the motion tracker
- Replace sky: the new Sky Key effect cuts out sky that touches the top of the frame, with a new sky layer underneath you can swap for any image or video
- Duck under speech (right-click a music clip): the music goes down only while words are spoken, from the transcript
- Match all shots to this one: every other shot gets a grade matching this shot's brightness and colour
- Blocks: animate models (rotate and move boxes over time, play it in 3D), exported to Bedrock as an animation file with a bone per box
- Blocks: Test world tab shows your textures as ground, blocks and items in a small 3D world
- Lab: Edit coach finds long shots in quiet parts, flash frames, gaps, a missing soundtrack and more, with one-click fixes
- Lab: Compare versions shows two versions from your undo history side by side at any moment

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