# DeskPilot
Control your computer from your phone over local Wi-Fi. Built for Windows.

## Install
1. Install Node.js 18 or newer (LTS recommended).
2. In this folder, run `npm install`.

## Run
1. Run `npm start`.
2. On the computer, open http://localhost:3000.
3. If Windows Firewall asks, allow Node.js on **Private** networks only.

## Connect
1. Put the phone and computer on the same Wi-Fi.
2. Scan the QR code with the phone camera.
3. Click **Allow** on the computer.

Wrong address in the QR code? In PowerShell: `$env:LAN_IP="192.168.1.20"; npm start`
(use the IPv4 address shown by `ipconfig`). To change the port, set `$env:PORT`.

## Test every feature
| Feature | Test | Expected |
|---|---|---|
| Pairing | Scan, then Deny; scan again, Allow | Refused, then connected |
| Status | Lock the phone, wait 20 s, unlock | Status drops, then reconnects |
| Touchpad | Drag, tap, two-finger tap, two-finger drag | Move, left click, right click, scroll |
| Media | Play music, try each button | Playback and volume respond |
| Slides | Open a slideshow, Start, Next, Previous, End | Slides change |
| Keyboard | Focus Notepad, send text, press Enter | Text appears, new line |
| Disconnect | Use either Disconnect button | Controls disappear, new QR code |

## Files
- `server/server.js`: web server, pairing, WebSocket, checks
- `server/computer-agent.js`: allowed commands, mouse and keyboard
- `public/`: dashboard and phone remote

## Security
Pairing tokens are single use and expire after 5 minutes, and each phone needs approval.
Only private IPv4 addresses are accepted, and only allow-listed commands run.
**Traffic is not encrypted (plain HTTP).** Use it on a trusted home network, never public Wi-Fi,
and never forward port 3000 on your router.

## Known limitations
- Windows is the target. macOS needs Accessibility permission; Linux needs X11 (not Wayland).
- Windows blocks input into apps running as administrator, the lock screen and UAC prompts.
- Mouse movement may be restricted to the main monitor, and display scaling can affect speed.
- F5 starts PowerPoint slideshows; some apps use another shortcut.
- Media keys depend on the app playing the media.
- One phone at a time. Restarting the server requires pairing again.
- Guest Wi-Fi often blocks devices from seeing each other. VPNs can too.
- If `npm install` fails on `@jitsi/robotjs`, use an LTS Node.js version, or install
  Visual Studio Build Tools (C++ workload) and Python.
- Scroll speed or direction can vary: adjust `my * 4` in `public/js/touchpad.js`.
