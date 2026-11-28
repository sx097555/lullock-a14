# Moon Dial — Lullock

turn the moon dial until every crescent is full. One slow rotating puzzle for bedtime: drag each wedge around the
ring until it rests on the pale mark. As pieces settle, the scene gradually
dims and the sound gradually quiets. When the last piece settles, the session
closes on three slow breaths — breathe in under the moon… breathe out, slow and low… — and then sleep.

No score, no timer, no fail state, no fast action. Built for the make.fun
bounty "Lullock: the bedtime puzzle that dims you to sleep".

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome, for example:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080/
```

No build step, no network: every file the game loads lives under `game/`, and
its sound is synthesized live with WebAudio.

## How to play

- **Drag a wedge** around the ring until it clicks home on the pale mark.
- **Arrow keys** turn the first piece still awake.
- **Click the moon** in the centre to toggle sound.
- Settle every piece and the game dims to night and guides three slow breaths.

## Screenshots

`screenshots/` holds three real renders of the game: the start, mid-session
(dimmed, most pieces settled), and the closing breathing cue.
