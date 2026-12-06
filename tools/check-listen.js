#!/usr/bin/env node
/* Dev-only checks for level1-listen.js text builders (read-aloud of the learn cards).
   Run: node tools/check-listen.js */
'use strict';
var vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
var ROOT = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON, Date: Date, GameState: { stationScores: {}, miniGameScores: {} },
    window: { addEventListener: function () {} }, localStorage: { getItem: function () { return null; }, setItem: function () {} },
    document: { hidden: false, getElementById: function () { return null; }, addEventListener: function () {}, querySelectorAll: function () { return []; }, querySelector: function () { return null; } },
    setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {},
    saveToLocalStorage: function () {} };
vm.createContext(ctx);
['level1-bible-data.js', 'level1-service-data.js', 'level1-behavior-data.js', 'level2-life-data.js', 'level2-bible-data.js', 'level1.js', 'level1-listen.js'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
});

var failed = 0, passed = 0;
function test(name, fn) { try { fn(); passed++; } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e && e.message)); } }
var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}]/u;

test('references are spoken with the full book name', function () {
    assert.strictEqual(ctx.l1SpeakRef('(لو ١٠: ٢٧)').trim(), 'لوقا ١٠، ٢٧');
    assert.strictEqual(ctx.l1SpeakRef('(١ كو ١٣: ٤-٨)').trim(), 'كورنثوس الأولى ١٣، ٤ إلى ٨');
    assert.strictEqual(ctx.l1SpeakRef('(كو ٤: ٦)').trim(), 'كولوسي ٤، ٦');
    assert.strictEqual(ctx.l1SpeakRef('(يون ١: ٣)').trim(), 'يونان ١، ٣');
    assert.ok(ctx.l1SpeakRef('«بكى يسوع» (يو ١١: ٣٥) عند القبر').indexOf('يوحنا ١١، ٣٥') > 0);
    assert.ok(/حكيم،\s+الأمثال/.test(ctx.l1SpeakClean('ورابح النفوس حكيم (أم ١١: ٣٠)')));
});
test('ordinary words before numbers are not taken for books', function () {
    assert.strictEqual(ctx.l1SpeakRef('خد نفس عميق ٣ مرات'), 'خد نفس عميق ٣ مرات');
    assert.strictEqual(ctx.l1SpeakRef('اتعلمت ٣ حاجات'), 'اتعلمت ٣ حاجات');
});
test('a check card reads question and options, never marks the answer', function () {
    var t = ctx.l1ListenText({ type: 'check', q: 'المسيح عمل إيه عند قبر لعازر؟', options: ['مشي', 'بكى', 'زعق', 'سكت'], correct: 1, explain: 'بكى يسوع' });
    assert.ok(t.indexOf('المسيح عمل إيه') === 0 && t.indexOf('أولًا') > 0 && t.indexOf('رابعًا') > 0);
    assert.ok(t.indexOf('بكى يسوع') < 0, 'explain must not be read');
});
test('emoji, tags and quote marks are stripped', function () {
    var t = ctx.l1ListenText({ type: 'text', title: 'أهداف المحطة 🎯', body: 'هنفهم <b>مشاعرنا</b> ❤️\n«كلام»' });
    assert.ok(!EMOJI.test(t) && t.indexOf('<') < 0 && t.indexOf('«') < 0, t);
});
test('chunks stay under 180 characters', function () {
    var long = new Array(40).join('كلمة طويلة شوية، ') + 'آخر جملة.';
    ctx.l1ListenChunks(long).forEach(function (c) { assert.ok(c.length <= 181, c.length); });
    assert.deepStrictEqual(Array.from(ctx.l1ListenChunks('جملة أولى. جملة تانية؟ تالتة!')), ['جملة أولى.', 'جملة تانية؟', 'تالتة!']);
});
test('every card of every subject has speakable text with no emoji and no raw abbreviation', function () {
    var abbr = /\(\s*[١٢٣]?\s*[ء-ي]{2,3}\s+[٠-٩]+\s*:/;
    Object.keys(ctx.LEVEL1_SUBJECTS).forEach(function (k) {
        var sub = ctx.LEVEL1_SUBJECTS[k];
        if (!sub) return;
        sub.stations.forEach(function (st, n) {
            st.cards.forEach(function (c, i) {
                var t = ctx.l1ListenText(c), where = k + ' ' + n + ' card ' + i;
                assert.ok(t.length > 5, 'empty ' + where);
                assert.ok(!EMOJI.test(t), 'emoji left ' + where + ': ' + t.slice(0, 60));
                assert.ok(!abbr.test(t), 'raw reference left ' + where + ': ' + (t.match(abbr) || [''])[0]);
            });
        });
    });
});

test('a voice that ends a long sentence at once counts as silent', function () {
    var long = new Array(8).join('كلمة طويلة ');
    assert.strictEqual(ctx.l1ListenSilent(long, Date.now() - 92), true);
    assert.strictEqual(ctx.l1ListenSilent(long, Date.now() - 6000), false);
    assert.strictEqual(ctx.l1ListenSilent('قصير.', Date.now() - 10), false, 'short chunks are never judged');
});
test('the admin switch hides the buttons and keeps cards silent', function () {
    ctx.l1Listen.voice = { lang: 'ar-EG', name: 'test' };
    ctx.isContentLocked = function (k) { return k === 'feature_listen'; };
    assert.strictEqual(ctx.l1ListenButtonsHtml(), '');
    assert.strictEqual(ctx.l1ListenDisabled(), true);
    ctx.isContentLocked = function () { return false; };
    assert.ok(ctx.l1ListenButtonsHtml().indexOf('l1-listen-btn') > 0);
    delete ctx.isContentLocked;
});
console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
