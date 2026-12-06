/*
 * level1-arcade-behavior.js
 * Level 1 «سلوكيات - نور وملح»: the new canvas arcades of the behaviour stations.
 *   calmHeart (0), leakyShip (2), freeHeart (3), willGym (4), lightCity (5), saltEarth (5)
 * Independent IIFEs on the shared kit (L1_ARCADE._kit). Must load after level1-arcade.js.
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 */

/*
 * calmHeart (L1 سلوكيات - نور وملح, station 0, lecture 1: «ازاي اعبر عن مشاعري بالشكل الصح»)
 * Adds one game to the global L1_ARCADE using the shared kit exposed by level1-arcade.js.
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text comes from the game's data; only generic UI strings live here.
 * Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt;
    var block = K.block, inRect = K.inRect, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var copticCross = K.copticCross, figure = K.figure, emojiSprite = K.emojiSprite;
    var createCore = K.createCore;

    /* ============================================================ local helpers */
    // Exact best score for combo hits arriving in a fixed order (mirrors k.hit's multiplier).
    function seqMax(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0;
        for (var i = 0; i < list.length; i++) s += list[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function mixA(hex, a) {
        var h = String(hex).replace('#', '');
        if (h.length !== 6) return hex;
        return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + clamp(a, 0, 1) + ')';
    }
    function chip(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    // Parchment speech bubble whose tail points at (x, y).
    function speech(ctx, s, x, y, maxW, size, W, a) {
        s = plain(s);
        if (!s) return;
        ctx.save();
        ctx.globalAlpha = a == null ? 1 : clamp(a, 0, 1);
        ctx.font = font(size, 800);
        var lines = K.wrap(ctx, s, maxW), w = 0, i;
        if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        var lh = size * 1.4, bw = w + size * 1.6, bh = lines.length * lh + size * 0.9;
        var bx = clamp(x - bw / 2, 6, W - bw - 6), by = y - 12 - bh;
        if (by < 50) by = 50;
        var tx = clamp(x, bx + 14, bx + bw - 14);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, bx + 2, by + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = '#fbf1d8'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx - 7, by + bh - 1); ctx.lineTo(x, Math.max(y, by + bh + 4)); ctx.lineTo(tx + 7, by + bh - 1); ctx.closePath();
        ctx.fillStyle = '#fbf1d8'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbf1d8'; ctx.fillRect(tx - 6, by + bh - 3, 12, 3);
        var ty = by + size * 0.45 + lh / 2;
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], bx + bw / 2, ty + i * lh, font(size, 800), C.ink);
        ctx.restore();
    }
    function emoji(ctx, k, e, x, y, size) {
        if (!e) return;
        var c = emojiSprite(e, Math.max(8, size), k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    function dist2(ax, ay, bx, by) { return (ax - bx) * (ax - bx) + (ay - by) * (ay - by); }
    // Coptic church silhouette: nave, dome, two bell towers, gold crosses.
    function chapel(x, cx, gy, s, col) {
        x.fillStyle = col;
        x.fillRect(cx - s * 0.45, gy - s * 0.55, s * 0.9, s * 0.55);
        x.beginPath(); x.arc(cx, gy - s * 0.55, s * 0.3, Math.PI, 0); x.fill();
        x.fillRect(cx - s * 0.64, gy - s * 0.82, s * 0.17, s * 0.82); x.fillRect(cx + s * 0.47, gy - s * 0.82, s * 0.17, s * 0.82);
        x.beginPath(); x.arc(cx - s * 0.555, gy - s * 0.82, s * 0.085, Math.PI, 0); x.arc(cx + s * 0.555, gy - s * 0.82, s * 0.085, Math.PI, 0); x.fill();
        copticCross(x, cx, gy - s * 0.97, s * 0.08, C.gold, 'rgba(40,20,0,0.5)', 1);
        copticCross(x, cx - s * 0.555, gy - s * 0.97, s * 0.05, C.gold);
        copticCross(x, cx + s * 0.555, gy - s * 0.97, s * 0.05, C.gold);
    }

    /* ======================================================================
     * calmHeart -- ترمومتر المشاعر (يو ١١: ٣٥، مز ٦٢: ٨، في ٤: ٦-٧)
     * Phase 1 «اعرف مشاعرك»: a situation card drops in and four floating feeling
     *   faces drift below it; tap the feeling that fits before the card's timer runs
     *   out (Emotional Awareness: what do I feel, and why?). Time per card shrinks and
     *   the faces drift wider. Wrong face = a life; timeout breaks the combo.
     * Phase 2 «خد نفس»: provocations push an anger thermometer up. Press and hold to
     *   breathe in (the circle grows), release inside the gold band, then let it breathe
     *   out. Three deep breaths per wave cool the thermometer; then "step away" and
     *   choose the «أنا حاسس...» I-message bubble over the «إنت...» attack. Boiling over
     *   costs a life. Space bar also works for breathing.
     * Phase 3 «حوّل المشاعر لأفعال» (twist): feelings fall; drag each into its healthy
     *   action bin (sad / angry / happy). Dark traps (bottling up, exploding at people)
     *   drift across and swallow feelings left alone; dropping one into a trap costs a
     *   life. Feelings left to reach the floor get bottled up. Every correct route fills
     *   the golden prayer orb; tapping it when full pours every falling feeling into
     *   prayer (counted as routed) and calms the traps. Bins shuffle between waves.
     * Checkpoints: after phase 1 (reward: cooler start + a heart back) and after
     *   phase 2 (reward: prayer orb starts full + a heart back).
     * Data: feelings[4]{e, t, say, c}, situations[{e, t, f}], ask,
     *       taunts[], words[{taunt, i, you}], breath{hold, out, away, words, boil, short, long},
     *       moods[5] (calm -> boiling), actions[3]{e, t, f}, flows[{e, t, a}],
     *       traps[2]{e, t, say}, prayer{e, hint, verse, ref}, keptSay, dragHint,
     *       rewards[2], winTitle, loseTitle, questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.calmHeart = function (host, data, api) {
        data = data || {};
        var FCOL = ['#e8a917', '#d9453a', '#2f7fc1', '#7d5fb0'];
        var FEEL = (data.feelings || []).filter(function (f) { return f && f.e && f.t; }).slice(0, 4).map(function (f, i) {
            return { e: plain(f.e), t: plain(f.t), say: plain(f.say || f.t), c: f.c || FCOL[i] };
        });
        while (FEEL.length < 4) FEEL.push({ e: ['😄', '😠', '😢', '😨'][FEEL.length], t: '…', say: '…', c: FCOL[FEEL.length] });
        var SIT = (data.situations || []).filter(function (s) { return s && s.t && typeof s.f === 'number' && s.f >= 0 && s.f < 4; })
            .map(function (s) { return { e: plain(s.e || ''), t: plain(s.t), f: s.f | 0 }; });
        if (!SIT.length) SIT = [{ e: '🙂', t: '…', f: 0 }];
        var TAUNT = strList(data.taunts);
        var WORDS = (data.words || []).filter(function (w) { return w && w.i && w.you; })
            .map(function (w) { return { taunt: plain(w.taunt || ''), i: plain(w.i), you: plain(w.you) }; });
        if (!WORDS.length) WORDS = [{ taunt: '', i: '…', you: '…' }];
        var BR = data.breath || {};
        var MOODS = strList(data.moods);
        if (MOODS.length < 5) MOODS = ['😌', '🙂', '😐', '😠', '😡'];
        var ACT = (data.actions || []).filter(function (a) { return a && a.t; }).slice(0, 3)
            .map(function (a) { return { e: plain(a.e || ''), t: plain(a.t), f: plain(a.f || '') }; });
        while (ACT.length < 3) ACT.push({ e: '✨', t: '…', f: '' });
        var FLOW = (data.flows || []).filter(function (it) { return it && it.t && typeof it.a === 'number' && it.a >= 0 && it.a < 3; })
            .map(function (it) { return { e: plain(it.e || ''), t: plain(it.t), a: it.a | 0 }; });
        if (!FLOW.length) FLOW = [{ e: '😢', t: '…', a: 0 }, { e: '😠', t: '…', a: 1 }, { e: '😄', t: '…', a: 2 }];
        var TRAP = (data.traps || []).filter(function (t) { return t && t.t; }).slice(0, 2)
            .map(function (t) { return { e: plain(t.e || ''), t: plain(t.t), say: plain(t.say || '') }; });
        while (TRAP.length < 2) TRAP.push({ e: TRAP.length ? '💥' : '🤐', t: '…', say: '' });
        var PRAY = data.prayer || {}, PRAY_E = plain(PRAY.e || '🙏');
        var RW = strList(data.rewards);

        /* ---- tuning (also drives the exact raw max) */
        var N1 = Math.min(8, SIT.length), P1 = 10;
        var WAVES2 = 3, BREATHS = 3, PB = 8, PW = 12;
        var INH = 1.6, EXH = 1.25, BAND0 = 0.8, BAND1 = 1.15, OVER = 1.38, COOL = 26;
        var RISE = [2.2, 2.9, 3.4], TAUNT_EVERY = [4.4, 3.6, 3.0], TAUNT_HEAT = [9, 11, 13];
        var W3 = [4, 4, 4], N3 = W3[0] + W3[1] + W3[2], P3 = 10, NEED = 4;
        var SPAWN3 = [1.9, 1.6, 1.35], FALL3 = [0.1, 0.13, 0.165];
        var PLAN = [], pi;
        for (pi = 0; pi < N1; pi++) PLAN.push(P1);
        for (pi = 0; pi < WAVES2; pi++) { for (var b = 0; b < BREATHS; b++) PLAN.push(PB); PLAN.push(PW); }
        for (pi = 0; pi < N3; pi++) PLAN.push(P3);

        var S = { ph: 0, g: null, bgs: [], boon1: false, boon2: false, over: false };
        // k.after, but never fires once the game is over (timers still tick during the finale).
        function later(k, sec, fn) { k.after(sec, function () { if (!S.over) fn(); }); }

        /* ---- plans */
        function planSituations() {
            var groups = [[], [], [], []], out = [], i;
            shuffle(SIT).forEach(function (s) { groups[s.f].push(s); });
            for (i = 0; out.length < N1 && i < 40; i++) { var gq = groups[i % 4]; if (gq.length) out.push(gq.shift()); }
            return shuffle(out);
        }
        function planFlows() {
            var groups = [[], [], []], src = [], out = [], i;
            FLOW.forEach(function (it) { groups[it.a].push(it); });
            for (i = 0; i < 3; i++) groups[i] = shuffle(groups[i]);
            var idx = [0, 0, 0];
            for (i = 0; out.length < N3 && i < 200; i++) {
                var a = i % 3, gq = groups[a];
                if (!gq.length) continue;
                out.push(gq[idx[a] % gq.length]); idx[a]++;
            }
            while (out.length < N3) out.push(FLOW[out.length % FLOW.length]);
            // shuffle inside each wave so the three feelings mix
            var pos = 0;
            for (i = 0; i < W3.length; i++) { var part = shuffle(out.slice(pos, pos + W3[i])); for (var j = 0; j < part.length; j++) src.push(part[j]); pos += W3[i]; }
            return src;
        }

        /* ---- geometry */
        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.1, u = Math.min(W, H), g = { W: W, H: H, land: land, u: u };
            // phase 1
            g.cw = land ? Math.min(W * 0.6, 520) : Math.min(W - 24, 430);
            g.ch = land ? clamp(H * 0.22, 74, 104) : clamp(H * 0.16, 84, 116);
            g.cy = 58 + g.ch / 2;
            g.fr = land ? clamp(H * 0.115, 30, 52) : clamp(Math.min(W * 0.14, H * 0.08), 32, 54);
            g.slots = [];
            if (land) {
                var sp = Math.min(W * 0.19, 170), fy = H - g.fr - 34;
                for (var i = 0; i < 4; i++) g.slots.push({ x: W / 2 + (1.5 - i) * sp, y: fy });
            } else {
                var y2 = H - g.fr - 36, y1 = y2 - (g.fr * 2 + 40);
                g.slots = [{ x: W * 0.72, y: y1 }, { x: W * 0.28, y: y1 }, { x: W * 0.72, y: y2 }, { x: W * 0.28, y: y2 }];
            }
            var fTop = g.slots[0].y - g.fr - 10, cBot = g.cy + g.ch / 2;
            g.mr = clamp((fTop - cBot) * 0.3, 0, land ? 34 : 46);
            g.my = (fTop + cBot) / 2 - 8;
            // phase 2
            g.tx = land ? W * 0.88 : W - 30;
            g.ttop = land ? 70 : 74;
            g.tbot = land ? H - 46 : H * 0.6;
            g.bx = land ? W * 0.48 : W * 0.44;
            g.by = land ? H * 0.5 : H * 0.36;
            g.r1 = land ? clamp(H * 0.19, 50, 110) : clamp(Math.min(W * 0.22, H * 0.15), 52, 110);
            g.r0 = g.r1 * 0.34;
            g.px = land ? W * 0.15 : W * 0.2;
            g.py = land ? H - 30 : H - 34;
            g.ph = land ? clamp(H * 0.2, 54, 90) : clamp(H * 0.13, 56, 90);
            if (land) {
                var ow = Math.min(W * 0.32, 300), oh = clamp(H * 0.17, 54, 76);
                g.opts = [{ x: W * 0.3 - ow / 2, y: H * 0.79 - oh / 2, w: ow, h: oh }, { x: W * 0.66 - ow / 2, y: H * 0.79 - oh / 2, w: ow, h: oh }];
            } else {
                var pw = W - 36, phh = clamp(H * 0.1, 56, 78), oy = H * 0.66;
                g.opts = [{ x: 18, y: oy, w: pw, h: phh }, { x: 18, y: oy + phh + 14, w: pw, h: phh }];
            }
            // phase 3
            g.bh = clamp(H * 0.15, 64, 92);
            g.bw = Math.min((W - 16 * 4) / 3, 210);
            g.bgap = (W - g.bw * 3) / 4;
            g.bY = H - g.bh - 10;
            g.ir = clamp(u * 0.072, 24, 36);
            g.landY = g.bY - g.ir * 0.3;
            g.trR = clamp(u * 0.068, 24, 36);
            g.trY = [g.bY * 0.5 + 20, g.bY * 0.74 + 10];
            g.ox = W / 2; g.oy = 68; g.or = 20;
            g.y0 = g.oy + g.or + g.ir + 6;
            return g;
        }
        function binX(slot) { var g = S.g; return g.bgap + slot * (g.bw + g.bgap) + g.bw / 2; }
        function layout(k) {
            S.g = G(k); S.bgs = [];
            if (S.p3) for (var i = 0; i < S.p3.bins.length; i++) { var bn = S.p3.bins[i]; bn.x = bn.tx = binX(bn.slot); }
        }
        function bgFor(k, n) {
            if (S.bgs[n]) return S.bgs[n];
            var g = S.g, W = g.W, H = g.H;
            S.bgs[n] = layer(W, H, k.dpr, function (x) {
                var sky = [['#ffe3b8', '#fbd0a0', '#f2b98a'], ['#3b3566', '#6b4f7a', '#b46a62'], ['#0f1638', '#1f2858', '#2f3b6e']][n];
                x.fillStyle = vgrad(x, 0, H, sky); x.fillRect(0, 0, W, H);
                var r = seeded(7 + n), i;
                if (n === 2) {
                    x.fillStyle = '#fff';
                    for (i = 0; i < 40; i++) { x.globalAlpha = 0.3 + r() * 0.6; x.beginPath(); circ(x, r() * W, r() * H * 0.6, 0.5 + r() * 1.2); x.fill(); }
                    x.globalAlpha = 1;
                } else {
                    for (i = 0; i < 4; i++) {
                        var cx = r() * W, cy = 60 + r() * H * 0.3, s = 30 + r() * 40;
                        x.fillStyle = n === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(255,220,230,0.12)';
                        x.beginPath(); ell(x, cx, cy, s, s * 0.32); ell(x, cx - s * 0.4, cy + 3, s * 0.5, s * 0.25); ell(x, cx + s * 0.45, cy + 3, s * 0.45, s * 0.22); x.fill();
                    }
                }
                var gy = n === 2 ? g.bY + g.bh * 0.35 : H * 0.97;
                chapel(x, W * (n === 1 ? 0.2 : 0.82), gy, Math.min(W, H) * 0.22, n === 0 ? 'rgba(160,100,70,0.28)' : 'rgba(10,10,30,0.45)');
                x.fillStyle = n === 0 ? 'rgba(120,80,40,0.18)' : (n === 1 ? 'rgba(20,10,30,0.35)' : 'rgba(30,70,40,0.75)');
                x.beginPath(); x.moveTo(0, gy); x.quadraticCurveTo(W * 0.5, gy - 18, W, gy); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
            });
            return S.bgs[n];
        }

        /* ================================================== phase 1: اعرف مشاعرك */
        function startP1(k) {
            S.ph = 1;
            S.p1 = { plan: planSituations(), i: -1, cur: null, faces: [], mood: '', moodT: 0, active: false };
            k.phaseCard(1);
            later(k, 1.0, function () { k.fact(3.6); });
            later(k, 4.7, function () { S.p1.active = true; nextSit(k); });
        }
        function nextSit(k) {
            var p = S.p1;
            p.i++;
            if (p.i >= p.plan.length) { endP1(k); return; }
            var lim = lerp(4.8, 2.9, p.plan.length > 1 ? p.i / (p.plan.length - 1) : 0);
            p.cur = { s: p.plan[p.i], t: 0, lim: lim, st: 'in', tick: 0 };
            var order = shuffle([0, 1, 2, 3]);
            p.faces = [];
            for (var j = 0; j < 4; j++) p.faces.push({ f: order[j], slot: j, st: 'live', t: 0, ph: rand(0, TAU) });
            p.mood = '🤔'; p.moodT = 0;
            k.sfx('whoosh');
        }
        function facePos(k, fc) {
            var g = S.g, s = g.slots[fc.slot], p = S.p1;
            var drift = g.fr * (0.1 + 0.55 * (p.plan.length > 1 ? p.i / (p.plan.length - 1) : 0));
            return { x: s.x + Math.sin(k.t * 1.3 + fc.ph) * drift, y: s.y + Math.cos(k.t * 1.05 + fc.ph * 2) * drift * 0.5 };
        }
        function tapFace(k, fc) {
            var p = S.p1, c = p.cur, pos = facePos(k, fc), g = S.g;
            if (!c || (c.st !== 'in' && c.st !== 'live')) return;
            if (fc.f === c.s.f) {
                c.st = 'good'; c.t = 0; fc.st = 'good'; fc.t = 0;
                for (var i = 0; i < p.faces.length; i++) if (p.faces[i] !== fc) { p.faces[i].st = 'fade'; p.faces[i].t = 0; }
                k.hit(P1, pos.x, pos.y - g.fr - 14, { text: FEEL[fc.f].e + ' ' });
                k.emit(pos.x, pos.y, 18, { colors: [FEEL[fc.f].c, '#fff', C.goldL] });
                k.pop(k.W / 2, g.my + g.mr + 18, FEEL[fc.f].say, '#fff', 17);
                p.mood = FEEL[fc.f].e; p.moodT = 0;
                later(k, 0.75, function () { nextSit(k); });
            } else {
                c.st = 'bad'; c.t = 0; fc.st = 'bad'; fc.t = 0;
                hintRight(p);
                if (k.loseLife(pos.x, pos.y - g.fr - 14, '✖') <= 0) { loseGame(k); return; }
                later(k, 1.15, function () { nextSit(k); });
            }
        }
        function hintRight(p) {
            for (var i = 0; i < p.faces.length; i++) {
                var f = p.faces[i];
                if (f.f === p.cur.s.f) { f.st = 'hint'; f.t = 0; } else if (f.st === 'live') { f.st = 'fade'; f.t = 0; }
            }
        }
        function updP1(k, dt) {
            var p = S.p1;
            if (!p || !p.active) return;
            p.moodT += dt;
            for (var i = 0; i < p.faces.length; i++) p.faces[i].t += dt;
            var c = p.cur;
            if (!c) return;
            c.t += dt;
            if (c.st === 'in' && c.t >= 0.3) { c.st = 'live'; c.t = 0.3; }
            if (c.st === 'live') {
                var left = c.lim + 0.3 - c.t;
                if (left < 1.5 && Math.floor(left * 2) !== c.tick) { c.tick = Math.floor(left * 2); k.sfx('tick'); }
                if (left <= 0) {
                    c.st = 'late'; c.t = 0;
                    hintRight(p);
                    k.breakCombo();
                    k.pop(k.W / 2, S.g.cy + S.g.ch / 2 + 16, '⏰', '#ffd0c0', 22);
                    k.sfx('bad');
                    later(k, 1.0, function () { nextSit(k); });
                }
            }
        }
        function endP1(k) {
            S.p1.active = false; S.p1.cur = null; S.p1.faces = [];
            later(k, 0.7, function () { k.checkpoint(function () { startP2(k); }); });
        }
        function drawP1(k, ctx, W, H) {
            var p = S.p1, g = S.g, i;
            if (!p) return;
            // mirror: "what am I feeling?"
            if (g.mr > 16 && p.active) {
                var mb = p.moodT < 0.35 ? eob(p.moodT / 0.35) : 1;
                ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); circ(ctx, W / 2, g.my, g.mr + 6); ctx.fill();
                ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke();
                ctx.save(); ctx.translate(W / 2, g.my); ctx.scale(mb, mb);
                emoji(ctx, k, p.mood, 0, 0, g.mr * 1.15);
                ctx.restore();
                if (data.ask && (!p.cur || p.cur.st === 'live' || p.cur.st === 'in')) chip(ctx, plain(data.ask), W / 2, g.my + g.mr + 18, 13, 'rgba(91,50,18,0.85)', '#ffe9b8');
            }
            // situation card
            var c = p.cur;
            if (c) {
                var a = 1, oy = 0, ox = 0;
                if (c.st === 'in') oy = -(1 - eob(c.t / 0.3)) * 80;
                else if (c.st === 'good') { oy = -eo(c.t / 0.5) * 50; a = 1 - c.t / 0.6; }
                else if (c.st === 'bad' || c.st === 'late') { ox = Math.sin(c.t * 50) * 6 * clamp(1 - c.t / 0.5, 0, 1); a = 1 - clamp((c.t - 0.7) / 0.35, 0, 1); }
                if (a > 0) {
                    var cx = W / 2 + ox, cy = g.cy + oy, w = g.cw, h = g.ch;
                    ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
                    ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(ctx, cx - w / 2 + 2, cy - h / 2 + 4, w, h, 14); ctx.fill();
                    ctx.fillStyle = '#fdf6e6'; rr(ctx, cx - w / 2, cy - h / 2, w, h, 14); ctx.fill();
                    ctx.strokeStyle = c.st === 'good' ? '#2e8b57' : (c.st === 'bad' || c.st === 'late' ? '#c0392b' : C.red); ctx.lineWidth = 2.2; ctx.stroke();
                    var er = h * 0.3;
                    ctx.fillStyle = 'rgba(226,179,77,0.25)'; ctx.beginPath(); circ(ctx, cx + w / 2 - er - 10, cy - 2, er); ctx.fill();
                    emoji(ctx, k, c.s.e, cx + w / 2 - er - 10, cy - 2, er * 1.2);
                    block(ctx, c.s.t, cx - er - 2, cy - 4, w - er * 2 - 34, h - 26, clamp(h * 0.19, 14, 19), 800, C.ink, 3);
                    if (c.st === 'live' || c.st === 'in') {
                        var left = clamp(1 - (c.t - 0.3) / c.lim, 0, 1);
                        ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(cx - w / 2 + 14, cy + h / 2 - 9, w - 28, 4);
                        ctx.fillStyle = left > 0.35 ? C.gold : '#e0443a';
                        ctx.fillRect(cx - w / 2 + 14 + (w - 28) * (1 - left), cy + h / 2 - 9, (w - 28) * left, 4);
                    }
                    ctx.restore();
                }
            }
            // feeling faces
            for (i = 0; i < p.faces.length; i++) {
                var fc = p.faces[i], pos = facePos(k, fc), F = FEEL[fc.f], fa = 1, sc = 1, sx = 0;
                if (c && c.st === 'in') sc = eob(clamp((c.t - i * 0.04) / 0.3, 0, 1));
                if (fc.st === 'good') { sc = 1 + 0.25 * eob(clamp(fc.t / 0.3, 0, 1)); fa = 1 - clamp((fc.t - 0.45) / 0.3, 0, 1); }
                else if (fc.st === 'fade') fa = clamp(1 - fc.t / 0.3, 0.12, 1);
                else if (fc.st === 'bad') { sx = Math.sin(fc.t * 55) * 6 * clamp(1 - fc.t / 0.5, 0, 1); fa = 1 - clamp((fc.t - 0.8) / 0.3, 0, 1); }
                else if (fc.st === 'hint') sc = 1 + Math.sin(fc.t * 12) * 0.06;
                if (fa <= 0 || sc <= 0) continue;
                ctx.save(); ctx.globalAlpha = clamp(fa, 0, 1); ctx.translate(pos.x + sx, pos.y); ctx.scale(sc, sc);
                var r = g.fr;
                ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); circ(ctx, 2, 5, r); ctx.fill();
                var gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
                gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, mixA(F.c, 0.55));
                ctx.fillStyle = gr; ctx.beginPath(); circ(ctx, 0, 0, r); ctx.fill();
                ctx.strokeStyle = fc.st === 'hint' ? '#2e8b57' : (fc.st === 'bad' ? '#c0392b' : F.c); ctx.lineWidth = fc.st === 'hint' ? 5 : 3; ctx.stroke();
                emoji(ctx, k, F.e, 0, -1, r * 1.05);
                ctx.restore();
                ctx.globalAlpha = clamp(fa, 0, 1);
                chip(ctx, F.t, pos.x + sx, pos.y + g.fr + 14, 13, mixA(F.c, 0.92), '#fff', 'rgba(255,255,255,0.6)');
                ctx.globalAlpha = 1;
            }
        }

        /* ===================================================== phase 2: خد نفس */
        function startP2(k) {
            S.ph = 2;
            S.p2 = { wave: -1, temp: S.boon1 ? 20 : 38, mode: 'idle', mt: 0, good: 0, bst: 'ready', holdT: 0, exT: 0, fEnd: 0, failT: 0,
                taunts: [], tauntT: 0, pair: null, opts: [], pick: -1, steamT: 0, keyHold: false, hinted: false, pairs: shuffle(WORDS), tq: shuffle(TAUNT), tqi: 0 };
            k.phaseCard(2);
            later(k, 1.0, function () { k.fact(3.6); });
            later(k, 4.7, function () { nextWave2(k); });
        }
        function addTaunt(k, s) {
            var p = S.p2;
            if (!s) { if (!p.tq.length) return; s = p.tq[p.tqi % p.tq.length]; p.tqi++; }
            p.taunts = [{ s: s, t: 0 }];
            p.temp = Math.min(100, p.temp + TAUNT_HEAT[Math.max(0, p.wave)]);
            k.shake(3, 0.18);
            k.sfx('thud');
        }
        function nextWave2(k) {
            var p = S.p2;
            p.wave++;
            if (p.wave >= WAVES2) { endP2(k); return; }
            p.pair = p.pairs[p.wave % p.pairs.length];
            p.temp = Math.max(p.wave === 0 ? p.temp : 0, (S.boon1 ? 28 : 42) + p.wave * 4);
            p.mode = 'breathe'; p.mt = 0; p.good = 0; p.bst = 'ready'; p.holdT = 0; p.tauntT = 0;
            addTaunt(k, p.pair.taunt);
        }
        function breatheIn(k) {
            var p = S.p2;
            if (!p || p.mode !== 'breathe') return;
            if (p.bst === 'ready') { p.bst = 'in'; p.holdT = 0; k.sfx('tap'); }
        }
        function breatheOut(k) {
            var p = S.p2, g = S.g;
            if (!p || p.mode !== 'breathe' || p.bst !== 'in') return;
            var f = p.holdT / INH;
            if (f >= BAND0 && f <= BAND1 + 0.06) {
                p.bst = 'out'; p.exT = 0; p.fEnd = Math.min(f, BAND1);
                p.good++;
                p.temp = Math.max(0, p.temp - COOL);
                k.hit(PB, g.bx, g.by - g.r1 * 1.25, { text: '🌬️ ' });
                k.emit(g.bx, g.by, 18, { colors: ['#bfe6ff', '#ffffff', '#9dffb0'], grav: -60, up: 10 });
            } else {
                failBreath(k, f < BAND0 ? (BR.short || '…') : (BR.long || '…'));
            }
        }
        function failBreath(k, label) {
            var p = S.p2, g = S.g;
            p.bst = 'fail'; p.failT = 0; p.fEnd = clamp(p.holdT / INH, 0, OVER);
            k.breakCombo();
            k.pop(g.bx, g.by - g.r1 * 1.25, label, '#ffd0c0', 16);
            k.sfx('bad');
        }
        function boil(k) {
            var p = S.p2, g = S.g;
            k.emit(g.tx, g.ttop, 30, { colors: ['#ffffff', '#ffd0c0', '#ff7b6b'], dir: -Math.PI / 2, spread: 0.9, vmin: 120, vmax: 300, grav: -40 });
            k.pop(g.bx, g.by, BR.boil || '💥', '#ffb0a0', 22);
            p.temp = 55;
            if (p.bst === 'in') { p.bst = 'fail'; p.failT = 0; p.fEnd = clamp(p.holdT / INH, 0, OVER); }
            if (k.loseLife(g.tx, g.ttop + 20, '') <= 0) loseGame(k);
        }
        function startWords(k) {
            var p = S.p2, g = S.g, sides = shuffle([0, 1]);
            p.mode = 'words'; p.mt = 0; p.pick = -1; p.taunts = [];
            p.opts = [{ s: p.pair.i, good: true, slot: sides[0], st: 'live', t: 0 }, { s: p.pair.you, good: false, slot: sides[1], st: 'live', t: 0 }];
            if (BR.words) k.pop(k.W / 2, g.opts[0].y - 22, BR.words, '#ffe7a3', 16);
            k.sfx('page');
        }
        function pickWord(k, o) {
            var p = S.p2, r = S.g.opts[o.slot];
            if (p.mode !== 'words' || p.pick >= 0) return;
            p.pick = o.slot; o.st = o.good ? 'good' : 'bad'; o.t = 0;
            if (o.good) {
                k.hit(PW, r.x + r.w / 2, r.y - 10, { text: '💬 ' });
                k.emit(r.x + r.w / 2, r.y + r.h / 2, 22, { colors: ['#9dffb0', '#fff', C.goldL] });
                k.glyphBurst(r.x + r.w / 2, r.y + r.h / 2, 5);
                p.temp = Math.max(0, p.temp - 30);
            } else {
                k.breakCombo();
                k.pop(r.x + r.w / 2, r.y - 10, '💢', '#ffb0a0', 24);
                k.sfx('bad'); k.shake(6, 0.25); k.flash('255,120,90', 0.3);
                p.temp = Math.min(96, p.temp + 25);
                for (var i = 0; i < p.opts.length; i++) if (p.opts[i].good) { p.opts[i].st = 'hint'; p.opts[i].t = 0; }
            }
            later(k, o.good ? 1.0 : 1.5, function () { p.mode = 'idle'; p.opts = []; later(k, 0.35, function () { nextWave2(k); }); });
        }
        function updP2(k, dt) {
            var p = S.p2, g = S.g, i;
            if (!p) return;
            p.mt += dt;
            for (i = p.taunts.length - 1; i >= 0; i--) { p.taunts[i].t += dt; if (p.taunts[i].t > 2.8) p.taunts.splice(i, 1); }
            for (i = 0; i < p.opts.length; i++) p.opts[i].t += dt;
            if (p.temp > 78) { p.steamT += dt; if (p.steamT > 0.12) { p.steamT = 0; k.emit(g.tx + rand(-4, 4), g.ttop - 6, 1, { colors: ['rgba(255,255,255,0.8)'], dir: -Math.PI / 2, spread: 0.4, vmin: 30, vmax: 70, grav: -30, up: 0.001, lmin: 0.6, lmax: 1, rmin: 3, rmax: 6 }); } }
            if (p.mode === 'breathe') {
                if (p.bst === 'in' && !k.pdown && !p.keyHold) breatheOut(k);
                var mul = S.boon1 ? 0.85 : 1;
                p.temp += RISE[p.wave] * mul * dt;
                p.tauntT += dt;
                if (p.tauntT >= TAUNT_EVERY[p.wave]) { p.tauntT = 0; addTaunt(k); }
                if (p.bst === 'in') {
                    p.holdT += dt;
                    if (p.holdT / INH >= OVER) failBreath(k, BR.long || '…');
                } else if (p.bst === 'out') {
                    p.exT += dt;
                    if (p.exT >= EXH) {
                        if (p.good >= BREATHS) { p.mode = 'away'; p.mt = 0; p.taunts = []; k.sfx('whoosh'); if (BR.away) k.pop(g.bx, g.by - g.r1 * 1.3, BR.away, '#e0f4ff', 17); }
                        else p.bst = 'ready';
                    }
                } else if (p.bst === 'fail') {
                    p.failT += dt;
                    if (p.failT >= 0.55) p.bst = 'ready';
                }
                if (p.temp >= 100) boil(k);
            } else if (p.mode === 'away') {
                p.temp = Math.max(0, p.temp - 12 * dt);
                if (p.mt >= 1.3) startWords(k);
            } else if (p.mode === 'words') {
                if (p.pick < 0 && p.mt >= 8) {
                    p.pick = 9; k.breakCombo(); k.sfx('bad');
                    for (i = 0; i < p.opts.length; i++) if (p.opts[i].good) { p.opts[i].st = 'hint'; p.opts[i].t = 0; }
                    later(k, 1.3, function () { p.mode = 'idle'; p.opts = []; nextWave2(k); });
                }
            }
            p.temp = clamp(p.temp, 0, 100);
        }
        function endP2(k) {
            S.p2.mode = 'done';
            later(k, 0.6, function () { k.checkpoint(function () { startP3(k); }); });
        }
        function bf() {
            var p = S.p2;
            if (p.bst === 'in') return p.holdT / INH;
            if (p.bst === 'out') return lerp(p.fEnd, 0, eo(p.exT / EXH));
            if (p.bst === 'fail') return lerp(p.fEnd, 0, eo(p.failT / 0.55));
            return 0;
        }
        function drawP2(k, ctx, W, H) {
            var p = S.p2, g = S.g, i;
            if (!p) return;
            var heat = p.temp / 100;
            if (heat > 0.3) { ctx.fillStyle = 'rgba(255,60,30,' + ((heat - 0.3) * 0.32) + ')'; ctx.fillRect(0, 0, W, H); }
            // thermometer
            var tw = 16, br = 17, top = g.ttop, bot = g.tbot, tx = g.tx;
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, tx - tw / 2 - 4 + 2, top - 4 + 3, tw + 8, bot - top + 8, (tw + 8) / 2); ctx.fill();
            ctx.fillStyle = '#f6f1ea'; rr(ctx, tx - tw / 2 - 4, top - 4, tw + 8, bot - top + 8, (tw + 8) / 2); ctx.fill();
            ctx.beginPath(); circ(ctx, tx, bot + br * 0.6, br + 4); ctx.fill();
            ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 1.5; ctx.stroke();
            var col = heat < 0.4 ? '#3fa9f5' : (heat < 0.7 ? '#f0a020' : '#e0443a');
            if (heat > 0.85 && Math.sin(k.rt * 16) > 0) col = '#ff8a6b';
            var fh = (bot - top) * heat;
            ctx.fillStyle = vgrad(ctx, bot - fh, bot + br, [col, '#c0392b']);
            rr(ctx, tx - tw / 2 + 2, bot - fh, tw - 4, fh + br * 0.6, (tw - 4) / 2); ctx.fill();
            ctx.fillStyle = col; ctx.beginPath(); circ(ctx, tx, bot + br * 0.6, br); ctx.fill();
            ctx.strokeStyle = 'rgba(90,50,20,0.45)'; ctx.lineWidth = 1;
            for (i = 1; i < 5; i++) { var ty = bot - (bot - top) * i / 5; ctx.beginPath(); ctx.moveTo(tx - tw / 2 - 4, ty); ctx.lineTo(tx - tw / 2 + 2, ty); ctx.stroke(); }
            ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(tx - tw / 2 + 3, top + 4, 3, bot - top - 8);
            // provoker and taunt bubble
            if (p.taunts.length && p.mode === 'breathe') {
                var tt = p.taunts[0], ta = tt.t < 0.25 ? eob(tt.t / 0.25) : clamp((2.8 - tt.t) / 0.4, 0, 1);
                figure(ctx, { x: g.px, y: g.py, h: g.ph, dir: 1, robe: '#f3ead6', mantle: '#b83a2a', hair: '#2b1a0e', arm: 2.2 + Math.sin(k.rt * 9) * 0.25, t: k.rt, dpr: k.dpr });
                speech(ctx, tt.s, g.px + g.ph * 0.15, g.py - g.ph - 4, g.land ? W * 0.26 : W * 0.56, 14, W, ta);
            }
            // breathing circle
            var away = p.mode === 'away' ? eo(clamp(p.mt / 0.6, 0, 1)) : (p.mode === 'words' || p.mode === 'idle' || p.mode === 'done' ? 1 : 0);
            var bx = g.bx + away * (g.land ? -W * 0.18 : 0), by = g.by - away * (g.land ? H * 0.12 : 0);
            var sc = 1 - away * 0.45, r0 = g.r0 * sc, r1 = g.r1 * sc;
            var f = p.mode === 'breathe' ? bf() : 0, rad = r0 + (r1 - r0) * clamp(f, 0, OVER);
            var rb0 = r0 + (r1 - r0) * BAND0, rb1 = r0 + (r1 - r0) * BAND1;
            if (p.mode === 'breathe') {
                ctx.fillStyle = 'rgba(255,215,110,0.28)';
                ctx.beginPath(); ctx.arc(bx, by, rb1, 0, TAU); ctx.arc(bx, by, rb0, 0, TAU, true); ctx.fill();
                ctx.strokeStyle = 'rgba(255,215,110,0.85)'; ctx.lineWidth = 2;
                ctx.beginPath(); circ(ctx, bx, by, rb1); ctx.stroke();
                ctx.setLineDash([6, 6]); ctx.beginPath(); circ(ctx, bx, by, rb0); ctx.stroke(); ctx.setLineDash([]);
            }
            var inBand = p.bst === 'in' && f >= BAND0 && f <= BAND1, over = p.bst === 'in' && f > BAND1;
            var dc = p.bst === 'out' ? '#7fd8a8' : (over ? '#ff8a6b' : (inBand ? '#ffe08a' : '#9fd3f5'));
            if (p.bst === 'fail') dc = '#f2a08a';
            var dg = ctx.createRadialGradient(bx - rad * 0.3, by - rad * 0.3, rad * 0.1, bx, by, rad);
            dg.addColorStop(0, '#ffffff'); dg.addColorStop(1, dc);
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); circ(ctx, bx + 2, by + 5, rad); ctx.fill();
            ctx.fillStyle = dg; ctx.beginPath(); circ(ctx, bx, by, rad); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
            var mi = clamp(Math.floor(heat * 5), 0, 4);
            emoji(ctx, k, MOODS[mi], bx, by, Math.max(26, rad * 1.05));
            if (p.mode === 'away') emoji(ctx, k, '🚶', bx + rad + 30, by + rad * 0.4, 30);
            if (p.mode === 'breathe') {
                var hy = by + r1 * OVER + 18;
                var hint = p.bst === 'out' ? (BR.out || '') : (p.bst === 'in' ? (inBand ? '✔' : '…') : (BR.hold || ''));
                if (hint) chip(ctx, hint, bx, hy, inBand ? 16 : 13.5, inBand ? 'rgba(46,139,87,0.92)' : 'rgba(40,20,60,0.78)', '#fff');
                for (i = 0; i < BREATHS; i++) {
                    var dx = bx + (i - (BREATHS - 1) / 2) * 26 * -1, dy = hy + 26;
                    ctx.fillStyle = i < p.good ? '#9dffb0' : 'rgba(255,255,255,0.25)';
                    ctx.beginPath(); circ(ctx, dx, dy, 8); ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
                }
                if (p.bst === 'ready' && p.good === 0 && p.wave === 0) {
                    var pr = 1 - (k.rt % 1.2) / 1.2;
                    ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * pr) + ')'; ctx.lineWidth = 3;
                    ctx.beginPath(); circ(ctx, bx, by, r0 + (1 - pr) * (rb1 - r0)); ctx.stroke();
                }
            }
            // I-message choice
            for (i = 0; i < p.opts.length; i++) {
                var o = p.opts[i], r = g.opts[o.slot], a = clamp(o.t / 0.3, 0, 1), sx = 0;
                if (o.st === 'bad') sx = Math.sin(o.t * 50) * 6 * clamp(1 - o.t / 0.5, 0, 1);
                ctx.save(); ctx.globalAlpha = a; ctx.translate(sx, (1 - eob(a)) * 20);
                ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, r.x + 2, r.y + 4, r.w, r.h, 16); ctx.fill();
                ctx.fillStyle = o.st === 'good' || o.st === 'hint' ? '#e4ffe8' : (o.st === 'bad' ? '#ffd9d2' : '#fdf6e6');
                rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
                ctx.strokeStyle = o.st === 'good' || o.st === 'hint' ? '#2e8b57' : (o.st === 'bad' ? '#c0392b' : C.red);
                ctx.lineWidth = o.st === 'hint' ? 3 + Math.sin(o.t * 12) : 2; ctx.stroke();
                emoji(ctx, k, '💬', r.x + r.w - 22, r.y + r.h / 2, 22);
                block(ctx, '«' + o.s + '»', r.x + (r.w - 40) / 2, r.y + r.h / 2 + 1, r.w - 56, r.h - 12, clamp(r.h * 0.24, 13, 17), 800, C.ink, 2);
                ctx.restore();
            }
        }

        /* ======================================== phase 3: حوّل المشاعر لأفعال */
        function startP3(k) {
            S.ph = 3;
            var g = S.g, bins = [];
            for (var i = 0; i < 3; i++) bins.push({ a: i, slot: i, x: binX(i), tx: binX(i), flash: 0, shake: 0 });
            S.p3 = { wave: -1, mode: 'idle', plan: planFlows(), next: 0, wnext: 0, spawnT: 0, items: [], bins: bins, drag: null,
                traps: [{ i: 0, x: g.W * 0.3, y: g.trY[0], ph: rand(0, TAU), on: true, gulp: 0 }, { i: 1, x: g.W * 0.7, y: g.trY[1], ph: rand(0, TAU), on: false, gulp: 0 }],
                meter: S.boon2 ? NEED : 0, calmT: 0, verseT: 0, glow: 0, lastX: -999 };
            k.phaseCard(3);
            later(k, 1.0, function () { k.fact(3.6); });
            later(k, 4.7, function () { nextWave3(k); });
        }
        function nextWave3(k) {
            var p = S.p3;
            p.wave++;
            if (p.wave >= W3.length) { winGame(k); return; }
            p.mode = 'play'; p.wnext = 0; p.spawnT = 0.6;
            p.traps[1].on = p.wave >= 1;
            if (p.wave === 0 && data.dragHint) k.pop(k.W / 2, S.g.bY - 30, plain(data.dragHint), '#ffe7a3', 16);
        }
        function spawn3(k) {
            var p = S.p3, g = S.g, it = p.plan[p.next++];
            var x = rand(g.ir + 14, g.W - g.ir - 14), tries = 0;
            while (Math.abs(x - p.lastX) < g.ir * 2.6 && tries++ < 8) x = rand(g.ir + 14, g.W - g.ir - 14);
            p.lastX = x;
            p.items.push({ it: it, x: x, bx: x, y: g.y0, st: 'fall', t: 0, vy: g.H * FALL3[p.wave], wob: rand(0, TAU), tx: 0, ty: 0, sc: 1 });
            p.wnext++;
            k.sfx('tap');
        }
        function liveItems() { var n = 0, p = S.p3; for (var i = 0; i < p.items.length; i++) { var s = p.items[i].st; if (s === 'fall' || s === 'drag' || s === 'bounce') n++; } return n; }
        function binAt(px, py) {
            var p = S.p3, g = S.g;
            for (var i = 0; i < p.bins.length; i++) { var b = p.bins[i]; if (inRect({ x: px, y: py }, { x: b.x - g.bw / 2, y: g.bY, w: g.bw, h: g.bh }, 10)) return b; }
            return null;
        }
        function trapAt(px, py, extra) {
            var p = S.p3, g = S.g;
            if (p.calmT > 0) return null;
            for (var i = 0; i < p.traps.length; i++) { var t = p.traps[i], r = g.trR + extra; if (t.on && dist2(px, py, t.x, t.y) < r * r) return t; }
            return null;
        }
        function chargeUp(k) {
            var p = S.p3;
            if (p.meter >= NEED) return;
            p.meter++;
            if (p.meter >= NEED) { k.sfx('power'); k.pop(S.g.ox, S.g.oy + 44, PRAY.hint || PRAY_E, C.goldL, 16); k.glyphBurst(S.g.ox, S.g.oy, 6); }
        }
        function route(k, itm, b) {
            var g = S.g;
            if (b.a === itm.it.a) {
                itm.st = 'good'; itm.t = 0; itm.tx = b.x; itm.ty = g.bY + g.bh * 0.4;
                b.flash = 1;
                k.hit(P3, b.x, g.bY - 16, { text: ACT[b.a].e + ' ' });
                k.emit(b.x, g.bY + 10, 16, { colors: ['#9dffb0', '#fff', C.goldL] });
                chargeUp(k);
            } else {
                itm.st = 'bounce'; itm.t = 0; itm.wob = 0; itm.vy = -g.H * 0.55; itm.bx = itm.x;
                b.shake = 1;
                k.breakCombo();
                k.pop(b.x, g.bY - 16, '↩', '#ffd0c0', 22);
                k.sfx('bad');
            }
        }
        function swallow(k, itm, t, byHand) {
            itm.st = 'sucked'; itm.t = 0; itm.tx = t.x; itm.ty = t.y; itm.trap = t;
            t.gulp = 1;
            k.sfx('whoosh');
            var tr = TRAP[t.i];
            if (byHand) {
                if (k.loseLife(t.x, t.y - S.g.trR - 16, tr.say || tr.t) <= 0) { loseGame(k); return; }
            } else {
                k.breakCombo();
                if (tr.say) k.pop(clamp(t.x, 90, k.W - 90), t.y - S.g.trR - 16, tr.say, '#ffc8f0', 15);
            }
        }
        function pray(k) {
            var p = S.p3, g = S.g, n = 0;
            p.meter = 0; p.calmT = 3.2; p.verseT = 0.001; p.glow = 1;
            for (var i = 0; i < p.items.length; i++) {
                var it = p.items[i];
                if (it.st !== 'fall' && it.st !== 'drag' && it.st !== 'bounce') continue;
                it.st = 'gold'; it.t = -n * 0.08; it.sx = it.x; it.sy = it.y;
                k.hit(P3, it.x, it.y - g.ir - 10, { text: PRAY_E + ' ', silent: n > 0 });
                k.emit(it.x, it.y, 10, { colors: [C.goldL, '#fff', C.gold] });
                n++;
            }
            p.drag = null;
            k.sfx('power');
            k.flash('255,230,150', 0.35);
            k.glyphBurst(g.ox, g.oy + 20, 8);
        }
        function updP3(k, dt) {
            var p = S.p3, g = S.g, i;
            if (!p) return;
            if (p.calmT > 0) p.calmT = Math.max(0, p.calmT - dt);
            if (p.verseT > 0) { p.verseT += dt; if (p.verseT > 2.8) p.verseT = 0; }
            if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 0.8);
            var spd = 0.55 + 0.25 * Math.max(0, p.wave);
            for (i = 0; i < p.traps.length; i++) {
                var t = p.traps[i], span = g.W / 2 - g.trR - 14;
                t.ph += dt * spd * (i ? 1.25 : 1) * (p.calmT > 0 ? 0.3 : 1);
                t.x = g.W / 2 + Math.sin(t.ph) * span;
                t.y = g.trY[i] + Math.sin(t.ph * 2.3) * 8;
                if (t.gulp > 0) t.gulp = Math.max(0, t.gulp - dt * 2.5);
            }
            for (i = 0; i < p.bins.length; i++) { var bn = p.bins[i]; bn.x += (bn.tx - bn.x) * Math.min(1, dt * 7); if (bn.flash > 0) bn.flash = Math.max(0, bn.flash - dt * 2); if (bn.shake > 0) bn.shake = Math.max(0, bn.shake - dt * 2.5); }
            if (p.mode === 'play') {
                p.spawnT -= dt;
                if (p.wnext < W3[p.wave] && p.spawnT <= 0 && liveItems() < 3) { spawn3(k); p.spawnT = SPAWN3[p.wave]; }
            }
            var slow = p.calmT > 0 ? 0.45 : 1;
            for (i = p.items.length - 1; i >= 0; i--) {
                var it = p.items[i];
                it.t += dt;
                if (it.st === 'drag') { if (!k.pdown) drop(k, it); continue; }
                if (it.st === 'fall' || it.st === 'bounce') {
                    if (it.st === 'bounce') { it.vy += g.H * 1.6 * dt; if (it.vy >= g.H * FALL3[p.wave]) { it.vy = g.H * FALL3[p.wave]; it.st = 'fall'; } }
                    it.y += it.vy * dt * slow;
                    if (it.y < g.y0) { it.y = g.y0; it.vy = Math.max(it.vy, 0); }
                    it.x = it.bx + Math.sin(it.t * 1.6 + it.wob) * 10;
                    var tr = trapAt(it.x, it.y, g.ir * 0.45);
                    if (tr) { swallow(k, it, tr, false); continue; }
                    if (it.y >= g.landY && it.vy > 0) {
                        it.st = 'kept'; it.t = 0;
                        k.breakCombo();
                        if (data.keptSay) k.pop(clamp(it.x, 80, k.W - 80), g.bY - 20, plain(data.keptSay), '#ffc8f0', 15);
                        k.sfx('thud');
                    }
                    continue;
                }
                if ((it.st === 'good' && it.t > 0.45) || (it.st === 'sucked' && it.t > 0.5) || (it.st === 'kept' && it.t > 0.6) || (it.st === 'gold' && it.t > 0.9)) p.items.splice(i, 1);
            }
            if (p.mode === 'play' && p.wnext >= W3[p.wave] && !p.items.length) {
                p.mode = 'break';
                if (p.wave >= W3.length - 1) { later(k, 0.5, function () { nextWave3(k); }); return; }
                var order = [0, 1, 2], tries = 0, same = true;
                while (same && tries++ < 10) { order = shuffle([0, 1, 2]); same = order[0] === p.bins[0].slot && order[1] === p.bins[1].slot; }
                for (i = 0; i < 3; i++) { p.bins[i].slot = order[i]; p.bins[i].tx = binX(order[i]); }
                k.sfx('whoosh');
                k.fact(3.4);
                later(k, 2.9, function () { nextWave3(k); });
            }
        }
        function drop(k, it) {
            var p = S.p3;
            p.drag = null;
            var b = binAt(it.x, it.y), t = trapAt(it.x, it.y, 6);
            if (t) { swallow(k, it, t, true); return; }
            if (b) { route(k, it, b); return; }
            it.st = 'fall'; it.bx = it.x; it.t = 0; it.wob = 0;
            it.vy = S.g.H * FALL3[Math.max(0, p.wave)];
        }
        function drawP3(k, ctx, W, H) {
            var p = S.p3, g = S.g, i;
            if (!p) return;
            // golden light from the prayer orb
            var gl = ctx.createRadialGradient(g.ox, g.oy, 4, g.ox, g.oy, H * (0.5 + p.glow * 0.5));
            gl.addColorStop(0, 'rgba(255,220,130,' + (0.18 + 0.4 * p.glow + (p.meter >= NEED ? 0.12 : 0)) + ')'); gl.addColorStop(1, 'rgba(255,220,130,0)');
            ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
            // traps
            for (i = 0; i < p.traps.length; i++) {
                var t = p.traps[i];
                if (!t.on) continue;
                var tr = g.trR * (p.calmT > 0 ? 0.65 : 1) * (1 + 0.2 * t.gulp), TR = TRAP[t.i];
                var vg = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, tr * 1.25);
                vg.addColorStop(0, t.i ? 'rgba(90,10,10,0.95)' : 'rgba(20,10,40,0.95)'); vg.addColorStop(0.7, t.i ? 'rgba(170,40,30,0.7)' : 'rgba(70,40,110,0.7)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = vg; ctx.beginPath(); circ(ctx, t.x, t.y, tr * 1.25); ctx.fill();
                ctx.strokeStyle = t.i ? 'rgba(255,140,100,0.6)' : 'rgba(190,160,255,0.55)'; ctx.lineWidth = 2;
                for (var s = 0; s < 3; s++) { var a0 = k.rt * (t.i ? -3 : 3) + s * TAU / 3; ctx.beginPath(); ctx.arc(t.x, t.y, tr * (0.55 + s * 0.17), a0, a0 + 1.6); ctx.stroke(); }
                emoji(ctx, k, TR.e, t.x, t.y, tr * 0.9);
                chip(ctx, TR.t, t.x, t.y + tr + 13, 13, t.i ? 'rgba(120,20,15,0.9)' : 'rgba(50,25,80,0.9)', '#fff');
            }
            // bins
            for (i = 0; i < p.bins.length; i++) {
                var bn = p.bins[i], A = ACT[bn.a], x0 = bn.x - g.bw / 2 + Math.sin(bn.shake * 30) * 6 * bn.shake, y0 = g.bY;
                ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, x0 + 2, y0 + 4, g.bw, g.bh, 14); ctx.fill();
                ctx.fillStyle = vgrad(ctx, y0, y0 + g.bh, bn.flash > 0 ? ['#e4ffe8', '#9fe3b5'] : ['#fdf6e6', '#e8d3a8']);
                rr(ctx, x0, y0, g.bw, g.bh, 14); ctx.fill();
                ctx.strokeStyle = bn.flash > 0 ? '#2e8b57' : C.goldD; ctx.lineWidth = 2; ctx.stroke();
                if (A.f) chip(ctx, A.f, bn.x, y0 - 1, 13, 'rgba(91,50,18,0.92)', '#ffe9b8');
                emoji(ctx, k, A.e, bn.x, y0 + g.bh * 0.36, Math.min(g.bh * 0.34, 30));
                block(ctx, A.t, bn.x, y0 + g.bh * 0.76, g.bw - 10, g.bh * 0.4, clamp(g.bh * 0.17, 13, 16), 900, C.ink, 2);
            }
            // prayer orb (top centre)
            var full = p.meter >= NEED, pul = full ? 1 + Math.sin(k.rt * 6) * 0.08 : 1;
            ctx.save(); ctx.translate(g.ox, g.oy); ctx.scale(pul, pul);
            if (full) { ctx.fillStyle = 'rgba(255,215,110,0.35)'; ctx.beginPath(); circ(ctx, 0, 0, g.or + 10); ctx.fill(); }
            ctx.fillStyle = full ? '#ffe7a3' : 'rgba(40,30,60,0.75)'; ctx.beginPath(); circ(ctx, 0, 0, g.or); ctx.fill();
            ctx.lineCap = 'round'; ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(0, 0, g.or + 3, 0, TAU); ctx.stroke();
            ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(0, 0, g.or + 3, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.01, p.meter / NEED)); ctx.stroke();
            emoji(ctx, k, PRAY_E, 0, 1, g.or * 1.1);
            ctx.restore();
            // feelings
            var dragIt = null;
            for (i = 0; i < p.items.length; i++) { if (p.items[i].st === 'drag') { dragIt = p.items[i]; continue; } drawItem(k, ctx, p.items[i]); }
            if (dragIt) drawItem(k, ctx, dragIt);
            // calm: the verse of the golden action
            if (p.verseT > 0 && PRAY.verse) {
                var va = p.verseT < 0.3 ? eob(p.verseT / 0.3) : clamp((2.8 - p.verseT) / 0.5, 0, 1);
                var vw = Math.min(W - 30, 440), vh = 58, vy = H * 0.38;
                ctx.save(); ctx.globalAlpha = va;
                ctx.fillStyle = 'rgba(255,246,220,0.95)'; rr(ctx, W / 2 - vw / 2, vy - vh / 2, vw, vh, 14); ctx.fill();
                ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
                block(ctx, '«' + plain(PRAY.verse) + '»', W / 2, vy - 7, vw - 24, 30, 17, 900, '#5b3212', 1);
                if (PRAY.ref) txt(ctx, plain(PRAY.ref), W / 2, vy + 17, font(13, 800), C.red);
                ctx.restore();
            }
        }
        function drawItem(k, ctx, it) {
            var g = S.g, x = it.x, y = it.y, a = 1, sc = 1, r = g.ir, gold = false;
            if (it.st === 'drag') sc = 1.15;
            else if (it.st === 'good') { var q = eo(clamp(it.t / 0.4, 0, 1)); x = lerp(it.x, it.tx, q); y = lerp(it.y, it.ty, q); sc = 1 - q * 0.6; a = 1 - q * 0.5; }
            else if (it.st === 'sucked') { var s = eo(clamp(it.t / 0.45, 0, 1)); x = lerp(it.x, it.tx, s); y = lerp(it.y, it.ty, s); sc = 1 - s; }
            else if (it.st === 'kept') { a = 1 - clamp(it.t / 0.6, 0, 1); sc = 1 - it.t * 0.6; y += it.t * 30; }
            else if (it.st === 'gold') { var gq = eo(clamp(it.t / 0.8, 0, 1)); x = lerp(it.sx, g.ox, gq); y = lerp(it.sy, g.oy, gq); sc = 1 - gq * 0.7; gold = true; }
            if (a <= 0 || sc <= 0.02) return;
            ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(x, y); ctx.scale(sc, sc);
            if (gold) { ctx.fillStyle = 'rgba(255,215,110,0.5)'; ctx.beginPath(); circ(ctx, 0, 0, r + 10); ctx.fill(); }
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); circ(ctx, 2, it.st === 'drag' ? 9 : 4, r); ctx.fill();
            var fc = FEEL[[2, 1, 0][it.it.a]] ? FEEL[[2, 1, 0][it.it.a]].c : C.gold;
            var gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
            gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, gold ? '#ffd76e' : mixA(fc, 0.5));
            ctx.fillStyle = gr; ctx.beginPath(); circ(ctx, 0, 0, r); ctx.fill();
            ctx.strokeStyle = gold ? C.gold : '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke();
            emoji(ctx, k, it.it.e, 0, -1, r * 1.0);
            ctx.restore();
            if (it.st === 'fall' || it.st === 'drag' || it.st === 'bounce') chip(ctx, it.it.t, x, y + r * sc + 13, 13, 'rgba(25,20,50,0.85)', '#fff', 'rgba(255,255,255,0.35)');
        }

        /* ================================================================ ending */
        function loseGame(k) {
            if (S.over) return;
            S.over = true;
            k.finish({ lose: true, title: plain(data.loseTitle) || 'ولا يهمك… جرّب تاني', finaleT: 1.3 });
        }
        function winGame(k) {
            if (S.over) return;
            S.over = true;
            k.finish({ title: plain(data.winTitle) || 'برافو عليك!', finaleT: 2.2 });
        }

        var k = createCore(host, data, api, {
            title: plain(data.title) || 'ترمومتر المشاعر', icon: '🌡️',
            howto: { kind: 'tap', text: plain(data.howto) || '' },
            comboStep: 4, maxMult: 3, pad: [174.6, 261.6], lives: 3,
            rawMax: function (k) { return seqMax(k, PLAN) + (k.qCount ? 2 * k.askBonus : 0); },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startP1(k); },
            reward: function (k) {
                if (k.lives != null && k.lives < k.maxLives) { k.lives++; k.hud(); }
                if (S.ph === 1) { S.boon1 = true; return RW[0] || '❄️'; }
                S.boon2 = true; return RW[1] || '🙏';
            },
            update: function (k, dt) {
                if (S.over) return;
                if (S.ph === 1) updP1(k, dt);
                else if (S.ph === 2) updP2(k, dt);
                else if (S.ph === 3) updP3(k, dt);
            },
            finale: function (k, dt) {
                if (k.info.win && Math.random() < dt * 5) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.15, k.H * 0.4), 10, { colors: [C.goldL, '#fff', '#9dffb0', '#bfe6ff'], grav: 120 });
            },
            down: function (k, pt) {
                var i, g = S.g;
                if (S.over) return;
                if (S.ph === 1 && S.p1 && S.p1.cur) {
                    var best = null, bd = 1e9;
                    for (i = 0; i < S.p1.faces.length; i++) {
                        var fc = S.p1.faces[i], pos = facePos(k, fc), d = dist2(pt.x, pt.y, pos.x, pos.y);
                        if (d < (g.fr + 14) * (g.fr + 14) && d < bd) { bd = d; best = fc; }
                    }
                    if (best) tapFace(k, best);
                } else if (S.ph === 2 && S.p2) {
                    var p2 = S.p2;
                    if (p2.mode === 'words') {
                        for (i = 0; i < p2.opts.length; i++) if (inRect(pt, g.opts[p2.opts[i].slot], 6)) { pickWord(k, p2.opts[i]); return; }
                    } else breatheIn(k);
                } else if (S.ph === 3 && S.p3) {
                    var p3 = S.p3, hit = null, hd = 1e9;
                    for (i = 0; i < p3.items.length; i++) {
                        var it = p3.items[i];
                        if (it.st !== 'fall' && it.st !== 'bounce') continue;
                        var dd = dist2(pt.x, pt.y, it.x, it.y);
                        if (dd < (g.ir + 16) * (g.ir + 16) && dd < hd) { hd = dd; hit = it; }
                    }
                    if (hit) { hit.st = 'drag'; hit.ox = hit.x - pt.x; hit.oy = hit.y - pt.y; p3.drag = hit; k.sfx('tap'); return; }
                    if (p3.meter >= NEED && dist2(pt.x, pt.y, g.ox, g.oy) < (g.or + 18) * (g.or + 18)) pray(k);
                }
            },
            move: function (k, pt) {
                var p3 = S.p3;
                if (S.ph === 3 && p3 && p3.drag && p3.drag.st === 'drag') {
                    p3.drag.x = clamp(pt.x + p3.drag.ox, 10, k.W - 10);
                    p3.drag.y = clamp(pt.y + p3.drag.oy, 60, k.H - 10);
                }
            },
            up: function (k, pt) {
                if (S.ph === 2) breatheOut(k);
                else if (S.ph === 3 && S.p3 && S.p3.drag && S.p3.drag.st === 'drag') drop(k, S.p3.drag);
            },
            key: function (k, key, down) {
                if (S.ph !== 2 || !S.p2 || key !== ' ') return false;
                if (down) { S.p2.keyHold = true; if (S.p2.mode === 'breathe') breatheIn(k); }
                else { S.p2.keyHold = false; breatheOut(k); }
                return true;
            },
            draw: function (k, ctx, W, H) {
                var n = S.ph <= 1 ? 0 : S.ph - 1;
                blit(ctx, bgFor(k, n), 0, 0);
                if (S.ph <= 1) drawP1(k, ctx, W, H);
                else if (S.ph === 2) drawP2(k, ctx, W, H);
                else drawP3(k, ctx, W, H);
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * leakyShip.js
 * Level 1 (سلوكيات - نور وملح), station 2, lecture 3 «أمين حتى لو محدش شايف (الأمانة)».
 * Adds leakyShip to the global L1_ARCADE, using the shared kit exposed by level1-arcade.js
 * (L1_ARCADE._kit). Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, sins, foxes, coins, banners, lamp,
 * harbour, win, lose) comes from the game's data; only generic UI strings live here.
 * Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, seeded = K.seeded, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt, emo = K.emo;
    var block = K.block, vgrad = K.vgrad, layer = K.layer, blit = K.blit, mkCanvas = K.mkCanvas;
    var copticCross = K.copticCross, drawCross = K.drawCross, createCore = K.createCore;

    /* ============================================================ local helpers */
    function dist(dx, dy) { return Math.sqrt(dx * dx + dy * dy); }
    function mixA(hex, a) {
        var h = String(hex).replace('#', '');
        if (h.length !== 6) return hex;
        return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + clamp(a, 0, 1) + ')';
    }
    // Horizontally tiled layer: whole-pixel positions and copies overlapping by 1px.
    function tiled(ctx, c, off, y, W) {
        if (!c) return;
        var w = c._w, st = w - 1, x = Math.floor(-(((off % st) + st) % st));
        for (; x < W; x += st) ctx.drawImage(c, x, y, w, c._h);
    }
    // Periodic ridge (period w) filled a little past both tile edges, so tiled copies join.
    function ridgeFill(x, w, base, amp, seed, harm, bottom, col) {
        var r = seeded(seed), hs = [], i, px;
        for (i = 0; i < (harm || 3); i++) hs.push({ n: 1 + Math.floor(r() * 4) + i, a: amp * (0.6 - i * 0.15) * (0.6 + r() * 0.6), p: r() * TAU });
        x.fillStyle = col;
        x.beginPath(); x.moveTo(-8, bottom);
        for (px = -8; px <= w + 8; px += 4) {
            var y = base;
            for (var j = 0; j < hs.length; j++) y -= hs[j].a * (0.5 + 0.5 * Math.sin(TAU * hs[j].n * px / w + hs[j].p));
            x.lineTo(px, y);
        }
        x.lineTo(w + 8, bottom); x.closePath(); x.fill();
    }
    function chip(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    // Verse banner: «text» + reference, scales in and fades out over b.dur.
    function verseBanner(ctx, k, b, cx, cy, maxW) {
        var dur = b.dur || 3.6, a = b.tt < 0.35 ? eob(b.tt / 0.35) : clamp((dur - b.tt) / 0.5, 0, 1);
        if (a <= 0) return;
        var H = k.H, bw = Math.min(maxW, 500), bh = clamp(H * 0.15, 52, 72);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -bw / 2 + 2, -bh / 2 + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        if (b.icon) emo(ctx, b.icon, -bw / 2 + 18, 0, 18);
        block(ctx, (b.quote === false ? '' : '«') + b.s + (b.quote === false ? '' : '»'), -2, b.ref ? -bh * 0.12 : 0, bw - 70, bh * (b.ref ? 0.6 : 0.8), clamp(H * 0.045, 13, 16), 900, '#3c1a08', 2);
        if (b.ref) txt(ctx, b.ref, -2, bh * 0.32, font(13, 800), C.red);
        ctx.restore();
    }

    /* ======================================================================
     * leakyShip -- سفينة الأمانة (الأمانة في القليل)
     * «ما تسيبش ثقوب في سفينتك… السفينة بتفضل طافية طول ما المية براها».
     * A cut-away ship sails a parallax sea; its hold is the water gauge.
     * Phase 1 «الثقوب الصغيرة»: holes crack open in the hold wall, each named
     *   after a "small" sin; water pours in. Tap a hole to nail a plank over it.
     *   A hole left open grows (combo breaks, leaks faster). Water up to the
     *   danger line costs a heart (the crew bails it down). Tap the floating
     *   gold coins of small faithful deeds as they drift by.
     * Phase 2 «الثعالب الصغيرة» (نش ٢: ١٥): little foxes, each carrying an
     *   excuse, sneak along the deck to a spot and gnaw; tap a fox before it
     *   bites through and it jumps overboard. A fox that finishes leaves a new
     *   hole (combo breaks). Holes come faster.
     * Phase 3 (twist) «حتى لو محدش شايف»: night and fog. Holes show only when
     *   the lighthouse beam sweeps over the ship; press and hold to carry a
     *   lantern: holding it over a hole for a moment finds and plugs it, and its
     *   light scares foxes away. Finale: dawn, the ship reaches the harbour
     *   («ادخل إلى فرح سيدك»), and every heart left is a bonus.
     * Score: every plug, shoo and coin is one combo hit of the same base, so the
     *   perfect run is exact: perfectRaw(all items) + hearts bonus + 2 asks.
     * Data: sins[] (hole labels), foxes[] (fox excuses), coins[] (faithful
     *   deeds), banners [{t, ref}] x3 (one per phase), lamp {t, ref},
     *   harbour {t, ref}, win, lose, questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.leakyShip = function (host, data, api) {
        data = data || {};
        var SINS = strList(data.sins), FOXES = strList(data.foxes), COINS = strList(data.coins);
        if (!SINS.length) SINS = ['…'];
        if (!FOXES.length) FOXES = [''];
        if (!COINS.length) COINS = [''];
        var BAN = (data.banners || []).map(function (b) { return b && b.t ? { t: plain(b.t), ref: plain(b.ref || '') } : null; });
        var lamp = data.lamp || {}, harbour = data.harbour || {};
        var HIT = 10, LIFEB = 40, HOLD = 0.32;
        // per phase: gap between arrivals, seconds until an open hole grows, fox speed (sw/s) and gnaw time
        var PH = [
            { gap: 2.4, big: 4.6, fox: 0, gnaw: 0, roll: 0.022 },
            { gap: 2.0, big: 4.0, fox: 0.17, gnaw: 1.7, roll: 0.034 },
            { gap: 2.5, big: 7.0, fox: 0.12, gnaw: 2.4, roll: 0.028 }
        ];
        // fixed plan (h = hole, f = fox, c = coin): every item is worth exactly one hit
        var PLAN = [
            ['h', 'h', 'c', 'h', 'h', 'c', 'h', 'c', 'h', 'c', 'h'],
            ['f', 'h', 'c', 'f', 'f', 'h', 'c', 'f', 'h', 'f', 'c', 'h', 'f'],
            ['h', 'c', 'h', 'f', 'h', 'c', 'h', 'f', 'h', 'c', 'h']
        ];
        var NITEMS = 0;
        PLAN.forEach(function (p) { NITEMS += p.length; });
        var LEAK = { crack: 0.015, open: 0.042, big: 0.085 }, PUMP0 = 0.03;
        var BEAM_P = 3.2, BEAM_SW = 1.35;

        var S = {
            ph: -1, mode: 'sea', plan: [], planT: 0, active: false,
            holes: [], foxes: [], coins: [], slots: [],
            level: 0, shown: 0, grace: 0, pump: PUMP0, alarmT: 0, warned: false,
            dist: 0, speed: 1, night: 0, nightTo: 0, beamT: 0, harbour: 0, downY: 0, downR: 0,
            lantern: false, lx: 0, ly: 0, holdH: null, holdT: 0, lampShown: false,
            banner: null, hint: 0, hintS: '', sinI: 0, foxI: 0, coinI: 0, id: 0,
            firstHole: true, firstFox: true, prog: 0, shownProg: 0, won: false
        };
        for (var si = 0; si < 5; si++) S.slots.push({ busy: false, used: 0 });

        /* ---------------------------------------------------------- geometry */
        function G(k) {
            var W = k.W, H = k.H, port = W < H * 0.9;
            var seaY = Math.round(H * (port ? 0.6 : 0.64));
            var sw = Math.min(W * (port ? 0.9 : 0.66), 640);
            var hh = Math.max(56, Math.min(sw * 0.34, 160, (seaY - 50) / 1.45));
            if (sw * 0.34 > hh) sw = Math.min(sw, hh / 0.26);
            var mastH = hh * 0.95, deckY = seaY - hh * 0.5, cx = W * 0.5;
            var slots = [], x0 = -0.33 * sw, xw = 0.68 * sw;
            [0.1, 0.5, 0.9].forEach(function (f) { slots.push({ x: x0 + f * xw, y: hh * 0.3, side: f < 0.5 ? 1 : -1 }); });
            [0.3, 0.7].forEach(function (f) { slots.push({ x: x0 + f * xw, y: hh * 0.68, side: f < 0.5 ? 1 : -1 }); });
            var room = H - (deckY + hh), bands = [Math.max(78, deckY - mastH * 0.62)];
            if (room >= 64) bands.push(deckY + hh + room * 0.5);
            return {
                W: W, H: H, port: port, seaY: seaY, sw: sw, hh: hh, mastH: mastH, deckY: deckY, cx: cx,
                r: clamp(hh * 0.1, 9, 15), slots: slots, bands: bands, foxS: clamp(hh * 0.3, 22, 40),
                lampR: Math.max(58, hh * 0.6), coinR: clamp(hh * 0.13, 13, 20),
                lhX: W * (port ? 0.93 : 0.92), lhH: hh * 0.95
            };
        }
        function hullPath(c, sw, hh) {
            c.beginPath();
            c.moveTo(-sw * 0.5, -hh * 0.22);
            c.quadraticCurveTo(-sw * 0.47, hh * 0.72, -sw * 0.3, hh);
            c.lineTo(sw * 0.33, hh);
            c.quadraticCurveTo(sw * 0.48, hh * 0.85, sw * 0.5, -hh * 0.14);
            c.lineTo(sw * 0.44, 0);
            c.lineTo(-sw * 0.44, 0);
            c.closePath();
        }
        function holdPath(c, sw, hh) {
            c.beginPath();
            c.moveTo(-sw * 0.38, hh * 0.08);
            c.lineTo(sw * 0.4, hh * 0.08);
            c.quadraticCurveTo(sw * 0.42, hh * 0.72, sw * 0.3, hh * 0.9);
            c.lineTo(-sw * 0.26, hh * 0.9);
            c.quadraticCurveTo(-sw * 0.4, hh * 0.72, -sw * 0.38, hh * 0.08);
            c.closePath();
        }
        function sail(x, mx, top, bot, w, bill) {
            x.beginPath();
            x.moveTo(mx - w / 2, top);
            x.quadraticCurveTo(mx, top - bill * 0.3, mx + w / 2, top);
            x.quadraticCurveTo(mx + w / 2 - bill, (top + bot) / 2, mx + w / 2, bot);
            x.quadraticCurveTo(mx, bot + bill * 0.4, mx - w / 2, bot);
            x.quadraticCurveTo(mx - w / 2 - bill, (top + bot) / 2, mx - w / 2, top);
            x.closePath();
            var sg = x.createLinearGradient(mx - w / 2, 0, mx + w / 2, 0);
            sg.addColorStop(0, '#f2e6cc'); sg.addColorStop(0.5, '#fffaf0'); sg.addColorStop(1, '#e6d6b4');
            x.fillStyle = sg; x.fill();
            x.strokeStyle = '#b89c6a'; x.lineWidth = 1.4; x.stroke();
            x.strokeStyle = 'rgba(160,130,80,0.35)'; x.lineWidth = 1;
            for (var i = 1; i < 4; i++) { var yy = top + (bot - top) * i / 4; x.beginPath(); x.moveTo(mx - w / 2 + 3, yy); x.quadraticCurveTo(mx, yy + bill * 0.25, mx + w / 2 - 3, yy); x.stroke(); }
        }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H, dpr = k.dpr, sw = g.sw, hh = g.hh, mh = g.mastH;
            S.g = g;
            S.sky = layer(W, g.seaY, dpr, function (x) {
                x.fillStyle = vgrad(x, 0, g.seaY, ['#5fb0e6', '#a8dcf6', '#fbe7bf']); x.fillRect(0, 0, W, g.seaY);
                var sx = W * 0.82, sy = g.seaY * 0.22, sg = x.createRadialGradient(sx, sy, 2, sx, sy, g.seaY * 0.4);
                sg.addColorStop(0, 'rgba(255,246,200,0.95)'); sg.addColorStop(1, 'rgba(255,230,160,0)');
                x.fillStyle = sg; x.fillRect(0, 0, W, g.seaY);
                x.fillStyle = '#fff6cf'; x.beginPath(); circ(x, sx, sy, Math.max(12, g.seaY * 0.06)); x.fill();
            });
            S.nightSky = layer(W, g.seaY, dpr, function (x) {
                x.fillStyle = vgrad(x, 0, g.seaY, ['#050a1e', '#101c44', '#283a6c']); x.fillRect(0, 0, W, g.seaY);
                var r = seeded(17);
                for (var i = 0; i < 70; i++) {
                    x.fillStyle = 'rgba(255,255,240,' + (0.3 + r() * 0.6) + ')';
                    x.beginPath(); circ(x, r() * W, r() * g.seaY * 0.85, 0.5 + r() * 1.3); x.fill();
                }
                x.fillStyle = 'rgba(240,236,210,0.9)'; x.beginPath(); circ(x, W * 0.2, g.seaY * 0.2, Math.max(10, g.seaY * 0.05)); x.fill();
                x.fillStyle = '#101c44'; x.beginPath(); circ(x, W * 0.2 + Math.max(10, g.seaY * 0.05) * 0.45, g.seaY * 0.2 - 3, Math.max(10, g.seaY * 0.05)); x.fill();
            });
            S.clouds = layer(W, g.seaY * 0.55, dpr, function (x) {
                var r = seeded(29);
                for (var i = 0; i < 5; i++) {
                    var cx0 = W * (0.08 + i * 0.2 + r() * 0.05), cy = g.seaY * (0.1 + r() * 0.3), s = Math.max(14, g.seaY * (0.05 + r() * 0.04));
                    for (var wr = -1; wr <= 1; wr++) {
                        var cx1 = cx0 + wr * W;
                        x.fillStyle = 'rgba(255,255,255,0.8)';
                        x.beginPath(); ell(x, cx1, cy, s * 2.2, s * 0.7); ell(x, cx1 - s, cy + 2, s * 1.2, s * 0.6); ell(x, cx1 + s * 0.9, cy - s * 0.3, s * 1.1, s * 0.75); x.fill();
                    }
                }
            });
            S.far = layer(W, g.seaY, dpr, function (x) {
                ridgeFill(x, W, g.seaY - hh * 0.28, hh * 0.18, 41, 3, g.seaY + 2, 'rgba(110,150,170,0.55)');
                ridgeFill(x, W, g.seaY - hh * 0.12, hh * 0.1, 7, 3, g.seaY + 2, 'rgba(80,125,140,0.6)');
            });
            S.sea = layer(W, H - g.seaY, dpr, function (x) {
                x.fillStyle = vgrad(x, 0, H - g.seaY, ['#2f8fc6', '#17669c', '#0c3d66']); x.fillRect(0, 0, W, H - g.seaY);
            });
            S.harb = layer(W, hh * 1.3, dpr, function (x, w, h) {
                var base = h - 2;
                x.fillStyle = '#6d5a46'; x.fillRect(W * 0.04, base - hh * 0.12, W * 0.92, hh * 0.14);
                x.fillStyle = '#8a7660'; x.fillRect(W * 0.04, base - hh * 0.12, W * 0.92, 3);
                var r = seeded(53), cols = ['#e9d3a8', '#f0c98a', '#d9b48a', '#f2dfc0', '#e7bf95'];
                for (var i = 0; i < 9; i++) {
                    var hx = W * (0.07 + i * 0.1), hw = W * 0.07 + r() * W * 0.02, hhh = hh * (0.22 + r() * 0.2);
                    x.fillStyle = cols[i % cols.length]; x.fillRect(hx, base - hh * 0.12 - hhh, hw, hhh);
                    x.fillStyle = 'rgba(255,214,120,0.9)';
                    for (var q = 0; q < 2; q++) x.fillRect(hx + hw * (0.2 + q * 0.4), base - hh * 0.12 - hhh * 0.7, hw * 0.18, hhh * 0.22);
                }
                // the church: walls, two domes and Coptic crosses
                var cxh = W * 0.5, cw = hh * 0.7, ch = hh * 0.4, cb = base - hh * 0.12;
                x.fillStyle = '#f6ecd6'; x.fillRect(cxh - cw / 2, cb - ch, cw, ch);
                x.fillStyle = '#e2b34d'; x.beginPath(); x.arc(cxh, cb - ch, cw * 0.28, Math.PI, TAU); x.fill();
                x.beginPath(); x.arc(cxh - cw * 0.36, cb - ch * 0.7, cw * 0.14, Math.PI, TAU); x.fill();
                x.fillStyle = '#8e1f1f'; rr(x, cxh - cw * 0.08, cb - ch * 0.5, cw * 0.16, ch * 0.5, cw * 0.08); x.fill();
                copticCross(x, cxh, cb - ch - cw * 0.28 - hh * 0.09, hh * 0.08, '#e2b34d', '#7a4a10', 1);
                copticCross(x, cxh - cw * 0.36, cb - ch * 0.7 - cw * 0.14 - hh * 0.06, hh * 0.05, '#e2b34d', '#7a4a10', 1);
                // palms
                for (var p = 0; p < 2; p++) {
                    var px = W * (p ? 0.8 : 0.2), py = base - hh * 0.12;
                    x.strokeStyle = '#7a5530'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 6, py - hh * 0.3, px + 2, py - hh * 0.55); x.stroke();
                    x.fillStyle = '#3f7a3a';
                    for (var l = 0; l < 5; l++) { var a = -Math.PI / 2 + (l - 2) * 0.6; x.beginPath(); x.ellipse(px + 2 + Math.cos(a) * hh * 0.12, py - hh * 0.55 + Math.sin(a) * hh * 0.06, hh * 0.13, hh * 0.035, a, 0, TAU); x.fill(); }
                }
            });
            var lw = sw + 24, lh = mh + hh + 34, ox = lw / 2, oy = mh + 16;
            S.shipC = layer(lw, lh, dpr, function (x) {
                x.translate(ox, oy);
                var m1 = -sw * 0.14, m2 = sw * 0.18;
                // rigging
                x.strokeStyle = 'rgba(70,45,20,0.7)'; x.lineWidth = 1;
                x.beginPath(); x.moveTo(-sw * 0.5, -hh * 0.22); x.lineTo(m1, -mh); x.lineTo(m2, -mh * 0.82); x.lineTo(sw * 0.47, -hh * 0.1); x.stroke();
                // masts
                x.fillStyle = '#6b4423';
                x.fillRect(m1 - 3, -mh, 6, mh); x.fillRect(m2 - 2.5, -mh * 0.82, 5, mh * 0.82);
                // jib
                x.beginPath(); x.moveTo(m1 - 4, -mh * 0.94); x.lineTo(-sw * 0.47, -hh * 0.2); x.lineTo(m1 - 4, -hh * 0.2); x.closePath();
                x.fillStyle = '#f4ead2'; x.fill(); x.strokeStyle = '#b89c6a'; x.lineWidth = 1.2; x.stroke();
                sail(x, m1, -mh * 0.9, -hh * 0.28, sw * 0.27, sw * 0.03);
                sail(x, m2, -mh * 0.74, -hh * 0.3, sw * 0.21, sw * 0.025);
                copticCross(x, m1, -mh * 0.58 - hh * 0.04, Math.max(8, hh * 0.15), '#8e1f1f', '#561010', 1.2);
                x.fillStyle = '#5a3416'; x.fillRect(m1 - sw * 0.15, -mh * 0.91, sw * 0.3, 3); x.fillRect(m2 - sw * 0.12, -mh * 0.75, sw * 0.24, 3);
                // hull
                hullPath(x, sw, hh);
                var hg = x.createLinearGradient(0, -hh * 0.2, 0, hh);
                hg.addColorStop(0, '#b0743a'); hg.addColorStop(0.5, '#8a5527'); hg.addColorStop(1, '#5e3615');
                x.fillStyle = hg; x.fill();
                x.save(); x.clip();
                x.strokeStyle = 'rgba(50,25,8,0.35)'; x.lineWidth = 1;
                for (var i = 1; i < 9; i++) { x.beginPath(); x.moveTo(-sw * 0.55, hh * i / 9); x.lineTo(sw * 0.55, hh * i / 9 - hh * 0.02); x.stroke(); }
                x.fillStyle = '#e2b34d'; x.fillRect(-sw * 0.55, hh * 0.015, sw * 1.1, Math.max(2, hh * 0.03));
                x.restore();
                x.strokeStyle = '#3e220c'; x.lineWidth = 2; hullPath(x, sw, hh); x.stroke();
                // portholes at bow and stern
                [[-sw * 0.44, hh * 0.3], [sw * 0.45, hh * 0.32]].forEach(function (p) {
                    x.fillStyle = '#2a1a0c'; x.beginPath(); circ(x, p[0], p[1], hh * 0.035); x.fill();
                    x.strokeStyle = '#e2b34d'; x.lineWidth = 1.5; x.stroke();
                });
                // the hold (cut-away)
                holdPath(x, sw, hh);
                x.fillStyle = vgrad(x, hh * 0.08, hh * 0.9, ['#3e2614', '#24160a']); x.fill();
                x.save(); holdPath(x, sw, hh); x.clip();
                x.strokeStyle = 'rgba(110,70,35,0.5)'; x.lineWidth = Math.max(3, sw * 0.012);
                for (var rb = 0; rb < 9; rb++) { var rx = -sw * 0.36 + rb * sw * 0.095; x.beginPath(); x.moveTo(rx, hh * 0.06); x.lineTo(rx + sw * 0.01, hh * 0.92); x.stroke(); }
                x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1;
                for (var pl = 1; pl < 6; pl++) { x.beginPath(); x.moveTo(-sw * 0.4, hh * (0.08 + pl * 0.14)); x.lineTo(sw * 0.42, hh * (0.08 + pl * 0.14)); x.stroke(); }
                x.restore();
                x.strokeStyle = '#4a2a10'; x.lineWidth = 4; holdPath(x, sw, hh); x.stroke();
                x.strokeStyle = 'rgba(226,179,77,0.55)'; x.lineWidth = 1.2; holdPath(x, sw, hh); x.stroke();
                // deck and rail
                x.fillStyle = '#c08a4a'; x.fillRect(-sw * 0.44, -3, sw * 0.88, 5);
                x.strokeStyle = '#6b4423'; x.lineWidth = 2;
                for (var rp = 0; rp <= 14; rp++) { var px = -sw * 0.42 + rp * sw * 0.06; x.beginPath(); x.moveTo(px, -1); x.lineTo(px, -hh * 0.12); x.stroke(); }
                x.lineWidth = 3; x.beginPath(); x.moveTo(-sw * 0.47, -hh * 0.16); x.lineTo(sw * 0.47, -hh * 0.12); x.stroke();
            });
            S.shipC._ox = ox; S.shipC._oy = oy;
            S.dark = mkCanvas(W, H, dpr);
        }

        /* --------------------------------------------------- ship transform */
        function shipO(k) {
            var g = S.g, rollA = S.ph >= 0 && S.ph < 3 ? PH[S.ph].roll : 0.02;
            if (S.mode === 'harbour') rollA *= 1 - S.harbour * 0.7;
            return {
                x: g.cx,
                y: g.deckY + S.shown * g.hh * 0.22 + Math.sin(k.rt * 1.6) * g.hh * 0.025 + S.downY,
                r: Math.sin(k.rt * 1.1) * rollA + S.downR
            };
        }
        function toLocal(o, p) {
            var dx = p.x - o.x, dy = p.y - o.y, c = Math.cos(-o.r), s = Math.sin(-o.r);
            return { x: dx * c - dy * s, y: dx * s + dy * c };
        }
        function toWorld(o, x, y) {
            var c = Math.cos(o.r), s = Math.sin(o.r);
            return { x: o.x + x * c - y * s, y: o.y + x * s + y * c };
        }
        function holeWorld(k, h) { var sl = S.g.slots[h.sl]; return toWorld(shipO(k), sl.x, sl.y); }
        function foxWorld(k, f) { return toWorld(shipO(k), f.x, f.y - S.g.foxS * 0.45); }

        /* ------------------------------------------------------------ spawns */
        function isOpen(h) { return h.st === 'crack' || h.st === 'open'; }
        function openCount() { var n = 0; for (var i = 0; i < S.holes.length; i++) if (isOpen(S.holes[i])) n++; return n; }
        function pickSlot() {
            var free = [], i;
            for (i = 0; i < S.slots.length; i++) if (!S.slots[i].busy) free.push(i);
            if (!free.length) return -1;
            free.sort(function (a, b) { return S.slots[a].used - S.slots[b].used; });
            var n = Math.min(free.length, 2);
            return free[Math.floor(Math.random() * n)];
        }
        function spawnHole(k, sl) {
            S.holes = S.holes.filter(function (h) { return h.sl !== sl; });
            var h = { id: S.id++, sl: sl, st: 'crack', t: 0, big: false, label: SINS[S.sinI++ % SINS.length], seen: 0, pt: 0, seed: Math.floor(Math.random() * 1000) + 1 };
            S.slots[sl].busy = true; S.slots[sl].used = S.id;
            S.holes.push(h);
            var w = holeWorld(k, h);
            k.sfx('jar'); k.shake(2.5, 0.14);
            k.emit(w.x, w.y, 8, { colors: ['#c8955a', '#8a5a2b'], grav: 260, vmin: 40, vmax: 120, rmin: 1.5, rmax: 3 });
            if (S.firstHole && S.ph === 0) { S.firstHole = false; S.hint = 4; S.hintS = 'اضغط على الثقب عشان تسدّه 🔨'; }
            return h;
        }
        function spawnFox(k, sl) {
            var g = S.g, tx = g.slots[sl].x, far = S.foxI % 2 === 1;
            var x0 = (far ? (tx > 0 ? -1 : 1) : (tx > 0 ? 1 : -1)) * g.sw * 0.43;
            var f = { id: S.id++, sl: sl, x: x0, y: 0, tx: tx, dir: tx > x0 ? 1 : -1, st: 'walk', t: 0, gn: 0, label: FOXES[S.foxI++ % FOXES.length], vx: 0, vy: 0, chipT: 0 };
            S.slots[sl].busy = true; S.slots[sl].used = S.id;
            S.foxes.push(f);
            if (S.firstFox) { S.firstFox = false; S.hint = 4.5; S.hintS = 'اضغط على الثعلب قبل ما يقرض الخشب! 🦊'; }
            k.sfx('tap');
        }
        function spawnCoin(k) {
            var g = S.g, b = g.bands[S.coinI % g.bands.length];
            S.coins.push({ id: S.id++, bi: S.coinI % g.bands.length, x: -34, by: b, y: b, vx: clamp(g.W / 5.4, 70, 150), st: 'on', t: 0, label: COINS[S.coinI++ % COINS.length], ph: Math.random() * TAU });
        }

        /* ----------------------------------------------------------- actions */
        function plug(k, h) {
            if (!isOpen(h)) return;
            var w = holeWorld(k, h);
            h.st = 'patch'; h.pt = 0;
            S.slots[h.sl].busy = false;
            if (S.holdH === h) { S.holdH = null; S.holdT = 0; }
            k.hit(HIT, w.x, w.y - 26, { text: '🔨 ' });
            k.sfx('thud');
            k.emit(w.x, w.y, 12, { colors: ['#c8955a', '#8a5a2b', '#e8d3a8'], grav: 320, vmin: 60, vmax: 170, rmin: 1.5, rmax: 3.4 });
            k.emit(w.x, w.y, 8, { colors: ['#9fd6ff', '#ffffff'], grav: 200, vmin: 30, vmax: 110 });
        }
        function shoo(k, f) {
            if (f.st !== 'walk' && f.st !== 'gnaw') return;
            var w = foxWorld(k, f), g = S.g;
            f.st = 'jump'; f.t = 0;
            f.vx = (f.x > 0 ? 1 : -1) * g.sw * 0.3; f.vy = -g.hh * 2.2;
            S.slots[f.sl].busy = false;
            k.hit(HIT, w.x, w.y - 30, { text: '🦊 ' });
            k.sfx('whoosh');
            k.emit(w.x, w.y, 10, { colors: ['#f08a3a', '#fff1e0', '#ffe7a3'], grav: 200, vmin: 40, vmax: 140 });
        }
        function gnawDone(k, f) {
            spawnHole(k, f.sl);
            f.st = 'flee'; f.t = 0; f.dir = f.x > 0 ? 1 : -1;
            k.breakCombo();
            var w = foxWorld(k, f);
            k.pop(w.x, w.y - 34, 'قرض الخشب! 🦊', '#ffb0a0', 16);
        }
        function collect(k, c) {
            if (c.st !== 'on') return;
            c.st = 'got'; c.t = 0; c.gx = c.x; c.gy = c.y;
            k.hit(HIT, c.x, c.y - 30, { text: '🪙 ' });
            k.sfx('coin');
            k.fx(c.x, c.y, 14, [C.goldL, C.gold, '#fff']);
        }
        function flood(k) {
            var g = S.g, o = shipO(k);
            S.level = 0.5; S.grace = 2.4;
            k.sfx('splash');
            k.emit(o.x, o.y + g.hh * 0.4, 26, { colors: ['#9fd6ff', '#ffffff', '#5fb3d9'], grav: 380, vmin: 90, vmax: 260, up: 120 });
            if (k.loseLife(o.x, o.y - g.hh * 0.35, 'المية دخلت جوّه! 🌊') <= 0) {
                S.active = false; S.mode = 'sink';
                k.finish({ lose: true, title: plain(data.lose || 'ولا يهمك… جرّب تاني'), finaleT: 2 });
            } else k.after(0.5, function () { k.pop(o.x, o.y - g.hh * 0.75, 'بننزح المية… 🪣', '#fff', 15); });
        }

        /* ------------------------------------------------------- input hits */
        function tapAt(k, p) {
            var g = S.g, o = shipO(k), lp = toLocal(o, p), i, best = null, bd = 1e9, d, kind = '';
            for (i = 0; i < S.foxes.length; i++) {
                var f = S.foxes[i];
                if (f.st !== 'walk' && f.st !== 'gnaw') continue;
                d = dist(lp.x - f.x, lp.y - (f.y - g.foxS * 0.45));
                if (d < Math.max(30, g.foxS * 0.95) && d < bd) { bd = d; best = f; kind = 'f'; }
            }
            for (i = 0; i < S.coins.length; i++) {
                var c = S.coins[i];
                if (c.st !== 'on') continue;
                d = dist(p.x - c.x, p.y - c.y);
                if (d < Math.max(32, g.coinR * 1.7) && d < bd) { bd = d; best = c; kind = 'c'; }
            }
            for (i = 0; i < S.holes.length; i++) {
                var h = S.holes[i];
                if (!isOpen(h)) continue;
                var sl = g.slots[h.sl];
                d = dist(lp.x - sl.x, lp.y - sl.y);
                if (d < Math.max(28, g.r * 2.4) && d < bd) { bd = d; best = h; kind = 'h'; }
            }
            if (kind === 'f') shoo(k, best);
            else if (kind === 'c') collect(k, best);
            else if (kind === 'h') plug(k, best);
            else k.emit(p.x, p.y, 4, { colors: ['rgba(255,255,255,0.8)'], grav: 0, up: 0, vmin: 20, vmax: 50, lmin: 0.2, lmax: 0.35, rmin: 1, rmax: 2 });
        }
        // Phase 3: the lantern at (lx, ly) finds holes (hold), scares foxes and picks coins.
        function lanternStep(k, dt) {
            var g = S.g, o = shipO(k), lp = toLocal(o, { x: S.lx, y: S.ly }), i, d;
            for (i = 0; i < S.foxes.length; i++) {
                var f = S.foxes[i];
                if (f.st !== 'walk' && f.st !== 'gnaw') continue;
                d = dist(lp.x - f.x, lp.y - (f.y - g.foxS * 0.45));
                if (d < Math.max(34, g.foxS * 1.1)) shoo(k, f);
            }
            for (i = 0; i < S.coins.length; i++) {
                var c = S.coins[i];
                if (c.st === 'on' && dist(S.lx - c.x, S.ly - c.y) < Math.max(32, g.coinR * 1.7)) collect(k, c);
            }
            var best = null, bd = 1e9;
            for (i = 0; i < S.holes.length; i++) {
                var h = S.holes[i];
                if (!isOpen(h)) continue;
                var sl = g.slots[h.sl];
                d = dist(lp.x - sl.x, lp.y - sl.y);
                if (d < Math.max(30, g.r * 2.6) && d < bd) { bd = d; best = h; }
            }
            if (best && best === S.holdH) {
                S.holdT += dt;
                if (S.holdT >= HOLD) plug(k, best);
            } else { S.holdH = best; S.holdT = 0; }
        }

        /* ------------------------------------------------------------ phases */
        var ICONS = ['🔨', '🦊', '🏮'];
        function startPhase(k, n) {
            S.ph = n; S.active = false; S.plan = PLAN[n].slice(); S.planT = 0.3;
            k.phaseCard(n + 1);
            if (n === 2) { S.nightTo = 1; S.beamT = 0; }
            k.after(2.5, function () {
                var b = BAN[n];
                if (b && S.ph === n) S.banner = { s: b.t, ref: b.ref, icon: ICONS[n], tt: 0, dur: 3.8, quote: !!b.ref };
            });
            k.after(3.2, function () {
                if (S.ph !== n) return;
                S.active = true;
                if (n === 2) { S.hint = 5.5; S.hintS = 'دوس مطوّل: الفانوس يكشف الثقب ويسدّه 🏮'; }
            });
            k.after(7.6, function () { if (S.ph === n && S.mode === 'sea') k.fact(5.5); });
            if (n < 2) k.after(17.5, function () { if (S.ph === n && S.mode === 'sea') k.fact(5.5); });
        }
        function phaseClear(k) {
            S.active = false;
            var nx = S.ph + 1, g = S.g;
            k.pop(g.W / 2, g.deckY - g.mastH * 0.4, 'السفينة سليمة! ⚓', '#9dffb0', 20);
            k.sfx('combo');
            k.after(1.1, function () {
                if (nx >= 3) startHarbour(k);
                else k.checkpoint(function () { startPhase(k, nx); });
            });
        }
        function startHarbour(k) {
            S.mode = 'harbour'; S.active = false; S.nightTo = 0; S.harbour = 0; S.ph = 3; S.won = true;
            k.sfx('horn');
            k.after(1.6, function () { if (harbour.t) S.banner = { s: plain(harbour.t), ref: plain(harbour.ref || ''), icon: '⚓', tt: 0, dur: 4.6 }; });
            k.after(3.0, function () {
                if (k.lives > 0) { k.addScore(k.lives * LIFEB, k.W / 2, k.H * 0.46, '❤️ قلوب فاضلة ', '#fff', 20); k.sfx('coin'); }
            });
            k.after(4.8, function () { k.finish({ title: plain(data.win || 'برافو عليك!'), finaleT: 2.4 }); });
        }

        /* ---------------------------------------------------------- the loop */
        function anim(k, dt) {
            var g = S.g;
            S.night += (S.nightTo - S.night) * Math.min(1, dt * (S.nightTo > S.night ? 0.8 : 0.6));
            if (Math.abs(S.nightTo - S.night) < 0.003) S.night = S.nightTo;
            var tsp = S.mode === 'harbour' ? 1 - S.harbour : (S.mode === 'sink' ? 0.2 : 1);
            S.speed += (tsp - S.speed) * Math.min(1, dt * 1.5);
            S.dist += S.speed * dt * Math.max(40, g.W * 0.06);
            if (S.mode === 'harbour') S.harbour = Math.min(1, S.harbour + dt * 0.32);
            if (S.mode === 'sink') { S.downY += dt * g.hh * 0.35; S.downR = Math.min(0.25, S.downR + dt * 0.06); }
            if (S.banner) { S.banner.tt += dt; if (S.banner.tt > (S.banner.dur || 3.6)) S.banner = null; }
            if (S.hint > 0) S.hint -= dt;
            S.shown += (S.level - S.shown) * Math.min(1, dt * 4);
            var target = S.mode === 'harbour' || S.mode === 'sink' ? (S.won ? 1 : S.prog) : (S.ph < 0 ? 0 : (S.ph + (1 - S.plan.length / PLAN[S.ph].length) * (S.active || !S.plan.length ? 1 : 0)) / 3);
            S.prog = Math.max(S.prog, target);
            S.shownProg += (S.prog - S.shownProg) * Math.min(1, dt * 2);
        }
        function update(k, dt) {
            var g = S.g, i;
            anim(k, dt);
            if (S.mode !== 'sea') return;
            // spawn the plan
            if (S.active && S.plan.length) {
                S.planT -= dt;
                if (S.planT <= 0) {
                    var it = S.plan[0], ok = true;
                    if (it === 'h' || it === 'f') {
                        var sl = pickSlot();
                        if (sl < 0) ok = false;
                        else if (it === 'h') spawnHole(k, sl);
                        else spawnFox(k, sl);
                    } else spawnCoin(k);
                    if (ok) { S.plan.shift(); S.planT = PH[S.ph].gap * (it === 'c' ? 0.6 : 1) + rand(0, 0.3); }
                }
            }
            // holes
            var leak = 0;
            for (i = S.holes.length - 1; i >= 0; i--) {
                var h = S.holes[i];
                h.t += dt;
                if (h.seen > 0) h.seen = Math.max(0, h.seen - dt * 0.8);
                if (h.st === 'patch') { h.pt += dt; if (h.pt > 6) S.holes.splice(i, 1); continue; }
                if (h.st === 'crack' && h.t >= 0.45) h.st = 'open';
                if (!h.big && h.t >= PH[S.ph].big) {
                    h.big = true;
                    k.breakCombo();
                    var hw = holeWorld(k, h);
                    k.pop(hw.x, hw.y - 30, 'الثقب كبر! 😟', '#ffb0a0', 15);
                    k.sfx('jar');
                }
                leak += h.st === 'crack' ? LEAK.crack : (h.big ? LEAK.big : LEAK.open);
                if (h.st !== 'crack' && Math.random() < dt * (h.big ? 7 : 4)) {
                    var hw2 = holeWorld(k, h), sd = g.slots[h.sl].side;
                    k.emit(hw2.x + sd * g.r, hw2.y + g.r * 0.3, 1, { colors: ['#bfe6ff', '#ffffff'], dir: Math.PI / 2 - sd * 0.9, spread: 0.4, grav: 380, up: 0, vmin: 40, vmax: 90, rmin: 1.2, rmax: 2.4, lmin: 0.3, lmax: 0.5 });
                }
            }
            // foxes
            for (i = S.foxes.length - 1; i >= 0; i--) {
                var f = S.foxes[i], sp = g.sw * (PH[S.ph].fox || 0.15);
                f.t += dt;
                if (f.st === 'walk') {
                    f.x += f.dir * sp * dt;
                    if ((f.dir > 0 && f.x >= f.tx) || (f.dir < 0 && f.x <= f.tx)) { f.x = f.tx; f.st = 'gnaw'; f.gn = 0; }
                } else if (f.st === 'gnaw') {
                    f.gn += dt;
                    if (Math.random() < dt * 9) {
                        var fw = toWorld(shipO(k), f.x + f.dir * g.foxS * 0.45, 0);
                        k.emit(fw.x, fw.y, 1, { colors: ['#c8955a', '#e8d3a8'], grav: 300, up: 60, vmin: 30, vmax: 80, rmin: 1.3, rmax: 2.4, lmin: 0.3, lmax: 0.5 });
                    }
                    if (f.gn >= PH[S.ph].gnaw) gnawDone(k, f);
                } else if (f.st === 'flee') {
                    f.x += f.dir * sp * 1.9 * dt;
                    if (Math.abs(f.x) > g.sw * 0.5) S.foxes.splice(i, 1);
                } else if (f.st === 'jump') {
                    f.vy += g.hh * 7 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
                    if (f.y > g.hh * 0.55 && f.vy > 0) {
                        var jw = toWorld(shipO(k), f.x, g.hh * 0.5);
                        k.sfx('splash');
                        k.emit(jw.x, Math.max(jw.y, g.seaY), 14, { colors: ['#9fd6ff', '#ffffff'], dir: -Math.PI / 2, spread: 0.7, grav: 420, vmin: 80, vmax: 200 });
                        S.foxes.splice(i, 1);
                    }
                }
            }
            // coins
            for (i = S.coins.length - 1; i >= 0; i--) {
                var c = S.coins[i];
                c.t += dt;
                if (c.st === 'on') {
                    c.x += c.vx * dt; c.y = c.by + Math.sin(c.t * 2.4 + c.ph) * 7;
                    if (c.x > g.W + 34) { S.coins.splice(i, 1); if (k.combo > 0) k.breakCombo(); }
                } else if (c.t > 0.55) S.coins.splice(i, 1);
            }
            // the lantern and the lighthouse (phase 3)
            S.lantern = S.ph === 2 && k.pdown;
            if (S.lantern) {
                S.lx = k.px; S.ly = k.py;
                if (!S.lampShown && lamp.t) { S.lampShown = true; S.banner = { s: plain(lamp.t), ref: plain(lamp.ref || ''), icon: '🏮', tt: 0, dur: 3.4 }; }
                lanternStep(k, dt);
            } else { S.holdH = null; S.holdT = 0; }
            if (S.ph === 2) {
                S.beamT += dt;
                var bm = beam(k);
                if (bm) {
                    for (i = 0; i < S.holes.length; i++) {
                        var bh = S.holes[i];
                        if (!isOpen(bh)) continue;
                        var bw = holeWorld(k, bh);
                        if (inBeam(bm, bw.x, bw.y)) bh.seen = 1.4;
                    }
                }
            }
            // water
            if (S.grace > 0) {
                S.grace -= dt;
                S.level = Math.max(0, S.level - 0.1 * dt);
                if (Math.random() < dt * 5) {
                    var o2 = shipO(k), bx = o2.x + rand(-0.35, 0.35) * g.sw;
                    k.emit(bx, o2.y - g.hh * 0.15, 3, { colors: ['#9fd6ff', '#ffffff'], dir: -Math.PI / 2, spread: 0.5, grav: 420, vmin: 120, vmax: 220 });
                }
            } else {
                S.level += (leak - S.pump) * dt;
                if (!S.active && !openCount()) S.level -= 0.2 * dt;
                S.level = clamp(S.level, 0, 1);
                if (S.level >= 1) { flood(k); if (k.state !== 'play') return; }
            }
            if (S.level > 0.72 && S.grace <= 0) {
                S.alarmT -= dt;
                if (S.alarmT <= 0) { S.alarmT = 0.5; k.sfx('tick'); }
                if (!S.warned) { S.warned = true; k.pop(g.W / 2, g.deckY - g.mastH * 0.3, 'المية بتعلى! سد الثقوب 🌊', '#ffe7a3', 17); }
            } else if (S.level < 0.5) S.warned = false;
            // phase over?
            if (S.active && !S.plan.length && !openCount() && !S.foxes.length && !S.coins.length) phaseClear(k);
        }
        function beam(k) {
            if (S.ph !== 2 || S.night < 0.4) return null;
            var ph = S.beamT % BEAM_P;
            if (ph > BEAM_SW) return null;
            var g = S.g, p = ph / BEAM_SW;
            return { lx: g.lhX, ly: g.seaY - g.lhH * 1.06, xb: lerp(g.cx + g.sw * 0.85, g.cx - g.sw * 0.85, p), bw: g.sw * 0.2, a: Math.sin(p * Math.PI) };
        }
        function inBeam(b, x, y) {
            var H = S.g.H, f = (y - b.ly) / Math.max(1, H - b.ly);
            if (f <= 0) return false;
            var xc = b.lx + (b.xb - b.lx) * f;
            return Math.abs(x - xc) < b.bw * f;
        }

        /* -------------------------------------------------------- drawing */
        function drawFox(ctx, x, y, s, dir, t, st) {
            ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1);
            var run = st === 'walk' || st === 'flee' ? t * (st === 'flee' ? 22 : 14) : 0;
            if (st === 'jump') { ctx.translate(0, -s * 0.4); ctx.rotate(t * 9); ctx.translate(0, s * 0.4); }
            var bob = run ? Math.abs(Math.sin(run)) * s * 0.05 : 0, i;
            ctx.translate(0, -bob);
            ctx.strokeStyle = '#3a2414'; ctx.lineWidth = Math.max(2, s * 0.08); ctx.lineCap = 'round';
            var lx = [-0.3, -0.16, 0.18, 0.32];
            for (i = 0; i < 4; i++) {
                var sw = run ? Math.sin(run + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * s * 0.12 : 0;
                ctx.beginPath(); ctx.moveTo(lx[i] * s, -s * 0.32); ctx.lineTo(lx[i] * s + sw, -s * 0.02 + bob); ctx.stroke();
            }
            ctx.save(); ctx.translate(-s * 0.4, -s * 0.44); ctx.rotate(-0.45 + Math.sin(t * 7) * 0.18);
            ctx.fillStyle = '#e06a22'; ctx.beginPath(); ctx.ellipse(-s * 0.28, 0, s * 0.34, s * 0.14, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff4e6'; ctx.beginPath(); ctx.ellipse(-s * 0.56, 0, s * 0.1, s * 0.09, 0, 0, TAU); ctx.fill();
            ctx.restore();
            var bg = ctx.createLinearGradient(0, -s * 0.62, 0, -s * 0.22);
            bg.addColorStop(0, '#f08a3a'); bg.addColorStop(1, '#c2531a');
            ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.42, s * 0.2, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff1e0'; ctx.beginPath(); ctx.ellipse(s * 0.12, -s * 0.31, s * 0.2, s * 0.08, 0, 0, TAU); ctx.fill();
            var hx = s * 0.42, hy = st === 'gnaw' ? -s * 0.28 + Math.sin(t * 30) * s * 0.03 : -s * 0.6;
            ctx.fillStyle = '#ee7d2e';
            ctx.beginPath(); ctx.moveTo(hx - s * 0.14, hy - s * 0.12); ctx.lineTo(hx + s * 0.32, hy + s * 0.04); ctx.lineTo(hx - s * 0.1, hy + s * 0.16); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.arc(hx - s * 0.04, hy, s * 0.15, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff1e0';
            ctx.beginPath(); ctx.moveTo(hx, hy + s * 0.04); ctx.lineTo(hx + s * 0.3, hy + s * 0.05); ctx.lineTo(hx - s * 0.04, hy + s * 0.15); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#b2481a';
            ctx.beginPath(); ctx.moveTo(hx - s * 0.17, hy - s * 0.06); ctx.lineTo(hx - s * 0.13, hy - s * 0.33); ctx.lineTo(hx - s * 0.01, hy - s * 0.1); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(hx - s * 0.02, hy - s * 0.1); ctx.lineTo(hx + s * 0.04, hy - s * 0.33); ctx.lineTo(hx + s * 0.1, hy - s * 0.07); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#1b0f08';
            ctx.beginPath(); circ(ctx, hx + s * 0.31, hy + s * 0.04, s * 0.035); ctx.fill();
            ctx.beginPath(); circ(ctx, hx + s * 0.06, hy - s * 0.03, s * 0.032); ctx.fill();
            ctx.restore();
            return { x: x + (dir < 0 ? -1 : 1) * (hx + s * 0.06), y: y + hy - s * 0.03 - bob };
        }
        function holeShape(ctx, x, y, r, seed) {
            var rg = seeded(seed);
            ctx.beginPath();
            for (var i = 0; i < 9; i++) {
                var a = i / 9 * TAU, rr2 = r * (0.75 + rg() * 0.45);
                if (i === 0) ctx.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.8);
                else ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.8);
            }
            ctx.closePath();
        }
        function drawHole(ctx, k, h, waterY) {
            var g = S.g, sl = g.slots[h.sl], x = sl.x, y = sl.y, r = g.r, t = k.rt;
            if (h.st === 'patch') {
                var a = h.pt > 5 ? clamp(6 - h.pt, 0, 1) : 1, sc = h.pt < 0.15 ? 1.3 - h.pt * 2 : 1;
                ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate((h.seed % 7 - 3) * 0.05); ctx.scale(sc, sc);
                ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -r * 1.55 + 2, -r * 0.7 + 2, r * 3.1, r * 1.4, 3); ctx.fill();
                ctx.fillStyle = vgrad(ctx, -r * 0.7, r * 0.7, ['#d9a868', '#a8723a']); rr(ctx, -r * 1.55, -r * 0.7, r * 3.1, r * 1.4, 3); ctx.fill();
                ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 1.2; ctx.stroke();
                ctx.strokeStyle = 'rgba(107,68,35,0.45)'; ctx.beginPath(); ctx.moveTo(-r * 1.3, -r * 0.1); ctx.lineTo(r * 1.3, r * 0.05); ctx.stroke();
                ctx.fillStyle = '#555'; ctx.beginPath(); circ(ctx, -r * 1.15, 0, 1.8); circ(ctx, r * 1.15, 0, 1.8); ctx.fill();
                ctx.restore();
                return;
            }
            var grow = h.big ? 1.45 + Math.sin(t * 8) * 0.05 : 1, p = h.st === 'crack' ? clamp(h.t / 0.45, 0, 1) : 1;
            // jet into the hold
            if (h.st === 'open') {
                var sd = sl.side, wy = Math.max(y + r, waterY), wdt = r * (h.big ? 0.9 : 0.55);
                ctx.strokeStyle = 'rgba(150,210,255,0.85)'; ctx.lineWidth = wdt; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(x + sd * r * 0.3, y); ctx.quadraticCurveTo(x + sd * r * 1.6, y + r * 0.4, x + sd * r * 2.1, wy); ctx.stroke();
                if (ctx.setLineDash) {
                    ctx.setLineDash([4, 7]); ctx.lineDashOffset = -t * 60;
                    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1.2, wdt * 0.3);
                    ctx.beginPath(); ctx.moveTo(x + sd * r * 0.3, y); ctx.quadraticCurveTo(x + sd * r * 1.6, y + r * 0.4, x + sd * r * 2.1, wy); ctx.stroke();
                    ctx.setLineDash([]);
                }
                if (wy === waterY) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ell(ctx, x + sd * r * 2.1, wy, r * 0.7 + Math.sin(t * 12) * 1.5, r * 0.22); ctx.fill(); }
            }
            if (h.st === 'crack') {
                ctx.strokeStyle = '#120a04'; ctx.lineWidth = 1.6;
                var rg = seeded(h.seed);
                ctx.beginPath();
                for (var i = 0; i < 6; i++) { var a = rg() * TAU, l = r * (0.8 + rg() * 0.8) * p; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l * 0.5 + rg() * 3, y + Math.sin(a) * l * 0.5); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
                ctx.stroke();
            }
            ctx.save(); ctx.translate(x, y); ctx.scale(grow * (0.4 + 0.6 * p), grow * (0.4 + 0.6 * p));
            holeShape(ctx, 0, 0, r, h.seed);
            ctx.fillStyle = '#081a2e'; ctx.fill();
            ctx.strokeStyle = h.big ? '#ff8a6a' : '#7cc4ee'; ctx.lineWidth = 1.8; ctx.stroke();
            ctx.fillStyle = 'rgba(120,200,255,0.55)'; ctx.beginPath(); ell(ctx, -r * 0.2, -r * 0.15, r * 0.35, r * 0.16); ctx.fill();
            ctx.restore();
            var lb = y - r * grow - 12;
            chip(ctx, h.label, x, lb, 13, h.big ? 'rgba(170,30,30,0.94)' : 'rgba(18,30,52,0.9)', '#fff', h.big ? '#ffd0c0' : 'rgba(124,196,238,0.7)');
        }
        function drawCoin(ctx, k, c) {
            var g = S.g, x = c.x, y = c.y, r = g.coinR, a = 1;
            if (c.st === 'got') {
                var p = clamp(c.t / 0.5, 0, 1);
                x = lerp(c.gx, g.W - 60, eo(p)); y = lerp(c.gy, 24, eo(p)); r *= 1 - p * 0.6; a = 1 - p * 0.5;
            }
            ctx.save(); ctx.globalAlpha = a;
            var hg = ctx.createRadialGradient(x, y, 2, x, y, r * 2.3);
            hg.addColorStop(0, 'rgba(255,230,150,0.65)'); hg.addColorStop(1, 'rgba(255,230,150,0)');
            ctx.fillStyle = hg; ctx.beginPath(); circ(ctx, x, y, r * 2.3); ctx.fill();
            var spin = Math.abs(Math.cos(k.rt * 2.2 + c.ph));
            var cg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
            cg.addColorStop(0, '#fff3b8'); cg.addColorStop(0.6, '#e9b949'); cg.addColorStop(1, '#a8741c');
            ctx.fillStyle = cg; ctx.beginPath(); ell(ctx, x, y, r * (0.35 + 0.65 * spin), r); ctx.fill();
            ctx.strokeStyle = '#7a4f10'; ctx.lineWidth = 1.5; ctx.stroke();
            if (spin > 0.55) drawCross(ctx, x, y, r * 0.5 * spin, '#8e1f1f', k.dpr);
            ctx.restore();
            if (c.st === 'on' && c.label) chip(ctx, c.label, x, y - r - 14, 13, 'rgba(122,79,16,0.92)', '#fff3cf', C.goldL);
        }
        function drawLighthouse(ctx, k, a) {
            var g = S.g, x = g.lhX, base = g.seaY + 1, h = g.lhH, w = h * 0.16;
            ctx.save(); ctx.globalAlpha = a;
            ctx.fillStyle = '#2c3440'; ctx.beginPath(); ell(ctx, x, base, w * 2, h * 0.08); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x - w * 0.6, base); ctx.lineTo(x - w * 0.4, base - h); ctx.lineTo(x + w * 0.4, base - h); ctx.lineTo(x + w * 0.6, base); ctx.closePath();
            ctx.fillStyle = '#e8e2d6'; ctx.fill();
            ctx.save(); ctx.clip(); ctx.fillStyle = '#b83a2a';
            for (var i = 0; i < 3; i++) ctx.fillRect(x - w, base - h * (0.2 + i * 0.3), w * 2, h * 0.12);
            ctx.restore();
            ctx.fillStyle = '#333'; ctx.fillRect(x - w * 0.55, base - h - h * 0.02, w * 1.1, h * 0.03);
            ctx.fillStyle = '#fff3a0'; ctx.fillRect(x - w * 0.35, base - h * 1.12, w * 0.7, h * 0.1);
            ctx.fillStyle = '#8e1f1f'; ctx.beginPath(); ctx.moveTo(x - w * 0.5, base - h * 1.12); ctx.lineTo(x, base - h * 1.25); ctx.lineTo(x + w * 0.5, base - h * 1.12); ctx.closePath(); ctx.fill();
            ctx.restore();
        }
        function drawSea(ctx, k, front) {
            var g = S.g, W = g.W, H = g.H, t = k.rt, calm = S.mode === 'harbour' ? 1 - S.harbour * 0.6 : 1, i, x;
            if (!front) {
                blit(ctx, S.sea, 0, g.seaY);
                ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5;
                for (var row = 0; row < 4; row++) {
                    var ry = g.seaY + 6 + row * (H - g.seaY) * 0.2, sp = 30 + row * 26, off = (S.dist * (0.5 + row * 0.35)) % sp;
                    ctx.beginPath();
                    for (x = -sp + off; x < W + sp; x += sp) { ctx.moveTo(x, ry); ctx.quadraticCurveTo(x + sp * 0.25, ry - 3 - row, x + sp * 0.5, ry); }
                    ctx.stroke();
                }
                return;
            }
            var top = g.seaY + g.hh * 0.42;
            var fg = ctx.createLinearGradient(0, top - 6, 0, H);
            fg.addColorStop(0, 'rgba(40,130,190,0.55)'); fg.addColorStop(0.25, 'rgba(25,100,160,0.9)'); fg.addColorStop(1, 'rgba(10,55,95,0.98)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.moveTo(0, H);
            for (x = 0; x <= W + 8; x += 8) ctx.lineTo(x, top + Math.sin(x * 0.025 + t * 1.8 + S.dist * 0.02) * 4 * calm + Math.sin(x * 0.06 - t * 2.4) * 2 * calm);
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
            ctx.beginPath();
            for (x = 0; x <= W + 8; x += 8) { var yy = top + Math.sin(x * 0.025 + t * 1.8 + S.dist * 0.02) * 4 * calm + Math.sin(x * 0.06 - t * 2.4) * 2 * calm; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
            ctx.stroke();
            // wake behind the stern (the ship sails left, so the wake trails right)
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            for (i = 0; i < 6; i++) {
                var wx = g.cx + g.sw * 0.45 + ((i * 37 + S.dist * 1.2) % (g.W * 0.5)), wy = top + 6 + (i % 3) * 5;
                ctx.fillRect(wx, wy, 10 + (i % 3) * 6, 1.6);
            }
        }
        function drawDark(ctx, k, bm) {
            var g = S.g, W = g.W, H = g.H, d = S.dark, x = d.getContext('2d');
            x.setTransform(k.dpr, 0, 0, k.dpr, 0, 0);
            x.globalCompositeOperation = 'source-over';
            x.clearRect(0, 0, W, H);
            x.fillStyle = 'rgba(3,7,20,' + (0.9 * S.night) + ')'; x.fillRect(0, 0, W, H);
            x.globalCompositeOperation = 'destination-out';
            if (bm) {
                var ga = 0.92 * bm.a;
                x.fillStyle = 'rgba(0,0,0,' + ga + ')';
                x.beginPath(); x.moveTo(bm.lx, bm.ly); x.lineTo(bm.xb - bm.bw, H); x.lineTo(bm.xb + bm.bw, H); x.closePath(); x.fill();
            }
            var lg = x.createRadialGradient(g.lhX, g.seaY - g.lhH * 1.06, 1, g.lhX, g.seaY - g.lhH * 1.06, g.hh * 0.35);
            lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = lg; x.fillRect(0, 0, W, H);
            if (S.lantern) {
                var R = g.lampR, rg = x.createRadialGradient(S.lx, S.ly, 2, S.lx, S.ly, R);
                rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = rg; x.beginPath(); circ(x, S.lx, S.ly, R); x.fill();
            }
            x.globalCompositeOperation = 'source-over';
            ctx.drawImage(d, 0, 0, W, H);
        }
        function draw(k, ctx, W, H) {
            var g = S.g, t = k.rt, i, o = shipO(k), n = S.night;
            // sky, clouds / fog, far coast, harbour, lighthouse
            blit(ctx, S.sky, 0, 0);
            if (n > 0.01) { ctx.globalAlpha = n; blit(ctx, S.nightSky, 0, 0); ctx.globalAlpha = 1; }
            ctx.globalAlpha = 1 - n * 0.75; tiled(ctx, S.clouds, -S.dist * 0.12, 0, W); ctx.globalAlpha = 1;
            tiled(ctx, S.far, -S.dist * 0.3, 0, W);
            if (S.harbour > 0) blit(ctx, S.harb, -W * (1 - eo(S.harbour)), g.seaY - S.harb._h + 2);
            if (S.ph >= 2 || n > 0.05) drawLighthouse(ctx, k, S.mode === 'harbour' ? 1 - S.harbour : clamp(n * 1.5, 0, 1));
            drawSea(ctx, k, false);
            // foam where the hull meets the sea
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.beginPath(); ell(ctx, o.x - g.sw * 0.43, g.seaY + 2, g.sw * 0.07 + Math.sin(t * 5) * 2, 3); ell(ctx, o.x + g.sw * 0.44, g.seaY + 2, g.sw * 0.06, 2.5); ctx.fill();
            // the ship
            ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r);
            blit(ctx, S.shipC, -S.shipC._ox, -S.shipC._oy);
            // pennant
            var m1 = -g.sw * 0.14, ft = -g.mastH;
            ctx.fillStyle = '#8e1f1f';
            ctx.beginPath(); ctx.moveTo(m1, ft); ctx.quadraticCurveTo(m1 + g.hh * 0.15, ft + Math.sin(t * 6) * 3, m1 + g.hh * 0.3, ft + 4 + Math.sin(t * 6 + 1) * 3); ctx.lineTo(m1, ft + 9); ctx.closePath(); ctx.fill();
            // water in the hold (a world-level surface)
            var hb = g.hh * 0.9, htop = g.hh * 0.08, ly = hb - S.shown * (hb - htop) * 0.95, tn = Math.tan(o.r);
            ctx.save(); holdPath(ctx, g.sw, g.hh); ctx.clip();
            if (S.shown > 0.003) {
                ctx.beginPath(); ctx.moveTo(-g.sw * 0.42, g.hh);
                for (var wx = -g.sw * 0.42; wx <= g.sw * 0.44; wx += 8) ctx.lineTo(wx, ly - wx * tn + Math.sin(wx * 0.06 + t * 4) * 2);
                ctx.lineTo(g.sw * 0.44, g.hh); ctx.closePath();
                ctx.fillStyle = vgrad(ctx, ly - 4, hb, ['rgba(90,170,230,0.78)', 'rgba(25,80,140,0.88)']); ctx.fill();
                ctx.strokeStyle = 'rgba(220,240,255,0.7)'; ctx.lineWidth = 1.5;
                ctx.beginPath();
                for (var wx2 = -g.sw * 0.42; wx2 <= g.sw * 0.44; wx2 += 8) { var yy2 = ly - wx2 * tn + Math.sin(wx2 * 0.06 + t * 4) * 2; if (wx2 === -g.sw * 0.42) ctx.moveTo(wx2, yy2); else ctx.lineTo(wx2, yy2); }
                ctx.stroke();
            }
            // danger line
            var dl = htop + (hb - htop) * 0.05 + 1, danger = S.level > 0.72 && S.mode === 'sea';
            ctx.strokeStyle = danger ? 'rgba(255,70,50,' + (0.6 + 0.4 * Math.sin(t * 12)) + ')' : 'rgba(255,90,70,0.55)';
            ctx.lineWidth = danger ? 2.5 : 1.5;
            if (ctx.setLineDash) ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.moveTo(-g.sw * 0.4, dl); ctx.lineTo(g.sw * 0.42, dl); ctx.stroke();
            if (ctx.setLineDash) ctx.setLineDash([]);
            ctx.restore();
            // holes (patches first, so open holes and their labels stay on top)
            for (i = 0; i < S.holes.length; i++) if (S.holes[i].st === 'patch') drawHole(ctx, k, S.holes[i], ly);
            for (i = 0; i < S.holes.length; i++) if (S.holes[i].st !== 'patch') drawHole(ctx, k, S.holes[i], ly - g.slots[S.holes[i].sl].x * tn);
            // foxes on the deck
            var eyes = [];
            for (i = 0; i < S.foxes.length; i++) {
                var f = S.foxes[i];
                var hd = drawFox(ctx, f.x, f.y, g.foxS, f.dir, t + f.id, f.st);
                eyes.push(hd);
                if (f.st === 'gnaw') {
                    var gp = clamp(f.gn / PH[Math.min(2, Math.max(0, S.ph))].gnaw, 0, 1);
                    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(f.x, -g.foxS * 0.45, g.foxS * 0.75, 0, TAU); ctx.stroke();
                    ctx.strokeStyle = gp > 0.7 ? '#ff5a3c' : '#ffcf5a'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(f.x, -g.foxS * 0.45, g.foxS * 0.75, -Math.PI / 2, -Math.PI / 2 + TAU * gp); ctx.stroke();
                }
                if ((f.st === 'walk' || f.st === 'gnaw') && f.label) chip(ctx, f.label, f.x, -g.foxS * 1.35, 13, 'rgba(120,40,10,0.93)', '#ffe9b8', '#f0a060');
            }
            ctx.restore();
            drawSea(ctx, k, true);
            // coins (glowing above the night in phase 3)
            var darkOn = n > 0.02;
            if (!darkOn) for (i = 0; i < S.coins.length; i++) drawCoin(ctx, k, S.coins[i]);
            // night: darkness with the beam and the lantern cut out
            var bm = beam(k);
            if (darkOn) {
                drawDark(ctx, k, bm);
                // lighthouse lamp glow and beam haze
                var lyy = g.seaY - g.lhH * 1.06, lg2 = ctx.createRadialGradient(g.lhX, lyy, 1, g.lhX, lyy, g.hh * 0.3);
                lg2.addColorStop(0, 'rgba(255,240,170,' + 0.9 * n + ')'); lg2.addColorStop(1, 'rgba(255,240,170,0)');
                ctx.fillStyle = lg2; ctx.beginPath(); circ(ctx, g.lhX, lyy, g.hh * 0.3); ctx.fill();
                if (bm) {
                    ctx.fillStyle = 'rgba(255,240,180,' + (0.13 * bm.a * n) + ')';
                    ctx.beginPath(); ctx.moveTo(bm.lx, bm.ly); ctx.lineTo(bm.xb - bm.bw, H); ctx.lineTo(bm.xb + bm.bw, H); ctx.closePath(); ctx.fill();
                }
                // fog bands
                for (i = 0; i < 3; i++) {
                    var fy = g.seaY - g.hh * (0.9 - i * 0.5), fx = ((S.dist * (0.2 + i * 0.1) + i * 170) % (W + 300)) - 150;
                    ctx.fillStyle = 'rgba(190,200,220,' + (0.07 * n) + ')';
                    ctx.beginPath(); ell(ctx, fx, fy, W * 0.4, g.hh * 0.18); ell(ctx, fx - W * 0.5, fy + 10, W * 0.3, g.hh * 0.14); ctx.fill();
                }
                // remembered holes (after the beam passed), faint drips, fox eyes
                for (i = 0; i < S.holes.length; i++) {
                    var h = S.holes[i];
                    if (!isOpen(h)) continue;
                    var hw = holeWorld(k, h);
                    if (h.seen > 0) {
                        ctx.strokeStyle = 'rgba(255,225,140,' + clamp(h.seen, 0, 1) * 0.8 * n + ')'; ctx.lineWidth = 2;
                        ctx.beginPath(); circ(ctx, hw.x, hw.y, g.r * 1.8); ctx.stroke();
                    }
                    if ((t + h.id * 0.37) % 1.6 < 0.22) { ctx.fillStyle = 'rgba(190,230,255,0.55)'; ctx.beginPath(); circ(ctx, hw.x + g.r * 1.2, hw.y + g.r + ((t + h.id * 0.37) % 1.6) * 40, 1.6); ctx.fill(); }
                }
                ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r);
                for (i = 0; i < eyes.length; i++) {
                    if (S.foxes[i] && S.foxes[i].st !== 'jump') {
                        ctx.fillStyle = 'rgba(255,230,90,' + (0.85 * n) + ')';
                        ctx.beginPath(); circ(ctx, eyes[i].x, eyes[i].y, 2.2); circ(ctx, eyes[i].x - S.foxes[i].dir * 4, eyes[i].y - 1, 2); ctx.fill();
                    }
                }
                ctx.restore();
                for (i = 0; i < S.coins.length; i++) drawCoin(ctx, k, S.coins[i]);
                // the lantern and the hold progress
                if (S.lantern) {
                    var wg = ctx.createRadialGradient(S.lx, S.ly, 2, S.lx, S.ly, g.lampR);
                    wg.addColorStop(0, 'rgba(255,210,120,0.22)'); wg.addColorStop(1, 'rgba(255,210,120,0)');
                    ctx.fillStyle = wg; ctx.beginPath(); circ(ctx, S.lx, S.ly, g.lampR); ctx.fill();
                    emo(ctx, '🏮', S.lx, S.ly - 34, 26);
                    if (S.holdH && isOpen(S.holdH)) {
                        var hp = holeWorld(k, S.holdH);
                        ctx.strokeStyle = '#ffe7a3'; ctx.lineWidth = 4; ctx.lineCap = 'round';
                        ctx.beginPath(); ctx.arc(hp.x, hp.y, g.r * 2, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(S.holdT / HOLD, 0, 1)); ctx.stroke();
                    }
                }
            }
            // route to the harbour (bottom): the ship sails left toward the anchor
            if (S.ph >= 0) {
                var rw = Math.min(W * 0.62, 340), rx = (W - rw) / 2, ry = H - 15;
                ctx.fillStyle = 'rgba(10,30,50,0.45)'; rr(ctx, rx - 16, ry - 9, rw + 32, 18, 9); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
                if (ctx.setLineDash) ctx.setLineDash([4, 5]);
                ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
                if (ctx.setLineDash) ctx.setLineDash([]);
                ctx.strokeStyle = C.goldL; ctx.lineWidth = 2.5;
                var sx = rx + rw * (1 - S.shownProg);
                ctx.beginPath(); ctx.moveTo(rx + rw, ry); ctx.lineTo(sx, ry); ctx.stroke();
                emo(ctx, '⚓', rx - 4, ry, 13);
                emo(ctx, '⛵', sx, ry - 2, 15);
            }
            // banners and hints
            if (S.banner) verseBanner(ctx, k, S.banner, W / 2, clamp(H * 0.26, 90, 150), W * 0.9);
            if (S.hint > 0 && S.mode === 'sea') {
                ctx.globalAlpha = clamp(S.hint, 0, 1);
                chip(ctx, S.hintS, W / 2, clamp(g.deckY - g.mastH - 22, 64, H * 0.4), clamp(H * 0.03, 13, 16), 'rgba(10,20,40,0.88)', '#fff', C.gold);
                ctx.globalAlpha = 1;
            }
            if (S.grace > 0 && S.mode === 'sea') {
                ctx.globalAlpha = clamp(S.grace, 0, 1) * 0.9;
                emo(ctx, '🪣', o.x - g.sw * 0.2 + Math.sin(t * 9) * 6, o.y - g.hh * 0.32, 22);
                emo(ctx, '🪣', o.x + g.sw * 0.22 + Math.cos(t * 9) * 6, o.y - g.hh * 0.32, 22);
                ctx.globalAlpha = 1;
            }
            if (S.mode === 'harbour' && S.harbour > 0.5) {
                if (Math.random() < 0.15) k.emit(rand(0, W), H * 0.15, 2, { colors: [C.goldL, '#fff', '#9dffb0', '#ffb0c8'], grav: 80, up: 30 });
            }
        }

        var k = createCore(host, data, api, {
            title: 'سفينة الأمانة', icon: '⛵',
            howto: { kind: 'tap', text: 'اضغط على الثقب عشان تسدّه 🔨، وطفّش الثعلب قبل ما يقرض الخشب، ولمّ الدهب. في الضلمة: دوس مطوّل والفانوس يكشف الثقب ويسدّه 🏮' },
            lives: 3, comboStep: 4, maxMult: 3, askBonus: 40, pad: [146.8, 220],
            rawMax: function (k) { return k.perfectRaw(NITEMS, HIT) + k.maxLives * LIFEB + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            idle: function (k, dt) { anim(k, dt); },
            reward: function (k) {
                S.pump += 0.012; S.level = 0;
                if (k.lives != null && k.lives < k.maxLives) { k.lives++; k.hud(); return '❤️ قلب زيادة و⚓ المضخة أقوى'; }
                return '⚓ المضخة بقت أقوى: المية بتنزل أسرع';
            },
            update: function (k, dt) { update(k, dt); },
            finale: function (k, dt) { anim(k, dt); },
            down: function (k, p) {
                if (S.mode !== 'sea') return;
                if (S.ph === 2) { S.lx = p.x; S.ly = p.y; lanternStep(k, 0); return; }
                tapAt(k, p);
            },
            key: function (k, key, isDown) {
                if (key !== ' ' && key !== 'Enter') return false;
                if (!isDown || S.mode !== 'sea' || S.ph === 2) return true;
                var i, best = null;
                for (i = 0; i < S.foxes.length; i++) if (S.foxes[i].st === 'gnaw' || S.foxes[i].st === 'walk') { if (!best || (S.foxes[i].gn || 0) > (best.gn || 0)) best = S.foxes[i]; }
                if (best) { shoo(k, best); return true; }
                for (i = 0; i < S.holes.length; i++) if (isOpen(S.holes[i])) { plug(k, S.holes[i]); return true; }
                for (i = 0; i < S.coins.length; i++) if (S.coins[i].st === 'on') { collect(k, S.coins[i]); return true; }
                return true;
            },
            draw: function (k, ctx, W, H) { draw(k, ctx, W, H); }
        });
        S.g = S.g || G(k);
        // read-only hooks for tools/ checks (state and hit positions)
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * freeHeart.js
 * Level 1 (سلوكيات - نور وملح), station 3, lecture 4 «اللي بيحب .. بيسامح (الغفران)».
 * Adds freeHeart to the global L1_ARCADE using the shared kit exposed by level1-arcade.js
 * (L1_ARCADE._kit). Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, hurts, choices, heart stages, verses,
 * the repeated hurts and the traps) comes from the game's data; only generic UI strings live
 * here. Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt;
    var block = K.block, inRect = K.inRect, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var blitTiled = K.blitTiled, ridge = K.ridge, copticCross = K.copticCross, drawCross = K.drawCross;
    var figure = K.figure, flame = K.flame, emojiSprite = K.emojiSprite, createCore = K.createCore;

    /* ============================================================ local helpers */
    // Exact best score for n combo hits of the same value (consecutive, combo never broken).
    function seqMax(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0;
        for (var i = 0; i < list.length; i++) s += list[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function fill(n, v) { var out = []; for (var i = 0; i < n; i++) out.push(v); return out; }
    function hexRgb(hex) {
        var h = String(hex).replace('#', '');
        return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    }
    // Colour between a and b (hex), or along a list of stops when t spans several.
    function lc(a, b, t) {
        var x = hexRgb(a), y = hexRgb(b);
        t = clamp(t, 0, 1);
        return 'rgb(' + Math.round(lerp(x[0], y[0], t)) + ',' + Math.round(lerp(x[1], y[1], t)) + ',' + Math.round(lerp(x[2], y[2], t)) + ')';
    }
    function lcs(stops, t) {
        t = clamp(t, 0, 1) * (stops.length - 1);
        var i = Math.min(stops.length - 2, Math.floor(t));
        return lc(stops[i], stops[i + 1], t - i);
    }
    function pill(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        if (!s) return 0;
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    function arcRing(ctx, x, y, r, frac, col, lw, track) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = track || 'rgba(0,0,0,0.25)'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        if (frac <= 0) return;
        ctx.strokeStyle = col;
        ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0.001, 1)); ctx.stroke();
    }
    function emoji(ctx, k, e, x, y, size) {
        if (!e) return;
        var c = emojiSprite(e, size, k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    function person(ctx, k, x, y, h, dir, extra) {
        var f = { x: x, y: y, h: h, dir: dir, robe: '#f3ead6', mantle: '#2e6f8f', hair: '#2b1a0e', belt: C.gold, walk: -1, t: k.rt, dpr: k.dpr };
        if (extra) for (var e in extra) f[e] = extra[e];
        return figure(ctx, f);
    }
    // Coptic church silhouette: nave, dome, two bell towers, gold crosses, optional lit windows.
    function chapel(x, cx, gy, s, col, win) {
        x.fillStyle = col;
        x.fillRect(cx - s * 0.45, gy - s * 0.55, s * 0.9, s * 0.55);
        x.beginPath(); x.arc(cx, gy - s * 0.55, s * 0.3, Math.PI, 0); x.fill();
        x.fillRect(cx - s * 0.64, gy - s * 0.82, s * 0.17, s * 0.82); x.fillRect(cx + s * 0.47, gy - s * 0.82, s * 0.17, s * 0.82);
        x.beginPath(); x.arc(cx - s * 0.555, gy - s * 0.82, s * 0.085, Math.PI, 0); x.arc(cx + s * 0.555, gy - s * 0.82, s * 0.085, Math.PI, 0); x.fill();
        copticCross(x, cx, gy - s * 0.97, s * 0.08, C.gold, 'rgba(40,20,0,0.5)', 1);
        copticCross(x, cx - s * 0.555, gy - s * 0.97, s * 0.05, C.gold);
        copticCross(x, cx + s * 0.555, gy - s * 0.97, s * 0.05, C.gold);
        if (win) {
            x.fillStyle = win;
            x.beginPath(); x.arc(cx, gy - s * 0.18, s * 0.1, Math.PI, 0); x.lineTo(cx + s * 0.1, gy); x.lineTo(cx - s * 0.1, gy); x.closePath(); x.fill();
            x.fillRect(cx - s * 0.6, gy - s * 0.6, s * 0.09, s * 0.12); x.fillRect(cx + s * 0.51, gy - s * 0.6, s * 0.09, s * 0.12);
            x.beginPath(); circ(x, cx, gy - s * 0.42, s * 0.07); x.fill();
        }
    }
    // Verse banner: «text» + reference, scales in and fades out over dur.
    function verseBanner(ctx, k, b, cx, cy, maxW) {
        var a = b.tt < 0.35 ? eob(b.tt / 0.35) : clamp((b.dur - b.tt) / 0.5, 0, 1);
        if (a <= 0 || !b.s) return;
        var H = k.H, bw = Math.min(maxW, 480), bh = clamp(H * 0.15, 52, 70);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -bw / 2 + 2, -bh / 2 + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        if (b.icon) emoji(ctx, k, b.icon, -bw / 2 + 20, 0, 18);
        block(ctx, '«' + b.s + '»', 0, b.ref ? -bh * 0.12 : 0, bw - 76, bh * 0.62, clamp(H * 0.042, 13, 16), 900, '#3c1a08', 2);
        if (b.ref) txt(ctx, b.ref, 0, bh * 0.32, font(12, 800), C.red);
        ctx.restore();
    }
    function chainLink(ctx, x, y, w, h, rot, col) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = Math.max(2.5, h * 0.42);
        ctx.beginPath(); ell(ctx, 0.8, 1.2, w / 2, h / 2); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, h * 0.32);
        ctx.beginPath(); ell(ctx, 0, 0, w / 2, h / 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
        ctx.restore();
    }
    // Unit heart (x right, y up), about 32 wide and 29 tall, centred near the origin.
    function heartAt(t) {
        var s = Math.sin(t);
        return { x: 16 * s * s * s, y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5 };
    }

    /* ======================================================================
     * freeHeart -- قلب حر (الغفران)
     * Phase 1 «الشيلة التقيلة»: a young pilgrim climbs a hill toward a lit Coptic
     * church. Hurts (a word that wounded, a friend who betrayed...) are thrown at him
     * and drop as named stones into his backpack; every stone slows him. Tap a stone,
     * then pick the forgiving choice of two chips (slow motion while choosing): the
     * stone turns to light and flies to the church. The wrong chip makes the stone
     * heavier. Too heavy = he collapses (a life) and spills stones. He can only enter
     * the church with an empty pack.
     * Phase 2 «لا تغرب الشمس على غيظكم»: inside his heart while the sun sinks (the
     * visible timer). Anger embers appear and grow شرارة -> جمرة -> نار; hold a finger
     * on one to cool it (bigger ones take longer and score less). A fire left too long
     * spreads (a life). Embers still burning at sunset cost a life.
     * Phase 3 (twist) «سبعين مرة سبع مرات»: night; the pilgrim is bound by the chains
     * of «السجن الحقيقي» while the same person hurts him again and again, faster and
     * faster. Tap each hurt to forgive it: a counter climbs and the chain links crack.
     * But some bubbles are traps (forgiving is not trusting blindly): tapping one
     * costs a life, letting it pass = wisdom points. At the end the counter rolls up to
     * 70 x 7, the chains shatter, dawn breaks and a dove flies free.
     * Checkpoint reward: «سلام الله» -- embers stop growing / bubbles slow down for a
     * few seconds of the next phase.
     * Data: hurts[{t, e, good, bad}] (8 used), heart{stages[3], fruits[], coolers[]},
     *       again{person, prison, counter, hurts[{t, e}], traps[{t, e}]},
     *       verses{burden, sunset, seventy, wise, free: {s, ref}}, peace, howto, winTitle,
     *       questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.freeHeart = function (host, data, api) {
        data = data || {};
        function vs(o) { o = o || {}; return { s: plain(o.s || ''), ref: plain(o.ref || '') }; }
        var V = data.verses || {};
        var VB = { burden: vs(V.burden), sunset: vs(V.sunset), seventy: vs(V.seventy), wise: vs(V.wise), free: vs(V.free) };
        var HURTS = (data.hurts || []).filter(function (h) { return h && h.t && h.good && h.bad; })
            .map(function (h) { return { t: plain(h.t), e: plain(h.e || ''), good: plain(h.good), bad: plain(h.bad) }; });
        if (!HURTS.length) HURTS.push({ t: '…', e: '🗯️', good: '✔', bad: '✖' });
        var HT = data.heart || {};
        var STG = strList(HT.stages).map(plain); while (STG.length < 3) STG.push('');
        var FRUITS = strList(HT.fruits).map(plain), COOLERS = strList(HT.coolers).map(plain);
        var AG = data.again || {};
        function items(list) { return (list || []).filter(function (o) { return o && o.t; }).map(function (o) { return { t: plain(o.t), e: plain(o.e || '') }; }); }
        var AH = items(AG.hurts), AT = items(AG.traps);
        if (!AH.length) AH.push({ t: '…', e: '🗯️' });

        var N1 = 8, N2 = 10, NH = 9, NT = AT.length ? 3 : 0, N3 = NH + NT;
        var CLEAN = 15, CAP = 6, KEEP = 2, PEACE = 6;
        var CLIMB = 24;                       // seconds for the whole climb with an empty pack
        var T2 = 24, SPARK = 2.4, EMBER = 4.8, SPREAD = 7.6;
        var NEED = [0.35, 0.7, 1.2], PTS2 = [10, 6, 3];

        var S = {
            ph: 0, mode: 'idle', modeT: 0, g: null, bgs: {}, banner: null, peace: 0,
            dist: 0, scroll: 0, walk: 0, plan1: [], at1: [], next1: 0, lastThrow: -9, flights: [], stones: [],
            choice: null, downT: 0, fly: [], spill: [], clean1: true, stuckHint: false, stuckT: 0, sid: 0,
            t2: 0, at2: [], next2: 0, embers: [], hold: null, clean2: true, sunset: false,
            t3: 0, plan3: [], at3: [], dur3: [], next3: 0, bubbles: [], count: 0, prog3: 0, clean3: true,
            trapHint: false, hurtHint: false, roll: -1, dove: null, dawn: 0, links: [], throwT: 9, doves: [], bump: 0
        };
        for (var li = 0; li < 7; li++) S.links.push({ broken: false, t: 0 });

        /* ---- layout */
        function G(k) {
            var W = k.W, H = k.H, u = k.u, land = W >= H * 1.1, g = { W: W, H: H, u: u, land: land };
            g.slope = land ? 0.15 : 0.2;
            g.gMid = H * 0.8;
            g.px = W * (land ? 0.6 : 0.6);
            g.ph = land ? clamp(H * 0.3, 90, 170) : clamp(Math.min(H * 0.2, W * 0.4), 96, 170);
            g.sw = clamp(u * 0.3, 104, 134); g.sh = clamp(u * 0.075, 26, 32);
            g.cw = land ? Math.min(W * 0.5, 420) : Math.min(W - 20, 440); g.ccx = land ? W * 0.3 : W / 2; g.ch = land ? clamp(H * 0.3, 108, 132) : 136; g.cy = land ? 50 : 56;
            g.hcx = W / 2; g.hcy = H * (land ? 0.53 : 0.5);
            g.hs = land ? Math.min(H * 0.4, W * 0.3) : Math.min(W * 0.46, H * 0.3); g.hvy = land ? 1 : 1.12;
            g.horizon = H * (land ? 0.74 : 0.76);
            if (land) {
                g.fx = W * 0.86; g.fy = H * 0.9; g.fh = clamp(H * 0.32, 90, 170);
                g.qx = W * 0.17; g.qy = H * 0.9; g.qh = clamp(H * 0.34, 96, 180);
                g.ax = W * 0.8; g.ay = H * 0.5; g.bx = W * 0.24; g.by = H * 0.62;
                g.cx = W / 2; g.ccy = 70;
            } else {
                g.fx = W * 0.78; g.fy = H * 0.38; g.fh = clamp(H * 0.15, 70, 120);
                g.qx = W * 0.3; g.qy = H * 0.92; g.qh = clamp(H * 0.2, 96, 150);
                g.ax = W * 0.66; g.ay = H * 0.3; g.bx = W * 0.4; g.by = H * 0.76;
                g.cx = W * 0.3; g.ccy = 84;
            }
            g.bw = Math.min(W * (land ? 0.34 : 0.68), 250); g.bh = clamp(u * 0.13, 48, 58);
            // heart outline in screen space
            g.heart = [];
            for (var i = 0; i < 72; i++) { var p = heartAt(i / 72 * TAU); g.heart.push({ x: g.hcx + p.x / 16 * g.hs, y: g.hcy - p.y / 16 * g.hs * g.hvy }); }
            return g;
        }
        function gy(x) { var g = S.g; return g.gMid + (x - g.W / 2) * g.slope; }
        function layout(k) {
            S.g = G(k); S.bgs = {};
            for (var i = 0; i < S.embers.length; i++) placeEmber(S.embers[i], S.embers[i].u, S.embers[i].v);
        }

        /* ---- backgrounds (cached per size) */
        function bg1(k) {
            if (S.bgs.sky1) return S.bgs;
            var g = S.g, W = g.W, H = g.H;
            S.bgs.sky1 = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, H, ['#7cc4ef', '#bfe3f5', '#fde7c0']); x.fillRect(0, 0, W, H);
                var r = seeded(11);
                for (var c = 0; c < 4; c++) {
                    var cx = r() * W, cy = H * (0.08 + r() * 0.22), s = 26 + r() * 30;
                    x.fillStyle = 'rgba(255,255,255,0.8)';
                    x.beginPath(); ell(x, cx, cy, s, s * 0.32); ell(x, cx - s * 0.4, cy + 3, s * 0.5, s * 0.25); ell(x, cx + s * 0.45, cy + 3, s * 0.45, s * 0.22); ell(x, cx + s * 0.1, cy - s * 0.18, s * 0.45, s * 0.28); x.fill();
                }
            });
            S.bgs.far1 = layer(W, H * 0.7, k.dpr, function (x) {
                ridge(x, W, H * 0.5, H * 0.12, 5, 3, H * 0.7); x.fillStyle = 'rgba(122,150,170,0.55)'; x.fill();
            });
            S.bgs.near1 = layer(W, H * 0.8, k.dpr, function (x) {
                ridge(x, W, H * 0.62, H * 0.1, 9, 3, H * 0.8); x.fillStyle = 'rgba(150,160,100,0.75)'; x.fill();
            });
            return S.bgs;
        }
        function bg2(k) {
            if (S.bgs.hills2) return S.bgs;
            var g = S.g, W = g.W, H = g.H;
            S.bgs.hills2 = layer(W, H, k.dpr, function (x) {
                ridge(x, W, g.horizon, H * 0.06, 21, 3, H); x.fillStyle = '#4a2a42'; x.fill();
                chapel(x, W * (g.land ? 0.18 : 0.2), g.horizon + 2, g.land ? H * 0.2 : W * 0.24, '#2c1830', 'rgba(255,214,130,0.85)');
                x.fillStyle = vgrad(x, g.horizon, H, ['#3a1f36', '#1f1020']); x.fillRect(0, g.horizon + H * 0.04, W, H);
            });
            return S.bgs;
        }
        function bg3(k) {
            if (S.bgs.night3) return S.bgs;
            var g = S.g, W = g.W, H = g.H;
            S.bgs.night3 = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, H, ['#0d1433', '#23285a', '#3d3566']); x.fillRect(0, 0, W, H);
                var r = seeded(7);
                for (var s = 0; s < 60; s++) { x.fillStyle = 'rgba(255,255,240,' + (0.4 + r() * 0.6) + ')'; x.beginPath(); circ(x, r() * W, r() * H * 0.6, 0.5 + r() * 1.3); x.fill(); }
                x.fillStyle = '#fff4cf'; x.beginPath(); circ(x, W * 0.5, H * 0.12, 14); x.fill();
                x.fillStyle = '#23285a'; x.beginPath(); circ(x, W * 0.5 + 6, H * 0.12 - 3, 12); x.fill();
                var base = g.land ? H * 0.9 : H * 0.92;
                chapel(x, g.land ? W * 0.52 : W * 0.62, g.land ? H * 0.78 : H * 0.62, g.land ? H * 0.34 : W * 0.34, '#141433', 'rgba(255,214,130,0.9)');
                ridge(x, W, base - 6, H * 0.03, 31, 2, H); x.fillStyle = '#1b1a3a'; x.fill();
                if (!g.land) {
                    // the ledge the other person stands on
                    x.fillStyle = '#26244a'; rr(x, W * 0.56, g.fy - 4, W * 0.48, 16, 6); x.fill();
                    x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(W * 0.57, g.fy - 4, W * 0.46, 2);
                }
            });
            return S.bgs;
        }

        /* ---- banners */
        function banner(v, icon, dur) { if (v && v.s) S.banner = { s: v.s, ref: v.ref, icon: icon, tt: 0, dur: dur || 4.5 }; }

        /* ================================================== phase 1: the heavy load */
        function startP1(k) {
            S.ph = 1; S.mode = 'walk'; S.modeT = 0; S.dist = 0;
            var pool = shuffle(HURTS); S.plan1 = [];
            for (var i = 0; i < N1; i++) S.plan1.push(pool[i % pool.length]);
            S.at1 = []; for (var j = 0; j < N1; j++) S.at1.push(0.18 + j * 0.68 / N1);
            k.phaseCard(1);
            k.after(2.6, function () { if (S.ph === 1) banner(VB.burden, '🎒', 4.5); });
            k.after(9, function () { if (S.ph === 1) k.fact(5.5); });
            k.after(20, function () { if (S.ph === 1) k.fact(5.5); });
        }
        function weight() { var w = 0; for (var i = 0; i < S.stones.length; i++) w += S.stones[i].w; return w; }
        function packTop() { var g = S.g, fy = gy(g.px); return fy - g.ph * 0.66; }
        function stoneH(s) { return S.g.sh * (s.w > 1 ? 1.25 : 1); }
        function stoneTarget(i) {
            var y = packTop();
            for (var j = 0; j < i; j++) y -= stoneH(S.stones[j]) - 2;
            return y - stoneH(S.stones[i]) / 2;
        }
        function stoneX(i) { return S.g.px + S.g.ph * 0.16 + Math.sin(i * 1.9) * 4; }
        function stoneRect(i) { var s = S.stones[i], h = stoneH(s); return { x: stoneX(i) - S.g.sw / 2, y: s.y - h / 2, w: S.g.sw, h: h }; }
        function topY() { var y = packTop(); for (var j = 0; j < S.stones.length; j++) y -= stoneH(S.stones[j]) - 2; return y; }
        function throwHurt(k) {
            var g = S.g, h = S.plan1[S.next1++];
            S.flights.push({ h: h, t: 0, dur: 1.5, x0: g.W + 60, y0: rand(g.H * 0.14, g.H * 0.38), x: 0, y: 0 });
            S.lastThrow = k.t;
            k.sfx('whoosh');
        }
        function land1(k, f) {
            var s = { h: f.h, w: 1, y: topY() - S.g.sh / 2, id: S.sid++, wob: 0, x: 0 };
            S.stones.push(s);
            k.sfx('thud'); k.shake(4, 0.18); k.vibrate(25);
            k.emit(stoneX(S.stones.length - 1), s.y, 10, { colors: ['#9a8f80', '#c8bfb2', '#6e655a'], grav: 500 });
            if (S.stones.length === 1 && S.next1 <= 1) k.pop(clamp(stoneX(0), 90, k.W - 90), s.y - 34, 'دوس على الحجر عشان ترميه', '#fff', 15);
            checkLoad(k);
        }
        function checkLoad(k) {
            if (weight() < CAP || S.downT > 0) return;
            closeChoice(k);
            S.clean1 = false;
            S.downT = 1.5;
            if (k.loseLife(S.g.px, packTop() - 40, 'الشيلة تقيلة… وقعت!') <= 0) {
                S.mode = 'over';
                k.finish({ lose: true, title: 'ولا يهمك… فضّي شيلتك أول بأول وجرّب تاني', finaleT: 1.3 });
                return;
            }
            k.after(0.8, function () {
                while (S.stones.length > KEEP) {
                    var s = S.stones.pop(), i = S.stones.length;
                    S.spill.push({ x: stoneX(i), y: s.y, vx: rand(120, 220), vy: rand(-220, -120), r: 0, vr: rand(4, 8), t: 0, h: s.h, w: s.w });
                }
                k.sfx('thud');
            });
        }
        function openChoice(k, s) {
            S.choice = { s: s, t: 0, res: 0, rt: 0, flip: Math.random() < 0.5 };
            S.banner = null;
            k.slow = 0.3;
            k.sfx('tap');
        }
        function closeChoice(k) { S.choice = null; k.slow = 1; }
        function chipRects() {
            var g = S.g, x = g.ccx - g.cw / 2, y = g.cy, gap = 10, cw = (g.cw - 28 - gap) / 2, chh = clamp(g.ch * 0.38, 44, 54);
            var cy = y + g.ch - chh - 16;
            // right chip first (RTL reading order)
            return [{ x: x + g.cw - 14 - cw, y: cy, w: cw, h: chh }, { x: x + 14, y: cy, w: cw, h: chh }];
        }
        function choose(k, idx) {
            var c = S.choice, good = (idx === 0) !== c.flip, s = c.s, i = S.stones.indexOf(s), g = S.g;
            c.res = good ? 1 : -1; c.rt = 0; c.pick = idx;
            if (i < 0) { closeChoice(k); return; }
            var sx = stoneX(i);
            if (good) {
                S.stones.splice(i, 1);
                S.fly.push({ x: sx, y: s.y, t: 0, h: s.h, w: s.w });
                k.hit(10, clamp(sx, 70, k.W - 70), s.y - 30, { text: '🕊️ ' });
                k.emit(sx, s.y, 22, { colors: [C.goldL, '#fff', '#fff3c4'], grav: -60 });
                k.glyphBurst(sx, s.y, 4);
                k.pop(g.ccx, g.cy + g.ch + 18, '✔ ' + s.h.good, '#9dffb0', 15);
            } else {
                s.w = 2; s.wob = 1;
                S.clean1 = false;
                k.breakCombo();
                k.sfx('bad'); k.shake(6, 0.25); k.flash('255,120,90', 0.25);
                k.pop(clamp(sx, 80, k.W - 80), s.y - 30, 'الحجر تقّل!', '#ffb0a0', 17);
                checkLoad(k);
            }
        }
        function updateP1(k, dt, rdt) {
            var g = S.g, i, w = weight();
            if (S.choice) {
                var c = S.choice;
                if (c.res) { c.rt += rdt; if (c.rt > 0.55) closeChoice(k); }
                else { c.t += rdt; if (c.t > 5.5) closeChoice(k); }
            }
            if (S.downT > 0) S.downT -= dt;
            var pending = S.next1 < N1 || S.flights.length || S.stones.length;
            var rate = S.downT > 0 ? 0 : Math.max(0.1, 1 - 0.15 * w) / CLIMB;
            if (S.mode === 'walk') {
                S.dist += rate * dt;
                if (pending) {
                    if (S.dist > 0.96) {
                        S.dist = 0.96; rate = 0;
                        if (S.stones.length && S.next1 >= N1 && !S.flights.length) {
                            if (!S.stuckHint) { S.stuckHint = true; k.pop(k.W / 2, g.cy + 20, 'فضّي الشيلة عشان تدخل الكنيسة', '#ffe7a3', 17); }
                            // never lock the game: after a long wait the stones roll away with no points
                            if (!S.choice) S.stuckT += dt;
                            if (S.stuckT > 12) {
                                S.clean1 = false; S.stuckT = 0;
                                while (S.stones.length) { var ds = S.stones.pop(); S.spill.push({ x: stoneX(S.stones.length), y: ds.y, vx: rand(120, 220), vy: rand(-220, -120), r: 0, vr: rand(4, 8), t: 0, h: ds.h, w: ds.w }); }
                                k.breakCombo(); k.sfx('thud');
                            }
                        }
                    }
                } else if (S.dist >= 1) { S.dist = 1; endP1(k); }
                S.scroll += rate * dt * g.W * 2.4;
                S.walk += rate * dt * 170;
                while (S.next1 < N1 && S.dist >= S.at1[S.next1] && k.t - S.lastThrow > 1.5) throwHurt(k);
            }
            for (i = S.flights.length - 1; i >= 0; i--) {
                var f = S.flights[i];
                f.t += dt;
                var p = clamp(f.t / f.dur, 0, 1), tx = stoneX(S.stones.length), ty = topY() - g.sh / 2;
                var mx = (f.x0 + tx) / 2, my = Math.min(f.y0, ty) - g.H * 0.12;
                f.x = (1 - p) * (1 - p) * f.x0 + 2 * (1 - p) * p * mx + p * p * tx;
                f.y = (1 - p) * (1 - p) * f.y0 + 2 * (1 - p) * p * my + p * p * ty;
                if (p >= 1) { S.flights.splice(i, 1); land1(k, f); if (S.mode === 'over') return; }
            }
            for (i = 0; i < S.stones.length; i++) { var s = S.stones[i]; s.y += (stoneTarget(i) - s.y) * Math.min(1, dt * 12); if (s.wob > 0) s.wob = Math.max(0, s.wob - dt * 2); }
        }
        function endP1(k) {
            S.mode = 'done'; S.modeT = 0;
            closeChoice(k);
            var g = S.g;
            k.pop(k.W / 2, g.cy + 30, '⛪ وصلت الكنيسة وقلبك خفيف!', C.goldL, 20);
            if (S.clean1) k.addScore(CLEAN, k.W / 2, g.cy + 62, 'من غير ولا حجر تقيل ');
            k.sfx('tier');
            k.emit(g.W * 0.2, gy(g.W * 0.2) - g.ph, 30, { colors: [C.goldL, '#fff', '#9dffb0'] });
            k.after(1.8, function () { if (S.mode !== 'over') k.checkpoint(function () { startP2(k); }); });
        }
        function drawStone(k, ctx, x, y, s, a, w2) {
            var g = S.g, sw = g.sw, sh = g.sh * (w2 > 1 ? 1.25 : 1);
            ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
            ctx.translate(x + (s.wob ? Math.sin(k.rt * 50) * 4 * s.wob : 0), y);
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath(); ctx.moveTo(-sw / 2 + 8, -sh / 2 + 3); ctx.lineTo(sw / 2 - 4, -sh / 2 + 5); ctx.lineTo(sw / 2 + 2, sh / 2 + 3); ctx.lineTo(-sw / 2 + 2, sh / 2 + 4); ctx.lineTo(-sw / 2 - 1, 3); ctx.closePath(); ctx.fill();
            ctx.fillStyle = vgrad(ctx, -sh / 2, sh / 2, w2 > 1 ? ['#b07a6a', '#7a4438'] : ['#cfc8bc', '#958b7d']);
            ctx.beginPath(); ctx.moveTo(-sw / 2 + 6, -sh / 2); ctx.lineTo(sw / 2 - 6, -sh / 2 + 2); ctx.lineTo(sw / 2, sh / 2 - 2); ctx.lineTo(-sw / 2 + 4, sh / 2); ctx.lineTo(-sw / 2 - 2, 0); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(40,30,20,0.55)'; ctx.lineWidth = 1.3; ctx.stroke();
            if (w2 > 1) {
                ctx.strokeStyle = 'rgba(255,140,90,0.9)'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(-sw * 0.3, -sh / 2 + 2); ctx.lineTo(-sw * 0.22, -2); ctx.lineTo(-sw * 0.3, sh / 2 - 3); ctx.moveTo(sw * 0.28, -sh / 2 + 3); ctx.lineTo(sw * 0.34, 3); ctx.stroke();
            }
            block(ctx, s.h.t, 0, 1, sw - 16, sh - 4, 13, 900, w2 > 1 ? '#fff1e8' : '#2b170b', 1);
            ctx.restore();
        }
        function drawP1(k, ctx, W, H) {
            var g = S.g, B = bg1(k), i;
            blit(ctx, B.sky1, 0, 0);
            // light from the church
            var cx = lerp(-W * 0.18, W * (g.land ? 0.15 : 0.17), eo(S.dist)), cbase = gy(cx) + 4;
            var cs = (g.land ? H * 0.34 : W * 0.4) * lerp(0.55, 1, S.dist);
            var glow = ctx.createRadialGradient(cx, cbase - cs * 0.6, 4, cx, cbase - cs * 0.6, cs * 2.2);
            glow.addColorStop(0, 'rgba(255,236,160,' + (0.35 + 0.35 * S.dist) + ')'); glow.addColorStop(1, 'rgba(255,236,160,0)');
            ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
            blitTiled(ctx, B.far1, -S.scroll * 0.15, H * 0.12, W);
            blitTiled(ctx, B.near1, -S.scroll * 0.4, H * 0.14, W);
            // church on the hilltop with rays
            ctx.save();
            ctx.globalAlpha = 0.18 + 0.2 * S.dist;
            ctx.fillStyle = '#fff3c4';
            for (var r = 0; r < 7; r++) {
                var an = -Math.PI / 2 + (r - 3) * 0.32 + Math.sin(k.rt * 0.6) * 0.04;
                ctx.beginPath(); ctx.moveTo(cx, cbase - cs * 0.95);
                ctx.lineTo(cx + Math.cos(an - 0.06) * cs * 2.4, cbase - cs * 0.95 + Math.sin(an - 0.06) * cs * 2.4);
                ctx.lineTo(cx + Math.cos(an + 0.06) * cs * 2.4, cbase - cs * 0.95 + Math.sin(an + 0.06) * cs * 2.4); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
            chapel(ctx, cx, cbase, cs, '#efe2c8', 'rgba(255,200,90,0.95)');
            ctx.strokeStyle = 'rgba(120,80,40,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(cx - cs * 0.45, cbase - cs * 0.55, cs * 0.9, cs * 0.55);
            // ground and the path up the hill
            ctx.fillStyle = vgrad(ctx, gy(0) - 10, H, ['#b6a46a', '#8f7a45', '#6b5a32']);
            ctx.beginPath(); ctx.moveTo(0, gy(0)); ctx.lineTo(W, gy(W)); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(240,215,160,0.65)';
            ctx.beginPath(); ctx.moveTo(0, gy(0) + 2); ctx.lineTo(W, gy(W) + 2); ctx.lineTo(W, gy(W) + 14); ctx.lineTo(0, gy(0) + 10); ctx.closePath(); ctx.fill();
            var sp = 70;
            for (i = 0; i < Math.ceil(W / sp) + 2; i++) {
                var tx = ((i * sp + S.scroll) % (W + sp)) - sp / 2, ty = gy(tx);
                if (i % 3 === 0) { ctx.fillStyle = '#6f8a3a'; ctx.beginPath(); ctx.moveTo(tx - 6, ty + 1); ctx.lineTo(tx - 2, ty - 9); ctx.lineTo(tx, ty + 1); ctx.lineTo(tx + 3, ty - 8); ctx.lineTo(tx + 6, ty + 1); ctx.closePath(); ctx.fill(); }
                else if (i % 3 === 1) { ctx.fillStyle = '#8c7a63'; ctx.beginPath(); ell(ctx, tx, ty + 6, 5, 3); ctx.fill(); }
                if (i % 5 === 2) {
                    ctx.fillStyle = '#4b6326'; ctx.beginPath(); ctx.moveTo(tx, ty - 46); ctx.quadraticCurveTo(tx + 10, ty - 20, tx + 4, ty); ctx.lineTo(tx - 4, ty); ctx.quadraticCurveTo(tx - 10, ty - 20, tx, ty - 46); ctx.fill();
                }
            }
            // pilgrim with backpack and stones
            var fy = gy(g.px), w = weight(), down = S.downT > 0;
            ctx.save();
            if (down) { ctx.translate(g.px, fy); ctx.scale(1, 0.8); ctx.translate(-g.px, -fy); }
            var pk = { x: g.px + g.ph * 0.14, y: fy - g.ph * 0.5 };
            ctx.fillStyle = '#6b4220'; rr(ctx, pk.x - g.ph * 0.1, pk.y - g.ph * 0.16, g.ph * 0.22, g.ph * 0.3, 6); ctx.fill();
            ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 1.5; ctx.stroke();
            person(ctx, k, g.px, fy, g.ph, -1, { walk: S.mode === 'walk' && !down && S.dist < 1 ? S.walk : -1, prop: 'staff', arm: 0.7, mantle: '#2e6f8f' });
            ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(g.px + g.ph * 0.02, fy - g.ph * 0.66); ctx.lineTo(pk.x, pk.y - g.ph * 0.1); ctx.stroke();
            ctx.restore();
            if (w >= CAP - 2 && !down && Math.sin(k.rt * 6) > 0) emoji(ctx, k, '💦', g.px - g.ph * 0.08, fy - g.ph * 1.02, 14);
            for (i = 0; i < S.stones.length; i++) {
                var st = S.stones[i], hi = S.choice && S.choice.s === st;
                if (hi) { ctx.fillStyle = 'rgba(255,231,163,0.55)'; var rc = stoneRect(i); rr(ctx, rc.x - 5, rc.y - 4, rc.w + 10, rc.h + 8, 10); ctx.fill(); }
                drawStone(k, ctx, stoneX(i), st.y, st, 1, st.w);
            }
            // tap hint ring on the newest stone
            if (S.stones.length && !S.choice && S.ph === 1 && S.next1 <= 2) {
                var rt = stoneRect(S.stones.length - 1), pr = (k.rt * 1.4) % 1;
                ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 - pr * 0.7) + ')'; ctx.lineWidth = 2.5;
                rr(ctx, rt.x - 4 - pr * 6, rt.y - 4 - pr * 6, rt.w + 8 + pr * 12, rt.h + 8 + pr * 12, 10); ctx.stroke();
            }
            // load meter
            var mx = Math.min(W - 18, stoneX(0) + g.sw / 2 + 18), mh = g.ph * 0.9, my = fy - 6;
            ctx.fillStyle = 'rgba(40,14,6,0.55)'; rr(ctx, mx - 9, my - mh - 6, 18, mh + 12, 9); ctx.fill();
            for (i = 0; i < CAP; i++) {
                var segH = mh / CAP - 3, sy = my - (i + 1) * (mh / CAP) + 1.5;
                ctx.fillStyle = i < w ? (w >= CAP - 1 ? '#e0443a' : (w >= CAP - 2 ? '#e6a817' : '#9a8f80')) : 'rgba(255,255,255,0.15)';
                rr(ctx, mx - 5, sy, 10, segH, 3); ctx.fill();
            }
            emoji(ctx, k, '🎒', mx, my - mh - 18, 16);
            for (i = 0; i < S.spill.length; i++) {
                var sp2 = S.spill[i];
                ctx.save(); ctx.translate(sp2.x, sp2.y); ctx.rotate(sp2.r);
                drawStone(k, ctx, 0, 0, sp2, clamp(1 - sp2.t / 1.2, 0, 1), sp2.w);
                ctx.restore();
            }
            for (i = 0; i < S.fly.length; i++) {
                var fl = S.fly[i], q = eo(clamp(fl.t / 0.9, 0, 1)), fx = lerp(fl.x, cx, q), fyy = lerp(fl.y, cbase - cs * 0.6, q) - Math.sin(q * Math.PI) * 50;
                if (fl.t < 0.25) drawStone(k, ctx, fl.x, fl.y - fl.t * 60, fl, 1 - fl.t / 0.25, fl.w);
                ctx.globalAlpha = clamp(1 - q, 0, 1);
                var lg = ctx.createRadialGradient(fx, fyy, 1, fx, fyy, 20);
                lg.addColorStop(0, 'rgba(255,255,230,1)'); lg.addColorStop(1, 'rgba(255,220,120,0)');
                ctx.fillStyle = lg; ctx.beginPath(); circ(ctx, fx, fyy, 20); ctx.fill();
                ctx.globalAlpha = 1;
            }
            // hurts in flight
            for (i = 0; i < S.flights.length; i++) {
                var f = S.flights[i], p = clamp(f.t / f.dur, 0, 1), bw = Math.min(g.sw * 1.15, 150), bh = g.sh * 1.25, sc = lerp(1.05, 0.85, p);
                ctx.save(); ctx.translate(f.x, f.y); ctx.scale(sc, sc); ctx.rotate(Math.sin(f.t * 9) * 0.06);
                ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -bw / 2 + 2, -bh / 2 + 3, bw, bh, bh / 2); ctx.fill();
                ctx.fillStyle = p > 0.8 ? lc('#3a2f3f', '#a59b8d', (p - 0.8) / 0.2) : '#3a2f3f'; rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
                ctx.strokeStyle = '#c0504d'; ctx.lineWidth = 2; ctx.stroke();
                emoji(ctx, k, f.h.e, bw / 2 - bh * 0.45, 0, bh * 0.55);
                block(ctx, f.h.t, -bh * 0.3, 1, bw - bh * 1.2, bh - 6, 13, 900, '#fff', 1);
                ctx.restore();
            }
            if (S.choice) drawChoice(k, ctx, W, H);
        }
        function drawChoice(k, ctx, W, H) {
            var g = S.g, c = S.choice, x = g.ccx - g.cw / 2, y = g.cy, a = eob(clamp((c.res ? 1 : c.t / 0.2), 0, 1));
            ctx.save();
            ctx.globalAlpha = c.res ? clamp(1 - (c.rt - 0.3) / 0.25, 0, 1) : 1;
            ctx.translate(g.ccx, y + g.ch / 2); ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a); ctx.translate(-g.ccx, -(y + g.ch / 2));
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, x + 2, y + 4, g.cw, g.ch, 14); ctx.fill();
            ctx.fillStyle = 'rgba(251,241,216,0.98)'; rr(ctx, x, y, g.cw, g.ch, 14); ctx.fill();
            ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
            emoji(ctx, k, c.s.h.e || '🪨', x + g.cw - 26, y + 24, 20);
            txt(ctx, c.s.h.t, x + g.cw / 2, y + 22, font(clamp(g.ch * 0.14, 15, 18), 900), C.red);
            txt(ctx, 'هتعمل إيه بالحجر ده؟', x + g.cw / 2, y + 46, font(13, 800), '#5b3212');
            var R = chipRects();
            for (var i = 0; i < 2; i++) {
                var r = R[i], good = (i === 0) !== c.flip, label = good ? c.s.h.good : c.s.h.bad;
                var bg = '#fffaf0', bd = '#8a5a2b';
                if (c.res && c.pick === i) { bg = c.res > 0 ? '#d8f7e1' : '#ffd9d2'; bd = c.res > 0 ? '#2e8b57' : '#c0392b'; }
                else if (c.res && good) { bg = '#e9fbe9'; bd = '#2e8b57'; }
                ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(ctx, r.x + 1, r.y + 3, r.w, r.h, 12); ctx.fill();
                ctx.fillStyle = bg; rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
                ctx.strokeStyle = bd; ctx.lineWidth = 2; ctx.stroke();
                block(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 14, r.h - 6, 14, 900, C.ink, 2);
            }
            if (!c.res) { ctx.fillStyle = 'rgba(142,31,31,0.5)'; ctx.fillRect(x + 16, y + g.ch - 7, (g.cw - 32) * clamp(1 - c.t / 5.5, 0, 1), 3); }
            ctx.restore();
        }

        /* ================================================== phase 2: before sunset */
        function startP2(k) {
            S.ph = 2; S.mode = 'sun'; S.modeT = 0; S.t2 = 0; S.next2 = 0; S.embers = []; S.hold = null; S.sunset = false;
            S.at2 = []; for (var i = 0; i < N2; i++) S.at2.push(1.2 + i * 1.75);
            k.phaseCard(2);
            k.after(2.6, function () { if (S.ph === 2) banner(VB.sunset, '🌅', 4.5); });
            k.after(9, function () { if (S.ph === 2) k.fact(5.5); });
        }
        function placeEmber(e, u, v) {
            var g = S.g, p = heartAt(u);
            e.u = u; e.v = v;
            e.x = g.hcx + p.x / 16 * g.hs * v; e.y = g.hcy - p.y / 16 * g.hs * g.hvy * v;
        }
        function spawnEmber(k, extra, near) {
            var best = null;
            for (var tr = 0; tr < 24; tr++) {
                var e = { u: 0, v: 0, x: 0, y: 0 }, ok = true;
                if (near) placeEmber(e, near.u + rand(-0.5, 0.5), clamp(near.v + rand(-0.15, 0.15), 0.15, 0.72));
                else placeEmber(e, rand(0, TAU), 0.12 + Math.sqrt(Math.random()) * 0.6);
                for (var j = 0; j < S.embers.length; j++) { var o = S.embers[j], dx = o.x - e.x, dy = o.y - e.y; if (dx * dx + dy * dy < 62 * 62) { ok = false; break; } }
                best = e;
                if (ok) break;
            }
            best.age = 0; best.cool = 0; best.st = 'live'; best.t = 0; best.extra = !!extra; best.stage = 0; best.fr = 0; best.held = false;
            S.embers.push(best);
            k.sfx('fire');
            if (S.next2 === 1 && !extra) k.pop(clamp(best.x, 90, k.W - 90), best.y - 40, 'اضغط عليها وسيب صباعك لحد ما تطفى', '#fff', 15);
            return best;
        }
        function stageOf(e) { return e.age < SPARK ? 0 : (e.age < EMBER ? 1 : 2); }
        function emberR(e) { var s = stageOf(e); return s === 0 ? 7 + 3 * clamp(e.age / SPARK, 0, 1) : (s === 1 ? 13 : 16); }
        function douse(k, e) {
            var s = stageOf(e);
            e.st = 'out'; e.t = 0;
            if (S.hold === e) S.hold = null;
            k.emit(e.x, e.y, 16, { colors: ['#e8f4ff', '#bcd9f0', '#ffffff'], grav: -120, up: 60, vmin: 30, vmax: 110, lmin: 0.6, lmax: 1.1 });
            if (e.extra) { k.pop(clamp(e.x, 70, k.W - 70), e.y - 26, '💧', '#cfe8ff', 18); k.sfx('coin'); return; }
            if (s > 0) S.clean2 = false;
            var lab = COOLERS.length ? COOLERS[Math.floor(Math.random() * COOLERS.length)] + ' ' : '';
            k.hit(PTS2[s], clamp(e.x, 80, k.W - 80), e.y - 28, { text: lab });
            if (s === 0) k.glyphBurst(e.x, e.y, 3);
        }
        function updateP2(k, dt) {
            var i, e, g = S.g;
            if (S.mode === 'sun') {
                var alive = 0;
                for (i = 0; i < S.embers.length; i++) if (S.embers[i].st === 'live') alive++;
                var allIn = S.next2 >= N2;
                S.t2 += dt * (allIn && !alive ? 4 : 1);
                while (S.next2 < N2 && S.t2 >= S.at2[S.next2]) { S.next2++; spawnEmber(k, false); }
                var grow = S.peace > 0 ? 0.3 : 1;
                for (i = 0; i < S.embers.length; i++) {
                    e = S.embers[i];
                    if (e.st !== 'live') continue;
                    var before = stageOf(e);
                    if (S.hold === e) {
                        e.cool += dt;
                        if (e.cool >= NEED[before]) { douse(k, e); continue; }
                        if (Math.random() < dt * 18) k.emit(e.x + rand(-8, 8), e.y - 30, 1, { colors: ['#7fc8ff'], dir: Math.PI / 2, spread: 0.2, vmin: 120, vmax: 180, grav: 300, up: 0, lmin: 0.2, lmax: 0.3, rmin: 2, rmax: 3 });
                    } else {
                        e.cool = Math.max(0, e.cool - dt * 1.5);
                        e.age += dt * grow;
                    }
                    var after = stageOf(e);
                    if (after !== before) {
                        e.fr = 1;
                        if (after === 2 && !e.extra) {
                            k.sfx('fire'); k.shake(2, 0.12);
                            var fw = FRUITS.length ? FRUITS[Math.floor(Math.random() * FRUITS.length)] : '';
                            if (fw) k.pop(clamp(e.x, 70, k.W - 70), e.y - 34, fw, '#ffb0a0', 15);
                        }
                    }
                    if (e.fr > 0) e.fr = Math.max(0, e.fr - dt * 2.5);
                    if (e.age >= SPREAD) {
                        S.clean2 = false;
                        e.age = SPARK + 0.2;
                        if (k.loseLife(clamp(e.x, 80, k.W - 80), e.y - 40, 'النار مسكت في الباقي!') <= 0) {
                            S.mode = 'over';
                            k.finish({ lose: true, title: 'ولا يهمك… اطفيها وهي لسه شرارة وجرّب تاني', finaleT: 1.3 });
                            return;
                        }
                        spawnEmber(k, true, e);
                    }
                }
                if (S.t2 >= T2) sunset(k);
            }
            for (i = S.embers.length - 1; i >= 0; i--) { e = S.embers[i]; if (e.st === 'out') { e.t += dt; if (e.t > 0.6) S.embers.splice(i, 1); } }
            void g;
        }
        function sunset(k) {
            var g = S.g, left = 0, i;
            S.mode = 'set'; S.modeT = 0; S.hold = null;
            for (i = 0; i < S.embers.length; i++) if (S.embers[i].st === 'live') { left++; S.embers[i].st = 'out'; S.embers[i].t = 0; k.emit(S.embers[i].x, S.embers[i].y, 10, { colors: ['#555', '#888', '#aaa'], grav: -80 }); }
            if (left) {
                S.clean2 = false;
                if (k.loseLife(g.hcx, g.hcy - g.hs * 0.4, 'الشمس غربت على غيظك…') <= 0) {
                    S.mode = 'over';
                    k.finish({ lose: true, title: 'ولا يهمك… متسيبش الغضب يبات جواك', finaleT: 1.3 });
                    return;
                }
            } else {
                k.pop(g.hcx, g.hcy - g.hs * 0.3, '💛 قلبك هادي قبل الغروب', C.goldL, 20);
                k.sfx('tier');
                k.emit(g.hcx, g.hcy, 30, { colors: [C.goldL, '#ffd0e0', '#fff'] });
            }
            if (S.clean2) k.addScore(CLEAN, g.hcx, g.hcy, 'كلها وهي شرارة ');
            k.after(1.8, function () { if (S.mode !== 'over') k.checkpoint(function () { startP3(k); }); });
        }
        function heartPathAt(ctx, sc) {
            var g = S.g, pts = g.heart;
            ctx.beginPath();
            for (var i = 0; i < pts.length; i++) {
                var x = g.hcx + (pts[i].x - g.hcx) * sc, y = g.hcy + (pts[i].y - g.hcy) * sc;
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.closePath();
        }
        function drawP2(k, ctx, W, H) {
            var g = S.g, B = bg2(k), sp = clamp(S.t2 / T2, 0, 1), i;
            ctx.fillStyle = vgrad(ctx, 0, g.horizon, [lcs(['#5aa0d6', '#c2547a', '#2a1d48'], sp), lcs(['#ffd59a', '#ff8a4c', '#7a3550'], sp)]);
            ctx.fillRect(0, 0, W, g.horizon + 4);
            // the sinking sun
            var sr = clamp(k.u * 0.07, 18, 32), sx = W * (g.land ? 0.8 : 0.78), sy = lerp(H * 0.12, g.horizon + sr * 1.1, eo(sp * 0.9 + sp * 0.1));
            var sg = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 4);
            sg.addColorStop(0, 'rgba(255,214,120,0.7)'); sg.addColorStop(1, 'rgba(255,140,60,0)');
            ctx.fillStyle = sg; ctx.beginPath(); circ(ctx, sx, sy, sr * 4); ctx.fill();
            ctx.fillStyle = lc('#fff1b0', '#ff7a3a', sp); ctx.beginPath(); circ(ctx, sx, sy, sr); ctx.fill();
            blit(ctx, B.hills2, 0, 0);
            // sun timer pill
            if (S.mode === 'sun') {
                var leftS = Math.max(0, Math.ceil((T2 - S.t2)));
                pill(ctx, '🌅 ' + ar(leftS), sx, Math.max(60, sy - sr - 22), 13, 'rgba(60,20,30,0.75)', '#ffe7a3', 'rgba(255,200,120,0.7)');
            }
            // the heart
            var heat = 0;
            for (i = 0; i < S.embers.length; i++) if (S.embers[i].st === 'live') heat += 1 + stageOf(S.embers[i]);
            heat = clamp(heat / 9, 0, 1);
            ctx.save();
            ctx.shadowColor = heat > 0.5 ? 'rgba(255,80,40,0.7)' : 'rgba(255,220,160,0.6)'; ctx.shadowBlur = 24;
            heartPathAt(ctx, 1);
            var hg = ctx.createRadialGradient(g.hcx, g.hcy - g.hs * 0.2, g.hs * 0.1, g.hcx, g.hcy, g.hs * 1.3);
            hg.addColorStop(0, lc('#ffd6e0', '#ff9a6a', heat)); hg.addColorStop(1, lc('#d9536e', '#8e1f1f', heat));
            ctx.fillStyle = hg; ctx.globalAlpha = 0.93; ctx.fill();
            ctx.restore();
            heartPathAt(ctx, 1); ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke();
            heartPathAt(ctx, 0.93); ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
            if (S.peace > 0 && S.mode === 'sun') {
                ctx.save(); ctx.globalAlpha = clamp(S.peace, 0, 1) * 0.5;
                heartPathAt(ctx, 1.06); ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 6; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -k.rt * 30; ctx.stroke(); ctx.setLineDash([]);
                ctx.restore();
                pill(ctx, '🕊️ ' + ar(Math.ceil(S.peace)), g.hcx, g.hcy + g.hs * g.hvy * 0.98, 13, 'rgba(30,60,90,0.85)', '#dff3ff', '#9fd3f5');
            }
            // embers
            for (i = 0; i < S.embers.length; i++) drawEmber(k, ctx, S.embers[i]);
        }
        function drawEmber(k, ctx, e) {
            var s = stageOf(e), r = emberR(e), x = e.x, y = e.y, t = k.rt, pop = 1 + 0.35 * e.fr;
            if (e.st === 'out') {
                var a = clamp(1 - e.t / 0.6, 0, 1);
                ctx.globalAlpha = a; ctx.fillStyle = 'rgba(90,80,80,0.8)'; ctx.beginPath(); circ(ctx, x, y, r * 0.7 * a + 2); ctx.fill(); ctx.globalAlpha = 1;
                return;
            }
            var gl = ctx.createRadialGradient(x, y, 1, x, y, r * 3.2 * pop);
            gl.addColorStop(0, s === 0 ? 'rgba(255,240,150,0.7)' : 'rgba(255,120,40,0.65)'); gl.addColorStop(1, 'rgba(255,100,30,0)');
            ctx.fillStyle = gl; ctx.beginPath(); circ(ctx, x, y, r * 3.2 * pop); ctx.fill();
            if (s === 0) {
                ctx.fillStyle = '#fff6b0'; ctx.beginPath(); circ(ctx, x, y, r * 0.55 * pop); ctx.fill();
                ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
                for (var j = 0; j < 4; j++) {
                    var an = t * 3 + j * Math.PI / 2, l1 = r * 0.8, l2 = r * (1.4 + 0.3 * Math.sin(t * 9 + j));
                    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * l1, y + Math.sin(an) * l1); ctx.lineTo(x + Math.cos(an) * l2, y + Math.sin(an) * l2); ctx.stroke();
                }
            } else if (s === 1) {
                ctx.fillStyle = '#5a1a10'; ctx.beginPath(); ell(ctx, x, y + 2, r * pop, r * 0.75 * pop); ctx.fill();
                var pulse = 0.6 + 0.4 * Math.sin(t * 6 + x);
                ctx.strokeStyle = 'rgba(255,' + Math.round(120 + 80 * pulse) + ',40,0.95)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x - r * 0.1, y + r * 0.2); ctx.lineTo(x + r * 0.2, y - r * 0.3); ctx.lineTo(x + r * 0.6, y + r * 0.1); ctx.stroke();
                if (Math.random() < 0.05) k.emit(x, y - r * 0.5, 1, { colors: ['#ffb347'], dir: -Math.PI / 2, spread: 0.6, vmin: 30, vmax: 70, grav: -20, up: 0, lmin: 0.4, lmax: 0.7, rmin: 1.2, rmax: 2 });
            } else {
                flame(ctx, x, y + r * 0.4, r * 0.9 * pop, t);
                flame(ctx, x - r * 0.5, y + r * 0.6, r * 0.5, t + 1.3);
                flame(ctx, x + r * 0.55, y + r * 0.6, r * 0.55, t + 2.1);
                var danger = clamp((e.age - EMBER) / (SPREAD - EMBER), 0, 1);
                if (danger > 0.55 && Math.sin(t * 16) > 0) { ctx.strokeStyle = 'rgba(255,60,40,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, TAU); ctx.stroke(); }
            }
            if (S.hold === e) arcRing(ctx, x, y, r + 14, e.cool / NEED[s], '#7fc8ff', 5, 'rgba(255,255,255,0.25)');
            else if (e.cool > 0) arcRing(ctx, x, y, r + 14, e.cool / NEED[s], 'rgba(127,200,255,0.6)', 4, 'rgba(255,255,255,0.12)');
            if (STG[s] && !e.extra) pill(ctx, STG[s], x, y + r + 22, 13, s === 0 ? 'rgba(150,110,10,0.85)' : (s === 1 ? 'rgba(170,70,10,0.9)' : 'rgba(160,20,20,0.92)'), '#fff');
        }

        /* ================================================== phase 3: seventy times seven */
        function startP3(k) {
            S.ph = 3; S.mode = 'again'; S.modeT = 0; S.t3 = 0; S.next3 = 0; S.bubbles = []; S.count = 0; S.prog3 = 0; S.roll = -1;
            var hp = shuffle(AH), tp = shuffle(AT), plan = [], i, h = 0, tr = 0;
            var trapAt = {}; if (NT) { trapAt[3] = 1; trapAt[7] = 1; trapAt[10] = 1; }
            for (i = 0; i < N3; i++) {
                if (trapAt[i] && tr < NT) { plan.push({ it: tp[tr % tp.length], trap: true }); tr++; }
                else { plan.push({ it: hp[h % hp.length], trap: false }); h++; }
            }
            S.plan3 = plan; S.at3 = []; S.dur3 = [];
            var t = 5.8;
            for (i = 0; i < N3; i++) { var f = i / Math.max(1, N3 - 1); S.at3.push(t); S.dur3.push(lerp(3.6, 2.6, f)); t += lerp(2.3, 1.3, f); }
            k.phaseCard(3);
            k.after(2.5, function () { if (S.ph === 3) banner(VB.seventy, '🔗', 3.8); });
            k.after(8, function () { if (S.ph === 3) k.fact(5.5); });
        }
        function bpos(b) {
            var g = S.g, p = b.p, dx = g.bx - g.ax, dy = g.by - g.ay, L = Math.sqrt(dx * dx + dy * dy) || 1;
            var nx = -dy / L, ny = dx / L, off = b.lane * Math.min(g.W, g.H) * 0.22 * Math.sin(p * Math.PI);
            var x = g.ax + dx * p + nx * off, y = g.ay + dy * p + ny * off;
            return { x: clamp(x, g.bw / 2 + 6, g.W - g.bw / 2 - 6), y: clamp(y, 56 + g.bh / 2, g.H - g.bh / 2 - 6) };
        }
        function brect(b) { var q = bpos(b), g = S.g; return { x: q.x - g.bw / 2, y: q.y - g.bh / 2, w: g.bw, h: g.bh }; }
        var LANES = [0, 1, -1, 0.6, -0.6];
        function spawnBubble(k) {
            var pl = S.plan3[S.next3], b = { it: pl.it, trap: pl.trap, p: 0, dur: S.dur3[S.next3], lane: LANES[S.next3 % LANES.length], st: 'fly', t: 0 };
            S.next3++;
            S.bubbles.push(b);
            S.throwT = 0;
            k.sfx('whoosh');
            var q = bpos(b);
            if (!b.trap && !S.hurtHint) { S.hurtHint = true; k.pop(clamp(q.x, 100, k.W - 100), q.y + S.g.bh, 'دوس عليها: سامح 🕊️', '#fff', 15); }
            if (b.trap && !S.trapHint) {
                S.trapHint = true;
                banner(VB.wise, '🐍', 4.5);
                k.pop(clamp(q.x, 100, k.W - 100), q.y + S.g.bh, 'طلب مريب؟ متدوسش… سيبه يعدّي 🛡️', '#ffe7a3', 15);
            }
        }
        function setLinks(k) {
            var want = Math.min(7, Math.floor(S.prog3 * 7 / NH + 1e-6)), i, n = 0;
            for (i = 0; i < 7; i++) if (S.links[i].broken) n++;
            var order = [3, 2, 4, 1, 5, 0, 6], g = S.g;
            while (n < want) { for (i = 0; i < 7; i++) { var L = S.links[order[i]]; if (!L.broken) { L.broken = true; L.t = 0; n++; var lp = linkPos(order[i]); k.emit(lp.x, lp.y, 10, { colors: ['#b8b8c8', '#e0e0ea', '#8a8aa0'], grav: 400 }); k.sfx('coin'); break; } } }
            while (n > want) { for (i = 6; i >= 0; i--) { var L2 = S.links[order[i]]; if (L2.broken) { L2.broken = false; L2.t = 0; n--; break; } } }
            void g;
        }
        function linkPos(i) {
            var g = S.g, cx = g.qx, cy = g.qy - g.qh * 0.42, rx = g.qh * 0.26, ry = g.qh * 0.09, an = Math.PI * (0.06 + i / 6 * 0.88);
            return { x: cx + Math.cos(an) * rx, y: cy + Math.sin(an) * ry, an: an };
        }
        function forgive(k, b) {
            var q = bpos(b);
            b.st = 'free'; b.t = 0; b.fx = q.x; b.fy = q.y;
            S.count++; S.prog3++; S.bump = 1;
            k.hit(10, clamp(q.x, 70, k.W - 70), q.y - S.g.bh * 0.7, { text: '🕊️ ' });
            k.emit(q.x, q.y, 18, { colors: ['#ffffff', '#fff3c4', C.goldL], grav: -80 });
            S.doves.push({ x: q.x, y: q.y, t: 0 });
            setLinks(k);
        }
        function trapHit(k, b) {
            var q = bpos(b);
            b.st = 'bad'; b.t = 0; b.fx = q.x; b.fy = q.y;
            S.clean3 = false;
            banner(VB.wise, '🐍', 4.5);
            if (k.loseLife(clamp(q.x, 90, k.W - 90), q.y - S.g.bh * 0.7, 'سامح… بس متثقش بسذاجة!') <= 0) {
                S.mode = 'over';
                k.finish({ lose: true, title: 'ولا يهمك… كونوا بسطاء وحكماء، وجرّب تاني', finaleT: 1.3 });
            }
        }
        function arrive(k, b) {
            var q = bpos(b), g = S.g;
            b.fx = q.x; b.fy = q.y; b.t = 0;
            if (b.trap) {
                b.st = 'shield';
                k.hit(10, clamp(g.qx + 40, 80, k.W - 80), g.qy - g.qh * 1.15, { text: '🛡️ حكمة ' });
                k.emit(q.x, q.y, 14, { colors: ['#bfe6ff', '#fff', '#7fb8e0'] });
            } else {
                b.st = 'hit';
                S.clean3 = false;
                S.prog3 = Math.max(0, S.prog3 - 1);
                k.breakCombo();
                k.sfx('bad'); k.shake(4, 0.2); k.flash('120,120,160', 0.25);
                k.pop(clamp(g.qx + 30, 80, k.W - 80), g.qy - g.qh * 1.1, 'السلسلة اتربطت تاني…', '#cfd0ff', 15);
                setLinks(k);
            }
        }
        function updateP3(k, dt) {
            var i, b, g = S.g, sp = S.peace > 0 ? 0.55 : 1;
            S.throwT += dt;
            if (S.bump > 0) S.bump = Math.max(0, S.bump - dt * 3);
            for (i = 0; i < 7; i++) S.links[i].t += dt;
            for (i = S.doves.length - 1; i >= 0; i--) { S.doves[i].t += dt; if (S.doves[i].t > 1.4) S.doves.splice(i, 1); }
            if (S.mode === 'again') {
                S.t3 += dt;
                while (S.next3 < N3 && S.t3 >= S.at3[S.next3]) spawnBubble(k);
                for (i = 0; i < S.bubbles.length; i++) {
                    b = S.bubbles[i];
                    if (b.st !== 'fly') continue;
                    b.p += dt * sp / b.dur;
                    if (b.p >= 1) { b.p = 1; arrive(k, b); }
                }
                if (S.mode === 'over') return;
                var live = 0;
                for (i = 0; i < S.bubbles.length; i++) if (S.bubbles[i].st === 'fly') live++;
                if (S.next3 >= N3 && !live) freeStart(k);
            }
            for (i = S.bubbles.length - 1; i >= 0; i--) { b = S.bubbles[i]; if (b.st !== 'fly') { b.t += dt; if (b.t > 0.7) S.bubbles.splice(i, 1); } }
            void g;
        }
        function freeStart(k) {
            S.mode = 'free'; S.modeT = 0; S.roll = 0;
            var g = S.g;
            if (S.clean3) k.addScore(CLEAN, g.cx, g.ccy + 46, 'غفران من غير ما تتعب ');
            k.after(0.9, function () {
                for (var i = 0; i < 7; i++) if (!S.links[i].broken) { S.links[i].broken = true; S.links[i].t = 0; var lp = linkPos(i); k.emit(lp.x, lp.y, 14, { colors: ['#b8b8c8', '#e0e0ea', C.goldL], grav: 380 }); }
                S.dove = { x: g.qx, y: g.qy - g.qh * 0.55, t: 0 };
                k.sfx('power'); k.flash('255,240,200', 0.4); k.shake(5, 0.3);
                k.emit(g.qx, g.qy - g.qh * 0.5, 40, { colors: [C.goldL, '#fff', '#ffd0e0'] });
                k.glyphBurst(g.qx, g.qy - g.qh * 0.6, 8);
            });
            k.after(1.6, function () { banner(VB.free, '🕊️', 5); });
            k.after(3.6, function () { k.finish({ title: plain(data.winTitle) || 'قلبك بقى حر! 🕊️', finaleT: 2.6 }); });
        }
        function anim3(k, dt) {
            if (S.roll >= 0) S.roll += dt;
            if (S.dove) { S.dove.t += dt; S.dawn = Math.min(1, S.dawn + dt * 0.5); }
        }
        function drawP3(k, ctx, W, H) {
            var g = S.g, B = bg3(k), i;
            blit(ctx, B.night3, 0, 0);
            if (S.dawn > 0) {
                ctx.save(); ctx.globalAlpha = S.dawn * 0.75;
                ctx.fillStyle = vgrad(ctx, 0, H, ['#9ec9ef', '#ffd9a0', '#ffb07a']); ctx.fillRect(0, 0, W, H * 0.92);
                ctx.restore();
                var sun = ctx.createRadialGradient(W * 0.5, H * 0.75, 4, W * 0.5, H * 0.75, H * 0.6);
                sun.addColorStop(0, 'rgba(255,240,190,' + (0.6 * S.dawn) + ')'); sun.addColorStop(1, 'rgba(255,200,120,0)');
                ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
            }
            // the other person
            var thr = S.throwT < 0.35 && S.mode === 'again';
            person(ctx, k, g.fx, g.fy, g.fh, -1, { mantle: '#6b4a8a', robe: '#d9cfe6', arm: thr ? 2.4 : 0.5, hair: '#1a0e06' });
            if (AG.person) pill(ctx, plain(AG.person), g.fx, g.fy - g.fh * 1.12, 12, 'rgba(60,40,90,0.85)', '#efe6ff', 'rgba(200,180,240,0.6)');
            // the pilgrim and his chains
            var free = S.dove != null;
            person(ctx, k, g.qx, g.qy, g.qh, 1, { arm: free ? 2.8 : 0.35, arm2: free ? 2.6 : 0.2, mantle: '#2e6f8f', lift: free ? Math.min(8, S.dove.t * 10) : 0 });
            for (i = 0; i < 7; i++) {
                var L = S.links[i], lp = linkPos(i), rot = lp.an + Math.PI / 2 + (i % 2 ? 0.0 : 0.0), lw = g.qh * 0.1, lh = g.qh * (i % 2 ? 0.035 : 0.06);
                if (!L.broken) chainLink(ctx, lp.x, lp.y, lw, lh, rot, '#9a9ab0');
                else if (L.t < 0.6) {
                    var a = clamp(1 - L.t / 0.6, 0, 1), d = L.t * 40;
                    ctx.globalAlpha = a;
                    chainLink(ctx, lp.x - d, lp.y + d * 0.6, lw * 0.6, lh, rot + L.t * 4, C.goldL);
                    chainLink(ctx, lp.x + d, lp.y + d * 0.8, lw * 0.6, lh, rot - L.t * 4, C.goldL);
                    ctx.globalAlpha = 1;
                }
            }
            var allBroken = true; for (i = 0; i < 7; i++) if (!S.links[i].broken) allBroken = false;
            emoji(ctx, k, allBroken ? '🔓' : '🔒', g.qx + g.qh * 0.02, g.qy - g.qh * 0.3, clamp(g.qh * 0.13, 14, 22));
            if (AG.prison && !free) pill(ctx, plain(AG.prison), g.qx, g.qy - g.qh * 1.14, 12, 'rgba(40,40,60,0.85)', '#e6e6f5', 'rgba(180,180,210,0.6)');
            if (S.peace > 0 && S.mode === 'again') {
                ctx.save(); ctx.globalAlpha = clamp(S.peace, 0, 1) * 0.6;
                ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -k.rt * 30;
                ctx.beginPath(); ctx.ellipse(g.qx, g.qy - g.qh * 0.5, g.qh * 0.5, g.qh * 0.62, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
                ctx.restore();
                pill(ctx, '🕊️ ' + ar(Math.ceil(S.peace)), g.qx, g.qy - g.qh * 1.32, 12, 'rgba(30,60,90,0.85)', '#dff3ff', '#9fd3f5');
            }
            // bubbles
            for (i = 0; i < S.bubbles.length; i++) drawBubble(k, ctx, S.bubbles[i]);
            for (i = 0; i < S.doves.length; i++) {
                var dv = S.doves[i], dp = dv.t / 1.4;
                ctx.globalAlpha = clamp(1 - dp, 0, 1);
                emoji(ctx, k, '🕊️', dv.x + Math.sin(dv.t * 6) * 10, dv.y - dv.t * 120, 22);
                ctx.globalAlpha = 1;
            }
            // counter
            var shown = S.count;
            if (S.roll >= 0) shown = Math.round(lerp(S.count, 70 * 7, eo(clamp((S.roll - 0.3) / 1.6, 0, 1))));
            var cb = 1 + 0.25 * eob(S.bump), cr = clamp(k.u * 0.075, 24, 32);
            ctx.save(); ctx.translate(g.cx, g.ccy); ctx.scale(cb, cb);
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); circ(ctx, 1, 3, cr); ctx.fill();
            ctx.fillStyle = S.roll >= 0 ? '#fff3c4' : '#fbf1d8'; ctx.beginPath(); circ(ctx, 0, 0, cr); ctx.fill();
            ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
            txt(ctx, ar(shown), 0, 1, font(cr * (shown >= 100 ? 0.62 : 0.8), 900), C.red);
            ctx.restore();
            if (AG.counter) pill(ctx, plain(AG.counter), g.cx, g.ccy + cr + 16, 12, 'rgba(70,12,12,0.85)', '#ffe9b8', 'rgba(226,179,77,0.8)');
            // dove of freedom
            if (S.dove) {
                var t = S.dove.t, dx = S.dove.x + t * W * 0.12 + Math.sin(t * 3) * 18, dy = S.dove.y - t * H * 0.18 - eo(t / 3) * 20;
                for (var tr = 0; tr < 6; tr++) {
                    var tt = Math.max(0, t - tr * 0.08), tx = S.dove.x + tt * W * 0.12 + Math.sin(tt * 3) * 18, ty = S.dove.y - tt * H * 0.18;
                    ctx.globalAlpha = 0.25 * (1 - tr / 6); ctx.fillStyle = C.goldL; ctx.beginPath(); circ(ctx, tx, ty, 6 - tr * 0.7); ctx.fill();
                }
                ctx.globalAlpha = 1;
                var ds = clamp(k.u * 0.11, 30, 56) * (0.6 + 0.4 * eob(clamp(t / 0.6, 0, 1)));
                K.halo(ctx, dx, dy, ds * 0.7, k.dpr);
                emoji(ctx, k, '🕊️', dx, dy, ds);
            }
        }
        function drawBubble(k, ctx, b) {
            var g = S.g, q = b.st === 'fly' ? bpos(b) : { x: b.fx, y: b.fy }, w = g.bw, h = g.bh, a = 1, sc = 1;
            if (b.st === 'fly') sc = b.p < 0.12 ? eob(b.p / 0.12) : 1;
            else if (b.st === 'free') { a = clamp(1 - b.t / 0.5, 0, 1); sc = 1 + b.t * 0.6; }
            else if (b.st === 'bad') { a = clamp(1 - b.t / 0.7, 0, 1); q = { x: q.x + Math.sin(b.t * 50) * 5, y: q.y }; }
            else if (b.st === 'shield') { a = clamp(1 - b.t / 0.5, 0, 1); q = { x: q.x - b.t * 160, y: q.y - b.t * 120 }; }
            else if (b.st === 'hit') { a = clamp(1 - b.t / 0.5, 0, 1); sc = 1 - b.t * 0.8; }
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.scale(sc, sc);
            if (b.st === 'fly') ctx.rotate(Math.sin(k.rt * 4 + b.lane) * 0.03);
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 14); ctx.fill();
            var body = b.st === 'free' ? '#ffffff' : (b.st === 'bad' ? '#ffd9d2' : (b.st === 'shield' ? '#dff3ff' : '#fdf6e6'));
            ctx.fillStyle = body; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
            ctx.strokeStyle = b.st === 'free' ? C.gold : '#8e1f1f'; ctx.lineWidth = 2; ctx.stroke();
            var er = h * 0.34;
            ctx.fillStyle = 'rgba(142,31,31,0.08)'; ctx.beginPath(); circ(ctx, w / 2 - er - 6, 0, er); ctx.fill();
            emoji(ctx, k, b.it.e, w / 2 - er - 6, 1, er * 1.2);
            block(ctx, b.it.t, -er - 4, 1, w - er * 2 - 22, h - 8, 14, 900, C.ink, 2);
            if (b.st === 'fly' && b.p > 0.72) { ctx.strokeStyle = 'rgba(255,90,60,' + ((b.p - 0.72) / 0.28) + ')'; ctx.lineWidth = 3; rr(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 16); ctx.stroke(); }
            ctx.restore();
        }

        /* ================================================== core */
        var k = createCore(host, data, api, {
            title: 'قلب حر', icon: '🕊️',
            howto: { kind: 'tap', text: plain(data.howto) || 'دوس على الحجر وانقّي الاختيار الصح عشان ترميه. اطفي الشرارة قبل الغروب، وسامح كل مرة… بس بحكمة.' },
            comboStep: 4, maxMult: 3, pad: [146.8, 220], lives: 3, factY: 0.83,
            rawMax: function (k) { return seqMax(k, fill(N1 + N2 + N3, 10)) + 3 * CLEAN + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startP1(k); },
            reward: function () { S.peace = PEACE; return plain(data.peace) || '🕊️ سلام الله'; },
            idle: function (k, dt) { if (S.banner) S.banner.tt += dt; },
            update: function (k, dt, rdt) {
                S.modeT += dt;
                if (S.banner) { S.banner.tt += rdt; if (S.banner.tt > S.banner.dur) S.banner = null; }
                if (S.peace > 0 && ((S.ph === 2 && S.mode === 'sun') || (S.ph === 3 && S.mode === 'again'))) S.peace = Math.max(0, S.peace - dt);
                for (var i = S.fly.length - 1; i >= 0; i--) { S.fly[i].t += dt; if (S.fly[i].t > 0.9) S.fly.splice(i, 1); }
                for (var j = S.spill.length - 1; j >= 0; j--) { var sp = S.spill[j]; sp.t += dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 700 * dt; sp.r += sp.vr * dt; if (sp.t > 1.2) S.spill.splice(j, 1); }
                if (S.ph === 1) updateP1(k, dt, rdt);
                else if (S.ph === 2) updateP2(k, dt);
                else if (S.ph === 3) { updateP3(k, dt); anim3(k, dt); }
            },
            finale: function (k, dt) {
                if (S.banner) { S.banner.tt += dt; if (S.banner.tt > S.banner.dur) S.banner = null; }
                if (S.ph === 3) {
                    anim3(k, dt);
                    for (var i = S.doves.length - 1; i >= 0; i--) { S.doves[i].t += dt; if (S.doves[i].t > 1.4) S.doves.splice(i, 1); }
                    for (var j = 0; j < 7; j++) S.links[j].t += dt;
                }
                if (k.info.win && Math.random() < dt * 4) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.12, k.H * 0.4), 8, { colors: [C.goldL, '#fff', '#ffd0e0', '#bfe6ff'], grav: 120 });
            },
            down: function (k, p) {
                var i;
                if (S.ph === 1) {
                    if (S.choice) {
                        if (S.choice.res) return;
                        var R = chipRects();
                        for (i = 0; i < 2; i++) if (inRect(p, R[i], 4)) { choose(k, i); return; }
                        var g = S.g, card = { x: g.ccx - g.cw / 2, y: g.cy, w: g.cw, h: g.ch };
                        if (inRect(p, card, 0)) return;
                        closeChoice(k);
                    }
                    if (S.downT > 0 || S.mode !== 'walk') return;
                    for (i = S.stones.length - 1; i >= 0; i--) if (inRect(p, stoneRect(i), 6)) { openChoice(k, S.stones[i]); return; }
                } else if (S.ph === 2) {
                    if (S.mode !== 'sun') return;
                    var best = null, bd = 1e9;
                    for (i = 0; i < S.embers.length; i++) {
                        var e = S.embers[i];
                        if (e.st !== 'live') continue;
                        var dx = p.x - e.x, dy = p.y - e.y, d = dx * dx + dy * dy, rad = Math.max(32, emberR(e) + 20);
                        if (d <= rad * rad && d < bd) { bd = d; best = e; }
                    }
                    if (best) { S.hold = best; k.sfx('tap'); }
                } else if (S.ph === 3) {
                    if (S.mode !== 'again') return;
                    var pick = null;
                    for (i = 0; i < S.bubbles.length; i++) {
                        var b = S.bubbles[i];
                        if (b.st !== 'fly' || !inRect(p, brect(b), 8)) continue;
                        if (!pick || b.p > pick.p) pick = b;
                    }
                    if (pick) { if (pick.trap) trapHit(k, pick); else forgive(k, pick); }
                }
            },
            move: function (k, p) {
                if (S.ph !== 2 || !S.hold || !k.pdown) return;
                var e = S.hold, dx = p.x - e.x, dy = p.y - e.y, rad = Math.max(32, emberR(e) + 20) + 26;
                if (dx * dx + dy * dy > rad * rad) S.hold = null;
            },
            up: function () { if (S.ph === 2) S.hold = null; },
            draw: function (k, ctx, W, H) {
                if (!S.g) return;
                if (S.ph <= 1) drawP1(k, ctx, W, H);
                else if (S.ph === 2) drawP2(k, ctx, W, H);
                else drawP3(k, ctx, W, H);
                if (S.banner) verseBanner(ctx, k, S.banner, W / 2, S.ph === 2 ? H * 0.89 : H * 0.19, W - 24);
            },
            destroy: function () { S.flights = []; S.stones = []; S.embers = []; S.bubbles = []; }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * willGym.js
 * Level 1 (سلوكيات - نور وملح), station 4, lecture 5 «اعمل الصح (الإرادة)»: canvas arcade «عضلة الإرادة».
 * Adds L1_ARCADE.willGym on the shared kit exposed by level1-arcade.js (L1_ARCADE._kit).
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text comes from the game's data; only generic UI strings live here.
 * Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt, emo = K.emo;
    var block = K.block, vgrad = K.vgrad, layer = K.layer, blit = K.blit, inRect = K.inRect;
    var copticCross = K.copticCross, drawCross = K.drawCross;
    var figure = K.figure, createCore = K.createCore, emojiSprite = K.emojiSprite;

    /* ============================================================ local helpers */
    // Exact best score for combo hits arriving in a fixed order.
    function seqMax(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0;
        for (var i = 0; i < list.length; i++) s += list[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function obj(d) { return d && typeof d === 'object' ? d : {}; }
    function mixA(hex, a) {
        var h = String(hex).replace('#', '');
        if (h.length !== 6) return hex;
        return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + clamp(a, 0, 1) + ')';
    }
    function chip(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    function emoji(ctx, k, e, x, y, size) {
        if (!e) return;
        var c = emojiSprite(e, size, k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    function checkMark(ctx, x, y, s, col, lw) {
        ctx.strokeStyle = col; ctx.lineWidth = lw || Math.max(2, s * 0.28); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(x - s * 0.55, y); ctx.lineTo(x - s * 0.15, y + s * 0.42); ctx.lineTo(x + s * 0.6, y - s * 0.45); ctx.stroke();
    }
    function crossMark(ctx, x, y, s, col, lw) {
        ctx.strokeStyle = col; ctx.lineWidth = lw || Math.max(2, s * 0.26); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - s * 0.45, y - s * 0.45); ctx.lineTo(x + s * 0.45, y + s * 0.45); ctx.moveTo(x + s * 0.45, y - s * 0.45); ctx.lineTo(x - s * 0.45, y + s * 0.45); ctx.stroke();
    }
    // Verse banner: «text» + reference, scales in and fades out over dur.
    function verseBanner(ctx, k, b, cx, cy, maxW, dur) {
        var a = b.tt < 0.35 ? eob(b.tt / 0.35) : clamp((dur - b.tt) / 0.5, 0, 1);
        if (a <= 0) return;
        var H = k.H, bw = Math.min(maxW, 480), bh = clamp(H * 0.13, 50, 64);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -bw / 2 + 2, -bh / 2 + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        if (b.icon) emoji(ctx, k, b.icon, -bw / 2 + 20, 0, 18);
        var q = b.quote === false ? b.s : '«' + b.s + '»';
        block(ctx, q, -2, b.ref ? -bh * 0.12 : 0, bw - 74, bh * (b.ref ? 0.6 : 0.82), clamp(H * 0.045, 13, 16), 900, '#3c1a08', b.ref ? 2 : 3);
        if (b.ref) txt(ctx, b.ref, -2, bh * 0.31, font(13, 800), C.red);
        ctx.restore();
    }
    // Simple church on the horizon: body, dome and a Coptic cross.
    function church(x, cx, gy, s, col) {
        x.fillStyle = col;
        x.fillRect(cx - s * 0.5, gy - s * 0.55, s, s * 0.55);
        x.beginPath(); x.arc(cx, gy - s * 0.55, s * 0.3, Math.PI, TAU); x.fill();
        x.fillRect(cx + s * 0.5, gy - s * 0.95, s * 0.2, s * 0.95);
        x.beginPath(); x.moveTo(cx + s * 0.48, gy - s * 0.95); x.lineTo(cx + s * 0.6, gy - s * 1.12); x.lineTo(cx + s * 0.72, gy - s * 0.95); x.fill();
        copticCross(x, cx, gy - s * 0.95, s * 0.12, col, col, 1);
        copticCross(x, cx + s * 0.6, gy - s * 1.22, s * 0.09, col, col, 1);
    }

    /* ======================================================================
     * willGym -- عضلة الإرادة (اعمل الصح: الإرادة قرار مش شعور، رو ٧: ١٩، تث ٣٠: ١٩)
     * A church-youth gym. Phase 1 «قول لأ بقوة»: barbell reps on a power bar --
     * a marker sweeps back and forth, tap while it is in the green zone to lift
     * (the gold centre is a perfect rep). Two misses and the bar drops. Every good
     * rep grows the «muscle of will» gauge, which widens the green zone and adds
     * plates. Between reps a card slides in: a temptation («كمان حلقة واحدة»)
     * must get a fast «لأ» (button or swipe it away); giving in or hesitating
     * until it runs out costs a life and drains the muscle. Some cards are good
     * invitations (prayer, the Liturgy) that deserve «آه» -- choose life.
     * Phase 2 «اقفل الحنفية الأول»: taps on the wall are labelled with triggers
     * (المثيرات). One (later two) bursts open and floods the floor. Tap the open
     * tap to close it, then scrub the puddle dry with your finger. Scrubbing while
     * a tap is still open does nothing and shows the book's line («مجنون اللي
     * يمسح الأرض…»). A full flood costs a life.
     * Phase 3 (twist) «٣٠ يوم»: a 30-day habit calendar fills one day per beat --
     * tap when the shrinking ring meets the button. Four times you slip and fall:
     * tap 7 times fast to rise again (أم ٢٤: ١٦) and the chain continues; failing
     * costs a life. The steps اقتنع / امتنع / اجتهد / استمر light up at the end
     * of each week (bonus for a week with no missed day). A 🙏 prayer bubble is a
     * power-up that widens the timing window (يو ١٥: ٥).
     * Checkpoints after phases 1 and 2. Reward: prayer -- the next phase starts
     * with the power-up (slower water in phase 2, wider window in phase 3).
     * Data: temptations[{t, e}], invitations[{t, e}], triggers[{t, e}] (3+),
     *       buttons{no, yes}, muscle, hints[3], noVerse{s, ref}, flee{s, ref},
     *       mopLine, steps[4]{name, text, ref}, rise{s, ref}, prayer{label, s, ref},
     *       calendarTitle, winTitle, howto, questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.willGym = function (host, data, api) {
        data = data || {};
        function list(src, fe) {
            return (src || []).filter(function (it) { return it && it.t; }).map(function (it) { return { t: plain(it.t), e: plain(it.e || fe) }; });
        }
        function verse(v) { v = obj(v); return { s: plain(v.s || ''), ref: plain(v.ref || '') }; }
        var TEMPT = list(data.temptations, '📱'), INVITE = list(data.invitations, '⛪'), TRIG = list(data.triggers, '🚰');
        if (!TEMPT.length) TEMPT = [{ t: '…', e: '📱' }];
        if (!INVITE.length) INVITE = [{ t: '…', e: '⛪' }];
        while (TRIG.length < 3) TRIG.push({ t: '…', e: '🚰' });
        var BTN = obj(data.buttons), NO = plain(BTN.no) || 'لأ', YES = plain(BTN.yes) || 'آه';
        var HINT = (data.hints || []).map(function (s) { return plain(s || ''); });
        while (HINT.length < 3) HINT.push('');
        var STEPS = (data.steps || []).filter(function (s) { return s && s.name; }).slice(0, 4)
            .map(function (s) { return { name: plain(s.name), text: plain(s.text || ''), ref: plain(s.ref || '') }; });
        while (STEPS.length < 4) STEPS.push({ name: '', text: '', ref: '' });
        var NOV = verse(data.noVerse), FLEE = verse(data.flee), RISE = verse(data.rise), PRAY = verse(data.prayer);
        var PRAY_LABEL = plain(obj(data.prayer).label || '') || '🙏';
        var MOPLINE = plain(data.mopLine || ''), MUSCLE = plain(data.muscle || ''), CAL = plain(data.calendarTitle || '');

        /* ---- the fixed plan (every scored combo event, in order, has a best value of 10) */
        var P1 = ['r', 'r', 'c', 'r', 'c', 'r', 'c', 'r', 'c', 'r', 'c', 'r', 'c', 'r'];
        var REPV = [0.7, 0.78, 0.86, 0.94, 1.02, 1.1, 1.18, 1.26];
        var WAVES = [1, 1, 2, 2];
        var DAYS = 30, SLIPS = [8, 15, 23, 28], WEEKS = [7, 14, 21, 30], PRAYAT = [3, 16], BEATS = [1.0, 0.92, 0.86, 0.8];
        var RISE_N = 6, RISE_T = 4, WEEK_B = 8, PRAY_B = 5, FAST = 1.3, CARD_LIFE = 3.8, PRAY_T = 8;
        var N1 = P1.length, N2 = 0, N3 = DAYS + SLIPS.length, wi0;
        for (wi0 = 0; wi0 < WAVES.length; wi0++) N2 += WAVES[wi0] + 1;

        var S = {
            ph: -1, mode: 'idle', modeT: 0, will: 0.15, willShow: 0.15, flex: 0, pray: 0, prayPend: false, banner: null, g: null, bgs: [],
            item: -1, repN: 0, rep: null, card: null, cardQ: [],
            wave: -1, taps: [], toOpen: [], water: 0, scrub: false, sp: null, scrubD: 0, earlyMop: false, mopWarned: false, waveDone: false,
            day: 0, next: 0, beat: BEATS[0], cells: [], cellT: [], slip: {}, weekClean: true, steps: 0, stepT: [0, 0, 0, 0],
            fall: null, riseT: 0, bubble: null, ticked: -1, waitPop: 0
        };

        /* ---- geometry */
        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.1, g = { W: W, H: H, land: land };
            // phase 1
            g.floorY = Math.round(H * (land ? 0.7 : 0.58));
            g.figH = land ? clamp(H * 0.34, 80, 160) : clamp(H * 0.25, 100, 175);
            g.figX = W / 2;
            g.bw = Math.min(W * 0.76, 520); g.bh = clamp(H * 0.055, 24, 34);
            g.bx = (W - g.bw) / 2; g.by = Math.round(H * (land ? 0.85 : 0.72) - g.bh / 2);
            g.gx = land ? Math.max(34, W * 0.07) : 22; g.gy0 = 60; g.gy1 = g.floorY - 6;
            g.cw = Math.min(W * 0.88, 400); g.ch = clamp(H * (land ? 0.44 : 0.28), 140, 185);
            g.ccy = land ? H * 0.43 : H * 0.36;
            g.bny = land ? H * 0.36 : (g.floorY + g.by - 12) / 2;
            // phase 2
            g.tapY = Math.round(H * (land ? 0.4 : 0.34));
            g.tapX = [W * 0.8, W * 0.5, W * 0.2];
            g.lw = Math.min(W * 0.3 - 6, 210); g.lh = clamp(H * 0.095, 46, 62);
            g.fl2 = Math.round(H * (land ? 0.68 : 0.62));
            g.pcx = W / 2; g.pcy = g.fl2 + (H - g.fl2) * 0.48; g.prx = Math.min(W * 0.42, 340); g.pry = Math.max(30, (H - g.fl2) * 0.34);
            // phase 3
            var cols = land ? 10 : 6, rows = Math.ceil(DAYS / cols);
            var cell = Math.floor(Math.min((W - 28) / cols, (H * (land ? 0.3 : 0.32)) / rows, 64));
            g.cols = cols; g.rows = rows; g.cell = cell; g.calX = (W - cell * cols) / 2; g.calY = 82;
            g.stepY = g.calY + cell * rows + 20;
            g.R = clamp(k.u * 0.11, 32, 54);
            g.btnX = land ? W * 0.7 : W / 2; g.btnY = H - g.R - (land ? 16 : 28);
            g.feet3 = land ? H - 22 : g.btnY - g.R * 2.2;
            g.fig3H = clamp(g.feet3 - g.stepY - 34, 60, 150);
            g.fig3X = land ? W * 0.3 : W / 2;
            g.bub = land ? { x: W * 0.5, y: H * 0.62 } : { x: W * 0.82, y: g.feet3 - g.fig3H * 0.55 };
            return g;
        }
        function layout(k) { S.g = G(k); S.bgs = []; }

        /* ---- backgrounds (one cached layer per phase) */
        function bgFor(k, n) {
            if (S.bgs[n]) return S.bgs[n];
            var g = S.g, W = g.W, H = g.H;
            S.bgs[n] = layer(W, H, k.dpr, function (x) {
                var i, r = seeded(7 + n);
                if (n === 0) {
                    x.fillStyle = vgrad(x, 0, g.floorY, ['#f1dfbd', '#e2c494']); x.fillRect(0, 0, W, g.floorY);
                    // wall stripe and a framed Coptic cross
                    x.fillStyle = 'rgba(142,31,31,0.18)'; x.fillRect(0, g.floorY * 0.62, W, 10);
                    var fx = g.land ? W * 0.82 : W * 0.8, fy = g.land ? H * 0.2 : H * 0.15, fs = clamp(H * 0.06, 18, 34);
                    x.fillStyle = '#9a6b1c'; rr(x, fx - fs, fy - fs, fs * 2, fs * 2, 6); x.fill();
                    x.fillStyle = '#6e1a1a'; rr(x, fx - fs + 4, fy - fs + 4, fs * 2 - 8, fs * 2 - 8, 4); x.fill();
                    copticCross(x, fx, fy, fs * 0.55, C.gold, '#5a3a10', 1);
                    // window
                    var wx = g.land ? W * 0.16 : W * 0.14, wy = H * 0.1, ww = g.land ? W * 0.14 : W * 0.22, wh = g.floorY * 0.38;
                    x.fillStyle = vgrad(x, wy, wy + wh, ['#8fcbef', '#d9eefa']); x.fillRect(wx, wy, ww, wh);
                    x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip(); church(x, wx + ww * 0.45, wy + wh, wh * 0.5, 'rgba(120,95,80,0.75)'); x.restore();
                    x.strokeStyle = '#7a4a22'; x.lineWidth = 4; x.strokeRect(wx, wy, ww, wh);
                    x.lineWidth = 2; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke();
                    // dumbbell rack
                    var rx = g.land ? W * 0.68 : W * 0.72, ry = g.floorY - 6;
                    x.fillStyle = '#4a3a2e'; x.fillRect(rx - 34, ry - 34, 4, 34); x.fillRect(rx + 30, ry - 34, 4, 34); x.fillRect(rx - 36, ry - 36, 72, 5);
                    for (i = 0; i < 3; i++) { x.fillStyle = ['#c0392b', '#2e6f8f', '#2e8b57'][i]; rr(x, rx - 28 + i * 21, ry - 48, 14, 12, 4); x.fill(); }
                    // wooden floor
                    x.fillStyle = vgrad(x, g.floorY, H, ['#b07a45', '#8a5a2b', '#6b421d']); x.fillRect(0, g.floorY, W, H - g.floorY);
                    x.fillStyle = '#c89055'; x.fillRect(0, g.floorY, W, 4);
                    x.strokeStyle = 'rgba(40,20,5,0.22)'; x.lineWidth = 1;
                    for (i = 1; i < 7; i++) { var ly = g.floorY + i * (H - g.floorY) / 7; x.beginPath(); x.moveTo(0, ly); x.lineTo(W, ly); x.stroke(); }
                    for (i = 0; i < 18; i++) { var px = r() * W, py = g.floorY + Math.floor(r() * 7) * (H - g.floorY) / 7; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py + (H - g.floorY) / 7); x.stroke(); }
                    // gym mat under the lifter
                    x.fillStyle = 'rgba(30,60,90,0.55)'; x.beginPath(); ell(x, g.figX, g.floorY + 4, g.figH * 0.55, g.figH * 0.07); x.fill();
                } else if (n === 1) {
                    x.fillStyle = '#e8f1f4'; x.fillRect(0, 0, W, g.fl2);
                    var ts = clamp(W * 0.07, 22, 40);
                    for (var ty = 0; ty < g.fl2; ty += ts) for (var tx = 0; tx < W; tx += ts) {
                        x.fillStyle = ((tx / ts + ty / ts) % 2) ? '#d6e6ec' : '#eef6f8'; x.fillRect(tx + 1, ty + 1, ts - 2, ts - 2);
                    }
                    // a pipe across the wall feeding the taps
                    var py2 = g.tapY - g.lh - 44;
                    x.fillStyle = vgrad(x, py2 - 5, py2 + 5, ['#c9d1d6', '#7f8a91']); x.fillRect(0, py2 - 5, W, 10);
                    for (i = 0; i < 3; i++) { x.fillStyle = vgrad(x, py2, g.tapY, ['#aeb7bd', '#7f8a91']); x.fillRect(g.tapX[i] - 4, py2, 8, g.lh + 30); }
                    x.fillStyle = vgrad(x, g.fl2, H, ['#9fb3bd', '#7d929d']); x.fillRect(0, g.fl2, W, H - g.fl2);
                    x.strokeStyle = 'rgba(40,60,70,0.25)'; x.lineWidth = 1;
                    for (i = 0; i < 12; i++) { x.beginPath(); x.moveTo(W / 2 + (i - 6) * W * 0.06, g.fl2); x.lineTo(W / 2 + (i - 6) * W * 0.2, H); x.stroke(); }
                    for (i = 1; i < 4; i++) { var fy2 = g.fl2 + (H - g.fl2) * (i * i) / 16; x.beginPath(); x.moveTo(0, fy2); x.lineTo(W, fy2); x.stroke(); }
                    x.fillStyle = '#5f7580'; x.fillRect(0, g.fl2 - 3, W, 5);
                } else {
                    x.fillStyle = vgrad(x, 0, H, ['#f6c48a', '#f9dfb3', '#d8ecf3']); x.fillRect(0, 0, W, H);
                    x.fillStyle = 'rgba(255,236,170,0.9)'; x.beginPath(); circ(x, W * 0.82, H * 0.62, H * 0.07); x.fill();
                    var gy = g.feet3 + 6;
                    church(x, W * 0.12, gy - 4, clamp(H * 0.14, 40, 80), 'rgba(140,100,80,0.45)');
                    x.fillStyle = 'rgba(120,150,90,0.55)'; x.beginPath(); x.moveTo(0, gy); x.quadraticCurveTo(W * 0.4, gy - 18, W, gy - 4); x.lineTo(W, H); x.lineTo(0, H); x.fill();
                    x.fillStyle = 'rgba(214,180,130,0.9)'; x.fillRect(0, gy, W, H - gy);
                    x.fillStyle = 'rgba(255,255,255,0.35)'; for (i = 0; i < 8; i++) x.fillRect(i * W / 8 + 6, gy + (H - gy) * 0.5, W / 16, 3);
                }
            });
            return S.bgs[n];
        }

        /* ---- shared flow */
        function banner(s, ref, icon, dur, quote) { if (!s) return; S.banner = { s: s, ref: ref || '', icon: icon || '', tt: 0, dur: dur || 4.5, quote: quote }; }
        function over(k, title) {
            S.mode = 'over';
            k.finish({ lose: true, title: title || 'ولا يهمك… قوم تاني وجرّب', finaleT: 1.3 });
        }
        function startPhase(k, n) {
            S.ph = n; S.mode = 'intro'; S.modeT = 0; S.banner = null; S.scrub = false;
            k.phaseCard(n + 1);
            if (n < 2) k.after(0.6, function () { if (S.mode !== 'over') k.fact(5); });
            k.after(2.6, function () { if (S.mode !== 'over') go(k, n); });
        }
        function go(k, n) {
            var g = S.g, prayed = S.prayPend;
            if (prayed) { S.prayPend = false; S.pray = PRAY_T; k.pop(g.W / 2, g.H * 0.46, PRAY_LABEL, '#9dffb0', 20); k.sfx('power'); }
            if (n === 0) {
                var cards = [{ it: TEMPT[0], good: false }], rest = [], tq = shuffle(TEMPT), iq = shuffle(INVITE);
                cards[0].it = tq[0];
                for (var i = 0; i < 3; i++) rest.push({ it: tq[(i + 1) % tq.length], good: false });
                for (var j = 0; j < 2; j++) rest.push({ it: iq[j % iq.length], good: true });
                S.cardQ = cards.concat(shuffle(rest));
                S.item = -1; S.repN = 0;
                banner(NOV.s, NOV.ref, '💪', 5);
                nextItem(k);
            } else if (n === 1) {
                S.wave = -1; S.water = 0;
                banner(FLEE.s, FLEE.ref, '🏃', 5);
                startWave(k);
            } else {
                S.mode = 'p3'; S.day = 0; S.beat = BEATS[0]; S.next = k.t + S.beat * 1.6; S.cells = []; S.cellT = []; S.slip = {};
                S.weekClean = true; S.steps = 0; S.ticked = -1; S.fall = null; S.bubble = null;
                for (var d = 0; d < DAYS; d++) { S.cells.push(0); S.cellT.push(0); }
                if (prayed) banner(PRAY.s, PRAY.ref, '🙏', 4.5);
            }
        }
        function endPhase(k) {
            var n = S.ph, g = S.g;
            S.mode = 'done'; S.modeT = 0; S.scrub = false;
            k.pop(g.W / 2, g.H * 0.42, 'ممتاز!', C.goldL, 26);
            k.sfx('tier');
            k.emit(g.W / 2, g.H * 0.45, 28, { colors: [C.goldL, '#9dffb0', '#fff'] });
            k.glyphBurst(g.W / 2, g.H * 0.45, 6);
            k.after(1.4, function () {
                if (S.mode === 'over') return;
                k.checkpoint(function () { if (S.mode !== 'over') startPhase(k, n + 1); });
            });
        }

        /* ================= phase 1: reps and temptation cards */
        function nextItem(k) {
            S.item++;
            S.card = null;
            if (S.item >= P1.length) { endPhase(k); return; }
            if (S.item === 7) k.fact(5);
            if (P1[S.item] === 'r') startRep(k); else startCard(k);
        }
        function startRep(k) {
            var i = Math.min(S.repN, REPV.length - 1);
            S.repN++;
            S.mode = 'rep'; S.modeT = 0;
            S.rep = { m: 0.02, dir: 1, v: REPV[i], c: rand(0.3, 0.72), tries: 0, t: 0 };
        }
        function zone() {
            var i = Math.max(0, Math.min(S.repN - 1, REPV.length - 1)), p = S.pray > 0;
            return { gw: 0.125 - i * 0.004 + S.will * 0.045 + (p ? 0.05 : 0), gd: 0.05 + S.will * 0.015 + (p ? 0.012 : 0) };
        }
        function tapRep(k) {
            var r = S.rep, g = S.g, z = zone(), d = Math.abs(r.m - r.c), mx = g.bx + g.bw * r.m;
            if (d <= z.gw) {
                var perfect = d <= z.gd;
                k.hit(perfect ? 10 : 8, mx, g.by - 20, { text: perfect ? 'قوية! ' : '' });
                S.will = Math.min(1, S.will + (perfect ? 0.08 : 0.05));
                S.flex = 1;
                S.mode = 'lift'; S.modeT = 0;
                k.sfx('thud');
                k.emit(mx, g.by + g.bh / 2, 14, { colors: ['#9dffb0', C.goldL, '#fff'] });
                if (perfect) { k.glyphBurst(g.figX, g.floorY - g.figH, 4); k.shake(3, 0.15); }
            } else {
                r.tries++;
                k.breakCombo(); k.sfx('bad'); k.shake(4, 0.2); k.vibrate(40);
                k.pop(mx, g.by - 20, r.tries >= 2 ? 'اتقلت عليك…' : 'تاني!', '#ffb0a0', 17);
                if (r.tries >= 2) { S.mode = 'drop'; S.modeT = 0; S.will = Math.max(0, S.will - 0.04); }
                else r.c = rand(0.3, 0.72);
            }
        }
        function startCard(k) {
            var q = S.cardQ.shift() || { it: TEMPT[0], good: false };
            S.mode = 'card'; S.modeT = 0;
            S.card = { it: q.it, good: q.good, st: 'in', t: 0, age: 0, off: S.g.W, dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, vr: 0, drag: null };
            k.sfx('whoosh');
        }
        function cardBox(c) {
            var g = S.g, cx = g.W / 2 + c.off + c.dx, cy = g.ccy + c.dy;
            var bh = clamp(g.ch * 0.26, 42, 50), iw = g.cw - 24, yw = iw * 0.38, nw = iw - yw - 10, rowY = cy + g.ch / 2 - 12 - bh;
            var yesR = { x: cx - g.cw / 2 + 12, y: rowY, w: yw, h: bh };
            return { cx: cx, cy: cy, rect: { x: cx - g.cw / 2, y: cy - g.ch / 2, w: g.cw, h: g.ch },
                yes: yesR, no: { x: yesR.x + yw + 10, y: rowY, w: nw, h: bh }, rowY: rowY };
        }
        // yes: true = «آه», false = «لأ», null = time ran out
        function decide(k, yes) {
            var c = S.card, g = S.g;
            if (!c || (c.st !== 'live' && c.st !== 'in')) return;
            var b = cardBox(c), px = clamp(b.cx, 90, g.W - 90), py = b.rect.y - 8, fast = c.age <= FAST;
            c.t = 0; c.drag = null;
            if (!c.good) {
                if (yes === false) {
                    c.st = 'no'; c.vx = (c.dx >= 0 ? 1 : -1) * 950; c.vy = -260; c.vr = c.dx >= 0 ? 6 : -6;
                    k.hit(fast ? 10 : 8, px, py, { text: NO + '! ' });
                    S.will = Math.min(1, S.will + 0.07); S.flex = 1;
                    k.sfx('whoosh'); k.shake(3, 0.12);
                    k.emit(b.cx, b.cy, 18, { colors: ['#ff8a7a', '#fff', C.goldL] });
                } else {
                    c.st = 'won';
                    S.will = Math.max(0, S.will - 0.25);
                    if (k.loseLife(px, py, yes === null ? 'التردد سحبك…' : 'اتسحبت…') <= 0) { over(k); return; }
                }
            } else {
                if (yes === true) {
                    c.st = 'yes';
                    k.hit(fast ? 10 : 8, px, py, { text: '✔ ' });
                    S.will = Math.min(1, S.will + 0.06);
                    k.glyphBurst(b.cx, b.cy, 6);
                    k.emit(b.cx, b.cy, 18, { colors: ['#9dffb0', '#fff', C.goldL] });
                } else {
                    c.st = 'miss';
                    k.breakCombo();
                    k.pop(px, py, 'فاتتك فرصة حلوة', '#ffd0c0', 16);
                    k.sfx('lose');
                }
            }
            k.after(0.8, function () { if (S.mode === 'card' && S.card === c) nextItem(k); });
        }
        function updateP1(k, dt) {
            var c = S.card, r = S.rep;
            if (S.mode === 'rep' && r) {
                r.t += dt;
                r.m += r.dir * r.v * dt;
                if (r.m >= 1) { r.m = 1; r.dir = -1; }
                if (r.m <= 0) { r.m = 0; r.dir = 1; }
                if (r.t > 7) { r.tries = 2; k.breakCombo(); k.pop(S.g.W / 2, S.g.by - 20, 'الوقت عدّى…', '#ffb0a0', 16); S.mode = 'drop'; S.modeT = 0; }
            } else if (S.mode === 'lift') {
                if (S.modeT >= 1.0) nextItem(k);
            } else if (S.mode === 'drop') {
                if (S.modeT >= 0.95) nextItem(k);
            } else if (S.mode === 'card' && c) {
                c.t += dt;
                if (c.st === 'in') { c.off = S.g.W * (1 - eo(c.t / 0.35)); if (c.t >= 0.35) { c.st = 'live'; c.off = 0; } }
                else if (c.st === 'live') {
                    c.age += dt;
                    if (!c.drag && c.dx !== 0) { c.dx *= Math.pow(0.0005, dt); if (Math.abs(c.dx) < 0.5) c.dx = 0; }
                    if (c.age >= CARD_LIFE) decide(k, null);
                } else if (c.st === 'no') { c.dx += c.vx * dt; c.dy += c.vy * dt; c.vy += 900 * dt; c.rot += c.vr * dt; }
            }
        }
        function drawLifter(k, ctx) {
            var g = S.g, a = 0.85, barY, t = k.rt, drop = 0, mode = S.mode;
            if (mode === 'lift') {
                var p = S.modeT < 0.4 ? eo(S.modeT / 0.4) : (S.modeT < 0.7 ? 1 : 1 - eo((S.modeT - 0.7) / 0.3));
                a = lerp(0.85, 2.95, p);
            } else if (mode === 'drop') { drop = eo(clamp(S.modeT / 0.35, 0, 1)); a = lerp(0.85, 0.2, drop); }
            else if (mode === 'rep' && S.rep) a = 0.85 + Math.sin(t * 6) * 0.03 + clamp(S.rep.t / 7, 0, 1) * 0.1;
            var hand = figure(ctx, { x: g.figX, y: g.floorY, h: g.figH, dir: 1, robe: '#f3ead6', mantle: '#2e6f8f', hair: '#2b1a0e', belt: C.gold,
                walk: -1, t: t, dpr: k.dpr, arm: a, arm2: a - 0.05, noShadow: true });
            var plates = 1 + Math.min(2, Math.floor(S.will * 3)), L = g.figH * 0.52, pr = g.figH * 0.13;
            barY = mode === 'drop' ? lerp(hand.y, g.floorY - pr, drop) : hand.y;
            var bx = g.figX + 2;
            ctx.strokeStyle = '#4a4f55'; ctx.lineWidth = Math.max(3, g.figH * 0.03); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(bx - L, barY); ctx.lineTo(bx + L, barY); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - L, barY - 1); ctx.lineTo(bx + L, barY - 1); ctx.stroke();
            for (var s = -1; s <= 1; s += 2) {
                for (var pi = 0; pi < plates; pi++) {
                    var px = bx + s * (L - 4 - pi * pr * 0.42), ph = pr * (1.6 - pi * 0.18);
                    ctx.fillStyle = ['#c0392b', '#2e6f8f', '#e2b34d'][pi];
                    rr(ctx, px - pr * 0.19, barY - ph / 2, pr * 0.38, ph, 3); ctx.fill();
                    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
                }
            }
            if (S.flex > 0) {
                var fs = 1 + 0.5 * eob(1 - S.flex);
                ctx.save(); ctx.globalAlpha = clamp(S.flex * 1.5, 0, 1);
                emoji(ctx, k, '💪', g.figX + g.figH * 0.42, g.floorY - g.figH * 1.02, 22 * fs);
                ctx.restore();
            }
            if (mode === 'drop' && S.modeT < 0.6) emoji(ctx, k, '😣', g.figX + 4, g.floorY - g.figH * 1.12, 18);
        }
        function drawGauge(k, ctx) {
            var g = S.g, x = g.gx, y0 = g.gy0 + 30, y1 = g.gy1, w = 16, f = clamp(S.willShow, 0, 1), hh = y1 - y0;
            ctx.fillStyle = 'rgba(40,14,6,0.55)'; rr(ctx, x - w / 2 - 3, y0 - 3, w + 6, hh + 6, (w + 6) / 2); ctx.fill();
            ctx.strokeStyle = 'rgba(226,179,77,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
            if (f > 0.01) {
                ctx.fillStyle = vgrad(ctx, y0, y1, ['#3fbf7f', '#e6a817', '#d9453a']);
                rr(ctx, x - w / 2, y1 - hh * f, w, hh * f, w / 2); ctx.fill();
            }
            emoji(ctx, k, '💪', x, g.gy0 + 10, 18 + f * 10 + S.flex * 8);
            if (MUSCLE) { ctx.save(); ctx.translate(x + w / 2 + 13, (y0 + y1) / 2); ctx.rotate(-Math.PI / 2); txt(ctx, MUSCLE, 0, 0, font(13, 900), '#fff', 'center', 3); ctx.restore(); }
        }
        function drawBar(k, ctx) {
            var g = S.g, r = S.rep, x = g.bx, y = g.by, w = g.bw, h = g.bh, live = S.mode === 'rep' && r;
            ctx.fillStyle = 'rgba(40,14,6,0.7)'; rr(ctx, x - 7, y - 7, w + 14, h + 14, (h + 14) / 2); ctx.fill();
            ctx.strokeStyle = C.gold; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.save();
            rr(ctx, x, y, w, h, h / 2); ctx.clip();
            ctx.fillStyle = '#3a2a22'; ctx.fillRect(x, y, w, h);
            if (r) {
                var z = zone(), a = live ? 1 : 0.35;
                ctx.globalAlpha = a;
                ctx.fillStyle = '#3fbf7f'; ctx.fillRect(x + w * (r.c - z.gw), y, w * z.gw * 2, h);
                ctx.fillStyle = '#f4c65a'; ctx.fillRect(x + w * (r.c - z.gd), y, w * z.gd * 2, h);
                if (S.pray > 0) { ctx.strokeStyle = 'rgba(200,255,220,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x + w * (r.c - z.gw), y + 1, w * z.gw * 2, h - 2); }
                ctx.globalAlpha = 1;
            }
            ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, h * 0.4);
            ctx.restore();
            if (r && live) {
                var mx = x + w * r.m;
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.moveTo(mx - 8, y - 12); ctx.lineTo(mx + 8, y - 12); ctx.lineTo(mx, y - 1); ctx.closePath(); ctx.fill();
                ctx.beginPath(); ctx.moveTo(mx - 8, y + h + 12); ctx.lineTo(mx + 8, y + h + 12); ctx.lineTo(mx, y + h + 1); ctx.closePath(); ctx.fill();
                ctx.fillRect(mx - 1.5, y, 3, h);
                if (r.tries) for (var i = 0; i < r.tries; i++) crossMark(ctx, x + w + 18, y + h / 2, 10, '#ff8a7a', 3);
            }
            if (HINT[0] && (live || S.mode === 'intro')) txt(ctx, HINT[0], g.W / 2, y + h + 30, font(clamp(g.H * 0.03, 13, 16), 900), '#fff', 'center', 3.5);
        }
        function drawCard(k, ctx) {
            var c = S.card, g = S.g;
            if (!c) return;
            var b = cardBox(c), a = 1, sc = 1, cx = b.cx, cy = b.cy;
            if (c.st === 'won' || c.st === 'yes') {
                var p = eo(clamp(c.t / 0.6, 0, 1));
                cx = lerp(b.cx, g.figX, p); cy = lerp(b.cy, g.floorY - g.figH * 0.6, p); sc = 1 - p * 0.75; a = 1 - p * 0.7;
            } else if (c.st === 'miss') a = clamp(1 - c.t / 0.6, 0, 1);
            else if (c.st === 'no') a = clamp(1 - c.t / 0.7, 0, 1);
            if (a <= 0) return;
            var w = g.cw, h = g.ch;
            ctx.save(); ctx.globalAlpha = a;
            ctx.translate(cx, cy); ctx.rotate(c.rot + c.dx * 0.0012); ctx.scale(sc, sc);
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -w / 2 + 3, -h / 2 + 5, w, h, 16); ctx.fill();
            ctx.fillStyle = c.st === 'won' ? '#ffd9d2' : (c.st === 'yes' ? '#e4ffe8' : '#fdf6e6'); rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.fill();
            ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.4; ctx.stroke();
            var er = Math.min(h * 0.2, 30), top = -h / 2 + 10, txtBot = b.rowY - b.cy - 6;
            ctx.fillStyle = 'rgba(138,90,43,0.12)'; ctx.beginPath(); circ(ctx, w / 2 - er - 12, (top + txtBot) / 2, er); ctx.fill();
            emoji(ctx, k, c.it.e, w / 2 - er - 12, (top + txtBot) / 2 + 1, er * 1.2);
            block(ctx, c.it.t, -er - 6, (top + txtBot) / 2, w - er * 2 - 44, txtBot - top, clamp(h * 0.13, 15, 20), 900, C.ink, 3);
            // buttons (drawn relative to the card centre)
            var ny = b.no.y - b.cy, nx = b.no.x - b.cx, yx = b.yes.x - b.cx, bh = b.no.h;
            ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(ctx, nx, ny + 3, b.no.w, bh, bh / 2); ctx.fill(); rr(ctx, yx, ny + 3, b.yes.w, bh, bh / 2); ctx.fill();
            ctx.fillStyle = vgrad(ctx, ny, ny + bh, ['#e5533f', '#9c2a1d']); rr(ctx, nx, ny, b.no.w, bh, bh / 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255,230,210,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
            txt(ctx, NO + ' ✋', nx + b.no.w / 2, ny + bh / 2 + 1, font(bh * 0.46, 900), '#fff', 'center', 3, 'rgba(90,20,5,0.5)');
            ctx.fillStyle = vgrad(ctx, ny, ny + bh, ['#4fbf7f', '#25784c']); rr(ctx, yx, ny, b.yes.w, bh, bh / 2); ctx.fill();
            ctx.strokeStyle = 'rgba(220,255,230,0.9)'; ctx.stroke();
            txt(ctx, YES, yx + b.yes.w / 2, ny + bh / 2 + 1, font(bh * 0.4, 900), '#fff', 'center', 3, 'rgba(10,50,20,0.5)');
            if (c.st === 'live' || c.st === 'in') {
                var left = clamp(1 - c.age / CARD_LIFE, 0, 1);
                ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-w / 2 + 16, h / 2 - 7, w - 32, 3);
                ctx.fillStyle = left > 0.35 ? C.gold : '#e0443a'; ctx.fillRect(-w / 2 + 16, h / 2 - 7, (w - 32) * left, 3);
            }
            if (c.st === 'no') {
                ctx.save(); ctx.rotate(-0.25); ctx.globalAlpha = a * 0.9;
                ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; rr(ctx, -w * 0.22, -h * 0.2, w * 0.44, h * 0.4, 10); ctx.stroke();
                txt(ctx, NO + '!', 0, 2, font(h * 0.26, 900), '#c0392b');
                ctx.restore();
            }
            ctx.restore();
        }

        /* ================= phase 2: close the tap first, then mop */
        function startWave(k) {
            S.wave++;
            if (S.wave >= WAVES.length) { endPhase(k); return; }
            if (S.wave === 1 || S.wave === 3) k.fact(5);
            var labs = shuffle(TRIG).slice(0, 3);
            S.taps = [];
            for (var i = 0; i < 3; i++) S.taps.push({ it: labs[i], open: false, done: false, warn: false, openT: 0, shut: 1, rot: 0 });
            var idx = shuffle([0, 1, 2]).slice(0, WAVES[S.wave]);
            S.toOpen = idx.map(function (ix, j) { return { i: ix, at: 0.8 + j * 0.9 }; });
            S.mode = 'p2'; S.modeT = 0; S.earlyMop = false; S.mopWarned = false; S.waveDone = false; S.scrubD = 0; S.water = 0;
        }
        function openCount() { var n = 0; for (var i = 0; i < S.taps.length; i++) if (S.taps[i].open) n++; return n; }
        function tapAt(p) {
            var g = S.g;
            if (p.y > g.fl2 - 6 || p.y < g.tapY - g.lh - 44) return -1;
            for (var i = 0; i < 3; i++) if (Math.abs(p.x - g.tapX[i]) <= Math.max(g.lw / 2, 40)) return i;
            return -1;
        }
        function closeTap(k, i) {
            var t = S.taps[i], g = S.g;
            if (!t.open) {
                if (!t.done) { k.breakCombo(); k.pop(g.tapX[i], g.tapY - 20, 'دي مقفولة', '#ffe0c8', 15); k.sfx('tap'); }
                return;
            }
            t.open = false; t.done = true; t.shut = 0;
            k.hit(k.t - t.openT <= 1.6 ? 10 : 8, clamp(g.tapX[i], 70, g.W - 70), g.tapY - g.lh - 20, { text: '🔧 ' });
            k.emit(g.tapX[i], g.tapY, 14, { colors: ['#bfe6ff', '#fff', C.goldL] });
            k.sfx('jar');
        }
        function onFloor(p) { return p.y >= S.g.fl2 - 4; }
        function mop(k, amount, x, y) {
            var g = S.g;
            if (openCount() > 0) {
                S.scrubD += amount * g.W * 1.5;
                if (S.scrubD > 36 && !S.mopWarned) {
                    S.mopWarned = true; S.earlyMop = true;
                    k.breakCombo(); k.sfx('splash'); k.shake(4, 0.2); k.flash('120,170,255', 0.25);
                    k.pop(clamp(x, 90, g.W - 90), y - 30, '💦', '#bfe6ff', 24);
                    if (MOPLINE) banner(MOPLINE, '', '🚰', 4.5, false);
                }
                return;
            }
            if (S.water <= 0) return;
            S.water = Math.max(0, S.water - amount);
            if (Math.random() < 0.5) k.emit(x, y, 2, { colors: ['#bfe6ff', '#fff'], vmin: 30, vmax: 90, grav: 200 });
        }
        function updateP2(k, dt) {
            var g = S.g, i;
            for (i = 0; i < S.taps.length; i++) { var t = S.taps[i]; if (t.shut < 1) { t.shut = Math.min(1, t.shut + dt / 0.45); t.rot += dt * 14; } }
            if (S.mode !== 'p2') return;
            S.modeT += dt;
            for (i = S.toOpen.length - 1; i >= 0; i--) {
                var o = S.toOpen[i], tp = S.taps[o.i];
                if (S.modeT >= o.at - 0.5) tp.warn = true;
                if (S.modeT >= o.at) { tp.open = true; tp.warn = false; tp.openT = k.t; S.toOpen.splice(i, 1); k.sfx('splash'); k.shake(2, 0.12); }
            }
            var open = openCount();
            if (open) S.water += dt * 0.1 * open * (S.pray > 0 ? 0.45 : 1);
            if (S.water >= 1) {
                S.water = 0.55;
                k.emit(g.pcx, g.pcy, 26, { colors: ['#7fc2ee', '#bfe6ff', '#fff'], vmin: 80, vmax: 260 });
                k.sfx('splash');
                if (k.loseLife(g.W / 2, g.fl2 - 30, 'غرقت!') <= 0) { over(k, 'ولا يهمك… اقفل الحنفية الأول وجرّب تاني'); return; }
            }
            if (!open && !S.toOpen.length && !S.waveDone && S.water <= 0.015) {
                S.waveDone = true; S.water = 0; S.scrub = false;
                k.hit(S.earlyMop ? 8 : 10, g.W / 2, g.pcy - g.pry - 14, { text: '✨ ' });
                k.emit(g.pcx, g.pcy, 22, { colors: ['#fff', '#bfe6ff', C.goldL] });
                k.after(0.9, function () { if (S.mode === 'p2') startWave(k); });
            }
        }
        function drawTap(k, ctx, i) {
            var g = S.g, t = S.taps[i], x = g.tapX[i], y = g.tapY, rt = k.rt;
            if (t.warn) x += Math.sin(rt * 60) * 2;
            // trigger label
            var lw = g.lw, lh = g.lh, ly = y - 30 - lh / 2, hot = t.open;
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; rr(ctx, x - lw / 2 + 2, ly - lh / 2 + 3, lw, lh, 10); ctx.fill();
            ctx.fillStyle = hot ? '#ffe3dc' : (t.done ? '#e4f7e9' : '#fdf6e6'); rr(ctx, x - lw / 2, ly - lh / 2, lw, lh, 10); ctx.fill();
            ctx.strokeStyle = hot ? (Math.sin(rt * 10) > 0 ? '#e0443a' : '#ff9f8a') : (t.done ? '#2e8b57' : '#8a5a2b'); ctx.lineWidth = hot ? 2.6 : 1.6; ctx.stroke();
            block(ctx, t.it.t, x, ly + 3, lw - 12, lh - 10, clamp(lh * 0.27, 13, 15), 900, C.ink, 3);
            ctx.fillStyle = '#fffaf0'; ctx.beginPath(); circ(ctx, x + lw / 2 - 8, ly - lh / 2 + 2, 12); ctx.fill();
            ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.2; ctx.stroke();
            emoji(ctx, k, t.it.e, x + lw / 2 - 8, ly - lh / 2 + 2, 14);
            // faucet body, valve wheel and spout
            ctx.fillStyle = vgrad(ctx, y - 9, y + 9, ['#eef2f4', '#8f9aa1']); rr(ctx, x - 20, y - 9, 40, 18, 8); ctx.fill();
            ctx.strokeStyle = 'rgba(40,50,60,0.5)'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = vgrad(ctx, y, y + 24, ['#d7dde0', '#8f9aa1']); rr(ctx, x - 6, y + 4, 12, 20, 5); ctx.fill();
            var wr = 11, wy = y - 15;
            ctx.save(); ctx.translate(x, wy); ctx.rotate(t.rot);
            ctx.strokeStyle = t.done ? '#2e8b57' : (t.open ? '#d9453a' : '#5d6970'); ctx.lineWidth = 3.4;
            ctx.beginPath(); circ(ctx, 0, 0, wr); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-wr, 0); ctx.lineTo(wr, 0); ctx.moveTo(0, -wr); ctx.lineTo(0, wr); ctx.stroke();
            ctx.restore();
            if (t.done && t.shut >= 1) checkMark(ctx, x + 24, y - 14, 10, '#2e8b57', 3);
            // the stream
            var sTop = y + 24, sBot = g.pcy - g.pry * 0.3;
            if (t.open || t.shut < 1) {
                var top = t.open ? sTop : lerp(sTop, sBot, eo(t.shut)), len = sBot - top;
                if (len > 2) {
                    ctx.fillStyle = 'rgba(90,170,230,0.85)'; ctx.fillRect(x - 4, top, 8, len);
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    for (var j = 0; j < 8; j++) { var dy = (rt * 300 + j * 26) % Math.max(26, len); ctx.fillRect(x - 1.5 + Math.sin(rt * 9 + j) * 1.5, top + dy, 3, 9); }
                    if (t.open && Math.random() < 0.4) k.emit(x, sBot, 1, { colors: ['#bfe6ff', '#fff'], vmin: 40, vmax: 120, grav: 400, up: 80, lmin: 0.3, lmax: 0.5 });
                }
            } else if (t.warn) {
                ctx.fillStyle = 'rgba(90,170,230,0.85)'; ctx.beginPath(); circ(ctx, x, sTop + ((rt * 120) % 30), 3); ctx.fill();
            }
        }
        function drawP2(k, ctx, W, H) {
            var g = S.g, i, w = clamp(S.water, 0, 1);
            if (w > 0.005) {
                ctx.fillStyle = 'rgba(80,150,210,' + (0.12 + w * 0.2) + ')'; ctx.fillRect(0, H - (H - g.fl2) * w * 0.7, W, H);
                var rx = g.prx * (0.25 + 0.85 * Math.sqrt(w)), ry = g.pry * (0.3 + 0.8 * Math.sqrt(w));
                var pg = ctx.createRadialGradient(g.pcx - rx * 0.3, g.pcy - ry * 0.3, 2, g.pcx, g.pcy, rx);
                pg.addColorStop(0, 'rgba(190,230,255,0.95)'); pg.addColorStop(1, 'rgba(70,140,205,0.85)');
                ctx.fillStyle = pg; ctx.beginPath(); ell(ctx, g.pcx, g.pcy, rx, ry); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
                for (i = 0; i < 2; i++) { var rp = (k.rt * 0.6 + i * 0.5) % 1; ctx.globalAlpha = 1 - rp; ctx.beginPath(); ell(ctx, g.pcx + rx * 0.15, g.pcy, rx * 0.5 * rp + 4, ry * 0.5 * rp + 2); ctx.stroke(); }
                ctx.globalAlpha = 1;
            }
            for (i = 0; i < S.taps.length; i++) drawTap(k, ctx, i);
            // water meter
            var x = g.gx, y0 = g.gy0 + 30, y1 = g.fl2 - 10, mw = 16, hh = y1 - y0;
            ctx.fillStyle = 'rgba(20,30,40,0.55)'; rr(ctx, x - mw / 2 - 3, y0 - 3, mw + 6, hh + 6, (mw + 6) / 2); ctx.fill();
            if (w > 0.01) { ctx.fillStyle = w > 0.75 && Math.sin(k.rt * 14) > 0 ? '#ff7b6b' : '#4aa3df'; rr(ctx, x - mw / 2, y1 - hh * w, mw, hh * w, mw / 2); ctx.fill(); }
            ctx.strokeStyle = '#e0443a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - mw / 2 - 4, y0); ctx.lineTo(x + mw / 2 + 4, y0); ctx.stroke();
            emoji(ctx, k, '💧', x, g.gy0 + 10, 18);
            if (S.pray > 0) emoji(ctx, k, '🙏', x, y1 + 18, 16);
            if (S.scrub && S.sp) emoji(ctx, k, '🧽', S.sp.x, S.sp.y - 10, 30);
            if (HINT[1] && S.mode === 'p2') {
                var hy = Math.min(H - 16, g.pcy + g.pry + 18);
                txt(ctx, HINT[1], W / 2, hy, font(clamp(H * 0.03, 13, 16), 900), '#fff', 'center', 3.5, 'rgba(20,40,60,0.75)');
            }
        }

        /* ================= phase 3: the 30-day calendar */
        function beatWin() { var p = S.pray > 0; return { p: 0.1 + (p ? 0.06 : 0), g: 0.22 + (p ? 0.1 : 0) }; }
        function cellPos(d) {
            var g = S.g, col = d % g.cols, row = Math.floor(d / g.cols);
            return { x: g.calX + (g.cols - 1 - col + 0.5) * g.cell, y: g.calY + (row + 0.5) * g.cell };
        }
        function resolveDay(k, res, label) {
            var g = S.g, d = S.day, cp = cellPos(d);
            S.cells[d] = res; S.cellT[d] = 0; S.day++;
            if (res > 0) {
                k.hit(res === 1 ? 10 : 8, g.btnX, g.btnY - g.R - 18, { text: res === 1 ? 'في الوقت! ' : '' });
                k.emit(cp.x, cp.y, 8, { colors: ['#9dffb0', '#fff', C.goldL], vmin: 30, vmax: 110 });
            } else {
                k.breakCombo(); S.weekClean = false;
                k.pop(g.btnX, g.btnY - g.R - 18, label || 'فوّت يوم', '#ffb0a0', 16);
                k.sfx('thud');
            }
            S.next += S.beat;
            var day = S.day, wk = WEEKS.indexOf(day);
            if (wk >= 0) milestone(k, wk);
            if (day >= DAYS) {
                S.mode = 'won';
                k.after(1.2, function () { k.finish({ title: plain(data.winTitle || '') || 'برافو! كمّلت ٣٠ يوم 💪', finaleT: 2.4 }); });
                return;
            }
            if (SLIPS.indexOf(day) >= 0) { startFall(k); return; }
            if (PRAYAT.indexOf(day) >= 0) S.bubble = { x: g.bub.x, y: g.bub.y, t: 0, life: 3.6 };
        }
        function milestone(k, wk) {
            var g = S.g, cx = stepX(wk);
            S.steps = wk + 1; S.stepT[wk] = 0;
            k.sfx('tier');
            k.glyphBurst(cx, g.stepY, 6);
            k.emit(cx, g.stepY, 18, { colors: [C.goldL, '#fff', '#9dffb0'] });
            if (S.weekClean) k.addScore(WEEK_B, cx, g.stepY - 22, '📅 ', '#9dffb0', 17);
            S.weekClean = true;
            S.beat = BEATS[Math.min(wk + 1, BEATS.length - 1)];
            var st = STEPS[wk];
            if (st.name) banner(st.name + ': ' + st.text, st.ref, '⭐', 4.2, false);
        }
        function stepX(i) { var g = S.g, sw = Math.min(g.W - 24, 440) / 4; return g.W / 2 + (1.5 - i) * sw; }
        function startFall(k) {
            var g = S.g;
            S.mode = 'fall'; S.fall = { n: 0, t: 0 };
            S.slip[S.day - 1] = 0;
            k.sfx('thud'); k.shake(6, 0.3); k.vibrate(60);
            k.pop(g.fig3X, g.feet3 - g.fig3H - 10, 'وقعت!', '#ffb0a0', 22);
            banner(RISE.s, RISE.ref, '🧎', 3.6);
        }
        function riseTap(k) {
            var f = S.fall, g = S.g;
            if (!f) return;
            f.n++;
            k.sfx('good', f.n);
            k.emit(g.fig3X, g.feet3 - 20, 5, { colors: [C.goldL, '#fff'] });
            if (f.n >= RISE_N) {
                S.slip[S.day - 1] = 1;
                k.hit(10, g.fig3X, g.feet3 - g.fig3H - 14, { text: 'قمت تاني! ' });
                k.glyphBurst(g.fig3X, g.feet3 - g.fig3H * 0.5, 6);
                S.fall = null; S.mode = 'rise'; S.riseT = 0;
            }
        }
        function beatTap(k, p) {
            var g = S.g, b = S.bubble;
            if (b && p && (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y) <= 42 * 42) {
                S.bubble = null; S.pray = PRAY_T;
                k.addScore(PRAY_B, b.x, b.y - 30, '🙏 ', '#9dffb0', 18);
                k.emit(b.x, b.y, 20, { colors: ['#9dffb0', '#fff', C.goldL] });
                k.sfx('power');
                banner(PRAY.s, PRAY.ref, '🙏', 4);
                return;
            }
            var d = k.t - S.next, w = beatWin();
            if (Math.abs(d) <= w.g) resolveDay(k, Math.abs(d) <= w.p ? 1 : 2);
            else if (d < -w.g && -d < S.beat * 0.5) resolveDay(k, -1, 'بدري!');
            else if (S.waitPop <= 0) { S.waitPop = 0.6; k.pop(g.btnX, g.btnY - g.R - 18, 'استنى الدايرة', '#ffe7a3', 14); }
        }
        function updateP3(k, dt) {
            var i;
            for (i = 0; i < S.cellT.length; i++) S.cellT[i] += dt;
            for (i = 0; i < 4; i++) S.stepT[i] += dt;
            if (S.waitPop > 0) S.waitPop -= dt;
            if (S.bubble) { S.bubble.t += dt; if (S.bubble.t >= S.bubble.life) S.bubble = null; }
            if (S.mode === 'p3') {
                if (k.t >= S.next && S.ticked !== S.day) { S.ticked = S.day; k.sfx('tick'); }
                if (k.t > S.next + beatWin().g) resolveDay(k, -1);
            } else if (S.mode === 'fall' && S.fall) {
                S.fall.t += dt;
                if (S.fall.t >= RISE_T) {
                    S.slip[S.day - 1] = -1; S.fall = null;
                    if (k.loseLife(S.g.fig3X, S.g.feet3 - S.g.fig3H - 10, 'قوم… ولو متأخر') <= 0) { over(k); return; }
                    S.mode = 'rise'; S.riseT = 0;
                }
            } else if (S.mode === 'rise') {
                S.riseT += dt;
                if (S.riseT >= 0.7) { S.mode = 'p3'; S.next = k.t + S.beat * 1.4; }
            }
        }
        function drawP3(k, ctx, W, H) {
            var g = S.g, i, cs = g.cell;
            // calendar board
            var bx = g.calX - 10, by = g.calY - 30, bw = cs * g.cols + 20, bh = cs * g.rows + 40;
            ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(ctx, bx + 2, by + 4, bw, bh, 12); ctx.fill();
            ctx.fillStyle = '#fbf1d8'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
            ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = C.red; rr(ctx, bx, by, bw, 24, 12); ctx.fill(); ctx.fillRect(bx, by + 12, bw, 12);
            txt(ctx, CAL || '📅', W / 2, by + 13, font(14, 900), '#ffe9b8');
            for (i = 0; i < DAYS; i++) {
                var cp = cellPos(i), r = S.cells[i], x0 = cp.x - cs / 2 + 2.5, y0 = cp.y - cs / 2 + 2.5, cw = cs - 5;
                var pop = r !== 0 ? 1 + 0.25 * (1 - eob(clamp(S.cellT[i] / 0.3, 0, 1))) : 1;
                ctx.save(); ctx.translate(cp.x, cp.y); ctx.scale(pop, pop); ctx.translate(-cp.x, -cp.y);
                ctx.fillStyle = r === 1 ? '#3fbf7f' : (r === 2 ? '#8fd9a8' : (r < 0 ? 'rgba(224,68,58,0.18)' : 'rgba(138,90,43,0.1)'));
                rr(ctx, x0, y0, cw, cw, 6); ctx.fill();
                if (i === S.day && (S.mode === 'p3' || S.mode === 'rise')) { ctx.strokeStyle = Math.sin(k.rt * 8) > 0 ? C.gold : '#e0443a'; ctx.lineWidth = 2.5; ctx.stroke(); }
                if (r > 0) checkMark(ctx, cp.x, cp.y, cs * 0.34, '#fff', Math.max(2.5, cs * 0.09));
                else if (r < 0) crossMark(ctx, cp.x, cp.y, cs * 0.3, 'rgba(192,57,43,0.7)', 2.5);
                else txt(ctx, ar(i + 1), cp.x, cp.y + 1, font(clamp(cs * 0.36, 13, 18), 800), 'rgba(91,50,18,0.7)');
                if (S.slip[i] != null) emoji(ctx, k, S.slip[i] > 0 ? '💪' : '🩹', x0 + cw - 5, y0 + 6, clamp(cs * 0.3, 10, 16));
                ctx.restore();
            }
            // steps
            for (i = 0; i < 4; i++) {
                if (!STEPS[i].name) continue;
                var lit = i < S.steps, sp = lit ? 1 + 0.3 * (1 - eob(clamp(S.stepT[i] / 0.4, 0, 1))) : 1, sx = stepX(i);
                ctx.save(); ctx.translate(sx, g.stepY); ctx.scale(sp, sp);
                chip(ctx, (lit ? '⭐ ' : '') + STEPS[i].name, 0, 0, 13, lit ? '#e2b34d' : 'rgba(60,30,10,0.45)', lit ? '#3c1a08' : '#f5e6c8', lit ? '#fff3cf' : null);
                ctx.restore();
            }
            // runner
            var fx = g.fig3X, fy = g.feet3, fh = g.fig3H;
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ell(ctx, fx, fy, fh * 0.2, fh * 0.04); ctx.fill();
            var fallA = 0;
            if (S.mode === 'fall') fallA = eo(clamp((S.fall ? S.fall.t : 0) / 0.25, 0, 1)) * (1 - (S.fall ? S.fall.n / RISE_N : 0) * 0.5);
            else if (S.mode === 'rise') fallA = (1 - eo(S.riseT / 0.7)) * 0.5;
            ctx.save(); ctx.translate(fx, fy); ctx.rotate(-fallA * 1.35);
            var jog = S.mode === 'p3' ? k.rt * 9 : -1;
            figure(ctx, { x: 0, y: 0, h: fh, dir: 1, robe: '#f3ead6', mantle: '#8e1f1f', hair: '#2b1a0e', belt: C.gold, walk: jog, t: k.rt, dpr: k.dpr, noShadow: true,
                arm: S.mode === 'fall' ? 2.4 : undefined });
            ctx.restore();
            if (S.pray > 0) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(k.rt * 5); emoji(ctx, k, '🙏', fx - fh * 0.32, fy - fh * 0.95, 18); ctx.restore(); }
            // the beat button with its approach ring
            var R = g.R, bxx = g.btnX, byy = g.btnY, w = beatWin(), tt = S.next - k.t, active = S.mode === 'p3';
            if (S.pray > 0) { ctx.fillStyle = 'rgba(120,230,160,0.25)'; ctx.beginPath(); circ(ctx, bxx, byy, R + 12 + Math.sin(k.rt * 6) * 3); ctx.fill(); }
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); circ(ctx, bxx + 2, byy + 4, R); ctx.fill();
            var hitNow = active && Math.abs(tt) <= w.g;
            var bg2 = ctx.createRadialGradient(bxx - R * 0.3, byy - R * 0.3, R * 0.1, bxx, byy, R);
            bg2.addColorStop(0, hitNow ? '#7de0a4' : '#ef6a55'); bg2.addColorStop(1, hitNow ? '#25784c' : '#8e1f1f');
            ctx.fillStyle = bg2; ctx.beginPath(); circ(ctx, bxx, byy, R); ctx.fill();
            ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.5; ctx.stroke();
            txt(ctx, 'يوم ' + ar(Math.min(S.day + 1, DAYS)), bxx, byy + 1, font(R * 0.36, 900), '#fff', 'center', 3, 'rgba(60,10,5,0.5)');
            if (active && tt > -w.g && tt <= S.beat) {
                var rad = R * (1 + 1.1 * clamp(tt, 0, S.beat) / S.beat);
                ctx.strokeStyle = hitNow ? '#9dffb0' : C.goldL; ctx.lineWidth = hitNow ? 5 : 3.5;
                ctx.globalAlpha = clamp(1.2 - tt / S.beat, 0.25, 1);
                ctx.beginPath(); ctx.arc(bxx, byy, rad, 0, TAU); ctx.stroke();
                ctx.globalAlpha = 1;
            }
            // prayer bubble
            var b = S.bubble;
            if (b) {
                var bob = Math.sin(k.rt * 4) * 5, ba = clamp((b.life - b.t) / 0.4, 0, 1) * eob(clamp(b.t / 0.3, 0, 1));
                ctx.save(); ctx.globalAlpha = clamp(ba, 0, 1);
                ctx.fillStyle = 'rgba(220,255,230,0.9)'; ctx.beginPath(); circ(ctx, b.x, b.y + bob, 28); ctx.fill();
                ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(b.x, b.y + bob, 33, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - b.t / b.life, 0, 1)); ctx.stroke();
                emoji(ctx, k, '🙏', b.x, b.y + bob, 28);
                ctx.restore();
            }
            // rise prompt
            if (S.mode === 'fall' && S.fall) {
                var f = S.fall, dy = fy - fh * 0.75, dw = 15;
                for (i = 0; i < RISE_N; i++) {
                    var dx = fx + (i - (RISE_N - 1) / 2) * dw * 1.6;
                    ctx.fillStyle = i < f.n ? C.goldL : 'rgba(255,255,255,0.35)'; ctx.beginPath(); circ(ctx, dx, dy, dw * 0.55); ctx.fill();
                    ctx.strokeStyle = 'rgba(60,20,5,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
                }
                txt(ctx, 'اضغط بسرعة… قوم!', fx, dy - 26, font(clamp(H * 0.035, 15, 20), 900), '#fff', 'center', 4);
                ctx.strokeStyle = '#ffb0a0'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(bxx, byy, R + 7, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - f.t / RISE_T, 0, 1)); ctx.stroke();
            }
            if (HINT[2] && S.day < 3 && S.mode === 'p3' && !S.banner) {
                var hx = g.land ? g.btnX : W / 2, hy = g.land ? g.btnY - R * 2.3 : g.btnY - R * 2.3 + 4;
                txt(ctx, HINT[2], hx, g.land ? hy : Math.max(hy, g.feet3 + 14), font(clamp(H * 0.03, 13, 16), 900), '#fff', 'center', 3.5);
            }
        }

        /* ================= core */
        var k = createCore(host, data, api, {
            title: plain(obj(data.intro).title || '') || 'عضلة الإرادة', icon: '💪',
            howto: { kind: 'tap', text: plain(data.howto || '') || 'اضغط لما المؤشر يبقى في الأخضر عشان ترفع الحديد. كارت الإغراء؟ دوس «لأ» بسرعة أو ارميه بعيد!' },
            comboStep: 4, maxMult: 4, pad: [146.8, 220], lives: 3,
            rawMax: function (k) {
                var l = [];
                for (var i = 0; i < N1 + N2 + N3; i++) l.push(10);
                return seqMax(k, l) + WEEKS.length * WEEK_B + PRAYAT.length * PRAY_B + (k.qCount ? 2 : 0) * k.askBonus;
            },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) { S.prayPend = true; return PRAY_LABEL; },
            update: function (k, dt) {
                if (S.pray > 0) S.pray = Math.max(0, S.pray - dt);
                if (S.flex > 0) S.flex = Math.max(0, S.flex - dt * 1.4);
                S.willShow += (S.will - S.willShow) * Math.min(1, dt * 6);
                if (S.banner) { S.banner.tt += dt; if (S.banner.tt >= S.banner.dur) S.banner = null; }
                if (S.mode === 'over') return;
                S.modeT += S.ph === 1 ? 0 : dt;
                if (S.ph === 0) updateP1(k, dt);
                else if (S.ph === 1) updateP2(k, dt);
                else if (S.ph === 2) updateP3(k, dt);
            },
            finale: function (k, dt) {
                if (k.info.win && Math.random() < dt * 5) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.15, k.H * 0.4), 10, { colors: ['#3fbf7f', C.goldL, '#fff', '#e8533f'], grav: 120 });
            },
            down: function (k, p) {
                if (S.ph === 0) {
                    if (S.mode === 'rep') { tapRep(k); return; }
                    var c = S.card;
                    if (S.mode === 'card' && c && c.st === 'live') {
                        var b = cardBox(c);
                        if (inRect(p, b.no, 4)) decide(k, false);
                        else if (inRect(p, b.yes, 4)) decide(k, true);
                        else if (inRect(p, b.rect, 6)) c.drag = { x0: p.x - c.dx };
                    }
                } else if (S.ph === 1) {
                    if (S.mode !== 'p2') return;
                    var ti = tapAt(p);
                    if (ti >= 0) { closeTap(k, ti); return; }
                    if (onFloor(p)) { S.scrub = true; S.sp = { x: p.x, y: p.y }; mop(k, 0.05, p.x, p.y); }
                } else if (S.ph === 2) {
                    if (S.mode === 'p3') beatTap(k, p);
                    else if (S.mode === 'fall') riseTap(k);
                }
            },
            move: function (k, p) {
                var c = S.card;
                if (S.ph === 0 && c && c.drag && c.st === 'live') { c.dx = p.x - c.drag.x0; return; }
                if (S.ph === 1 && S.scrub && S.sp) {
                    var d = Math.sqrt((p.x - S.sp.x) * (p.x - S.sp.x) + (p.y - S.sp.y) * (p.y - S.sp.y));
                    if (onFloor(p) && d > 0) mop(k, d / (S.g.W * 1.5), p.x, p.y);
                    S.sp = { x: p.x, y: p.y };
                }
            },
            up: function (k) {
                var c = S.card;
                if (S.ph === 0 && c && c.drag) {
                    c.drag = null;
                    if (c.st === 'live' && Math.abs(c.dx) > 60) decide(k, false);
                }
                S.scrub = false;
            },
            key: function (k, key, down) {
                if (!down) return false;
                var c = S.card;
                if (key === ' ' || key === 'Enter') {
                    if (S.ph === 0 && S.mode === 'rep') { tapRep(k); return true; }
                    if (S.ph === 2 && S.mode === 'p3') { beatTap(k, null); return true; }
                    if (S.ph === 2 && S.mode === 'fall') { riseTap(k); return true; }
                }
                if (S.ph === 0 && S.mode === 'card' && c && c.st === 'live') {
                    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'n' || key === 'N') { decide(k, false); return true; }
                    if (key === 'y' || key === 'Y' || key === 'ArrowUp') { decide(k, true); return true; }
                }
                return false;
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, n = Math.max(0, S.ph);
                blit(ctx, bgFor(k, n), 0, 0);
                if (n === 0) {
                    drawGauge(k, ctx);
                    drawLifter(k, ctx);
                    drawBar(k, ctx);
                    if (S.pray > 0) chip(ctx, PRAY_LABEL + ' ' + ar(Math.ceil(S.pray)), W / 2, g.by - 26, 13, 'rgba(29,90,44,0.9)', '#fff', '#9dffb0');
                    if (S.banner) verseBanner(ctx, k, S.banner, W / 2, g.bny, W - 24, S.banner.dur);
                    drawCard(k, ctx);
                } else if (n === 1) {
                    drawP2(k, ctx, W, H);
                    if (S.banner) verseBanner(ctx, k, S.banner, W / 2, g.fl2 + (g.pcy - g.fl2) * 0.3, W - 24, S.banner.dur);
                } else {
                    drawP3(k, ctx, W, H);
                    if (S.banner) verseBanner(ctx, k, S.banner, W / 2, g.stepY + 24 + clamp(H * 0.075, 25, 34), W - 24, S.banner.dur);
                }
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * lightCity.js
 * Level 1 (سلوكيات - نور وملح), station 5, lecture 6 «انا نور العالم وملح الارض»: the «نور العالم» half.
 * Adds one canvas arcade to the global L1_ARCADE using the shared kit (L1_ARCADE._kit).
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, kinds, bushels, lights, verses, tips,
 * lines) comes from the game's data; only generic UI strings live here. Plain global script,
 * ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt;
    var block = K.block, inRect = K.inRect, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var drawCross = K.drawCross, flame = K.flame, emojiSprite = K.emojiSprite, createCore = K.createCore;

    /* ============================================================ local helpers */
    // Exact raw score of a run of combo hits taken in this order (mirrors k.hit's multiplier).
    function seqRaw(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0;
        for (var i = 0; i < list.length; i++) s += list[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function rep(n, v, out) { out = out || []; for (var i = 0; i < n; i++) out.push(v); return out; }
    function obj(d) { return d && typeof d === 'object' ? d : {}; }
    function rgbOf(h) {
        h = String(h).replace('#', '');
        return [parseInt(h.substr(0, 2), 16) || 0, parseInt(h.substr(2, 2), 16) || 0, parseInt(h.substr(4, 2), 16) || 0];
    }
    var mixCache = {};
    function mixCol(a, b, t) {
        t = clamp(t, 0, 1);
        if (t <= 0) return a;
        if (t >= 1) return b;
        var x = mixCache[a] || (mixCache[a] = rgbOf(a)), y = mixCache[b] || (mixCache[b] = rgbOf(b));
        return 'rgb(' + Math.round(lerp(x[0], y[0], t)) + ',' + Math.round(lerp(x[1], y[1], t)) + ',' + Math.round(lerp(x[2], y[2], t)) + ')';
    }
    function emoAt(ctx, k, e, x, y, size) {
        var c = emojiSprite(e, Math.max(8, size), k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    function chip(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    function ring(ctx, x, y, r, frac, col, lw) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = lw || 3.5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0.001, 1)); ctx.stroke();
    }
    // Parchment speech bubble whose tail points at (x, y).
    function speech(ctx, s, x, y, maxW, size, W, a) {
        s = plain(s);
        if (!s) return;
        ctx.save();
        ctx.globalAlpha = a == null ? 1 : clamp(a, 0, 1);
        ctx.font = font(size, 800);
        var lines = K.wrap(ctx, s, maxW), w = 0, i;
        if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        var lh = size * 1.4, bw = w + size * 1.6, bh = lines.length * lh + size * 0.9;
        var bx = clamp(x - bw / 2, 6, W - bw - 6), by = y - 12 - bh;
        if (by < 4) by = 4;
        var tx = clamp(x, bx + 14, bx + bw - 14);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, bx + 2, by + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = '#fbf1d8'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx - 7, by + bh - 1); ctx.lineTo(x, Math.max(y, by + bh + 4)); ctx.lineTo(tx + 7, by + bh - 1); ctx.closePath();
        ctx.fillStyle = '#fbf1d8'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbf1d8'; ctx.fillRect(tx - 6, by + bh - 3, 12, 3);
        var ty = by + size * 0.45 + lh / 2;
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], bx + bw / 2, ty + i * lh, font(size, 800), C.ink);
        ctx.restore();
    }
    // Verse banner: «text» + reference, scales in and fades out over its duration.
    function verseBanner(ctx, k, b, cx, cy, maxW) {
        var a = b.t < 0.35 ? eob(b.t / 0.35) : clamp((b.dur - b.t) / 0.5, 0, 1);
        if (a <= 0) return;
        var H = k.H, bw = Math.min(maxW, 500), bh = clamp(H * 0.2, 60, 92);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -bw / 2 + 2, -bh / 2 + 4, bw, bh, 12); ctx.fill();
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        drawCross(ctx, -bw / 2 + 16, 0, 9, C.red, k.dpr);
        block(ctx, '«' + b.s + '»', 0, b.ref ? -bh * 0.1 : 0, bw - 64, bh * 0.66, clamp(H * 0.05, 13, 17), 900, '#3c1a08', 3);
        if (b.ref) txt(ctx, b.ref, 0, bh * 0.36, font(12, 800), C.red);
        ctx.restore();
    }
    // Soft warm light (cached radial sprite, added with 'lighter').
    var glowC = null;
    function glowSpr() {
        if (glowC) return glowC;
        glowC = layer(128, 128, 1, function (x) {
            var gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
            gr.addColorStop(0, 'rgba(255,214,120,0.9)'); gr.addColorStop(0.35, 'rgba(255,186,90,0.42)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
            x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
        });
        return glowC;
    }
    function glow(ctx, x, y, r, a) {
        if (a <= 0.01 || r <= 1) return;
        ctx.save();
        ctx.globalAlpha = clamp(a, 0, 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(glowSpr(), x - r, y - r, r * 2, r * 2);
        ctx.restore();
    }
    // Four-point sparkle.
    function sparkle4(ctx, x, y, r, rot) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
            var a = i / 8 * TAU, rad = i % 2 ? r * 0.22 : r;
            if (i) ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.moveTo(rad, 0);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }
    // Small person; joy 0..1 raises the arms. Returns the front hand.
    function folk(ctx, x, y, h, robe, skin, hair, joy, t) {
        var s = h / 30, up = clamp(joy, 0, 1), sw = Math.sin(t * 6) * up * 1.5, hy = lerp(9, 27, up);
        ctx.lineCap = 'round';
        ctx.strokeStyle = robe; ctx.lineWidth = 2.8 * s;
        ctx.beginPath();
        ctx.moveTo(x - 3.5 * s, y - 17 * s); ctx.lineTo(x - 8 * s, y - hy * s + sw * s);
        ctx.moveTo(x + 3.5 * s, y - 17 * s); ctx.lineTo(x + 8 * s, y - hy * s - sw * s);
        ctx.stroke();
        ctx.fillStyle = robe;
        ctx.beginPath(); ctx.moveTo(x - 4.2 * s, y - 20 * s); ctx.lineTo(x - 7 * s, y); ctx.lineTo(x + 7 * s, y); ctx.lineTo(x + 4.2 * s, y - 20 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = skin; ctx.beginPath(); circ(ctx, x, y - 24 * s, 4.4 * s); ctx.fill();
        ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(x, y - 25 * s, 4.7 * s, Math.PI, TAU); ctx.fill();
        return { x: x + 8 * s, y: y - hy * s - sw * s };
    }
    // Clay oil lamp (Coptic style), nozzle to the right; lit 0..1+ scales the flame.
    function oilLamp(ctx, x, y, s, lit, t) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ell(ctx, x, y + s * 0.22, s * 0.55, s * 0.08); ctx.fill();
        ctx.strokeStyle = '#7a3e1c'; ctx.lineWidth = Math.max(1.5, s * 0.08);
        ctx.beginPath(); ctx.arc(x - s * 0.5, y - s * 0.04, s * 0.13, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        var g = ctx.createLinearGradient(0, y - s * 0.25, 0, y + s * 0.22);
        g.addColorStop(0, '#d98a52'); g.addColorStop(1, '#8a4522');
        ctx.fillStyle = g;
        ctx.beginPath(); ell(ctx, x, y, s * 0.5, s * 0.22); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + s * 0.3, y - s * 0.12); ctx.quadraticCurveTo(x + s * 0.62, y - s * 0.16, x + s * 0.66, y - s * 0.06);
        ctx.quadraticCurveTo(x + s * 0.62, y + s * 0.06, x + s * 0.3, y + s * 0.1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5a2a10'; ctx.beginPath(); ell(ctx, x - s * 0.04, y - s * 0.12, s * 0.1, s * 0.045); ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, s * 0.36, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        if (lit > 0.04) flame(ctx, x + s * 0.6, y - s * 0.14, s * 0.2 * clamp(lit, 0, 1.6), t);
    }
    // The measure (مكيال): wooden tub, mouth down, centred on (0, 0).
    function bushel(ctx, w, h) {
        var top = w * 0.76;
        var g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        g.addColorStop(0, '#5a3818'); g.addColorStop(0.42, '#b07a42'); g.addColorStop(1, '#4a2d12');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(-top / 2, -h / 2); ctx.lineTo(top / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(40,20,5,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (var i = 1; i < 6; i++) { var f = i / 6; ctx.moveTo(lerp(-top / 2, top / 2, f), -h / 2); ctx.lineTo(lerp(-w / 2, w / 2, f), h / 2); }
        ctx.stroke();
        ctx.strokeStyle = '#3a2410'; ctx.lineWidth = Math.max(2, h * 0.07);
        ctx.beginPath();
        ctx.moveTo(-lerp(top, w, 0.22) / 2, -h * 0.28); ctx.lineTo(lerp(top, w, 0.22) / 2, -h * 0.28);
        ctx.moveTo(-lerp(top, w, 0.8) / 2, h * 0.3); ctx.lineTo(lerp(top, w, 0.8) / 2, h * 0.3);
        ctx.stroke();
        ctx.fillStyle = '#7a5228'; ctx.beginPath(); ell(ctx, 0, -h / 2, top / 2, h * 0.07); ctx.fill();
        ctx.fillStyle = '#2a170a'; ctx.beginPath(); ell(ctx, 0, h / 2, w / 2, h * 0.06); ctx.fill();
    }
    // Brass lampstand (منارة) from the floor up to its dish at topY.
    function lampStand(ctx, x, topY, floorY, s) {
        var g = ctx.createLinearGradient(x - s * 0.1, 0, x + s * 0.1, 0);
        g.addColorStop(0, '#8a6320'); g.addColorStop(0.5, '#f0cf7a'); g.addColorStop(1, '#7a5418');
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ell(ctx, x, floorY + 2, s * 0.6, s * 0.12); ctx.fill();
        ctx.fillStyle = g;
        ctx.fillRect(x - s * 0.07, topY, s * 0.14, floorY - topY);
        ctx.beginPath(); ctx.moveTo(x - s * 0.5, floorY); ctx.quadraticCurveTo(x - s * 0.1, floorY - s * 0.3, x - s * 0.08, floorY - s * 0.5);
        ctx.lineTo(x + s * 0.08, floorY - s * 0.5); ctx.quadraticCurveTo(x + s * 0.1, floorY - s * 0.3, x + s * 0.5, floorY); ctx.closePath(); ctx.fill();
        for (var k = 1; k < 3; k++) { ctx.fillRect(x - s * 0.13, lerp(topY, floorY, k / 3) - 2, s * 0.26, 4); }
        ctx.beginPath(); ell(ctx, x, topY + s * 0.24, s * 0.55, s * 0.1); ctx.fill();
        ctx.strokeStyle = 'rgba(70,45,10,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    }

    /* ======================================================================
     * lightCity -- نوّر المدينة (أنتم نور العالم، مت ٥: ١٤-١٦)
     * Phase 1 «مدينة على جبل»: a dark city on a hill, a 6x4 grid of houses with one
     *   person each (shown 4x6 in portrait; the grid is transposed, so neighbours
     *   never change). You stand lit in the middle with your lamp. A dark person
     *   next to a lit one shows what he needs (a face); pick the matching small act
     *   of kindness from the bottom chips, then tap him to light him. Influence: a
     *   dark person with light on (almost) every side lights up by himself. Reach the
     *   target % before the night (moon ring) ends; a wrong act costs night time.
     * Phase 2 «مش تحت المكيال»: inside the house, lamps on lampstands. Bushels with
     *   a shaming whisper drop over the lamps; tap a bushel (even mid-air) to lift it
     *   off so the lamp lights everyone in the house. Left too long, the lamp goes out
     *   (a heart). Checkpoint reward: extra oil, the lamps hold out longer.
     * Phase 3 «نور حقيقي مش لمعة» (twist): lights float up over the city, each with a
     *   deed. Tap only the true ones (quiet, hidden acts); flashy glitter (showing off)
     *   costs a heart. Halfway, the glitter disguises itself as a lamp, so you must read.
     *   Checkpoint reward: a clear eye that unmasks the disguised glitter. Caught lights
     *   fly into the dark windows; finale: the whole city glows with مت ٥: ١٦.
     * Data: kinds[{need, face, act, icon}] (2-4), bushels[{t, ans}], trueLights[],
     * glitter[], target (percent), city{text, ref}, lampVerse{text, ref},
     * secret{text, ref}, twist, tips[3], say{wrong, far, dark, allLit, dawn, house,
     * snuff, glitter, missed, lose}, finale{title, text, ref}, rewards[2], questions,
     * intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.lightCity = function (host, data, api) {
        data = data || {};
        var kinds = (data.kinds || []).filter(function (q) { return q && q.act && q.face; }).slice(0, 4);
        if (kinds.length < 2) kinds = [{ need: '', face: '😞', act: '💬', icon: '💬' }, { need: '', face: '😔', act: '🤝', icon: '🤝' }];
        var bush = (data.bushels || []).filter(function (b) { return b && b.t; });
        if (!bush.length) bush = [{ t: '…', ans: '' }];
        var trueL = strList(data.trueLights), fakeL = strList(data.glitter);
        if (!trueL.length) trueL = ['🕯️'];
        if (!fakeL.length) fakeL = ['✨'];
        var rewards = strList(data.rewards), tips = strList(data.tips), SAY = obj(data.say);
        var fin = obj(data.finale), city = obj(data.city), lampV = obj(data.lampVerse), secret = obj(data.secret);
        var twist = plain(data.twist || '');
        var TARGET = clamp((+data.target || 70) / 100, 0.3, 1);
        var NA = 6, NB = 4, NC = NA * NB, START = 3 * NB + 2;
        var N1 = NC - 1, N2 = 12, N3 = 12, G3 = 8, HIT = 10, NIGHT = 40, DIM = 3.8, DIM_OIL = 5.8;
        var TOTAL = N1 + N2 + N3;
        var ROBES = ['#c0392b', '#2e86c1', '#27ae60', '#e6a817', '#8e44ad', '#d35400', '#16a085', '#b0306a'];
        var KC = [['#f4c65a', '#a8741f'], ['#58c9b9', '#1e6e68'], ['#f08a7a', '#9c2f22'], ['#b99cf0', '#5d3fa6']];
        var S = {
            ph: -1, active: false, g: null, id: 0, cap: null, banner: null, tip: null, fin: 0, finT: 0, dimT: 0,
            // phase 1: the city
            cells: [], armed: 0, press: [0, 0, 0, 0], hint: null, night: NIGHT, waves: [], said: null, sayT: 1.5, reached: false,
            // phase 2: the house
            bq: [], bushes: [], bplan: 0, resolved: 0, flipped: 0, out: [0, 0, 0, 0, 0], flare: [0, 0, 0, 0, 0], oil: false, spawnT: 0,
            // phase 3: the lights
            iplan: [], items: [], spawned: 0, caught: 0, tq: [], fq: [], ti: 0, fi: 0, eye: 0, eyeReady: false, twisted: false, secretShown: false
        };
        function say(key, def) { return plain(SAY[key] || def || ''); }
        var plan = [], i0;
        for (i0 = 0; i0 < NC; i0++) plan.push(i0 % kinds.length);
        plan = shuffle(plan);
        for (i0 = 0; i0 < NC; i0++) {
            S.cells.push({ i: i0, a: Math.floor(i0 / NB), b: i0 % NB, kind: plan[i0], lit: i0 === START ? 1 : 0, lt: 1,
                auto: -1, wob: 0, robe: ROBES[i0 % ROBES.length], ph: rand(0, TAU), you: i0 === START });
        }

        /* ---- grid logic */
        function nbrs(c) {
            var out = [];
            if (c.a > 0) out.push(S.cells[c.i - NB]);
            if (c.a < NA - 1) out.push(S.cells[c.i + NB]);
            if (c.b > 0) out.push(S.cells[c.i - 1]);
            if (c.b < NB - 1) out.push(S.cells[c.i + 1]);
            return out;
        }
        function litN(c) { var l = nbrs(c), n = 0; for (var j = 0; j < l.length; j++) if (l[j].lit) n++; return n; }
        function frontier(c) { return !c.lit && litN(c) > 0; }
        function litCount() { var n = 0; for (var j = 0; j < NC; j++) if (S.cells[j].lit) n++; return n; }
        function darkCells() { return S.cells.filter(function (c) { return !c.lit; }); }

        /* ---- geometry */
        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.05, n = kinds.length;
            var cols = land ? NA : NB, rows = land ? NB : NA, top = W < 520 ? 84 : 50;
            var crow = land || n <= 2 ? 1 : 2, per = Math.ceil(n / crow);
            var chH = land ? clamp(H * 0.12, 40, 54) : clamp(H * 0.072, 40, 50), gap = 6;
            var chTop = H - 6 - crow * chH - (crow - 1) * gap;
            var side = land ? Math.max(12, W * 0.07) : 6, gTop = top + 4, gBot = chTop - 6;
            var L = land ? 5 : 4, hs = land ? W * 0.1 : 10, sp = (W - hs * 2) / L, lamps = [], lanes = [], i;
            for (i = 0; i < L; i++) lamps.push(W - hs - (i + 0.5) * sp);
            var nl = land ? 4 : 3, lw = (W - 12) / nl;
            for (i = 0; i < nl; i++) lanes.push(W - 6 - (i + 0.5) * lw);
            return {
                W: W, H: H, land: land, cols: cols, rows: rows, top: top, crow: crow, per: per, chH: chH, gap: gap, chTop: chTop,
                side: side, gTop: gTop, gBot: gBot, cw: (W - side * 2) / cols, ch: (gBot - gTop) / rows,
                L: L, sp: sp, lamps: lamps, floorY: Math.round(H * (land ? 0.8 : 0.78)), standTop: Math.round(H * (land ? 0.5 : 0.52)),
                ls: clamp(Math.min(sp * 0.42, H * 0.075), 18, 40), capY: top + 24,
                nl: nl, lw: lw, lanes: lanes, iTop: top + 34, iBot: H + 30
            };
        }
        function cellPos(c) {
            var g = S.g, col = g.land ? c.a : c.b, row = g.land ? c.b : c.a;
            return { x: g.W - g.side - (col + 0.5) * g.cw, y: g.gTop + (row + 1) * g.ch - g.ch * 0.08 };
        }
        function cellAt(p) {
            var g = S.g;
            if (p.y < g.gTop || p.y > g.gBot) return null;
            var col = Math.floor((g.W - g.side - p.x) / g.cw), row = Math.floor((p.y - g.gTop) / g.ch);
            if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) return null;
            return S.cells[(g.land ? col : row) * NB + (g.land ? row : col)];
        }
        function chipRect(i) {
            var g = S.g, row = Math.floor(i / g.per), col = i % g.per;
            var bw = (g.W - 12 - (g.per - 1) * g.gap) / g.per;
            return { x: g.W - 6 - (col + 1) * bw - col * g.gap, y: g.chTop + row * (g.chH + g.gap), w: bw, h: g.chH };
        }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H;
            S.g = g;
            S.bgCity = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, H, ['#060a22', '#121842', '#272150', '#18122c']); x.fillRect(0, 0, W, H);
                var r = seeded(11), s;
                for (s = 0; s < 110; s++) {
                    x.fillStyle = 'rgba(255,255,235,' + (0.2 + r() * 0.6) + ')';
                    x.beginPath(); circ(x, r() * W, r() * H * 0.75, 0.4 + r() * 1.2); x.fill();
                }
                var peak = g.gTop - 12, shoulder = g.gTop + (g.gBot - g.gTop) * 0.5;
                x.fillStyle = vgrad(x, peak, H, ['#202246', '#14152e']);
                x.beginPath(); x.moveTo(-10, H); x.lineTo(-10, shoulder);
                x.quadraticCurveTo(W * 0.16, peak + 6, W * 0.5, peak);
                x.quadraticCurveTo(W * 0.84, peak + 6, W + 10, shoulder);
                x.lineTo(W + 10, H); x.closePath(); x.fill();
                x.fillStyle = 'rgba(0,0,0,0.25)';
                for (s = 1; s <= g.rows; s++) x.fillRect(g.side * 0.4, g.gTop + s * g.ch - g.ch * 0.08, W - g.side * 0.8, Math.max(2, g.ch * 0.07));
                x.fillStyle = vgrad(x, g.chTop - 8, H, ['#120f22', '#08060f']); x.fillRect(0, g.chTop - 8, W, H - g.chTop + 8);
            });
            S.bgHouse = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, g.floorY, ['#24160c', '#3a2414', '#4a2e1a']); x.fillRect(0, 0, W, g.floorY);
                x.strokeStyle = 'rgba(0,0,0,0.2)'; x.lineWidth = 1;
                var row = 0, y, bx;
                for (y = 18; y < g.floorY; y += 26, row++) {
                    x.beginPath(); x.moveTo(0, y); x.lineTo(W, y);
                    for (bx = (row % 2) * 32; bx < W; bx += 64) { x.moveTo(bx, y); x.lineTo(bx, Math.min(g.floorY, y + 26)); }
                    x.stroke();
                }
                // arched window: the city on the hill outside
                var wh = clamp((g.standTop - g.capY) * 0.55, 40, 130), ww = wh * 0.78, wx = W / 2 - ww / 2, wy = g.capY + 34;
                x.save();
                x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + ww / 2); x.arc(W / 2, wy + ww / 2, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.closePath();
                x.fillStyle = vgrad(x, wy, wy + wh, ['#0a0f2e', '#232a5c']); x.fill();
                x.clip();
                var r = seeded(3);
                for (var s2 = 0; s2 < 14; s2++) { x.fillStyle = 'rgba(255,255,230,0.8)'; x.beginPath(); circ(x, wx + r() * ww, wy + r() * wh * 0.5, 0.8); x.fill(); }
                x.fillStyle = '#151634';
                x.beginPath(); x.moveTo(wx, wy + wh); x.quadraticCurveTo(W / 2, wy + wh * 0.5, wx + ww, wy + wh); x.closePath(); x.fill();
                x.fillStyle = '#ffd65e';
                for (var d = 0; d < 9; d++) x.fillRect(W / 2 + (r() - 0.5) * ww * 0.6, wy + wh * (0.72 + r() * 0.22), 2, 2);
                x.restore();
                x.strokeStyle = '#2a170a'; x.lineWidth = 4;
                x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + ww / 2); x.arc(W / 2, wy + ww / 2, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.closePath(); x.stroke();
                x.fillStyle = vgrad(x, g.floorY, H, ['#5a3a20', '#2e1c0e']); x.fillRect(0, g.floorY, W, H - g.floorY);
                x.strokeStyle = 'rgba(0,0,0,0.25)';
                for (var pl = g.floorY + 14; pl < H; pl += 16) { x.beginPath(); x.moveTo(0, pl); x.lineTo(W, pl); x.stroke(); }
                x.fillStyle = 'rgba(142,31,31,0.55)'; x.beginPath(); ell(x, W / 2, g.floorY + (H - g.floorY) * 0.55, W * 0.36, (H - g.floorY) * 0.3); x.fill();
                x.strokeStyle = 'rgba(226,179,77,0.5)'; x.lineWidth = 2; x.stroke();
            });
        }

        /* ---- phases */
        function startPhase(k, n) {
            var i;
            S.ph = n; S.active = false; S.spawnT = 0.6; S.cap = null; S.banner = null; S.said = null; S.tip = null;
            if (n === 1) {
                S.bq = shuffle(bush); S.bplan = 0; S.resolved = 0; S.flipped = 0; S.bushes = [];
                for (i = 0; i < 5; i++) { S.out[i] = 0; S.flare[i] = 0; }
            } else if (n === 2) {
                S.iplan = mkItems(); S.items = []; S.spawned = 0; S.resolved = 0; S.caught = 0;
                S.tq = shuffle(trueL); S.fq = shuffle(fakeL); S.ti = 0; S.fi = 0;
            }
            k.phaseCard(n + 1);
            k.after(1, function () { k.fact(4.5); });
            k.after(k.hasFacts() ? 4.6 : 2.4, function () {
                S.active = true;
                if (tips[n]) S.tip = { s: tips[n], t: 0, dur: 4.5 };
            });
        }
        function toNext(k, n, wait) {
            k.after(wait, function () { k.checkpoint(function () { startPhase(k, n); }); });
        }
        function lose(k) { k.finish({ lose: true, title: say('lose', 'ولا يهمك… جرّب تاني'), finaleT: 1.4 }); }

        /* ---- phase 1: light the city */
        function lightCell(k, c, auto) {
            if (c.lit) return;
            var g = S.g, p = cellPos(c);
            c.lit = 1; c.lt = 0; c.auto = -1;
            S.waves.push({ x: p.x, y: p.y - g.ch * 0.35, t: 0 });
            k.hit(HIT, p.x, p.y - g.ch * 0.8, auto ? { text: '✨ ', color: '#fff3b0', silent: true } : null);
            k.fx(p.x, p.y - g.ch * 0.35, auto ? 10 : 16, ['#ffe7a3', '#fff', '#ffb347']);
            if (auto) k.sfx('coin');
            var n = litCount();
            if (!S.reached && n / NC >= TARGET) {
                S.reached = true;
                k.pop(g.W / 2, g.gTop + 30, '⛰️ ' + ar(Math.round(TARGET * 100)) + '٪ ✔', '#fff3b0', 20);
                k.fact(4.5);
            }
            if (n >= NC) endCity(k, true);
        }
        function endCity(k, all) {
            if (!S.active || S.ph !== 0) return;
            S.active = false; S.said = null;
            var g = S.g;
            if (all) {
                k.pop(g.W / 2, g.H * 0.42, say('allLit', 'ممتاز!'), '#fff3b0', 24);
                k.sfx('power');
                k.emit(g.W / 2, g.H * 0.45, 30, { colors: ['#ffe7a3', '#fff', '#ffb347'] });
            } else if (litCount() / NC < TARGET) {
                if (k.loseLife(g.W / 2, g.H * 0.42, say('dark', 'حاول تاني')) <= 0) { lose(k); return; }
            } else k.pop(g.W / 2, g.H * 0.42, say('dawn', 'ممتاز!'), '#fff3b0', 20);
            if (city.text) S.banner = { s: plain(city.text), ref: plain(city.ref || ''), t: 0, dur: 3.2 };
            toNext(k, 1, city.text ? 3.2 : 1.4);
        }
        function tapCity(k, p) {
            var i, g = S.g;
            for (i = 0; i < kinds.length; i++) if (inRect(p, chipRect(i), 3)) { S.armed = i; S.press[i] = 1; k.sfx('tap'); return; }
            var c = cellAt(p);
            if (!c) return;
            var q = cellPos(c);
            if (c.lit) { k.emit(q.x, q.y - g.ch * 0.45, 5, { colors: ['#ffe7a3', '#fff'] }); return; }
            if (!frontier(c)) {
                c.wob = 0.4;
                k.pop(q.x, q.y - g.ch * 0.7, say('far', '…'), '#cfd8ff', 13);
                k.sfx('tick');
                return;
            }
            if (c.kind === S.armed) { lightCell(k, c, false); return; }
            c.wob = 0.6;
            S.hint = { i: c.kind, t: 0, dur: 1.8 };
            S.night = Math.max(0, S.night - 2);
            S.said = { c: c, t: 0, dur: 2.4 };
            k.breakCombo(); k.shake(4, 0.2); k.sfx('bad'); k.vibrate(40);
            k.pop(q.x, q.y - g.ch * 0.75, say('wrong', 'حاول تاني') + '  🌙-' + ar(2), '#ffb0a0', 14);
        }
        function updCity(k, dt) {
            if (!S.active) return;
            S.night -= dt;
            var i, c;
            for (i = 0; i < NC; i++) {
                c = S.cells[i];
                if (c.lit) continue;
                if (c.auto >= 0) {
                    c.auto -= dt;
                    if (c.auto <= 0) { lightCell(k, c, true); if (!S.active) return; }
                } else {
                    var nb = nbrs(c), n = 0;
                    for (var j = 0; j < nb.length; j++) if (nb[j].lit) n++;
                    if (n >= Math.min(3, nb.length)) c.auto = 0.5;
                }
            }
            if (S.said) { S.said.t += dt; if (S.said.t > S.said.dur || S.said.c.lit) S.said = null; }
            S.sayT -= dt;
            if (S.sayT <= 0 && !S.said) {
                S.sayT = rand(2.4, 3.8);
                var fr = S.cells.filter(frontier);
                if (fr.length) { c = fr[Math.floor(Math.random() * fr.length)]; if (kinds[c.kind].need) S.said = { c: c, t: 0, dur: 2.2 }; }
            }
            if (S.night <= 0) endCity(k, false);
        }

        /* ---- phase 2: off the lamps */
        function lampFree(i) {
            for (var j = 0; j < S.bushes.length; j++) {
                var b = S.bushes[j];
                if ((b.st === 'fall' || b.st === 'on') && b.lamp === i) return false;
            }
            return S.out[i] <= 0;
        }
        function covering() { var n = 0; for (var j = 0; j < S.bushes.length; j++) if (S.bushes[j].st === 'fall' || S.bushes[j].st === 'on') n++; return n; }
        function bushOn(i) {
            for (var j = 0; j < S.bushes.length; j++) if (S.bushes[j].st === 'on' && S.bushes[j].lamp % S.g.L === i) return S.bushes[j];
            return null;
        }
        function spawnBush(k) {
            var g = S.g, free = [], i;
            for (i = 0; i < g.L; i++) if (lampFree(i)) free.push(i);
            if (!free.length) return false;
            var src = S.bq[S.bplan % S.bq.length];
            S.bushes.push({ id: S.id++, lamp: free[Math.floor(Math.random() * free.length)], st: 'fall', t: 0, dim: 0, s: plain(src.t), ans: plain(src.ans || ''), dir: 1, x0: 0, y0: 0 });
            S.bplan++;
            k.sfx('whoosh');
            return true;
        }
        function bushPos(b) {
            var g = S.g, x = g.lamps[b.lamp % g.L], landY = g.standTop + g.ls * 0.25;
            if (b.st === 'fall') { var f = clamp(b.t / 0.8, 0, 1); return { x: x, y: lerp(g.capY + 20, landY, f * f) }; }
            if (b.st === 'off') return { x: b.x0 + b.dir * b.t * g.sp * 0.8, y: b.y0 - b.t * g.H * 0.9 };
            return { x: x, y: landY };
        }
        function lampFlame(i) {
            if (S.out[i] > 0) return S.out[i] < 0.35 ? (0.35 - S.out[i]) / 0.35 : 0;
            var b = bushOn(i);
            if (b) return 1 - b.dim;
            return 1 + S.flare[i] * 0.4 + (S.oil ? 0.15 : 0);
        }
        function visLight(i) {
            if (S.out[i] > 0) return S.out[i] < 0.35 ? (0.35 - S.out[i]) / 0.35 : 0;
            var b = bushOn(i);
            if (b) return 0.12 * (1 - b.dim);
            for (var j = 0; j < S.bushes.length; j++) if (S.bushes[j].st === 'fall' && S.bushes[j].lamp % S.g.L === i) return 1;
            return 1;
        }
        function flip(k, b) {
            var g = S.g, q = bushPos(b), mid = b.st === 'fall';
            b.st = 'off'; b.t = 0; b.dir = Math.random() < 0.5 ? -1 : 1; b.x0 = q.x; b.y0 = q.y;
            S.resolved++; S.flipped++;
            S.flare[b.lamp % g.L] = 1;
            k.hit(HIT, q.x, q.y - g.ls * 2.3, mid ? { text: '⚡ ' } : null);
            k.fx(q.x, q.y - g.ls, 18, ['#ffe7a3', '#fff', '#ffb347']);
            k.sfx('jump');
            if (b.ans) S.cap = { s: b.ans, t: 0, dur: 2.4, good: true };
        }
        function snuff(k, b) {
            var g = S.g, q = bushPos(b);
            b.st = 'dead'; b.t = 0;
            S.resolved++;
            S.out[b.lamp % g.L] = 1.5;
            k.emit(q.x, q.y - g.ls, 14, { colors: ['#555', '#888', '#333'], grav: -60, vmin: 20, vmax: 90 });
            if (k.loseLife(q.x, q.y - g.ls * 2.4, say('snuff', 'حاول تاني')) <= 0) { lose(k); return true; }
            return false;
        }
        function tapHouse(k, p) {
            var g = S.g, best = null, bd = 1e9, R = Math.max(46, g.ls * 1.7);
            for (var j = 0; j < S.bushes.length; j++) {
                var b = S.bushes[j];
                if (b.st !== 'fall' && b.st !== 'on') continue;
                var q = bushPos(b), dx = p.x - q.x, dy = p.y - (q.y - g.ls * 0.85), d = Math.sqrt(dx * dx + dy * dy);
                if (d < R && d < bd) { bd = d; best = b; }
            }
            if (best) flip(k, best);
        }
        function updHouse(k, dt) {
            var g = S.g, i, b;
            for (i = 0; i < 5; i++) { S.out[i] = Math.max(0, S.out[i] - dt); S.flare[i] = Math.max(0, S.flare[i] - dt * 1.5); }
            for (i = S.bushes.length - 1; i >= 0; i--) {
                b = S.bushes[i];
                b.t += dt;
                if (b.st === 'fall' && b.t >= 0.8) {
                    b.st = 'on'; b.t = 0;
                    k.sfx('thud'); k.shake(2, 0.12);
                    var q = bushPos(b);
                    k.emit(q.x, q.y, 6, { colors: ['#cdb48c', '#8c7a63'], grav: 300, vmin: 30, vmax: 90 });
                } else if (b.st === 'on') {
                    b.dim += dt / (S.oil ? DIM_OIL : DIM);
                    if (b.dim >= 1 && snuff(k, b)) return;
                } else if ((b.st === 'off' || b.st === 'dead') && b.t > 1) S.bushes.splice(i, 1);
            }
            // the caption shows the whisper of the newest covering bushel
            if (!S.cap || (S.cap.b && S.cap.b.st !== 'on')) {
                S.cap = null;
                var nb = null;
                for (i = 0; i < S.bushes.length; i++) if (S.bushes[i].st === 'on' && (!nb || S.bushes[i].id > nb.id)) nb = S.bushes[i];
                if (nb) S.cap = { s: nb.s, t: 0, dur: 0, b: nb };
            }
            if (!S.active) return;
            if (S.bplan < N2) {
                S.spawnT -= dt;
                var maxCov = Math.min(g.L - 1, 1 + Math.floor(S.bplan / 4));
                if (S.spawnT <= 0 && covering() < maxCov && spawnBush(k)) S.spawnT = lerp(2.3, 1.15, S.bplan / N2) + rand(-0.2, 0.25);
            } else if (S.resolved >= N2 && !covering()) {
                S.active = false;
                k.pop(g.W / 2, g.H * 0.42, say('house', 'ممتاز!'), '#fff3b0', 22);
                k.sfx('power');
                k.emit(g.W / 2, g.standTop, 30, { colors: ['#ffe7a3', '#fff', '#ffb347'] });
                if (lampV.text) S.banner = { s: plain(lampV.text), ref: plain(lampV.ref || ''), t: 0, dur: 3.2 };
                toNext(k, 2, lampV.text ? 3.2 : 1.4);
            }
        }

        /* ---- phase 3: true light, not glitter */
        function mkItems() {
            var out = [], half, i;
            for (half = 0; half < 2; half++) {
                var part = [];
                rep(N3 / 2, false, part);
                rep(G3 / 2, true, part);
                part = shuffle(part);
                if (half === 0 && part[0]) { for (i = 1; i < part.length; i++) if (!part[i]) { part[i] = true; part[0] = false; break; } }
                for (i = 0; i < part.length; i++) out.push({ fake: part[i], disg: half === 1 && part[i] });
            }
            return out;
        }
        function onItems() { var n = 0; for (var j = 0; j < S.items.length; j++) if (S.items[j].st === 'on') n++; return n; }
        function spawnItem(k) {
            var g = S.g, ok = [], l, j;
            for (l = 0; l < g.nl; l++) {
                var free = true;
                for (j = 0; j < S.items.length; j++) if (S.items[j].st === 'on' && S.items[j].lane % g.nl === l && S.items[j].p < 0.42) free = false;
                if (free) ok.push(l);
            }
            if (!ok.length) return false;
            var it = S.iplan.shift(), half = (N3 + G3) / 2;
            if (S.spawned === half && !S.twisted) {
                S.twisted = true;
                if (twist) S.cap = { s: twist, t: 0, dur: 3.4 };
                if (S.eyeReady) S.eye = 13;
                k.fact(4.5);
                k.sfx('horn');
            }
            var s = it.fake ? S.fq[S.fi++ % S.fq.length] : S.tq[S.ti++ % S.tq.length];
            var T = (it.fake && !it.disg ? 5.0 : 6.2) * lerp(1, 0.86, S.spawned / (N3 + G3));
            S.items.push({ id: S.id++, lane: ok[Math.floor(Math.random() * ok.length)], p: 0, T: T, fake: it.fake, disg: it.disg, st: 'on', t: 0, s: plain(s), ph: rand(0, TAU) });
            S.spawned++;
            k.sfx(it.fake && !it.disg ? 'fire' : 'tick');
            return true;
        }
        function itemR() { return clamp(S.g.lw * 0.2, 16, 26); }
        function itemPos(it) {
            var g = S.g;
            if (it.st === 'got' || it.st === 'done') {
                var tp = cellPos(it.cell), f = eo(clamp(it.t / 0.6, 0, 1));
                return { x: lerp(it.x0, tp.x, f), y: lerp(it.y0, tp.y - g.ch * 0.4, f) - Math.sin(f * Math.PI) * g.ch * 0.6 };
            }
            if (it.st !== 'on') return { x: it.x0, y: it.y0 };
            var wob = it.fake && !it.disg ? 3.2 : 1.4, amp = it.fake && !it.disg ? 0.14 : 0.07;
            return { x: g.lanes[it.lane % g.nl] + Math.sin(it.t * wob + it.ph) * g.lw * amp, y: lerp(g.iBot, g.iTop, it.p) };
        }
        function labelRect(q) {
            var g = S.g, w = g.lw - 10, h = 46;
            return { x: q.x - w / 2, y: q.y + itemR() + 4, w: w, h: h };
        }
        function tapLights(k, p) {
            var best = null, bd = 1e9, R = itemR();
            for (var j = 0; j < S.items.length; j++) {
                var it = S.items[j];
                if (it.st !== 'on') continue;
                var q = itemPos(it), dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
                if (d > R * 1.9 && !inRect(p, labelRect(q), 2)) continue;
                if (d < bd) { bd = d; best = it; }
            }
            if (!best) return;
            var qq = itemPos(best);
            best.x0 = qq.x; best.y0 = qq.y; best.t = 0;
            S.resolved++;
            if (best.fake) {
                best.st = 'pop';
                S.dimT = 0.6;
                k.emit(qq.x, qq.y, 18, { colors: ['#888', '#bbb', '#666', '#d9a0ff'], grav: 220 });
                if (!S.secretShown && secret.text) { S.secretShown = true; S.cap = { s: plain(secret.text), ref: plain(secret.ref || ''), t: 0, dur: 3.6 }; }
                if (k.loseLife(qq.x, qq.y - 34, say('glitter', 'حاول تاني')) <= 0) lose(k);
                return;
            }
            var dark = darkCells();
            best.cell = dark.length ? dark[Math.floor(Math.random() * dark.length)] : S.cells[Math.floor(Math.random() * NC)];
            best.st = 'got';
            S.caught++;
            k.hit(HIT, qq.x, qq.y - 30);
            k.fx(qq.x, qq.y, 14, ['#ffe7a3', '#fff', '#ffb347']);
            k.glyphBurst(qq.x, qq.y, 2);
        }
        function stepItems(k, dt) {
            var g = S.g;
            for (var j = S.items.length - 1; j >= 0; j--) {
                var it = S.items[j];
                it.t += dt;
                if (it.st === 'on') {
                    if (!S.active && k.state === 'play') continue;
                    it.p += dt / it.T;
                    if (it.p >= 1) {
                        var q = itemPos(it);
                        it.st = 'gone'; it.x0 = q.x; it.y0 = q.y; it.t = 0;
                        S.resolved++;
                        if (!it.fake) { k.breakCombo(); k.pop(q.x, g.iTop + 10, say('missed', '…'), '#ffd0c0', 13); }
                    }
                } else if (it.st === 'got' && it.t >= 0.6) {
                    it.st = 'done';
                    var c = it.cell, cp = cellPos(c);
                    if (!c.lit) { c.lit = 1; c.lt = 0; }
                    else c.lt = Math.min(c.lt, 0.2);
                    c.auto = -1;
                    S.waves.push({ x: cp.x, y: cp.y - g.ch * 0.35, t: 0 });
                    k.emit(cp.x, cp.y - g.ch * 0.4, 10, { colors: ['#ffe7a3', '#fff', '#ffb347'] });
                    k.sfx('coin');
                } else if (it.st !== 'on' && it.st !== 'got' && it.t > 0.7) S.items.splice(j, 1);
            }
        }
        function updLights(k, dt) {
            stepItems(k, dt);
            if (!S.active) return;
            if (S.eye > 0) S.eye = Math.max(0, S.eye - dt);
            if (S.iplan.length) {
                S.spawnT -= dt;
                if (S.spawnT <= 0 && onItems() < (S.g.land ? 4 : 3) && spawnItem(k)) S.spawnT = rand(1.15, 1.7);
            } else if (!onItems()) {
                var flying = false;
                for (var j = 0; j < S.items.length; j++) if (S.items[j].st === 'got') flying = true;
                if (!flying) {
                    S.active = false; S.fin = 0; S.finT = 0.5;
                    k.finish({ title: plain(fin.title || '') || 'برافو عليك!', finaleT: 4.2 });
                }
            }
        }

        /* ---- drawing */
        function drawCell(ctx, k, c) {
            var g = S.g, q = cellPos(c), f = c.lit ? eo(clamp(c.lt / 0.6, 0, 1)) : 0;
            var u = Math.min(g.cw, g.ch * 1.35), hw = u * 0.6, hh = g.ch * 0.46, gy = q.y;
            var x = q.x + (c.wob > 0 ? Math.sin(c.wob * 40) * 3 * c.wob : 0);
            var hx = x - hw / 2 + u * 0.1, ph = g.ch * 0.5, px = x - u * 0.2;
            if (f > 0) glow(ctx, x, gy - hh * 0.55, u * (0.72 + 0.05 * Math.sin(k.rt * 2 + c.ph)) * (0.6 + 0.4 * f), 0.75 * f);
            ctx.fillStyle = mixCol('#1e2448', '#e8d3a2', f); ctx.fillRect(hx, gy - hh, hw, hh);
            ctx.fillStyle = mixCol('#151a36', '#c4a674', f); ctx.fillRect(hx - 2, gy - hh - 3, hw + 4, 4);
            ctx.fillStyle = mixCol('#0b0e22', '#ffd65e', f); rr(ctx, hx + hw * 0.6, gy - hh * 0.8, hw * 0.24, hh * 0.32, 2); ctx.fill();
            ctx.fillStyle = mixCol('#0e1128', '#6a4424', f);
            ctx.beginPath(); ctx.moveTo(hx + hw * 0.22, gy); ctx.lineTo(hx + hw * 0.22, gy - hh * 0.4);
            ctx.arc(hx + hw * 0.33, gy - hh * 0.4, hw * 0.11, Math.PI, 0); ctx.lineTo(hx + hw * 0.44, gy); ctx.closePath(); ctx.fill();
            var hand = folk(ctx, px, gy + 1, ph, mixCol('#2a3160', c.robe, f), mixCol('#3b4170', '#c98d5f', f), mixCol('#141833', '#3a2414', f), c.you ? 1 : f * 0.8, k.rt + c.ph);
            if (c.you) {
                glow(ctx, hand.x, hand.y - ph * 0.1, ph * 0.9, 0.7);
                flame(ctx, hand.x, hand.y - ph * 0.08, Math.max(3, ph * 0.1), k.rt);
            }
            if (!c.lit) {
                var fr = frontier(c), size = clamp(u * 0.28, 15, 28), fy = gy - ph - size * 0.5;
                var match = fr && S.ph === 0 && c.kind === S.armed;
                if (fr) {
                    var pulse = 0.5 + 0.5 * Math.sin(k.rt * 5 + c.ph);
                    ctx.strokeStyle = match ? 'rgba(255,231,163,' + (0.55 + 0.45 * pulse) + ')' : 'rgba(207,216,255,' + (0.3 + 0.3 * pulse) + ')';
                    ctx.lineWidth = match ? 2.6 : 1.6;
                    ctx.beginPath(); ctx.arc(px, fy, size * (0.72 + 0.06 * pulse), 0, TAU); ctx.stroke();
                }
                ctx.save(); ctx.globalAlpha = fr ? 1 : 0.32;
                emoAt(ctx, k, kinds[c.kind].face, px, fy, size);
                ctx.restore();
                if (c.auto > 0) glow(ctx, px, gy - ph * 0.5, u * 0.6 * (1 - c.auto / 0.5), 0.8);
            }
        }
        function drawCityGrid(ctx, k) {
            var g = S.g, r, cl, i;
            for (r = 0; r < g.rows; r++) for (cl = g.cols - 1; cl >= 0; cl--) {
                var a = g.land ? cl : r, b = g.land ? r : cl;
                drawCell(ctx, k, S.cells[a * NB + b]);
            }
            for (i = 0; i < S.waves.length; i++) {
                var w = S.waves[i], wa = clamp(1 - w.t / 0.8, 0, 1);
                ctx.strokeStyle = 'rgba(255,226,140,' + wa * 0.8 + ')'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(w.x, w.y, 6 + eo(w.t / 0.8) * Math.min(g.cw, g.ch) * 1.1, 0, TAU); ctx.stroke();
            }
        }
        function drawChips(ctx, k) {
            for (var i = 0; i < kinds.length; i++) {
                var R = chipRect(i), on = S.armed === i, col = KC[i % 4], pr = S.press[i], kd = kinds[i];
                var hint = S.hint && S.hint.i === i ? 0.5 + 0.5 * Math.sin(k.rt * 12) : 0;
                ctx.save();
                ctx.translate(R.x + R.w / 2, R.y + R.h / 2); ctx.scale(1 - pr * 0.06 + (on ? 0.02 : 0), 1 - pr * 0.06 + (on ? 0.02 : 0));
                if (on) glow(ctx, 0, 0, R.w * 0.55, 0.35);
                ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, -R.w / 2, -R.h / 2 + 3, R.w, R.h, 12); ctx.fill();
                ctx.fillStyle = on ? vgrad(ctx, -R.h / 2, R.h / 2, [col[0], col[1]]) : vgrad(ctx, -R.h / 2, R.h / 2, ['#3a2f52', '#221a36']);
                rr(ctx, -R.w / 2, -R.h / 2, R.w, R.h, 12); ctx.fill();
                ctx.strokeStyle = hint ? 'rgba(255,255,255,' + hint + ')' : (on ? '#fff3b0' : 'rgba(255,231,163,0.45)');
                ctx.lineWidth = hint ? 3.5 : (on ? 2.6 : 1.3); ctx.stroke();
                var es = clamp(R.h * 0.44, 16, 26), fs = clamp(R.h * 0.34, 13, 20);
                emoAt(ctx, k, kd.icon || '💛', R.w / 2 - es * 0.8, 0, es);
                ctx.globalAlpha = 0.95;
                ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); circ(ctx, -R.w / 2 + fs * 0.85, 0, fs * 0.72); ctx.fill();
                emoAt(ctx, k, kd.face, -R.w / 2 + fs * 0.85, 0, fs);
                ctx.globalAlpha = 1;
                var tw = R.w - es * 1.6 - fs * 1.8 - 10;
                block(ctx, kd.act, (es * 1.6 - fs * 1.8) / -2 + 0, 1, tw, R.h - 6, clamp(R.h * 0.3, 13, 15), 900, on ? '#fff' : '#f3e6ff', 2);
                ctx.restore();
            }
        }
        function drawItem(ctx, k, it) {
            if (it.st === 'gone' || it.st === 'done') return;
            var g = S.g, q = itemPos(it), R = itemR(), a = 1;
            if (it.st === 'pop') a = clamp(1 - it.t / 0.5, 0, 1);
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a;
            if (it.st === 'got') {
                glow(ctx, q.x, q.y, R * 1.8, 0.9);
                flame(ctx, q.x, q.y, R * 0.3, k.rt + it.ph);
                ctx.restore();
                return;
            }
            var reveal = it.fake && it.disg && S.eye > 0;
            if (!it.fake || it.disg) {
                glow(ctx, q.x, q.y, R * (2.3 + 0.12 * Math.sin(k.rt * 2 + it.ph)), it.fake ? 0.6 : 0.8);
                oilLamp(ctx, q.x - R * 0.2, q.y + R * 0.25, R * 1.3, 1, k.rt + it.ph);
                if (it.disg && !reveal && (k.rt * 1.3 + it.ph) % 1.6 < 0.18) {
                    ctx.fillStyle = 'rgba(255,190,255,0.9)';
                    sparkle4(ctx, q.x + R * 0.7, q.y - R * 0.6, R * 0.35, k.rt * 4);
                }
                if (reveal) {
                    ctx.fillStyle = 'rgba(40,40,60,0.55)'; ctx.beginPath(); circ(ctx, q.x, q.y, R * 1.15); ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(q.x - R * 0.8, q.y - R * 0.6); ctx.lineTo(q.x - R * 0.2, q.y - R * 0.1); ctx.lineTo(q.x - R * 0.4, q.y + R * 0.3); ctx.lineTo(q.x + R * 0.5, q.y + R * 0.8); ctx.stroke();
                    emoAt(ctx, k, '🎭', q.x + R * 0.9, q.y - R * 0.8, 16);
                }
            } else {
                for (var j = 0; j < 5; j++) {
                    var an = k.rt * 2.2 + j * TAU / 5 + it.ph, rad = R * 0.95 * (0.6 + 0.4 * Math.sin(k.rt * 5 + j));
                    ctx.fillStyle = 'hsla(' + Math.round((k.rt * 220 + j * 72) % 360) + ',100%,72%,0.95)';
                    sparkle4(ctx, q.x + Math.cos(an) * rad, q.y + Math.sin(an) * rad, R * 0.45 * (0.6 + 0.4 * Math.abs(Math.sin(k.rt * 7 + j))), k.rt * 3);
                }
                var fl = 0.7 + 0.3 * Math.abs(Math.sin(k.rt * 11 + it.ph));
                ctx.fillStyle = 'rgba(255,240,200,' + fl + ')';
                sparkle4(ctx, q.x, q.y, R * 1.1 * fl, -k.rt * 1.5);
            }
            var lr = labelRect(q);
            ctx.fillStyle = reveal ? 'rgba(96,22,22,0.9)' : 'rgba(22,16,40,0.84)'; rr(ctx, lr.x, lr.y, lr.w, lr.h, 9); ctx.fill();
            ctx.strokeStyle = reveal ? '#ff8a7a' : 'rgba(255,231,163,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
            block(ctx, it.s, q.x, lr.y + lr.h / 2 + 1, lr.w - 10, lr.h - 6, 13, 800, '#fff', 3);
            ctx.restore();
        }
        function drawHouse(ctx, k, W, H) {
            var g = S.g, i, room = 0;
            blit(ctx, S.bgHouse, 0, 0);
            for (i = 0; i < g.L; i++) room += visLight(i);
            room = clamp(room / g.L, 0, 1);
            for (i = 0; i < g.L; i++) glow(ctx, g.lamps[i], g.standTop - g.ls * 0.5, g.sp * (0.75 + 0.3 * S.flare[i] + (S.oil ? 0.12 : 0)), visLight(i) * 0.85);
            for (i = 0; i < g.L; i++) {
                lampStand(ctx, g.lamps[i], g.standTop, g.floorY, g.ls);
                oilLamp(ctx, g.lamps[i] - g.ls * 0.12, g.standTop - g.ls * 0.12, g.ls, lampFlame(i), k.rt + i);
                if (S.out[i] > 0.35) { ctx.fillStyle = 'rgba(160,160,170,0.5)'; ctx.beginPath(); circ(ctx, g.lamps[i] + g.ls * 0.5, g.standTop - g.ls * (0.5 + (1.5 - S.out[i]) * 0.6), 3 + (1.5 - S.out[i]) * 4); ctx.fill(); }
            }
            // everyone in the house
            var n = g.land ? 7 : 5, fy = g.floorY + (H - g.floorY) * 0.62, fh = clamp((H - g.floorY) * 0.6, 22, 56);
            for (i = 0; i < n; i++) {
                var fx = W * (0.12 + 0.76 * i / (n - 1)), rb = ROBES[(i * 3) % ROBES.length];
                folk(ctx, fx, fy, fh, mixCol('#2a2030', rb, room), mixCol('#3a2c30', '#c98d5f', room), mixCol('#1a1218', '#3a2414', room), room > 0.92 ? 1 : 0, k.rt + i);
            }
            ctx.fillStyle = 'rgba(4,3,14,' + (0.55 * (1 - room)) + ')'; ctx.fillRect(0, 0, W, H);
            for (i = 0; i < S.bushes.length; i++) drawBush(ctx, k, S.bushes[i]);
        }
        function drawBush(ctx, k, b) {
            var g = S.g, q = bushPos(b), bw = g.ls * 2.1, bh = g.ls * 1.75, a = 1, rot = 0;
            if (b.st === 'off') { a = clamp(1 - b.t / 0.9, 0, 1); rot = b.dir * b.t * 7; }
            if (b.st === 'dead') a = clamp(1 - b.t / 0.8, 0, 1);
            if (a <= 0) return;
            var shk = b.st === 'on' && b.dim > 0.6 ? Math.sin(k.rt * 40) * 2.2 * (b.dim - 0.6) / 0.4 : 0;
            if (b.st === 'on') glow(ctx, q.x, q.y, bw * 0.7 * (1 - b.dim), 0.55 * (1 - b.dim));
            ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x + shk, q.y - bh / 2); ctx.rotate(rot);
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ell(ctx, 3, bh / 2 + 2, bw / 2, bh * 0.08); ctx.fill();
            bushel(ctx, bw, bh);
            ctx.restore();
            if (b.st === 'on') ring(ctx, q.x, q.y - bh - 14, 11, 1 - b.dim, b.dim > 0.65 ? '#e0443a' : '#ffe7a3', 3);
            if (b.st === 'fall') {
                ctx.strokeStyle = 'rgba(255,231,163,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
                ctx.beginPath(); ctx.moveTo(q.x, q.y + 4); ctx.lineTo(q.x, g.standTop - g.ls * 0.6); ctx.stroke(); ctx.setLineDash([]);
            }
        }
        function drawCap(ctx, k, W) {
            var c = S.cap;
            if (!c) return;
            var a = c.dur ? Math.min(1, c.t / 0.25, (c.dur - c.t) / 0.4) : Math.min(1, c.t / 0.25);
            if (a <= 0) return;
            var g = S.g, cw = Math.min(W - 16, 560), chh = clamp(g.H * 0.085, 36, 48), cl = (W - cw) / 2, cy0 = g.capY - chh / 2;
            ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
            if (c.b && c.b.st === 'on') {
                var q = bushPos(c.b);
                ctx.strokeStyle = 'rgba(255,190,180,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
                ctx.beginPath(); ctx.moveTo(clamp(q.x, cl + 16, cl + cw - 16), cy0 + chh); ctx.lineTo(q.x, q.y - g.ls * 1.75 - 26); ctx.stroke(); ctx.setLineDash([]);
            }
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, cl + 2, cy0 + 3, cw, chh, 10); ctx.fill();
            ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, cl, cy0, cw, chh, 10); ctx.fill();
            ctx.strokeStyle = c.good ? '#2e7d32' : (c.b ? C.red : C.gold); ctx.lineWidth = 1.8; ctx.stroke();
            var icon = c.good ? '💪' : (c.b ? '🤫' : '💡');
            emoAt(ctx, k, icon, cl + cw - 20, g.capY, 18);
            block(ctx, '«' + plain(c.s) + '»' + (c.ref ? ' ' + plain(c.ref) : ''), cl + (cw - 36) / 2, g.capY + 1, cw - 48, chh - 6, clamp(chh * 0.34, 13, 15), 800, c.good ? '#1d5a2c' : C.ink, 2);
            ctx.restore();
        }
        function topBar(ctx, k, W) {
            var dw = Math.min(W * 0.34, 240), dy = W < 520 ? 60 : 24, dx = W / 2 - dw / 2, f, label;
            if (S.ph <= 0) { f = litCount() / NC; label = '💡 ' + ar(Math.round(f * 100)) + '٪'; }
            else if (S.ph === 1) { f = S.flipped / N2; label = '🪔 ' + ar(S.flipped) + ' من ' + ar(N2); }
            else { f = S.caught / N3; label = '✨ ' + ar(S.caught) + ' من ' + ar(N3); }
            ctx.fillStyle = 'rgba(20,12,36,0.7)'; rr(ctx, dx, dy - 12, dw, 24, 12); ctx.fill();
            ctx.strokeStyle = 'rgba(255,231,163,0.45)'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = vgrad(ctx, dy - 10, dy + 10, ['#ffe7a3', '#e09a2e']); rr(ctx, dx + 2, dy - 10, Math.max(20, (dw - 4) * clamp(f, 0, 1)), 20, 10); ctx.fill();
            if (S.ph <= 0) {
                var tx = dx + 2 + (dw - 4) * TARGET;
                ctx.fillStyle = '#fff'; ctx.fillRect(tx - 1, dy - 14, 2, 28);
            }
            txt(ctx, label, W / 2, dy + 1, font(13, 900), '#fff', 'center', 3);
            if (S.ph === 0) {
                ring(ctx, dx - 22, dy, 13, S.night / NIGHT, S.night < 8 ? '#ff8a7a' : '#cfd8ff', 3);
                emoAt(ctx, k, '🌙', dx - 22, dy, 13);
            } else if (S.ph === 1 && S.oil) {
                chip(ctx, '🫒', dx - 22, dy, 12, 'rgba(60,80,20,0.9)', '#fff', '#d9f5c0');
            } else if (S.ph === 2 && (S.eye > 0 || (S.eyeReady && !S.twisted))) {
                chip(ctx, '👁️', dx - 22, dy, 12, 'rgba(29,60,110,0.9)', '#fff', '#cfe8ff');
                if (S.eye > 0) ring(ctx, dx - 22, dy, 15, S.eye / 13, '#cfe8ff', 2.5);
            }
        }

        var k = createCore(host, data, api, {
            title: 'نوّر المدينة', icon: '🏮',
            howto: { kind: 'tap', text: 'اختار التصرف المناسب من تحت، ودوس على الشخص الضلمة اللي جنب النور علشان تنوّره. شيل المكيال من على السراج، وفي الآخر دوس على النور الحقيقي بس… واوعى للّمعة!' },
            comboStep: 4, maxMult: 3, pad: [146.8, 220], lives: 3,
            rawMax: function (k) { return seqRaw(k, rep(TOTAL, HIT)) + (k.qCount && typeof api.ask === 'function' ? 2 * k.askBonus : 0); },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) {
                if (S.ph <= 0) { S.oil = true; return rewards[0] || '🫒'; }
                S.eyeReady = true;
                return rewards[1] || '👁️';
            },
            update: function (k, dt) {
                var i;
                for (i = 0; i < S.press.length; i++) S.press[i] = Math.max(0, S.press[i] - dt * 5);
                if (S.hint) { S.hint.t += dt; if (S.hint.t > S.hint.dur) S.hint = null; }
                if (S.cap) { S.cap.t += dt; if (S.cap.dur && S.cap.t > S.cap.dur) S.cap = null; }
                if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; }
                if (S.tip) { S.tip.t += dt; if (S.tip.t > S.tip.dur) S.tip = null; }
                S.dimT = Math.max(0, S.dimT - dt);
                for (i = 0; i < NC; i++) { var c = S.cells[i]; if (c.lit) c.lt += dt; c.wob = Math.max(0, c.wob - dt); }
                for (i = S.waves.length - 1; i >= 0; i--) { S.waves[i].t += dt; if (S.waves[i].t > 0.8) S.waves.splice(i, 1); }
                if (S.ph === 0) updCity(k, dt);
                else if (S.ph === 1) updHouse(k, dt);
                else if (S.ph === 2) updLights(k, dt);
            },
            finale: function (k, dt) {
                var i;
                S.fin += dt;
                if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; }
                for (i = 0; i < NC; i++) { var c = S.cells[i]; if (c.lit) c.lt += dt; c.wob = Math.max(0, c.wob - dt); }
                for (i = S.waves.length - 1; i >= 0; i--) { S.waves[i].t += dt; if (S.waves[i].t > 0.8) S.waves.splice(i, 1); }
                if (!k.info.win) return;
                if (S.ph === 2) stepItems(k, dt);
                S.finT -= dt;
                if (S.finT <= 0) {
                    S.finT = 0.08;
                    var d = darkCells();
                    if (d.length) {
                        var cc = d[Math.floor(Math.random() * d.length)], cp = cellPos(cc);
                        cc.lit = 1; cc.lt = 0;
                        S.waves.push({ x: cp.x, y: cp.y - S.g.ch * 0.35, t: 0 });
                        if (d.length % 2) k.sfx('coin');
                    }
                }
                if (Math.random() < dt * 8) k.emit(rand(0, k.W), k.H * rand(0.12, 0.5), 4, { colors: ['#ffe7a3', '#fff', '#ffb347'], grav: 60, up: 30 });
            },
            down: function (k, p) {
                if (!S.active) return;
                if (S.ph === 0) tapCity(k, p);
                else if (S.ph === 1) tapHouse(k, p);
                else if (S.ph === 2) tapLights(k, p);
            },
            key: function (k, key, isDown) {
                if (!isDown || S.ph !== 0) return false;
                var n = parseInt(key, 10);
                if (n >= 1 && n <= kinds.length) { S.armed = n - 1; S.press[n - 1] = 1; k.sfx('tap'); return true; }
                return false;
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, i;
                if (!g) return;
                if (S.ph === 1) drawHouse(ctx, k, W, H);
                else {
                    blit(ctx, S.bgCity, 0, 0);
                    var lf = litCount() / NC;
                    glow(ctx, W / 2, (g.gTop + g.gBot) / 2, Math.max(W, H) * 0.62, lf * 0.35);
                    drawCityGrid(ctx, k);
                    if (S.ph <= 0) drawChips(ctx, k);
                    if (S.ph === 2) {
                        ctx.fillStyle = 'rgba(8,6,20,0.25)'; ctx.fillRect(0, 0, W, H);
                        for (i = 0; i < S.items.length; i++) drawItem(ctx, k, S.items[i]);
                        if (k.lives != null && k.lives < 3) { ctx.fillStyle = 'rgba(2,2,12,' + (3 - k.lives) * 0.09 + ')'; ctx.fillRect(0, 0, W, H); }
                    }
                    if (S.said && S.ph === 0) {
                        var sc = S.said.c, sp = cellPos(sc), sa = Math.min(1, S.said.t / 0.2, (S.said.dur - S.said.t) / 0.3);
                        speech(ctx, kinds[sc.kind].need, sp.x - Math.min(g.cw, g.ch * 1.35) * 0.2, sp.y - g.ch * 0.5 - clamp(Math.min(g.cw, g.ch * 1.35) * 0.28, 15, 28), Math.min(W * 0.5, 190), 13, W, sa);
                    }
                }
                if (S.dimT > 0) { ctx.fillStyle = 'rgba(30,30,40,' + S.dimT * 0.6 + ')'; ctx.fillRect(0, 0, W, H); }
                // finale: the whole city glows
                if ((k.state === 'finale' || k.state === 'outro') && k.info && k.info.win) {
                    var fa = clamp(S.fin / 1.2, 0, 1), hx = W / 2, hy = g.gTop - 6;
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    for (i = 0; i < 12; i++) {
                        var an = -Math.PI / 2 + (i - 5.5) * 0.24 + Math.sin(k.rt * 0.6 + i) * 0.03;
                        ctx.fillStyle = 'rgba(255,214,120,' + 0.07 * fa + ')';
                        ctx.beginPath(); ctx.moveTo(hx, hy);
                        ctx.lineTo(hx + Math.cos(an - 0.06) * H, hy + Math.sin(an - 0.06) * H);
                        ctx.lineTo(hx + Math.cos(an + 0.06) * H, hy + Math.sin(an + 0.06) * H); ctx.closePath(); ctx.fill();
                    }
                    ctx.restore();
                    glow(ctx, W / 2, (g.gTop + g.gBot) / 2, Math.max(W, H) * 0.7, 0.4 * fa);
                    if (fin.text) {
                        var fz = clamp(H * 0.042, 14, 22), bw2 = Math.min(W - 24, 620), by2 = H * 0.3;
                        ctx.save(); ctx.globalAlpha = clamp((S.fin - 0.6) / 0.6, 0, 1);
                        ctx.fillStyle = 'rgba(30,14,6,0.72)'; rr(ctx, (W - bw2) / 2, by2 - fz * 2.6, bw2, fz * 5.2, 14); ctx.fill();
                        ctx.strokeStyle = C.gold; ctx.lineWidth = 1.6; ctx.stroke();
                        block(ctx, '«' + plain(fin.text) + '»', W / 2, by2 - fz * 0.45, bw2 - 30, fz * 3.4, fz, 900, C.goldL, 3);
                        if (fin.ref) txt(ctx, plain(fin.ref), W / 2, by2 + fz * 1.85, font(fz * 0.68, 800), '#fff');
                        ctx.restore();
                    }
                }
                if (S.banner) verseBanner(ctx, k, S.banner, W / 2, H * 0.46, W - 24);
                drawCap(ctx, k, W);
                if (S.ph >= 0 && k.state !== 'outro') topBar(ctx, k, W);
                if (S.tip && k.state === 'play') {
                    var ta = Math.min(1, S.tip.t / 0.3, (S.tip.dur - S.tip.t) / 0.4);
                    ctx.save(); ctx.globalAlpha = clamp(ta, 0, 1) * (0.75 + 0.25 * Math.sin(k.rt * 5));
                    var ty = S.ph === 0 ? g.chTop - 18 : (S.ph === 1 ? g.floorY - 14 : H * 0.62);
                    block(ctx, S.tip.s, W / 2, ty, W - 30, 40, clamp(H * 0.04, 13, 16), 900, '#fff', 2);
                    ctx.restore();
                }
            }
        });
        S.g = S.g || G(k);
        // read-only handle for headless checks (tools/sim-lightCity.js)
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * saltEarth.js
 * Level 1 (سلوكيات - نور وملح), station 5, lecture 6 «انا نور العالم وملح الارض»:
 * the «أنتم ملح الأرض» half. Adds L1_ARCADE.saltEarth on the shared kit (L1_ARCADE._kit).
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, rot, people, needs, showOff,
 * banners, finale, rewards, msgs) comes from the game's data; only generic UI strings
 * live here. Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt, emo = K.emo;
    var block = K.block, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var copticCross = K.copticCross, drawCross = K.drawCross, halo = K.halo;
    var figure = K.figure, emojiSprite = K.emojiSprite, createCore = K.createCore;

    /* ============================================================ local helpers */
    function obj(d) { return d && typeof d === 'object' ? d : {}; }
    function mixA(hex, a) {
        var h = String(hex).replace('#', '');
        if (h.length !== 6) return hex;
        return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + clamp(a, 0, 1) + ')';
    }
    function mixHex(a, b, t) {
        var x = String(a).replace('#', ''), y = String(b).replace('#', ''), out = '#';
        for (var i = 0; i < 3; i++) {
            var v = Math.round(lerp(parseInt(x.substr(i * 2, 2), 16), parseInt(y.substr(i * 2, 2), 16), clamp(t, 0, 1))).toString(16);
            out += v.length < 2 ? '0' + v : v;
        }
        return out;
    }
    function emoji(ctx, k, e, x, y, size) {
        if (!e) return;
        var c = emojiSprite(e, size, k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    function pill(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
        ctx.font = font(size, 800);
        var w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
        ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke(); }
        txt(ctx, s, x, y + 1, font(size, 800), fg || '#fff');
        return w;
    }
    // Rounded label that wraps to at most two lines (shrinking the font down to 11px first).
    // The box is kept inside [6, W-6] when W is given. Returns its height.
    function tag(ctx, s, x, y, maxW, size, bg, fg, border, W) {
        s = plain(s);
        if (!s) return 0;
        var sz = size, lines, i, w = 0;
        for (;;) {
            ctx.font = font(sz, 800);
            lines = K.wrap(ctx, s, maxW - sz * 1.2);
            if (lines.length <= 2 || sz <= 11) break;
            sz -= 1;
        }
        if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        var lh = sz * 1.32, bw = w + sz * 1.3, bh = lines.length * lh + sz * 0.6;
        if (W) x = clamp(x, bw / 2 + 6, W - bw / 2 - 6);
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(ctx, x - bw / 2 + 1.5, y - bh / 2 + 2.5, bw, bh, Math.min(12, bh / 2)); ctx.fill();
        ctx.fillStyle = bg; rr(ctx, x - bw / 2, y - bh / 2, bw, bh, Math.min(12, bh / 2)); ctx.fill();
        if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.4; ctx.stroke(); }
        var y0 = y - (lines.length - 1) * lh / 2 + 1;
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], x, y0 + i * lh, font(sz, 800), fg || '#fff');
        return bh;
    }
    // Parchment speech bubble whose tail points at (x, y).
    function speech(ctx, s, x, y, maxW, size, W, a) {
        s = plain(s);
        if (!s) return;
        ctx.save();
        ctx.globalAlpha = a == null ? 1 : clamp(a, 0, 1);
        ctx.font = font(size, 800);
        var lines = K.wrap(ctx, s, maxW), w = 0, i;
        if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        var lh = size * 1.4, bw = w + size * 1.6, bh = lines.length * lh + size * 0.9;
        var bx = clamp(x - bw / 2, 6, W - bw - 6), by = y - 12 - bh;
        if (by < 4) by = 4;
        var tx = clamp(x, bx + 14, bx + bw - 14);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, bx + 2, by + 3, bw, bh, 12); ctx.fill();
        ctx.fillStyle = '#fbf1d8'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx - 7, by + bh - 1); ctx.lineTo(x, Math.max(y, by + bh + 4)); ctx.lineTo(tx + 7, by + bh - 1); ctx.closePath();
        ctx.fillStyle = '#fbf1d8'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbf1d8'; ctx.fillRect(tx - 6, by + bh - 3, 12, 3);
        var ty = by + size * 0.45 + lh / 2;
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], bx + bw / 2, ty + i * lh, font(size, 800), C.ink);
        ctx.restore();
    }
    // Verse banner: «text» + reference, scales in and fades out over dur.
    function verseBanner(ctx, k, b, cx, cy, maxW, dur) {
        var a = b.tt < 0.35 ? eob(b.tt / 0.35) : clamp((dur - b.tt) / 0.5, 0, 1);
        if (a <= 0 || b.tt < 0) return;
        var H = k.H, bw = Math.min(maxW, 480), bh = clamp(H * 0.17, 46, 68);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        if (b.icon) emo(ctx, b.icon, -bw / 2 + 18, 0, 18);
        block(ctx, '«' + b.s + '»', -2, b.ref ? -bh * 0.12 : 0, bw - 70, bh * 0.6, clamp(H * 0.048, 13, 16), 900, '#3c1a08', 2);
        if (b.ref) txt(ctx, b.ref, -2, bh * 0.31, font(12, 800), C.red);
        ctx.restore();
    }
    function arcRing(ctx, x, y, r, frac, col, lw, track) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = track || 'rgba(0,0,0,0.25)'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        if (frac <= 0) return;
        ctx.strokeStyle = col;
        ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0.001, 1)); ctx.stroke();
    }
    function chapel(x, cx, gy, s, col) {
        x.fillStyle = col;
        x.fillRect(cx - s * 0.45, gy - s * 0.55, s * 0.9, s * 0.55);
        x.beginPath(); x.arc(cx, gy - s * 0.55, s * 0.3, Math.PI, 0); x.fill();
        x.fillRect(cx - s * 0.64, gy - s * 0.82, s * 0.17, s * 0.82); x.fillRect(cx + s * 0.47, gy - s * 0.82, s * 0.17, s * 0.82);
        copticCross(x, cx, gy - s * 0.97, s * 0.08, C.gold, 'rgba(40,20,0,0.5)', 1);
    }

    /* ======================================================================
     * saltEarth -- ملح الأرض (مت ٥: ١٣، كو ٤: ٦، أف ٥: ١١، أع ١٠: ٣٨)
     * A Coptic home kitchen counter. Hold the salt shaker (it follows the finger, turned
     * upside down) and shake it -- wiggle left/right or up/down, or tap fast -- over a dish:
     * salt only falls while you shake, and goes into the dish in the finger's column.
     * Phase 1 «يحافظ من الفساد»: plates of food; green rot (a tagged evil such as «الفصل
     *   كله بيغش») creeps over one plate after another. Salt pauses the rot; fill the meter
     *   into the green band and stop: the plate is saved and says a calm «لأ». Too much salt
     *   (red band, or salting a fresh plate) wastes the dish; a plate that fully spoils costs
     *   a life.
     * Phase 2 «يدّي طعم»: sad / lonely / tired people sit at the counter with a bowl. Each
     *   bowl has a taste gauge with its own green sweet spot: stop inside it and they light
     *   up (their act of kindness shows); over it is «مالح» (combo lost); waiting too long
     *   makes them leave (a life).
     * Phase 3 «يدوب علشان يفيد» (twist): cooking pots, each tagged with a need. Salt that
     *   is shaken where nobody is looking dissolves and makes the food better (fills the
     *   need). A camera spotlight («📸 صوّرني وأنا بدّي!») roams over the pots: salt shaken
     *   under it stays on top to be seen -- points lost, combo broken, need not filled.
     * Finale: a big pot where the salt disappears, with the finale verses.
     * Checkpoints: after phases 1 and 2. A correct answer turns the shaker golden for the
     *   next phase (phase 2: wider sweet spots; phase 3: salt dissolves faster).
     * Score: 20 combo hits of 10 (8 + 6 + 6), a clean-phase bonus per phase, ask bonuses.
     * Data: rot[{t, e, no}] (8+), people[{who, e, act}] (6+), needs[{t, e, act}] (6+),
     *       showOff[], foods[] (emoji), banners[3]{text, ref}, finale[]{text, ref},
     *       rewards[2], msgs{p1hint, p2hint, p3hint, tooMuch, spoiled, salty, left, seen,
     *       missed, hidden, winTitle, loseTitle}, questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.saltEarth = function (host, data, api) {
        data = data || {};
        function list(a, key, map) { return (a || []).filter(function (o) { return o && o[key]; }).map(map); }
        var ROT = list(data.rot, 't', function (r) { return { t: plain(r.t), e: plain(r.e || ''), no: plain(r.no || '') }; });
        var PPL = list(data.people, 'who', function (p) { return { who: plain(p.who), e: plain(p.e || '🙁'), act: plain(p.act || '') }; });
        var NEED = list(data.needs, 't', function (n) { return { t: plain(n.t), e: plain(n.e || ''), act: plain(n.act || '') }; });
        var BAN = list(data.banners, 'text', function (b) { return { s: plain(b.text), ref: plain(b.ref || '') }; });
        var FIN = list(data.finale, 'text', function (b) { return { s: plain(b.text), ref: plain(b.ref || '') }; }).slice(0, 3);
        if (!ROT.length) ROT.push({ t: '…', e: '', no: '' });
        if (!PPL.length) PPL.push({ who: '…', e: '🙁', act: '' });
        if (!NEED.length) NEED.push({ t: '…', e: '', act: '' });
        var SHOW = strList(data.showOff).map(plain); if (!SHOW.length) SHOW = ['📸'];
        var FOOD = strList(data.foods); if (FOOD.length < 2) FOOD = ['🍲', '🥗', '🍞', '🍚', '🐟', '🥘'];
        var REW = strList(data.rewards).map(plain);
        var MSG = obj(data.msgs);
        function msg(key, d) { return plain(MSG[key] || '') || d || ''; }

        var N = [8, 6, 6], TOTAL = N[0] + N[1] + N[2], HIT = 10, CLEAN = 10, SHOWOFF = 5;
        var RATE = 0.9, LINGER = 0.16;
        var NEED1 = 1, OVER1 = 1.6, SCALE1 = 1.85, CONF1 = 0.4, CONF2 = 0.45, WARN = 0.6;
        var ROBES = [['#f3ead6', '#2e6f8f'], ['#efe2c6', '#8e1f1f'], ['#f6efe0', '#2e8b57'], ['#ece0c8', '#6b4a8a'], ['#f3ead6', '#c0392b'], ['#efe6d2', '#b9771f']];
        function deck(arr) { return { src: arr, q: [], i: 0 }; }
        function deal(d) { if (d.i >= d.q.length) { d.q = shuffle(d.src); d.i = 0; } return d.q[d.i++]; }
        var DK = { rot: deck(ROT), ppl: deck(PPL), need: deck(NEED), show: deck(SHOW), food: deck(FOOD) };

        var S = { ph: -1, mode: 'idle', modeT: 0, slots: [], n: 0, spawned: 0, resolved: 0, nextT: 0, clean: true,
            grains: [], gAcc: 0, shake: 0, lastBump: -9, lx: 0, ly: 0, dX: 0, dY: 0, segX: 0, segY: 0, held: false,
            sx: 0, sy: 0, heldA: 0, tilt: 0, tiltV: 0, sndT: 0, gold: -1, salted: false, midFact: false,
            spot: { i: -1, t: 0, hold: 5.6, label: '', flash: 0 }, banner: null, hint: null, finT: 0, bgs: [], tb: null };

        /* ---- geometry */
        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.1;
            var tableY = Math.round(H * 0.6), depth = Math.round(clamp(H * (land ? 0.15 : 0.13), 44, 100));
            var shH = clamp(k.u * 0.14, 46, 74);
            return { W: W, H: H, land: land, tableY: tableY, depth: depth, surfY: tableY + depth * 0.5,
                restX: W - clamp(W * 0.08, 32, 56), restY: Math.min(H - shH * 0.6, tableY + depth + clamp(H * 0.1, 40, 80)),
                shH: shH, off: clamp(k.u * 0.07, 26, 44), nSlots: land ? 4 : 3, nSeats: land ? 3 : 2,
                topY: Math.max(40 + clamp(H * 0.17, 46, 68) / 2 + 4, H * 0.16), camY: Math.max(72, H * 0.14) };
        }
        function place() {
            var g = S.g, n = S.n || g.nSlots, sw = g.W / n;
            g.sw = sw;
            g.dr = S.ph === 1 ? Math.min(sw * 0.3, g.H * (g.land ? 0.09 : 0.07), 50) : Math.min(sw * 0.34, g.H * (g.land ? 0.1 : 0.072), 62);
            g.ph = clamp(Math.min(g.H * (g.land ? 0.34 : 0.27), sw * 0.95), 90, 220);
            for (var i = 0; i < S.slots.length; i++) { var s = S.slots[i]; s.x = g.W - sw * (i + 0.5); s.y = g.surfY; }
        }
        function layout(k) {
            S.g = G(k); S.bgs = []; S.tb = null;
            place();
            if (!S.held) { S.sx = S.g.restX; S.sy = S.g.restY; }
        }

        /* ---- background: kitchen wall (per phase) and the counter */
        function bgFor(k, n) {
            if (S.bgs[n]) return S.bgs[n];
            var g = S.g, W = g.W, H = g.H;
            S.bgs[n] = layer(W, H, k.dpr, function (x) {
                var wall = [['#f6e8cb', '#e6cc9c'], ['#f2d5ab', '#d6a26c'], ['#ece2cf', '#cdb893']][n] || ['#f6e8cb', '#e6cc9c'];
                x.fillStyle = vgrad(x, 0, g.tableY, wall); x.fillRect(0, 0, W, g.tableY + 2);
                // tiled splash-back behind the counter
                var th = clamp(H * 0.1, 26, 64), ty = g.tableY - th, ts = th / 2;
                for (var tx = 0, ti = 0; tx < W; tx += ts, ti++) {
                    for (var r = 0; r < 2; r++) {
                        x.fillStyle = (ti + r) % 2 ? '#d8ecf2' : '#f4fbfd';
                        x.fillRect(tx, ty + r * ts, ts - 1, ts - 1);
                    }
                }
                x.fillStyle = 'rgba(46,111,143,0.35)'; x.fillRect(0, ty - 3, W, 3);
                // window with the sky of this phase and a church far away
                var wx = W * 0.06, wy = H * (g.land ? 0.14 : 0.1), ww = g.land ? W * 0.18 : W * 0.28, wh = g.land ? H * 0.28 : H * 0.15;
                var sky = [['#7fc2ee', '#d4ecf8'], ['#f2a36b', '#f8d08a'], ['#1d2a5c', '#56619a']][n] || ['#7fc2ee', '#d4ecf8'];
                x.fillStyle = vgrad(x, wy, wy + wh, sky); x.fillRect(wx, wy, ww, wh);
                x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip();
                if (n === 2) { var sr = seeded(5); x.fillStyle = '#fff'; for (var st = 0; st < 12; st++) { x.beginPath(); circ(x, wx + sr() * ww, wy + sr() * wh * 0.55, 0.6 + sr()); x.fill(); } }
                else { x.fillStyle = n === 1 ? '#ffd27a' : '#fff3c4'; x.beginPath(); circ(x, wx + ww * 0.72, wy + wh * (n === 1 ? 0.6 : 0.3), wh * 0.1); x.fill(); }
                chapel(x, wx + ww * 0.38, wy + wh, wh * 0.5, n === 2 ? '#0d1330' : 'rgba(110,85,70,0.85)');
                x.restore();
                x.strokeStyle = '#7a4a22'; x.lineWidth = 5; x.strokeRect(wx, wy, ww, wh);
                x.lineWidth = 3; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
                x.fillStyle = '#8a5a2b'; x.fillRect(wx - 6, wy + wh, ww + 12, 6);
                // icon of Christ (gold frame, halo) on the wall
                var iw = g.land ? W * 0.075 : W * 0.13, ih = iw * 1.3, ix = W * 0.88, iy = H * (g.land ? 0.15 : 0.1);
                x.fillStyle = '#9a6b1c'; rr(x, ix - iw / 2 - 4, iy - 4, iw + 8, ih + 8, 4); x.fill();
                x.fillStyle = n === 2 ? '#3a2a40' : '#6e1a1a'; x.fillRect(ix - iw / 2, iy, iw, ih);
                halo(x, ix, iy + ih * 0.36, iw * 0.24, k.dpr);
                x.fillStyle = '#c98d5f'; x.beginPath(); ell(x, ix, iy + ih * 0.38, iw * 0.13, iw * 0.16); x.fill();
                x.fillStyle = '#3b5f86'; x.beginPath(); x.moveTo(ix - iw * 0.38, iy + ih); x.quadraticCurveTo(ix, iy + ih * 0.5, ix + iw * 0.38, iy + ih); x.fill();
                copticCross(x, ix, iy - 12, 6, C.gold, '#5a3a10', 1);
                // shelf with jars and a big salt jar
                var shx = g.land ? W * 0.56 : W * 0.5, shy = ty - clamp(H * 0.14, 34, 80), shw = g.land ? W * 0.2 : W * 0.3;
                x.fillStyle = '#7a4a22'; x.fillRect(shx - shw / 2, shy, shw, 6);
                x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(shx - shw / 2, shy + 6, shw, 3);
                var jc = ['#c96f3b', '#e9e4d8', '#8e6a3b', '#3f7d5a'], jw = shw / 5;
                for (var j = 0; j < 4; j++) {
                    var jx = shx - shw / 2 + jw * (j + 0.7), jh = jw * (j === 1 ? 1.25 : 0.95);
                    x.fillStyle = 'rgba(255,255,255,0.55)'; rr(x, jx - jw * 0.35, shy - jh, jw * 0.7, jh, 4); x.fill();
                    x.fillStyle = jc[j]; rr(x, jx - jw * 0.3, shy - jh * 0.62, jw * 0.6, jh * 0.6, 3); x.fill();
                    x.fillStyle = '#6b4220'; rr(x, jx - jw * 0.3, shy - jh - 4, jw * 0.6, 5, 2); x.fill();
                }
            });
            return S.bgs[n];
        }
        function tableLayer(k) {
            if (S.tb) return S.tb;
            var g = S.g, W = g.W, H = g.H, y0 = g.tableY, y1 = g.tableY + g.depth;
            S.tb = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, y0, y1, ['#d2a56c', '#b98a52']); x.fillRect(0, y0, W, g.depth);
                x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(0, y0, W, 3);
                // embroidered runner with small crosses along both edges
                var ry = y0 + g.depth * 0.16, rh = g.depth * 0.68;
                x.fillStyle = 'rgba(255,250,238,0.93)'; x.fillRect(0, ry, W, rh);
                x.fillStyle = 'rgba(142,31,31,0.75)'; x.fillRect(0, ry + 3, W, 1.5); x.fillRect(0, ry + rh - 4.5, W, 1.5);
                for (var cx = 18; cx < W; cx += 44) { copticCross(x, cx, ry + 9, 3, 'rgba(142,31,31,0.7)'); copticCross(x, cx + 22, ry + rh - 9, 3, 'rgba(142,31,31,0.7)'); }
                // front edge and cabinet with drawers
                x.fillStyle = '#7a4a22'; x.fillRect(0, y1, W, 8);
                x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(0, y1, W, 2);
                x.fillStyle = vgrad(x, y1 + 8, H, ['#8f5a2c', '#6b3f1b']); x.fillRect(0, y1 + 8, W, H - y1 - 8);
                var nd = g.land ? 4 : 3, dw = W / nd, dh = Math.min(H - y1 - 22, clamp(H * 0.14, 40, 110));
                for (var d = 0; d < nd; d++) {
                    var dx = d * dw + 8, dy = y1 + 16;
                    x.strokeStyle = 'rgba(40,20,5,0.45)'; x.lineWidth = 2; rr(x, dx, dy, dw - 16, dh, 6); x.stroke();
                    x.strokeStyle = 'rgba(255,220,170,0.15)'; x.lineWidth = 1; rr(x, dx + 4, dy + 4, dw - 24, dh - 8, 4); x.stroke();
                    x.fillStyle = '#e2b34d'; x.beginPath(); circ(x, dx + (dw - 16) / 2, dy + 12, 4); x.fill();
                }
                // little round mat where the shaker rests
                x.fillStyle = 'rgba(255,240,210,0.25)'; x.beginPath(); ell(x, g.restX, g.restY + g.shH * 0.42, g.shH * 0.42, g.shH * 0.12); x.fill();
            });
            return S.tb;
        }

        /* ---- slots */
        function blots(seed) {
            var r = seeded(seed), out = [];
            for (var i = 0; i < 10; i++) out.push({ x: (r() * 2 - 1) * 0.6, y: (r() * 2 - 1) * 0.55, s: 0.1 + r() * 0.14, c: r() });
            return out;
        }
        function freshPlate(s, enter) {
            s.st = enter ? 'enter' : 'fresh'; s.t = 0; s.food = deal(DK.food); s.rot = 0; s.salt = 0; s.extra = 0;
            s.seed = 1 + Math.floor(Math.random() * 100000); s.blot = blots(s.seed); s.say = ''; s.item = null; s.addT = -9;
        }
        function buildSlots(n) {
            var g = S.g, c = n === 1 ? g.nSeats : g.nSlots;
            S.n = c; S.slots = [];
            for (var i = 0; i < c; i++) {
                var s = { idx: i, x: 0, y: 0, st: 'idle', t: 0, addT: -9, say: '', sayT: 0, item: null, fill: 0, top: [], glow: 0, pat: 0, patMax: 1, showCd: 0 };
                if (n === 0) freshPlate(s, false);
                else if (n === 1) { s.st = 'empty'; s.p = null; }
                S.slots.push(s);
            }
            place();
        }
        function accepts(s) {
            if (S.ph === 0) return s.st === 'fresh' || s.st === 'rot';
            if (S.ph === 1) return s.st === 'wait';
            return s.st === 'idle' || s.st === 'need';
        }
        function target(k) {
            var g = S.g, px = k.px, py = k.py;
            if (py < g.tableY - g.dr * 3.6 || py > g.tableY + g.depth + g.dr * 1.8) return null;
            for (var i = 0; i < S.slots.length; i++) {
                var s = S.slots[i];
                if (Math.abs(px - s.x) <= g.sw * 0.47) return accepts(s) ? s : null;
            }
            return null;
        }
        function surfY(s) {
            var g = S.g;
            return S.ph === 0 ? s.y - g.dr * 0.32 : (S.ph === 1 ? s.y - g.dr * 0.14 : s.y - g.dr * 0.95);
        }
        function watched(s) { var sp = S.spot; return S.ph === 2 && sp.i === s.idx && sp.t >= WARN; }
        function settled() {
            var ok = S.ph === 0 ? 'fresh' : (S.ph === 1 ? 'empty' : 'idle');
            for (var i = 0; i < S.slots.length; i++) if (S.slots[i].st !== ok) return false;
            return true;
        }
        function cx(k, x) { return clamp(x, 80, k.W - 80); }

        /* ---- the shaker: shake detection, flow, grains */
        function bump(k, v) {
            S.shake = Math.min(1.5, S.shake + v);
            S.lastBump = k.t;
            S.tiltV += (Math.random() < 0.5 ? -1 : 1) * 4.5;
            if (k.rt - S.sndT > 0.075 && S.mode === 'play') {
                S.sndT = k.rt;
                if (k.audio.ac && k.audio.noise) k.audio.noise(0.05, 0.035, 4200, 6800, 1.4);
            }
        }
        function axis(k, d, key) {
            if (Math.abs(d) < 0.4) return;
            var sg = d > 0 ? 1 : -1;
            if (sg !== S['d' + key]) {
                if (S['seg' + key] > 5) bump(k, 0.45);
                S['d' + key] = sg; S['seg' + key] = 0;
            }
            S['seg' + key] += Math.abs(d);
        }
        function capPos() {
            var g = S.g, th = S.heldA * Math.PI + S.tilt, h = g.shH * 0.48;
            return { x: S.sx + h * Math.sin(th), y: S.sy - h * Math.cos(th) };
        }
        function spawnGrain(s, seen, mul) {
            if (S.grains.length > 150) return;
            var g = S.g, cp = capPos();
            var ty = s ? surfY(s) + rand(-3, 3) : g.surfY + rand(-g.depth * 0.3, g.depth * 0.3);
            var y0 = Math.min(cp.y, ty - 6);
            S.grains.push({ x: cp.x + rand(-g.shH * 0.12, g.shH * 0.12), y: y0, vx: rand(-30, 30) * (mul || 1), vy: rand(30, 110), ty: ty, s: s, seen: seen, st: 0, t: 0 });
        }
        function shakerUpdate(k, dt) {
            var g = S.g, held = S.held && k.pdown;
            if (!held) S.held = false;
            var tx = held ? k.px : g.restX, ty = held ? k.py - g.off - g.shH * 0.48 : g.restY;
            var f = Math.min(1, dt * (held ? 26 : 9));
            S.sx += (tx - S.sx) * f; S.sy += (ty - S.sy) * f;
            S.heldA += ((held ? 1 : 0) - S.heldA) * Math.min(1, dt * 12);
            S.tiltV += -S.tilt * 140 * dt; S.tiltV *= Math.max(0, 1 - 7 * dt); S.tilt = clamp(S.tilt + S.tiltV * dt, -0.55, 0.55);
            S.shake = Math.max(0, S.shake - dt * 2.4);
            if (S.mode !== 'play') return;
            var flowing = held && k.t - S.lastBump < LINGER && S.shake > 0.2;
            if (!flowing) { S.gAcc = 0; return; }
            var tgt = target(k), inten = Math.min(1, S.shake);
            S.gAcc += dt * (tgt ? 46 : 26) * inten;
            var seen = !!(tgt && tgt.st === 'need' && watched(tgt));
            while (S.gAcc >= 1) { S.gAcc -= 1; spawnGrain(tgt, seen); }
            if (tgt) applySalt(k, tgt, RATE * inten * dt);
        }
        function grainsUpdate(k, dt) {
            var g = S.g;
            for (var i = S.grains.length - 1; i >= 0; i--) {
                var p = S.grains[i];
                p.t += dt;
                if (p.st === 0) {
                    p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                    if (p.y >= p.ty) {
                        p.y = p.ty;
                        if (p.seen && p.s && p.s.st === 'need') {
                            if (p.s.top.length < 40) {
                                var u = clamp((p.x - p.s.x) / (g.dr * 0.8), -0.85, 0.85);
                                p.s.top.push({ x: u, y: rand(-0.6, 0.6) * Math.sqrt(1 - u * u), ph: rand(0, TAU) });
                            }
                            S.grains.splice(i, 1);
                            continue;
                        }
                        p.st = 1; p.t = 0;
                    }
                } else if (p.t > 0.38) S.grains.splice(i, 1);
            }
        }

        /* ---- salt goes in */
        function applySalt(k, s, amt) {
            S.salted = true;
            if (S.ph === 0) {
                if (s.st === 'rot') { s.salt += amt; s.addT = k.t; if (s.salt >= OVER1) waste(k, s, true); }
                else if (s.st === 'fresh') { s.extra += amt; if (s.extra >= 0.9) waste(k, s, false); }
            } else if (S.ph === 1) {
                if (s.st === 'wait') { s.salt += amt * 0.6; s.addT = k.t; if (s.salt > s.hi) salty(k, s); }
            } else if (s.st === 'need') {
                if (watched(s)) { showOff(k, s); return; }
                s.fill += amt * 0.85 * (S.gold === 2 ? 1.6 : 1);
                s.glow = 1;
                if (s.fill >= 1) done3(k, s);
            }
        }

        /* ---- phase 1: rot */
        function startRot(k, s) {
            s.st = 'rot'; s.t = 0; s.rot = 0.04; s.salt = 0; s.addT = -9; s.item = deal(DK.rot); s.warned = false;
            s.spoil = S.spawned < 3 ? 8.5 : (S.spawned < 6 ? 7.5 : 6.6);
            S.spawned++;
            S.nextT = S.spawned < 4 ? 2.8 : 2.1;
            k.sfx('tap');
            if (S.spawned === 5 && !S.midFact) { S.midFact = true; k.fact(5); }
        }
        function save(k, s) {
            var g = S.g;
            s.st = 'saved'; s.t = 0; S.resolved++;
            s.say = s.item ? s.item.no : ''; s.sayT = 0;
            k.hit(HIT, cx(k, s.x), s.y - g.dr * 1.6, { text: '🧂 ' });
            k.emit(s.x, s.y - g.dr * 0.3, 18, { colors: ['#ffffff', C.goldL, '#dff7c8'] });
            k.glyphBurst(s.x, s.y - g.dr * 0.6, 3);
        }
        function spoil(k, s) {
            var g = S.g;
            s.st = 'spoiled'; s.t = 0; S.resolved++; S.clean = false;
            k.emit(s.x, s.y - g.dr * 0.3, 16, { colors: ['#6fae3a', '#4f8a2a', '#b6d77a'], grav: -60, up: 20 });
            if (k.loseLife(cx(k, s.x), s.y - g.dr * 1.5, msg('spoiled', 'باظ…')) <= 0) gameOver(k);
        }
        function waste(k, s, wasRot) {
            var g = S.g;
            s.st = 'waste'; s.t = 0; S.clean = false;
            if (wasRot) S.resolved++;
            k.breakCombo();
            k.pop(cx(k, s.x), s.y - g.dr * 1.6, msg('tooMuch', 'زيادة عن اللزوم!'), '#ffd7a0', 16);
            k.emit(s.x, s.y - g.dr * 0.3, 14, { colors: ['#ffffff', '#e8e8e8'] });
            k.sfx('bad'); k.shake(3, 0.15);
        }
        function upd1(k, dt) {
            var i, s, live = 0, free = [];
            for (i = 0; i < S.slots.length; i++) {
                s = S.slots[i];
                if (s.extra > 0) s.extra = Math.max(0, s.extra - dt * 0.25);
                if (s.st === 'rot') {
                    live++;
                    if (k.t - s.addT < 0.15) s.rot = Math.max(0.02, s.rot - dt * 0.04);
                    else s.rot += dt / s.spoil;
                    if (s.salt >= NEED1 && k.t - s.addT >= CONF1) { save(k, s); continue; }
                    if (s.rot >= 1) { s.rot = 1; spoil(k, s); if (S.mode === 'over') return; continue; }
                    if (s.rot > 0.72 && !s.warned) { s.warned = true; k.sfx('tick'); }
                } else if (s.st === 'saved' && s.t > 1.6) { s.st = 'fresh'; s.t = 0; s.rot = 0; s.salt = 0; s.extra = 0; s.say = ''; s.item = null; }
                else if ((s.st === 'spoiled' && s.t > 1.15) || (s.st === 'waste' && s.t > 1.2)) freshPlate(s, true);
                else if (s.st === 'enter' && s.t > 0.45) s.st = 'fresh';
                if (s.st === 'fresh') free.push(s);
            }
            S.nextT -= dt;
            var maxLive = Math.min(S.n, S.spawned < 4 ? 2 : 3);
            if (S.spawned < N[0] && S.nextT <= 0 && live < maxLive && free.length) startRot(k, free[Math.floor(Math.random() * free.length)]);
        }

        /* ---- phase 2: people and the sweet spot */
        function seat(k, s) {
            var w = rand(0.2, 0.26) * (S.gold === 1 ? 1.45 : 1);
            s.p = deal(DK.ppl); s.st = 'in'; s.t = 0; s.salt = 0; s.addT = -9; s.say = '';
            s.lo = rand(0.38, 0.62); s.hi = Math.min(0.97, s.lo + w);
            s.patMax = s.pat = S.spawned < 2 ? 13 : 11;
            s.robe = ROBES[S.spawned % ROBES.length];
            S.spawned++;
            S.nextT = 1.6;
            k.sfx('jump');
            if (S.spawned === 4 && !S.midFact) { S.midFact = true; k.fact(5); }
        }
        function happy(k, s) {
            var g = S.g;
            s.st = 'happy'; s.t = 0; S.resolved++;
            s.say = s.p ? s.p.act : ''; s.sayT = 0;
            k.hit(HIT, cx(k, s.x), s.y - g.dr * 1.4, { text: '💛 ' });
            k.emit(s.x, s.y - g.dr * 0.4, 18, { colors: [C.goldL, '#ffd27a', '#fff'] });
        }
        function salty(k, s) {
            var g = S.g;
            s.st = 'salty'; s.t = 0; S.resolved++; S.clean = false;
            k.breakCombo();
            k.pop(cx(k, s.x), s.y - g.dr * 1.4, msg('salty', 'مالح قوي!'), '#ffd7a0', 16);
            k.sfx('bad'); k.shake(3, 0.15);
        }
        function leave(k, s) {
            var g = S.g;
            s.st = 'left'; s.t = 0; S.resolved++; S.clean = false;
            if (k.loseLife(cx(k, s.x), s.y - g.dr * 1.4, msg('left', 'مشي زعلان…')) <= 0) gameOver(k);
        }
        function upd2(k, dt) {
            var i, s, live = 0, empty = [];
            for (i = 0; i < S.slots.length; i++) {
                s = S.slots[i];
                if (s.st === 'in' && s.t > 0.5) { s.st = 'wait'; s.t = 0; }
                if (s.st === 'wait') {
                    live++;
                    s.pat -= dt;
                    if (s.salt >= s.lo && k.t - s.addT >= CONF2) { happy(k, s); continue; }
                    if (s.pat <= 0) { leave(k, s); if (S.mode === 'over') return; continue; }
                } else if (s.st === 'in') live++;
                else if ((s.st === 'happy' && s.t > 1.9) || (s.st === 'salty' && s.t > 1.4) || (s.st === 'left' && s.t > 1.2)) { s.st = 'out'; s.t = 0; }
                else if (s.st === 'out' && s.t > 0.6) { s.st = 'empty'; s.t = 0; s.p = null; s.say = ''; }
                if (s.st === 'empty') empty.push(s);
            }
            S.nextT -= dt;
            if (S.spawned < N[1] && S.nextT <= 0 && empty.length && live < S.n) seat(k, empty[Math.floor(Math.random() * empty.length)]);
        }

        /* ---- phase 3: dissolve in secret, the camera spotlight */
        function need3(k, s) {
            s.st = 'need'; s.t = 0; s.item = deal(DK.need); s.fill = 0; s.top = []; s.say = ''; s.showCd = 0;
            s.patMax = s.pat = S.spawned < 2 ? 15 : 13;
            S.spawned++;
            S.nextT = 1.2;
            k.sfx('coin');
        }
        function done3(k, s) {
            var g = S.g;
            s.st = 'done'; s.t = 0; S.resolved++;
            s.say = s.item ? s.item.act : ''; s.sayT = 0;
            k.hit(HIT, cx(k, s.x), s.y - g.dr * 1.9, { text: '✨ ' });
            k.emit(s.x, s.y - g.dr, 22, { colors: [C.goldL, '#fff6c8', '#ffd27a'], grav: -80, up: 30 });
            k.glyphBurst(s.x, s.y - g.dr * 1.2, 4);
            k.pop(cx(k, s.x), s.y - g.dr * 2.6, msg('hidden', 'دوب في السر ✨'), '#fff1b8', 14);
        }
        function miss3(k, s) {
            var g = S.g;
            s.st = 'miss'; s.t = 0; S.resolved++; S.clean = false;
            k.breakCombo();
            k.pop(cx(k, s.x), s.y - g.dr * 1.9, msg('missed', 'فاتتك…'), '#ffd0c0', 15);
            k.sfx('lose');
        }
        function showOff(k, s) {
            var g = S.g;
            if (k.t < s.showCd) return;
            s.showCd = k.t + 1.1;
            S.clean = false;
            k.breakCombo();
            k.addScore(-SHOWOFF, cx(k, s.x), s.y - g.dr * 1.9, '📸 ', '#ffb0a0', 18);
            k.pop(cx(k, s.x), s.y - g.dr * 2.5, msg('seen', 'الملح فضل فوق… علشان يتشاف'), '#ffe0c8', 14);
            S.spot.flash = 0.3;
            k.sfx('bad'); k.shake(3, 0.15);
            if (k.audio.ac) { k.audio.tone(1900, 0.05, 'square', 0.03); k.audio.noise(0.4, 0.05, 1200, 3000, 0.6, 0.08); }
        }
        function spotUpdate(k, dt) {
            var sp = S.spot, i, cand = [];
            sp.t += dt;
            if (sp.flash > 0) sp.flash -= dt;
            if (sp.t < sp.hold) return;
            sp.t = 0;
            if (sp.i >= 0 && Math.random() < 0.3) { sp.i = -1; sp.hold = rand(0.9, 1.4); return; }
            for (i = 0; i < S.slots.length; i++) if (i !== sp.i && S.slots[i].st === 'need') cand.push(i);
            if (!cand.length || Math.random() < 0.25) { cand = []; for (i = 0; i < S.slots.length; i++) if (i !== sp.i) cand.push(i); }
            sp.i = cand.length ? cand[Math.floor(Math.random() * cand.length)] : -1;
            sp.hold = rand(2.4, 3.4);
            sp.label = deal(DK.show);
            k.sfx('tick');
        }
        function upd3(k, dt) {
            spotUpdate(k, dt);
            var i, s, live = 0, idle = [];
            for (i = 0; i < S.slots.length; i++) {
                s = S.slots[i];
                if (s.st === 'need') { live++; s.pat -= dt; if (s.pat <= 0) miss3(k, s); }
                else if ((s.st === 'done' && s.t > 1.8) || (s.st === 'miss' && s.t > 1.1)) { s.st = 'idle'; s.t = 0; s.fill = 0; s.top = []; s.item = null; s.say = ''; }
                if (s.st === 'idle') idle.push(s);
            }
            S.nextT -= dt;
            if (S.spawned < N[2] && S.nextT <= 0 && live < Math.min(2, S.n - 1) && idle.length) {
                var pick = idle.filter(function (o) { return o.idx !== S.spot.i; });
                if (!pick.length) pick = idle;
                need3(k, pick[Math.floor(Math.random() * pick.length)]);
            }
        }

        /* ---- flow */
        function startPhase(k, n) {
            S.ph = n; S.mode = 'intro'; S.modeT = 0; S.spawned = 0; S.resolved = 0; S.clean = true; S.nextT = 0.6;
            S.grains = []; S.midFact = false; S.hint = null;
            S.spot = { i: -1, t: 0, hold: 5.6, label: '', flash: 0 };
            buildSlots(n);
            k.phaseCard(n + 1);
            if (BAN[n]) S.banner = { s: BAN[n].s, ref: BAN[n].ref, tt: -0.2, icon: '🧂' };
            k.after(1.2, function () { k.fact(5.5); });
            k.after(2.6, function () { S.mode = 'play'; S.modeT = 0; k.sfx('tick'); });
            var h = msg(['p1hint', 'p2hint', 'p3hint'][n], '');
            if (h) k.after(4.2, function () { S.hint = { s: h, t: 0 }; });
        }
        function endPhase(k) {
            var g = S.g;
            S.mode = 'done'; S.modeT = 0;
            if (S.clean) k.addScore(CLEAN, k.W / 2, g.tableY - g.dr * 2.2, '👌 ', C.goldL, 22);
            k.sfx('tier');
            k.emit(k.W / 2, g.tableY - g.dr, 26, { colors: ['#ffffff', C.goldL, '#9dffb0'] });
            k.after(1.6, function () {
                if (S.ph >= 2) { startFinale(k); return; }
                var nx = S.ph + 1;
                k.checkpoint(function () { startPhase(k, nx); });
            });
        }
        function startFinale(k) {
            S.mode = 'finale'; S.finT = 0; S.grains = []; S.banner = null; S.hint = null;
            k.finish({ title: msg('winTitle', 'برافو عليك!'), finaleT: FIN.length ? 1.4 + FIN.length * 1.35 : 1.8 });
        }
        function gameOver(k) {
            S.mode = 'over';
            k.finish({ lose: true, title: msg('loseTitle', 'ولا يهمك… جرّب تاني'), finaleT: 1.3 });
        }

        /* ---- drawing */
        function drawGrains(ctx) {
            for (var i = 0; i < S.grains.length; i++) {
                var p = S.grains[i];
                if (p.st === 0) {
                    ctx.fillStyle = '#ffffff'; ctx.fillRect(p.x - 1.4, p.y - 1.4, 2.8, 2.8);
                    ctx.fillStyle = 'rgba(80,60,40,0.35)'; ctx.fillRect(p.x - 1.4, p.y + 1.2, 2.8, 0.8);
                } else {
                    var a = clamp(1 - p.t / 0.38, 0, 1), gold = S.ph === 2;
                    ctx.fillStyle = gold ? 'rgba(255,236,160,' + a + ')' : 'rgba(255,255,255,' + a + ')';
                    ctx.beginPath(); circ(ctx, p.x, p.y, 1.6 * a + (gold ? (1 - a) * 3 : 0)); ctx.fill();
                }
            }
        }
        function drawPlate(k, ctx, s) {
            var g = S.g, r = g.dr, y = s.y, a = 1, sc = 1, dx = 0, t = k.rt;
            if (s.st === 'enter') { sc = eob(clamp(s.t / 0.45, 0, 1)); a = clamp(s.t / 0.25, 0, 1); }
            else if (s.st === 'spoiled') {
                dx = Math.sin(s.t * 40) * 4 * clamp(1 - s.t / 0.5, 0, 1);
                if (s.t > 0.6) { var q = eo(clamp((s.t - 0.6) / 0.5, 0, 1)); y += q * r * 1.4; a = 1 - q; }
            } else if (s.st === 'waste' && s.t > 0.8) a = clamp(1 - (s.t - 0.8) / 0.4, 0, 1);
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x + dx, y); ctx.scale(sc, sc);
            ctx.fillStyle = 'rgba(60,30,10,0.22)'; ctx.beginPath(); ell(ctx, 2, r * 0.14, r * 1.02, r * 0.4); ctx.fill();
            var pg = ctx.createLinearGradient(0, -r * 0.42, 0, r * 0.42); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#dbe3e8');
            ctx.fillStyle = pg; ctx.beginPath(); ell(ctx, 0, 0, r, r * 0.42); ctx.fill();
            ctx.strokeStyle = '#2e6f8f'; ctx.lineWidth = 1.6; ctx.beginPath(); ell(ctx, 0, 0, r * 0.8, r * 0.32); ctx.stroke();
            ctx.strokeStyle = 'rgba(46,111,143,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ell(ctx, 0, 0, r * 0.94, r * 0.38); ctx.stroke();
            if (s.st === 'saved') {
                var sp = clamp(s.t / 0.7, 0, 1);
                ctx.strokeStyle = 'rgba(255,215,110,' + (1 - sp) + ')'; ctx.lineWidth = 3;
                ctx.beginPath(); ell(ctx, 0, 0, r * (1 + sp * 0.4), r * 0.42 * (1 + sp * 0.4)); ctx.stroke();
            }
            emoji(ctx, k, s.food, 0, -r * 0.32, r * 1.0);
            // rot: green blotches, a green veil, stink lines and flies
            var rot = s.st === 'spoiled' ? 1 : (s.st === 'saved' ? s.rot * clamp(1 - s.t / 0.5, 0, 1) : s.rot);
            if (rot > 0.01) {
                ctx.fillStyle = 'rgba(96,150,40,' + clamp(rot * 0.42, 0, 0.5) + ')';
                ctx.beginPath(); ell(ctx, 0, -r * 0.3, r * 0.55, r * 0.45); ctx.fill();
                var nb = Math.ceil(rot * s.blot.length), gr = Math.min(1, rot * 1.6);
                for (var b = 0; b < nb; b++) {
                    var bl = s.blot[b];
                    ctx.fillStyle = bl.c < 0.33 ? 'rgba(111,174,58,0.85)' : (bl.c < 0.66 ? 'rgba(79,138,42,0.85)' : 'rgba(150,200,80,0.8)');
                    ctx.beginPath(); circ(ctx, bl.x * r * 0.8, -r * 0.28 + bl.y * r * 0.5, bl.s * r * gr); ctx.fill();
                }
                if (rot > 0.3) {
                    ctx.strokeStyle = 'rgba(110,170,60,' + clamp((rot - 0.3) * 1.4, 0, 0.8) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
                    for (var l = 0; l < 3; l++) {
                        var lx = (l - 1) * r * 0.32, ph = t * 3 + l * 2;
                        ctx.beginPath(); ctx.moveTo(lx, -r * 0.75);
                        ctx.quadraticCurveTo(lx + Math.sin(ph) * 6, -r * 1.0, lx, -r * 1.2);
                        ctx.quadraticCurveTo(lx - Math.sin(ph) * 6, -r * 1.4, lx + 2, -r * 1.55);
                        ctx.stroke();
                    }
                }
                if (rot > 0.5) {
                    for (var fl = 0; fl < (rot > 0.8 ? 2 : 1); fl++) {
                        var fa = t * (3.2 + fl) + fl * 2.5;
                        emoji(ctx, k, '🪰', Math.cos(fa) * r * 0.85, -r * 0.85 + Math.sin(fa * 1.7) * r * 0.25, Math.max(12, r * 0.32));
                    }
                }
            }
            // salt specks on the food
            var sv = s.st === 'rot' ? clamp(s.salt / OVER1, 0, 1) : (s.st === 'fresh' ? clamp(s.extra / 0.9, 0, 1) : 0);
            if (sv > 0) {
                var sr = seeded(s.seed + 7), nsp = Math.round(sv * 18);
                ctx.fillStyle = '#ffffff';
                for (var si = 0; si < nsp; si++) ctx.fillRect((sr() * 2 - 1) * r * 0.42, -r * 0.3 + (sr() * 2 - 1) * r * 0.3, 2.4, 2.4);
            }
            if (s.st === 'waste') {
                ctx.fillStyle = '#fbfbf7';
                ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.1); ctx.quadraticCurveTo(0, -r * 1.05, r * 0.5, -r * 0.1); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = 'rgba(150,150,150,0.5)'; ctx.lineWidth = 1; ctx.stroke();
            }
            ctx.restore();
        }
        function drawMeter1(k, ctx, s) {
            if (s.st !== 'rot') return;
            var g = S.g, r = g.dr, w = 10, h = r * 1.55, mx = s.x - r - 12, top = s.y - r * 1.25, bot = top + h;
            if (mx - w < 4) mx = s.x + r + 12;
            function vy(v) { return bot - h * clamp(v / SCALE1, 0, 1); }
            ctx.fillStyle = 'rgba(40,14,6,0.7)'; rr(ctx, mx - w / 2 - 3, top - 3, w + 6, h + 6, 6); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(mx - w / 2, top, w, h);
            ctx.fillStyle = 'rgba(80,200,110,0.85)'; ctx.fillRect(mx - w / 2, vy(OVER1), w, vy(NEED1) - vy(OVER1));
            ctx.fillStyle = 'rgba(230,70,60,0.85)'; ctx.fillRect(mx - w / 2, top, w, vy(OVER1) - top);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - w / 2 + 2, vy(s.salt), w - 4, bot - vy(s.salt));
            var ok = s.salt >= NEED1;
            ctx.strokeStyle = ok ? '#9dffb0' : '#fff5d6'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(mx - w / 2 - 4, vy(s.salt)); ctx.lineTo(mx + w / 2 + 4, vy(s.salt)); ctx.stroke();
            if (ok && Math.sin(k.rt * 12) > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 2; rr(ctx, mx - w / 2 - 3, top - 3, w + 6, h + 6, 6); ctx.stroke(); }
        }
        function drawRotTag(k, ctx, s) {
            var g = S.g, r = g.dr;
            if (s.st === 'rot' && s.item) {
                var warn = s.rot > 0.72 && Math.sin(k.rt * 14) > 0;
                tag(ctx, (s.item.e ? s.item.e + ' ' : '') + s.item.t, s.x, s.y - r * 1.75 - 12, g.sw * 0.94, 14, warn ? 'rgba(120,30,20,0.94)' : 'rgba(40,66,18,0.94)', '#eaffd0', '#9fd36a', g.W);
            }
            if (s.say && s.sayT < 1.9) speech(ctx, s.say, s.x, s.y - r * 1.05, Math.min(g.sw * 1.3, 220), 13, g.W, clamp((1.9 - s.sayT) / 0.3, 0, 1));
        }
        function personPos(s) {
            var g = S.g, h = g.ph, feet = g.tableY + g.depth * 0.35, rise = 0, a = 1;
            if (s.st === 'in') rise = (1 - eob(clamp(s.t / 0.5, 0, 1))) * h * 0.6;
            else if (s.st === 'out') { rise = eo(clamp(s.t / 0.6, 0, 1)) * h * 0.6; a = 1 - clamp(s.t / 0.6, 0, 1); }
            return { feet: feet + rise, h: h, a: a, dir: s.idx % 2 ? 1 : -1 };
        }
        function drawPerson(k, ctx, s) {
            if (!s.p || s.st === 'empty') return;
            var pp = personPos(s), rb = s.robe || ROBES[0];
            var up = s.st === 'happy' ? 2.6 + Math.sin(k.rt * 6) * 0.15 : 0.5;
            ctx.save(); ctx.globalAlpha = pp.a;
            figure(ctx, { x: s.x, y: pp.feet, h: pp.h, dir: pp.dir, robe: rb[0], mantle: rb[1], hair: '#2b1a0e', belt: C.gold,
                walk: -1, t: k.rt + s.idx, dpr: k.dpr, noShadow: true, arm: up, arm2: s.st === 'happy' ? 2.6 : 0.3, lift: s.st === 'happy' ? Math.abs(Math.sin(k.rt * 6)) * 4 : 0 });
            ctx.restore();
        }
        function drawBowl(k, ctx, s) {
            if (!s.p || s.st === 'empty') return;
            var g = S.g, r = g.dr, x = s.x, y = s.y, pp = personPos(s), t = k.rt;
            ctx.save(); ctx.globalAlpha = pp.a;
            if (s.st === 'in') { var sc = eob(clamp(s.t / 0.5, 0, 1)); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); }
            ctx.fillStyle = 'rgba(60,30,10,0.22)'; ctx.beginPath(); ell(ctx, x + 2, y + r * 0.5, r * 0.9, r * 0.2); ctx.fill();
            var bg = ctx.createLinearGradient(0, y - r * 0.2, 0, y + r * 0.55); bg.addColorStop(0, '#c9773f'); bg.addColorStop(1, '#7f4220');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.15);
            ctx.quadraticCurveTo(x - r * 0.95, y + r * 0.58, x, y + r * 0.58);
            ctx.quadraticCurveTo(x + r * 0.95, y + r * 0.58, x + r, y - r * 0.15); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(255,230,180,0.55)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.12); ctx.quadraticCurveTo(x, y + r * 0.3, x + r * 0.9, y + r * 0.12); ctx.stroke();
            ctx.fillStyle = '#e39a5e'; ctx.beginPath(); ell(ctx, x, y - r * 0.15, r, r * 0.27); ctx.fill();
            var good = s.st === 'happy' ? 1 : clamp(s.salt / Math.max(0.01, s.lo), 0, 1);
            var soup = s.st === 'salty' ? '#efe9dc' : mixHex('#cdb48a', '#e5892c', good);
            ctx.fillStyle = soup; ctx.beginPath(); ell(ctx, x, y - r * 0.13, r * 0.84, r * 0.2); ctx.fill();
            if (s.st === 'salty') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ell(ctx, x, y - r * 0.2, r * 0.4, r * 0.1); ctx.fill(); }
            ctx.strokeStyle = s.st === 'happy' ? 'rgba(255,215,110,0.85)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
            for (var l = 0; l < 3; l++) {
                var lx = x + (l - 1) * r * 0.35, ph = t * 2.5 + l * 1.7, o = (t * 0.8 + l * 0.33) % 1;
                ctx.globalAlpha = pp.a * (1 - o) * 0.9;
                ctx.beginPath(); ctx.moveTo(lx, y - r * 0.35 - o * r * 0.5);
                ctx.quadraticCurveTo(lx + Math.sin(ph) * 5, y - r * 0.6 - o * r * 0.5, lx, y - r * 0.85 - o * r * 0.5); ctx.stroke();
            }
            ctx.restore();
        }
        function drawGauge(k, ctx, s) {
            if (s.st !== 'wait' && s.st !== 'happy' && s.st !== 'salty') return;
            var g = S.g, w = Math.min(g.sw * 0.7, 210), h = 14, x0 = s.x - w / 2, y = g.tableY + g.depth + 20;
            function vx(v) { return x0 + w - w * clamp(v, 0, 1); }
            ctx.fillStyle = 'rgba(40,14,6,0.72)'; rr(ctx, x0 - 4, y - h / 2 - 4, w + 8, h + 8, (h + 8) / 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x0, y - h / 2, w, h, h / 2); ctx.fill();
            ctx.fillStyle = 'rgba(230,70,60,0.75)'; ctx.fillRect(x0 + 3, y - h / 2, vx(s.hi) - x0 - 3, h);
            ctx.fillStyle = s.st === 'happy' ? 'rgba(120,240,150,0.95)' : 'rgba(80,200,110,0.9)'; ctx.fillRect(vx(s.hi), y - h / 2, vx(s.lo) - vx(s.hi), h);
            ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(vx(s.salt), y - h / 2 + 4, x0 + w - 3 - vx(s.salt), h - 8);
            var mx = vx(s.salt);
            ctx.fillStyle = '#fff5d6'; ctx.beginPath(); ctx.moveTo(mx, y - h / 2 - 1); ctx.lineTo(mx - 6, y - h / 2 - 10); ctx.lineTo(mx + 6, y - h / 2 - 10); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#5b3212'; ctx.lineWidth = 1; ctx.stroke();
            emoji(ctx, k, '😐', Math.min(g.W - 10, x0 + w + 15), y, 15);
            emoji(ctx, k, '🥵', Math.max(10, x0 - 15), y, 15);
        }
        function drawMood(k, ctx, s) {
            if (!s.p || s.st === 'empty') return;
            var g = S.g, pp = personPos(s), br = clamp(pp.h * 0.11, 15, 22);
            var bx = clamp(s.x - pp.dir * pp.h * 0.34, br + 6, g.W - br - 6), by = pp.feet - pp.h * 0.88;
            var face = s.st === 'happy' ? '😊' : (s.st === 'salty' ? '😖' : (s.st === 'left' ? '😞' : s.p.e));
            ctx.save(); ctx.globalAlpha = pp.a;
            var wob = s.st === 'wait' && s.pat < 3.5 ? Math.sin(k.rt * 30) * 2 : 0;
            ctx.fillStyle = 'rgba(255,250,238,0.95)'; ctx.beginPath(); circ(ctx, bx + wob, by, br); ctx.fill();
            if (s.st === 'wait') arcRing(ctx, bx + wob, by, br + 3, s.pat / s.patMax, s.pat < 3.5 ? '#e0443a' : C.gold, 3.5, 'rgba(40,14,6,0.35)');
            else { ctx.strokeStyle = s.st === 'happy' ? '#2e8b57' : '#9a6b1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke(); }
            emoji(ctx, k, face, bx + wob, by + 1, br * 1.15);
            var hy = pp.feet - pp.h * 1.02 - 14;
            if (s.st !== 'happy' || s.sayT > 1.9) tag(ctx, s.p.who, s.x, hy, g.sw * 0.92, 13.5, 'rgba(255,250,238,0.95)', C.ink, '#9a6b1c', g.W);
            ctx.restore();
            if (s.say && s.st === 'happy' && s.sayT < 1.9) speech(ctx, s.say, s.x, pp.feet - pp.h * 1.0, Math.min(g.sw * 1.1, 230), 13, g.W, clamp((1.9 - s.sayT) / 0.3, 0, 1));
        }
        function drawPot(k, ctx, s, sx, sy, r) {
            var t = k.rt, top = sy - r * 0.95;
            ctx.fillStyle = 'rgba(40,20,5,0.28)'; ctx.beginPath(); ell(ctx, sx + 2, sy + r * 0.42, r * 1.05, r * 0.2); ctx.fill();
            ctx.fillStyle = '#2f3338';
            rr(ctx, sx - r * 1.28, top + r * 0.18, r * 0.32, r * 0.16, r * 0.08); ctx.fill();
            rr(ctx, sx + r * 0.96, top + r * 0.18, r * 0.32, r * 0.16, r * 0.08); ctx.fill();
            var bg = ctx.createLinearGradient(sx - r, 0, sx + r, 0);
            bg.addColorStop(0, '#3f444b'); bg.addColorStop(0.3, '#9aa1a9'); bg.addColorStop(0.55, '#6b7179'); bg.addColorStop(1, '#2e3237');
            ctx.fillStyle = bg; rr(ctx, sx - r, top, r * 2, r * 1.35, r * 0.28); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(sx - r * 0.55, top + r * 0.2, r * 0.12, r * 0.9);
            ctx.fillStyle = '#b3b9c0'; ctx.beginPath(); ell(ctx, sx, top, r * 1.04, r * 0.27); ctx.fill();
            ctx.fillStyle = '#26292d'; ctx.beginPath(); ell(ctx, sx, top, r * 0.92, r * 0.21); ctx.fill();
            var f = s.st === 'done' ? 1 : (s.st === 'need' ? s.fill : 0.15);
            var soup = s.st === 'miss' ? '#9c9078' : mixHex('#b49c74', '#f0a02e', f);
            ctx.fillStyle = soup; ctx.beginPath(); ell(ctx, sx, top + 1.5, r * 0.86, r * 0.18); ctx.fill();
            if (s.glow > 0 || s.st === 'done') {
                var ga = s.st === 'done' ? 0.55 + 0.25 * Math.sin(t * 6) : s.glow * 0.5;
                var gl = ctx.createRadialGradient(sx, top, 2, sx, top, r * 1.1);
                gl.addColorStop(0, 'rgba(255,225,130,' + ga + ')'); gl.addColorStop(1, 'rgba(255,225,130,0)');
                ctx.fillStyle = gl; ctx.beginPath(); ell(ctx, sx, top, r * 1.1, r * 0.5); ctx.fill();
            }
            // show-off salt that stays on top, glittering to be seen
            for (var i = 0; i < s.top.length; i++) {
                var p = s.top[i], px = sx + p.x * r * 0.8, py = top + 1.5 + p.y * r * 0.16, tw = 0.55 + 0.45 * Math.sin(t * 7 + p.ph);
                ctx.fillStyle = 'rgba(255,255,255,' + (0.7 + 0.3 * tw) + ')'; ctx.fillRect(px - 1.6, py - 1.6, 3.2, 3.2);
                if (tw > 0.92) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py); ctx.moveTo(px, py - 4); ctx.lineTo(px, py + 4); ctx.stroke(); }
            }
            // steam (golden when the need is met)
            ctx.strokeStyle = s.st === 'done' ? 'rgba(255,215,110,0.9)' : 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
            var ns = s.st === 'done' ? 4 : (s.st === 'need' ? 2 + Math.round(s.fill * 2) : 1);
            for (var l = 0; l < ns; l++) {
                var lx = sx + (l - (ns - 1) / 2) * r * 0.3, ph = t * 2.4 + l * 1.9, o = (t * 0.7 + l * 0.29) % 1;
                ctx.save(); ctx.globalAlpha *= (1 - o) * 0.85;
                ctx.beginPath(); ctx.moveTo(lx, top - r * 0.2 - o * r * 0.6);
                ctx.quadraticCurveTo(lx + Math.sin(ph) * 6, top - r * 0.5 - o * r * 0.6, lx, top - r * 0.8 - o * r * 0.6); ctx.stroke();
                ctx.restore();
            }
        }
        function drawNeedTag(k, ctx, s) {
            var g = S.g, r = g.dr, top = s.y - r * 0.95;
            if (s.st === 'need' && s.item) {
                var warn = s.pat < 4 && Math.sin(k.rt * 14) > 0, ty = top - r * 0.27 - 34;
                var th = tag(ctx, (s.item.e ? s.item.e + ' ' : '') + s.item.t, s.x, ty, g.sw * 0.94, 14, 'rgba(255,250,238,0.96)', C.ink, warn ? '#e0443a' : '#9a6b1c', g.W);
                var bw = Math.min(g.sw * 0.7, 120), by = ty + th / 2 + 7;
                ctx.fillStyle = 'rgba(40,14,6,0.7)'; rr(ctx, s.x - bw / 2 - 2, by - 4, bw + 4, 8, 4); ctx.fill();
                ctx.fillStyle = C.goldL; rr(ctx, s.x + bw / 2 - bw * clamp(s.fill, 0, 1), by - 2, Math.max(2, bw * clamp(s.fill, 0, 1)), 4, 2); ctx.fill();
                ctx.fillStyle = s.pat < 4 ? '#e0443a' : 'rgba(255,255,255,0.55)';
                ctx.fillRect(s.x - bw / 2, by + 5, bw * clamp(s.pat / s.patMax, 0, 1), 2);
            }
            if (s.say && s.st === 'done' && s.sayT < 1.9) speech(ctx, s.say, s.x, top - r * 0.3, Math.min(g.sw * 1.3, 220), 13, g.W, clamp((1.9 - s.sayT) / 0.3, 0, 1));
        }
        function drawSpot(k, ctx) {
            var sp = S.spot;
            if (S.ph !== 2 || S.mode !== 'play' || sp.i < 0) return;
            var s = S.slots[sp.i];
            if (!s) return;
            var g = S.g, r = g.dr, x = s.x, cy = g.camY, warm = sp.t < WARN, base = s.y + r * 0.45;
            ctx.save();
            ctx.beginPath(); ctx.moveTo(x - 10, cy + 12); ctx.lineTo(x + 10, cy + 12); ctx.lineTo(x + r * 1.4, base); ctx.lineTo(x - r * 1.4, base); ctx.closePath();
            if (warm) {
                ctx.setLineDash([8, 6]); ctx.lineDashOffset = -k.rt * 40;
                ctx.strokeStyle = 'rgba(255,235,150,' + (Math.sin(k.rt * 18) > 0 ? 0.85 : 0.35) + ')'; ctx.lineWidth = 2; ctx.stroke();
                ctx.setLineDash([]);
            } else {
                var lg = ctx.createLinearGradient(0, cy, 0, base);
                lg.addColorStop(0, 'rgba(255,245,190,0.55)'); lg.addColorStop(1, 'rgba(255,240,170,0.12)');
                ctx.fillStyle = lg; ctx.fill();
                ctx.strokeStyle = 'rgba(255,240,170,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
                if (sp.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + clamp(sp.flash * 2.4, 0, 0.7) + ')'; ctx.fill(); }
            }
            ctx.restore();
            emoji(ctx, k, '📸', x, cy, 24);
            emoji(ctx, k, '👀', clamp(x + (x > g.W / 2 ? -34 : 34), 18, g.W - 18), cy + 4, 18);
            if (!warm || Math.sin(k.rt * 18) > 0) tag(ctx, sp.label, x, cy + 34, Math.min(g.W * 0.62, 280), 14, 'rgba(90,20,30,0.92)', '#ffe9e0', '#ffb0a0', g.W);
        }
        function drawShaker(k, ctx) {
            var g = S.g, h = g.shH, w = h * 0.56, gold = S.gold === S.ph && S.ph >= 0;
            var idle = !S.held && S.heldA < 0.05 && S.mode === 'play';
            var hop = idle && !S.salted ? Math.abs(Math.sin(k.rt * 4)) * 6 : 0;
            ctx.save();
            ctx.translate(S.sx, S.sy - hop);
            ctx.rotate(S.heldA * Math.PI + S.tilt);
            ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(ctx, -w / 2 + 3, -h * 0.28 + 4, w, h * 0.78, w * 0.3); ctx.fill();
            ctx.fillStyle = 'rgba(225,238,244,0.62)'; rr(ctx, -w / 2, -h * 0.28, w, h * 0.78, w * 0.3); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.fillStyle = '#fbfbf6'; rr(ctx, -w / 2 + 3, h * 0.06, w - 6, h * 0.4, w * 0.24); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.75)'; rr(ctx, -w * 0.32, -h * 0.2, w * 0.12, h * 0.55, w * 0.06); ctx.fill();
            var cg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
            if (gold) { cg.addColorStop(0, '#9a6b1c'); cg.addColorStop(0.45, '#ffe7a3'); cg.addColorStop(1, '#b8862b'); }
            else { cg.addColorStop(0, '#7d848c'); cg.addColorStop(0.45, '#e9edf0'); cg.addColorStop(1, '#8d949b'); }
            ctx.fillStyle = cg; rr(ctx, -w * 0.47, -h * 0.5, w * 0.94, h * 0.25, w * 0.22); ctx.fill();
            ctx.strokeStyle = gold ? '#7a5210' : '#5d6369'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = gold ? '#6b4510' : '#3d4247';
            for (var i = -1; i <= 1; i++) { ctx.beginPath(); circ(ctx, i * w * 0.2, -h * 0.44, 1.8); ctx.fill(); }
            ctx.beginPath(); circ(ctx, -w * 0.1, -h * 0.39, 1.6); circ(ctx, w * 0.1, -h * 0.39, 1.6); ctx.fill();
            ctx.restore();
            if (gold) {
                for (var sp = 0; sp < 3; sp++) {
                    var a = k.rt * 2.4 + sp * 2.1;
                    ctx.fillStyle = 'rgba(255,231,163,' + (0.5 + 0.5 * Math.sin(k.rt * 6 + sp)) + ')';
                    ctx.beginPath(); circ(ctx, S.sx + Math.cos(a) * h * 0.5, S.sy + Math.sin(a) * h * 0.5, 2.4); ctx.fill();
                }
            }
            if (idle && !S.salted) {
                ctx.strokeStyle = 'rgba(255,231,163,' + (0.5 + 0.4 * Math.sin(k.rt * 5)) + ')'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(S.sx, S.sy, h * 0.62 + Math.sin(k.rt * 5) * 3, 0, TAU); ctx.stroke();
            }
        }
        // First-time guide: a dotted arc from the shaker to the first spoiling plate, with a moving dot.
        function drawGuide(k, ctx) {
            if (S.salted || S.ph !== 0 || S.mode !== 'play' || S.held) return;
            var s = null;
            for (var i = 0; i < S.slots.length; i++) if (S.slots[i].st === 'rot') { s = S.slots[i]; break; }
            if (!s) return;
            var g = S.g, x0 = g.restX, y0 = g.restY - g.shH * 0.5, x1 = s.x, y1 = s.y + g.dr * 0.2, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - g.dr * 1.2;
            ctx.save();
            ctx.setLineDash([5, 7]); ctx.lineDashOffset = -k.rt * 30;
            ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
            ctx.setLineDash([]);
            var p = (k.rt * 0.6) % 1, bx = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * mx + p * p * x1, by = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * my + p * p * y1;
            ctx.fillStyle = '#fff'; ctx.beginPath(); circ(ctx, bx, by, 9); ctx.fill();
            ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();
        }
        function drawProgress(k, ctx) {
            if (S.ph < 0 || S.mode === 'finale') return;
            var ic = ['🍲', '🥣', '🍯'][S.ph] || '🧂';
            pill(ctx, ic + ' ' + ar(Math.min(S.resolved, N[S.ph])) + ' / ' + ar(N[S.ph]), 62, 60, 13, 'rgba(40,14,6,0.62)', '#fff5d6', 'rgba(226,179,77,0.7)');
        }
        function drawFinale(k, ctx, W, H) {
            var g = S.g, ft = S.finT, a = clamp(ft / 0.6, 0, 1);
            ctx.fillStyle = 'rgba(20,10,4,' + 0.5 * a + ')'; ctx.fillRect(0, 0, W, H);
            var r = Math.min(g.land ? H * 0.12 : W * 0.16, 70), px = W / 2, py = g.land ? H - r * 0.9 : H * 0.7;
            var fake = { st: 'done', fill: 1, top: [], glow: 1 };
            ctx.save(); ctx.globalAlpha = a;
            var hl = ctx.createRadialGradient(px, py - r, 4, px, py - r, r * 3);
            hl.addColorStop(0, 'rgba(255,225,140,0.45)'); hl.addColorStop(1, 'rgba(255,225,140,0)');
            ctx.fillStyle = hl; ctx.fillRect(px - r * 3, py - r * 4, r * 6, r * 6);
            drawPot(k, ctx, fake, px, py, r);
            // salt grains falling in and vanishing
            for (var i = 0; i < 14; i++) {
                var o = (ft * 0.9 + i / 14) % 1, gx = px + Math.sin(i * 2.3) * r * 0.5, gy = py - r * 3.2 + o * r * 2.2;
                ctx.fillStyle = 'rgba(255,255,255,' + clamp((1 - o) * 1.4, 0, 1) + ')'; ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
            }
            ctx.restore();
            var bh = clamp(H * 0.17, 46, 68), y0 = Math.max(48 + bh / 2, H * 0.16);
            for (var b = 0; b < FIN.length; b++) {
                var fb = { s: FIN[b].s, ref: FIN[b].ref, tt: ft - 0.4 - b * 1.3, icon: b === 0 ? '🧂' : (b === 1 ? '✝️' : '💛') };
                verseBanner(ctx, k, fb, W / 2, y0 + b * (bh + 8), Math.min(W - 24, 480), 99);
            }
        }

        var k = createCore(host, data, api, {
            title: 'ملح الأرض', icon: '🧂',
            howto: { kind: 'drag', text: 'امسك الملّاحة 🧂 وحطها فوق الطبق وهزّها يمين وشمال (أو اضغط بسرعة) عشان الملح ينزل. وقّف أول ما المؤشر يدخل الأخضر!' },
            comboStep: 4, maxMult: 3, pad: [146.8, 220], lives: 3, factY: 0.82,
            rawMax: function (k) { return k.perfectRaw(TOTAL, HIT) + 3 * CLEAN + (k.qCount ? 2 : 0) * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) { S.gold = S.ph + 1; return REW[S.ph] || '✨'; },
            update: function (k, dt) {
                var i;
                S.modeT += dt;
                if (S.banner) { S.banner.tt += dt; if (S.banner.tt > 4.2) S.banner = null; }
                if (S.hint) { S.hint.t += dt; if (S.hint.t > 4.2) S.hint = null; }
                shakerUpdate(k, dt);
                grainsUpdate(k, dt);
                for (i = 0; i < S.slots.length; i++) {
                    var s = S.slots[i];
                    s.t += dt; s.sayT += dt;
                    if (s.glow > 0) s.glow = Math.max(0, s.glow - dt * 1.5);
                }
                if (S.mode !== 'play') return;
                if (S.ph === 0) upd1(k, dt); else if (S.ph === 1) upd2(k, dt); else upd3(k, dt);
                if (S.mode === 'play' && S.spawned >= N[S.ph] && S.resolved >= N[S.ph] && settled()) endPhase(k);
            },
            finale: function (k, dt) {
                S.finT += dt;
                shakerUpdate(k, dt);
                if (k.info.win && Math.random() < dt * 4) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.1, k.H * 0.4), 8, { colors: [C.goldL, '#ffffff', '#fff6c8'], grav: 100 });
            },
            down: function (k, p) {
                var g = S.g;
                S.held = true; S.lx = p.x; S.ly = p.y; S.segX = 0; S.segY = 0; S.dX = 0; S.dY = 0;
                if (S.mode === 'play' && p.y > g.tableY - g.dr * 3.6 && target(k)) bump(k, 0.55);
            },
            move: function (k, p) {
                if (!k.pdown || !S.held) return;
                var dx = p.x - S.lx, dy = p.y - S.ly;
                S.lx = p.x; S.ly = p.y;
                axis(k, dx, 'X'); axis(k, dy, 'Y');
            },
            up: function (k) { S.held = false; },
            draw: function (k, ctx, W, H) {
                var g = S.g, n = Math.max(0, S.ph), i, s;
                blit(ctx, bgFor(k, n), 0, 0);
                if (S.ph === 1) for (i = 0; i < S.slots.length; i++) drawPerson(k, ctx, S.slots[i]);
                blit(ctx, tableLayer(k), 0, 0);
                for (i = 0; i < S.slots.length; i++) {
                    s = S.slots[i];
                    if (S.ph === 0) drawPlate(k, ctx, s);
                    else if (S.ph === 1) drawBowl(k, ctx, s);
                    else drawPot(k, ctx, s, s.x, s.y, g.dr);
                }
                drawGrains(ctx);
                drawSpot(k, ctx);
                for (i = 0; i < S.slots.length; i++) {
                    s = S.slots[i];
                    if (S.ph === 0) { drawMeter1(k, ctx, s); drawRotTag(k, ctx, s); }
                    else if (S.ph === 1) { drawGauge(k, ctx, s); drawMood(k, ctx, s); }
                    else drawNeedTag(k, ctx, s);
                }
                drawGuide(k, ctx);
                if (S.mode === 'finale' && k.state !== 'play') drawFinale(k, ctx, W, H);
                drawShaker(k, ctx);
                if (S.banner) verseBanner(ctx, k, S.banner, W / 2, g.topY, Math.min(W - 24, 480), 4.2);
                if (S.hint) {
                    var ha = clamp(Math.min(S.hint.t / 0.3, (4.2 - S.hint.t) / 0.4), 0, 1);
                    ctx.save(); ctx.globalAlpha = ha;
                    tag(ctx, S.hint.s, W / 2, g.topY, Math.min(W * 0.9, 460), 15, 'rgba(40,14,6,0.86)', '#fff5d6', C.gold, W);
                    ctx.restore();
                }
                drawProgress(k, ctx);
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);
