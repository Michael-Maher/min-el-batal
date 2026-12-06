# Learn Cards Read-Aloud + Calm Music Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a 🔊 listen mode and a 🎵 calm-music toggle in the Level 1 engine's learn cards.
**Architecture:** one new plain script `level1-listen.js` (pure text builders + speech controller + Web Audio pad),
loaded after `level1.js`; `l1RenderLearn` adds the two buttons and calls `l1ListenOnCard()`; leaving the lesson stops both.
**Tech Stack:** vanilla ES5, Web Speech API (`speechSynthesis`), Web Audio API. No files, no dependencies.
**Spec:** docs/superpowers/specs/2026-12-06-read-aloud-design.md

## Global Constraints
- Cards never advance by themselves; scoring untouched.
- Hide 🔊 when no voice whose `lang` starts with `ar`; prefer `ar-EG`.
- Never speak a check's answer. Strip emoji/symbols/tags. Music off by default. Prefs in localStorage
  (`l1ListenOn`, `l1MusicOn`).

## Review Focus
- Chrome cuts utterances longer than ~15 s → text is split into sentence chunks (test: chunk length cap).
- Voices load async (`voiceschanged`) → button state refreshes when voices arrive.
- iOS needs a user gesture before speech/audio → first speech/music always starts from a tap.
- Rapid next/next taps → previous speech cancelled before the new card speaks (no overlap).
- Tab hidden / screen change mid-speech → speech and music stop.

---

### Task 1: Speech text builders (pure, tested)
**Files:** Create `level1-listen.js`; Test `tools/check-listen.js` (vm, like tools/check-bible-games.js); add to sw.js + index.html.
**Produces:** `l1SpeakNum(n:string)->string` (Arabic-Indic or ASCII digits → spoken Arabic words, 0-999),
`l1SpeakRef(ref:string)->string` («(لو ١٠: ٢٧)» → «لوقا عشرة، سبعة وعشرين»; book map covers every abbreviation used in the data),
`l1ListenText(card)->string`, `l1ListenChunks(text)->string[]` (each ≤ 180 chars, split on . ! ؟ ، newline).
- [ ] Tests: ref «(لو ١٠: ٢٧)» spoken with «لوقا»; «(١ كو ١٣: ٤-٨)» → «كورنثوس الأولى»; check card text contains the
  question and «أولًا» and never contains the word "correct" option marker; emoji gone (`/\p{Extended_Pictographic}/u` false);
  every chunk ≤ 180; every ref in all LEVEL1_SUBJECTS cards resolves to a known book (no raw abbreviation left).
- [ ] Implement, run `node tools/check-listen.js` → all pass.

### Task 2: Controller, music, UI wiring
**Files:** `level1-listen.js`, `level1.js` (l1RenderLearn nav, l1SetTab, l1BackToMap), `level1.css`.
**Produces:** `l1ListenToggle()`, `l1MusicToggle()`, `l1ListenOnCard()`, `l1ListenStop(all:boolean)`, `l1ListenAvailable()`.
- [ ] Buttons `.l1-listen-btn` (🔊/⏹) and `.l1-music-btn` (🎵) beside the counter; active state class `.on`.
- [ ] Music: 3 detuned sine/triangle voices through lowpass, slow 4-chord loop (Am-F-C-G feel), master gain 0.05,
  ducked to 0.025 while speaking, 1.5 s fades.
- [ ] Stop on `visibilitychange` hidden, on showScreen to any other screen, on l1SetTab / l1BackToMap.
- [ ] Browser check on localhost: buttons render, speech uses an Arabic voice, music audible, no console errors.
