# Level 1 — سلوكيات «نور وملح»: design and content log

Files: `level1-behavior-data.js` (`var L1_BEHAVIOR`), `level1-arcade-behavior.js` (6 new arcades), map
`images/l1-behavior-map.jpg` (+ `-tiny`), lesson pictures in `images/l1/behavior/` (taken from the book).
Source: «نور للعالم وملح للأرض - سلوكيات» (6 lectures, PDF of 2025-11-28 = the Word file of 2025-11-12).

## Stations (map numbers 1-6 = station 0-5)
| # | Station | Arcades | Other games |
|---|---|---|---|
| 0 | المشاعر | calmHeart (new) | scenario, swipe, memory, treasure, fillVerse, wordSearch |
| 1 | الكلام | tameTongue, mirror (reused engines, new data) | scenario, swipe, connect, treasure, verseOrder |
| 2 | الأمانة | leakyShip (new), carryResponsibility (reused) | scenario, tree, clues, treasure, verseOrder |
| 3 | الغفران | freeHeart (new), decisionPath (reused, `data.ui`) | scenario, swipe, timeline, treasure, verseOrder |
| 4 | الإرادة | willGym (new), resistFlee (reused, `data.ui`) | scenario, clues, treasure, fillVerse, wordSearch |
| 5 | نور العالم وملح الأرض | lightCity (new), saltEarth (new) | swipe, connect, treasure, decode, wordSearch |

7 games per station, scoring 250 / 310 like the other new-engine subjects. Station 0 has one arcade (230 reachable).
`decisionPath` and `resistFlee` gained an optional `data.ui` (title / win / lose / wrong, spare / passed / lose) so
another lesson can reword their messages; without it they behave as before.

## Reference fixes vs. the book (the book often writes chapter and verse the other way round)
أمثال ٢١:١٨ → أم ١٨: ٢١ • كولوسي ٦:٤ → كو ٤: ٦ • أفسس ٢٩:٤ → أف ٤: ٢٩ • أمثال ٢٨:١٦ → أم ١٦: ٢٨ •
يعقوب ١٩:١ → يع ١: ١٩ • ١ يوحنا ٨:١ → ١ يو ١: ٨ • متى ١٥:٦ → مت ٦: ١٥ • أفسس ٢٦:٤ → أف ٤: ٢٦ •
متى ٢٨:١١ → مت ١١: ٢٨ • فيلبي ٧:٤ → في ٤: ٧ • يوحنا ٣٦:٨ → يو ٨: ٣٦ • متى ١٦:١٠ → مت ١٠: ١٦ •
يوحنا ٧:٨ → يو ٨: ٧ • متى ٤٤:٥ → مت ٥: ٤٤ • متى ٢٢:١٨ → مت ١٨: ٢٢ • لوقا ٣٤:٢٣ → لو ٢٣: ٣٤ •
متى ١٤:٥ → مت ٥: ١٤ • أفسس ١١:٥ → أف ٥: ١١ • يوحنا ١٢:٨ → يو ٨: ١٢ • غلاطية ٩:٦ → غل ٦: ٩ •
فيلبي ١٥:٢ → في ٢: ١٥ • متى ١٦:٥ → مت ٥: ١٦ • يوحنا ١٣:١٥ → يو ١٥: ١٣ •
«الذي جال يصنع خيرًا» (رسالة يوحنا الأولى ٢: ١٥) → أع ١٠: ٣٨ • أم ١٤:١٢ kept (correct).
Verses are quoted in Van Dyke wording (e.g. مز ١٣: ١ «إلى متى يا رب تنساني كل النسيان؟»; book: «إلى الأبد؟»).

## Notes
- Verse quotes the book does not have, added where a game needed one: مز ١٤١: ٣، أم ١٥: ١، أم ١٦: ٢٤، ٢ تي ١: ٧،
  لو ١٦: ١٠، نش ٢: ١٥، مت ٦: ٣، ١ كو ١٠: ١٣، دا ١: ٨.
- Veronica is marked «حسب التقليد». The El-Gohary story is kept general (he answered harm with love and gifts).
- The book's football players are kept to one line in a card (محمد صلاح), as an example of daily training.
