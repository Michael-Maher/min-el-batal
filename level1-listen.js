// ============================================================
// LEVEL 1 ENGINE — read the learn cards aloud (phone voice, Web Speech API) + calm music (Web Audio)
// Spec: docs/superpowers/specs/2026-12-06-read-aloud-design.md
// Loads after level1.js. Prefs on the device: localStorage l1ListenOn / l1MusicOn ('1' = on).
// ============================================================

// ---------- pure text builders (tested by tools/check-listen.js) ----------
var L1_BOOK_NAMES = {
    'تك': 'التكوين', 'خر': 'الخروج', 'لا': 'اللاويين', 'عد': 'العدد', 'تث': 'التثنية', 'يش': 'يشوع', 'قض': 'القضاة',
    'را': 'راعوث', 'صم': 'صموئيل', 'مل': 'الملوك', 'أخ': 'أخبار الأيام', 'عز': 'عزرا', 'نح': 'نحميا', 'طو': 'طوبيا',
    'يه': 'يهوديت', 'أس': 'أستير', 'أي': 'أيوب', 'مز': 'مزمور', 'أم': 'الأمثال', 'جا': 'الجامعة', 'نش': 'نشيد الأنشاد',
    'حك': 'الحكمة', 'سي': 'يشوع بن سيراخ', 'إش': 'إشعياء', 'إر': 'إرميا', 'مرا': 'المراثي', 'با': 'باروخ', 'حز': 'حزقيال',
    'دا': 'دانيال', 'هو': 'هوشع', 'يؤ': 'يوئيل', 'عا': 'عاموس', 'عو': 'عوبديا', 'يون': 'يونان', 'مي': 'ميخا', 'نا': 'ناحوم',
    'حب': 'حبقوق', 'صف': 'صفنيا', 'حج': 'حجي', 'زك': 'زكريا', 'ملا': 'ملاخي', 'مك': 'المكابيين',
    'مت': 'متى', 'مر': 'مرقس', 'لو': 'لوقا', 'يو': 'يوحنا', 'أع': 'أعمال الرسل', 'رو': 'رومية', 'كو': 'كولوسي',
    'غل': 'غلاطية', 'أف': 'أفسس', 'في': 'فيلبي', 'تس': 'تسالونيكي', 'تي': 'تيموثاوس', 'تيط': 'تيطس', 'فل': 'فليمون',
    'عب': 'العبرانيين', 'يع': 'يعقوب', 'بط': 'بطرس', 'رؤ': 'الرؤيا', 'يهو': 'يهوذا'
};
// Books written with a leading number: «١ كو» = كورنثوس الأولى (plain «كو» alone is كولوسي).
var L1_NUMBERED = { 'كو': 'كورنثوس', 'صم': 'صموئيل', 'مل': 'الملوك', 'أخ': 'أخبار الأيام', 'تس': 'تسالونيكي', 'تي': 'تيموثاوس', 'بط': 'بطرس', 'يو': 'يوحنا', 'مك': 'المكابيين' };
var L1_ORD = { '١': 'الأولى', '٢': 'الثانية', '٣': 'الثالثة', '1': 'الأولى', '2': 'الثانية', '3': 'الثالثة' };
var L1_REF_RE = /(^|[^ء-ي])(\()?\s*([١٢٣123]\s+)?(مرا|ملا|تيط|يون|[ء-ي]{2})\s+([٠-٩0-9]+)(?:\s*:\s*([٠-٩0-9]+)(?:\s*[-–]\s*([٠-٩0-9]+))?)?((?:\s*[،,]\s*[٠-٩0-9]+(?:\s*[-–]\s*[٠-٩0-9]+)?)*)\s*(\))?/g;

// «(١ كو ١٣: ٤-٨)» -> «كورنثوس الأولى ١٣، ٤ إلى ٨». Unknown abbreviations are left as they are.
function l1SpeakRef(s) {
    return String(s).replace(L1_REF_RE, function(all, pre, open, num, ab, ch, v1, v2, more, close) {
        // A reference is either in brackets or has chapter:verse; this skips «كل ٣ مرات» and the like.
        if (!(open && close) && !v1) return all;
        num = num ? num.trim() : '';
        var name = num ? (L1_NUMBERED[ab] ? L1_NUMBERED[ab] + ' ' + L1_ORD[num] : null) : L1_BOOK_NAMES[ab];
        if (!name) return all;
        var out = name + ' ' + ch;
        if (v1) out += '، ' + v1 + (v2 ? ' إلى ' + v2 : '');
        if (more) out += more.replace(/[-–]/g, ' إلى ');
        return pre + (/[^\s(]\s*$/.test(pre) || pre === ' ' ? '، ' : ' ') + out + ' ';
    });
}

function l1SpeakClean(s) {
    return l1SpeakRef(String(s == null ? '' : s))
        .replace(/<[^>]*>/g, '')
        .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}️‍⃣]/gu, '')
        .replace(/[«»"“”•→←↻🡐*_#|]/g, ' ')
        .replace(/\s*\n\s*/g, '. ')
        .replace(/\s+([.،؟!])/g, '$1')
        .replace(/\.(\s*\.)+/g, '.')
        .replace(/:\./g, ':')
        .replace(/\s{2,}/g, ' ')
        .trim();
}

var L1_ORDINALS = ['أولًا', 'ثانيًا', 'ثالثًا', 'رابعًا', 'خامسًا', 'سادسًا'];

function l1TreeSpeak(node) {
    if (!node) return [];
    var out = [node.label + (node.note ? '، ' + node.note : '')];
    (node.children || []).forEach(function(ch) { out = out.concat(l1TreeSpeak(ch)); });
    return out;
}

// Everything a card says, as one cleaned string. A check card never says which option is right.
function l1ListenText(c) {
    if (!c) return '';
    var parts = [];
    if (c.type === 'text') parts = [c.title, c.body];
    else if (c.type === 'verse') parts = [c.text, c.ref];
    else if (c.type === 'image') parts = [c.title, c.caption];
    else if (c.type === 'check') {
        parts = [c.q];
        (c.options || []).forEach(function(o, k) { parts.push((L1_ORDINALS[k] || '') + ': ' + o); });
    } else if (c.type === 'diagram') {
        parts = [c.title];
        if (c.kind === 'steps') c.items.forEach(function(it) { parts.push(it.t + (it.d ? '، ' + it.d : '')); });
        else if (c.kind === 'chain' || c.kind === 'cycle') parts = parts.concat(c.items);
        else if (c.kind === 'columns') c.cols.forEach(function(col) { parts.push(col.title + ': ' + col.items.join('، ')); });
        else if (c.kind === 'pairs') c.rows.forEach(function(r) { parts.push(r[0] + ': ' + r[1]); });
        else if (c.kind === 'tree') parts = parts.concat(l1TreeSpeak(c.root));
    }
    return parts.filter(function(p) { return p; }).map(function(p) {
        var t = l1SpeakClean(p);
        return /[.؟!:،]$/.test(t) ? t : t + '.';
    }).join(' ');
}

// Browsers stop long utterances (~15 s); speak in sentence chunks of at most `max` characters.
function l1ListenChunks(text, max) {
    max = max || 180;
    var out = [], sents = String(text).replace(/([.!؟?])\s+/g, '$1\n').split('\n');
    sents.forEach(function(s) {
        while (s.length > max) {
            var cut = s.lastIndexOf('،', max);
            if (cut < max / 3) cut = s.lastIndexOf(' ', max);
            if (cut < 1) cut = max;
            out.push(s.slice(0, cut + 1).trim());
            s = s.slice(cut + 1).trim();
        }
        if (s) out.push(s);
    });
    return out;
}

// ---------- speech controller ----------
var l1Listen = { on: false, music: false, token: 0, lastKey: null, speaking: false, voice: null, broken: false };
try { l1Listen.on = localStorage.getItem('l1ListenOn') === '1'; l1Listen.music = localStorage.getItem('l1MusicOn') === '1'; } catch (e) {}

function l1ListenVoice() {
    if (typeof speechSynthesis === 'undefined') return null;
    var vs = speechSynthesis.getVoices() || [], ar = vs.filter(function(v) { return /^ar/i.test(v.lang || ''); });
    var norm = function(v) { return String(v.lang).replace('_', '-').toLowerCase(); };
    return ar.filter(function(v) { return norm(v) === 'ar-eg'; })[0] || ar[0] || null;
}
function l1ListenAvailable() { return !l1Listen.broken && !!(l1Listen.voice || (l1Listen.voice = l1ListenVoice())); }

// Admin switch: gameContent/locks.feature_listen.locked = the read-aloud and music buttons are off for everyone.
function l1ListenDisabled() { return typeof isContentLocked === 'function' && isContentLocked('feature_listen'); }
// Called when the admin locks change (subscribeContentLocks): stop and refresh the buttons on screen.
function l1ListenApplyLock() {
    if (l1ListenDisabled()) l1ListenStop(true);
    var slot = document.querySelector('.l1-listen-slot');
    if (slot) slot.innerHTML = l1ListenButtonsHtml();
}

function l1ListenButtonsHtml() {
    if (l1ListenDisabled()) return '';
    var h = '';
    if (l1ListenAvailable()) h += '<button class="l1-listen-btn' + (l1Listen.on ? ' on' : '') + '" onclick="l1ListenToggle()" aria-label="اسمع الكارت">' + (l1Listen.on ? '⏹️ وقّف' : '🔊 اسمع') + '</button>';
    h += '<button class="l1-music-btn' + (l1Listen.music ? ' on' : '') + '" onclick="l1MusicToggle()" aria-label="موسيقى هادية">🎵</button>';
    return h;
}
function l1ListenSyncButtons() {
    var b = document.querySelector('.l1-listen-btn');
    if (b) { b.classList.toggle('on', l1Listen.on); b.textContent = l1Listen.on ? '⏹️ وقّف' : '🔊 اسمع'; }
    var m = document.querySelector('.l1-music-btn');
    if (m) m.classList.toggle('on', l1Listen.music);
}

function l1ListenSpeak(text) {
    if (typeof speechSynthesis === 'undefined') return;
    var tok = ++l1Listen.token, chunks = l1ListenChunks(text), i = 0;
    // Chrome drops an utterance spoken in the same moment as cancel(): wait a little after stopping.
    var busy = speechSynthesis.speaking || speechSynthesis.pending;
    speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
    function next() {
        if (tok !== l1Listen.token) return;
        if (i >= chunks.length) { l1Listen.speaking = false; l1MusicDuck(false); return; }
        var said = chunks[i++], started = 0;
        var u = new SpeechSynthesisUtterance(said);
        u.lang = (l1Listen.voice && l1Listen.voice.lang) || 'ar-EG';
        if (l1Listen.voice) u.voice = l1Listen.voice;
        u.rate = 0.92;
        u.onstart = function() { started = Date.now(); };
        u.onend = u.onerror = function() {
            if (tok !== l1Listen.token) return;
            if (l1ListenSilent(said, started)) { l1ListenBroken(); return; }
            setTimeout(next, 120);
        };
        speechSynthesis.speak(u);
    }
    l1Listen.speaking = true;
    l1MusicDuck(true);
    setTimeout(next, busy ? 150 : 30);
}
// A voice that is listed but not installed "finishes" long sentences at once and says nothing
// (seen with macOS Majed: 92 ms for a 100-letter sentence). Real speech is under ~25 letters a second.
function l1ListenSilent(text, started) {
    return text.length >= 30 && (!started || Date.now() - started < text.length * 15);
}
function l1ListenBroken() {
    l1Listen.broken = true;
    l1Listen.on = false;
    try { localStorage.setItem('l1ListenOn', '0'); } catch (e) {}
    l1ListenStop(false);
    var slot = document.querySelector('.l1-listen-slot');
    if (slot) slot.innerHTML = l1ListenButtonsHtml();
    if (typeof showToast === 'function') showToast('الموبايل ده مفيهوش صوت عربي جاهز 😕 نزّل الصوت العربي من الإعدادات (تحويل النص لكلام) وجرّب تاني', 'warning');
}
function l1ListenStop(all) {
    l1Listen.token++;
    l1Listen.speaking = false;
    l1Listen.lastKey = null;
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (e) {}
    l1MusicDuck(false);
    if (all) l1MusicStop();
}

// Called by l1RenderLearn after every render. Re-renders of the same card (e.g. after answering a check) are not re-read.
function l1ListenOnCard() {
    if (l1ListenDisabled()) return;
    if (l1Listen.music) l1MusicStart();
    if (!l1Listen.on || !l1ListenAvailable()) return;
    var key = l1State.subject + ':' + l1State.station + ':' + l1State.cardIdx;
    if (key === l1Listen.lastKey) return;
    l1Listen.lastKey = key;
    l1ListenSpeak(l1ListenText(l1Station(l1State.station).cards[l1State.cardIdx]));
}
function l1ListenToggle() {
    l1Listen.on = !l1Listen.on;
    try { localStorage.setItem('l1ListenOn', l1Listen.on ? '1' : '0'); } catch (e) {}
    if (l1Listen.on) { l1Listen.lastKey = null; l1ListenOnCard(); } else l1ListenStop(false);
    l1ListenSyncButtons();
}

// ---------- calm music: a slow pad made with Web Audio (no files) ----------
var l1Music = { ctx: null, master: null, filter: null, timer: 0, step: 0, playing: false };
var L1_PAD_CHORDS = [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [196.00, 261.63, 329.63], [196.00, 246.94, 293.66]];
var L1_MUSIC_VOL = 0.05;

function l1MusicChord() {
    var m = l1Music, ctx = m.ctx, t = ctx.currentTime, notes = L1_PAD_CHORDS[m.step++ % L1_PAD_CHORDS.length];
    notes.forEach(function(f, k) {
        [0, 4].forEach(function(det) {
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = k === 0 ? 'triangle' : 'sine';
            o.frequency.value = f; o.detune.value = det;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.18, t + 1.8);
            g.gain.linearRampToValueAtTime(0.12, t + 4.5);
            g.gain.linearRampToValueAtTime(0, t + 7);
            o.connect(g); g.connect(m.filter);
            o.start(t); o.stop(t + 7.2);
        });
    });
}
function l1MusicStart() {
    var m = l1Music;
    if (m.playing) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
        if (!m.ctx) {
            m.ctx = new AC();
            m.filter = m.ctx.createBiquadFilter(); m.filter.type = 'lowpass'; m.filter.frequency.value = 900;
            m.master = m.ctx.createGain(); m.master.gain.value = 0;
            m.filter.connect(m.master); m.master.connect(m.ctx.destination);
        }
        if (m.ctx.state === 'suspended') m.ctx.resume();
        m.playing = true;
        m.master.gain.cancelScheduledValues(m.ctx.currentTime);
        m.master.gain.linearRampToValueAtTime(l1Listen.speaking ? L1_MUSIC_VOL / 2 : L1_MUSIC_VOL, m.ctx.currentTime + 1.5);
        l1MusicChord();
        m.timer = setInterval(l1MusicChord, 6000);
    } catch (e) { m.playing = false; }
}
function l1MusicStop() {
    var m = l1Music;
    if (!m.playing) return;
    m.playing = false;
    clearInterval(m.timer);
    try {
        m.master.gain.cancelScheduledValues(m.ctx.currentTime);
        m.master.gain.setValueAtTime(m.master.gain.value, m.ctx.currentTime);
        m.master.gain.linearRampToValueAtTime(0, m.ctx.currentTime + 1.5);
    } catch (e) {}
}
function l1MusicDuck(down) {
    var m = l1Music;
    if (!m.playing) return;
    try { m.master.gain.linearRampToValueAtTime(down ? L1_MUSIC_VOL / 2 : L1_MUSIC_VOL, m.ctx.currentTime + 0.6); } catch (e) {}
}
function l1MusicToggle() {
    l1Listen.music = !l1Listen.music;
    try { localStorage.setItem('l1MusicOn', l1Listen.music ? '1' : '0'); } catch (e) {}
    if (l1Listen.music) l1MusicStart(); else l1MusicStop();
    l1ListenSyncButtons();
}

// ---------- stop when leaving ----------
if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function() { if (document.hidden) l1ListenStop(true); });
}
if (typeof speechSynthesis !== 'undefined' && speechSynthesis.addEventListener) {
    // Voices arrive late on Chrome/Android: show the button once they do.
    speechSynthesis.addEventListener('voiceschanged', function() {
        if (l1Listen.voice) return;
        l1Listen.voice = l1ListenVoice();
        var nav = document.querySelector('.l1-listen-slot');
        if (nav && l1Listen.voice) nav.innerHTML = l1ListenButtonsHtml();
    });
}
if (typeof showScreen === 'function') (function(prev) {
    showScreen = function(id) {
        if (id !== 'l1-lesson-screen') l1ListenStop(true);
        return prev.apply(this, arguments);
    };
})(showScreen);
