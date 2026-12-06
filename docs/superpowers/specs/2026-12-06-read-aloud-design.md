# Learn cards: read aloud + calm music — design (approved 2026-12-06)

**Why:** kids who don't like reading or get bored can listen to the lesson cards instead.

**Approaches:** (1) the phone's own voice (Web Speech API) — free, offline, instant for every content edit, robotic,
missing on a few phones; (2) pre-recorded natural Egyptian voice files (e.g. Azure ar-EG) — better voice, needs an
account and key, bigger download, re-record on each edit; (3) servants record — best, 600+ cards of work.
**Picked by the host: (1).** Built so a subject could later supply audio files instead.

**Design (all subjects on the Level 1 engine, both levels):**
- Learn nav bar: `[→] [🔊 اسمع] n / N [🎵] [←]`.
- 🔊 toggles listen mode: reads the current card; while on, each card you move to is read. Cards never advance by
  themselves (learnRead scoring unchanged). Tap again to stop.
- What is read: text → title + body; verse → text + reference with full book name and spoken numbers; image → title
  + caption; diagram → title + items in order; check → question + options «أولًا… ثانيًا…», never the answer.
  Emoji, symbols and tags are stripped; long text is split into sentences (browsers cut long utterances).
- Voice: an ar-EG voice if present, else any Arabic voice; no Arabic voice → the button is hidden.
- 🎵 calm music made with Web Audio (soft pad chords, low volume, lower while speaking), off by default.
- Both choices are saved on the device (localStorage). Speech and music stop on leaving the lesson, hidden tab or
  station change.

**Non-goals:** reading inside games, auto-advance, recorded voices, admin settings.

**Admin switch (added 2026-12-06):** admin «الإقفال والإتاحة» → «المميزات» → `feature_listen` in `gameContent/locks`.
Locked = the 🔊 and 🎵 buttons are hidden for every player and anything playing stops (live, via `subscribeContentLocks`).
