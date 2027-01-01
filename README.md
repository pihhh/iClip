# iClip

A tweak source for [jinsb](https://github.com/34306/jinsb) (iOS 27.0 - 27.2.1). It contains one tweak:

**ClipKey**: adds buttons to the empty strip at the very bottom of the keyboard. One tap opens the clipboard history, no swipe needed.

- Keeps copied text and images. Tap an entry to paste it; swipe left to favorite or delete it
- **Phrases**: the button to the right of the clipboard icon. Tap a phrase to paste it. Add up to 10 in the tweak's settings; the button can be turned off
- The position of the buttons and the size of the icons can be changed
- Hidden on the lock screen and in the app switcher, Notification Center and Control Center
- Has its own history and list, so ClipLog is not needed
- **Paste permission**: answers iOS directly when an app asks to paste. No alert is shown and no tap is simulated. Other alerts (location, camera, photos) are never touched

### Paste permission settings

| Setting | Default | What it does |
|---|---|---|
| When iOS asks to allow the paste | Always allow | "Show the question" (you answer it yourself), "Always allow" or "Never allow" |
| Except these apps | empty | If one of these names appears in the question, it is shown and you decide. Separate names with commas |

This applies to every app: with "Always allow", no app will ask before it reads the clipboard. Adding your password managers and banking apps to the exceptions is recommended. It does not depend on the text of the alert's buttons, so it works in any system language.

## Installation

1. Add this under Sources in jinsb:

       https://raw.githubusercontent.com/pihhh/iClip/main/jinsb-plugins.json

2. Get "ClipKey". If you have an older version, just update it. If you installed the separate AutoPaste tweak, delete it: ClipKey now includes it.
3. Turn off jinsb's built-in ClipLog, or both tweaks will keep a history.
4. Check that "Stay without jinsb" is on (gear on the Log tab; on by default), then tap Inject.

## Notes

- Copied passwords are kept too, unless the app marks them. The history stays on the device.
- If iOS asks at every copy with "Show the question", turn on "Save only when the list opens".
- Not shown in landscape. Devices without an empty strip below the keyboard (iPad, iPhone SE) do not show the buttons by default. You can force them on in the settings; then move them up so they do not cover any keys.

## Versions

| Version | Change |
|---|---|
| 2.9 | Everything in English |
| 2.8 | Answers the paste question directly instead of pressing the button |
| 2.7 | Phrases button |
| 2.6 | The button appears at once, and hides as Notification Center or Control Center is pulled down |
| 2.5 | Shorter waits before the button appears |
| 2.4 | Hides at once when the Home Screen search closes |
| 2.3 | No more polling; hidden in the app switcher |
| 2.2 | Follows the keyboard's own notifications |

2.2 has been confirmed on an iPhone (402 x 874). Later versions have been tested in a simulation, and not yet fully on a device.

## Development

The source is in `src/`. After a change, run `node build.js` to rebuild `jinsb-plugins.json`. For a new release, raise `version` in `package.json`.

## Credits

The history, list, paste and paste permission parts are based on [ClipLog](https://github.com/34306/jinsb/tree/main/tweak_sources/ClipLog) by 34306. The buttons are new.
