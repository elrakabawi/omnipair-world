# Playing Pairlands on a phone

Run `npm ci` and `npm run build` in the game folder first. Connect the Mac and phone to the same trusted Wi-Fi. Keep the Mac awake.

1. Double-click **Play Pairlands on Phone.command** for practice. To join the desktop leaderboard instead, leave the [desktop preview](http://127.0.0.1:5407/) running and double-click **Play Pairlands Timed on Phone.command**.
2. Use the phone camera to scan the QR displayed in Terminal. Open it directly in the browser you want to play in. The first browser to open the invitation claims it. A second device or a link preview cannot reuse it. Restart the launcher for a fresh invitation.
3. Tap **Enter Pairlands** to request landscape and fullscreen on compatible browsers. **Play upright** and **Stay in browser** work if rotation or fullscreen is unavailable. Tap the clock to see times or replay.
4. Press Return or Control-C in the launcher's Terminal window to stop it. The link closes after 90 minutes.

The link uses local HTTP. Anyone who gets the one-time link first can claim the session. Keep it private. A guest network with device isolation can block access. The launcher does not open an internet tunnel. If the QR is unavailable, type the exact single-use address shown in Terminal.

## Controls

Tilt the left stick to walk, push farther to run and hold the rim to sprint. Drag open space on the right to turn. Aim with the centre dot. Tap the double chevron to dash or swipe up on it while running to slide. The curved arrow rolls. Jump and steer in the air.

Use the star beside the action cluster to pick up shards, speak, work a puzzle or board the skiff. The first objective needs three shards. One is left of the downhill path and two are farther along on the right. Look for the coloured tips inside the basket.

Tap the sword to attack once the Enchanter equips you. Time a shield tap just before a melee hit to parry, then attack for a riposte. Hold to guard. Switch weapons by tapping the swap icon after unlocking the staff. Tap a subtitle to skip it. The music note toggles the event score independently of speech, effects and ambient sound. Settings includes camera shake and volume.

## Times and saves

Practice stays off the leaderboard. Timed play connects only to the local leaderboard on this Mac. Only the score endpoint is relayed, and the browser gets compiled game files. The game never forwards the development server or the source tree. The Mac preview must stay open during timed play.

A fresh run starts when control becomes available. Initial loading, the entry choice and the initial rotation request happen first. A stalled orientation request falls back to browser play after 1.5 seconds. The timer counts later interruptions, rotation and menus. The last hand-in freezes the time before the reunion. The server checks the seven checkpoints in order and records the time. This is a friendly local race without authoritative movement validation.

Reloading in the same browser during the same session can resume. A new launch uses a fresh address, so do not rely on it to recover a phone save. Prior timed finishes remain on the Mac leaderboard. Replaying requires two taps and replaces the current journey and gear in that browser. If the Mac server goes offline, restore it and reload in the same session to check the time.

For a rebuild, use Node 24.9 or later in the saved preview folder, run `npm run build`, then relaunch the phone link. See [the preview notes](README.md) for the local server and database. The [review](review/Harbor/README.md) contains recordings, checks and the editable rigs.
