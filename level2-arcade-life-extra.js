/*
 * level2-arcade-life-extra.js
 * Level 2 (مهارات الحياة والقيادة / جيل يصنع التغيير): the second canvas arcade of each station.
 *   discMix (0), davidRun (1), smartArrow (2), focusTime (3), roofFriends (4), wallGuard (5)
 * Three independent IIFEs on the shared kit (L1_ARCADE._kit). Loads after level2-arcade-life.js.
 */
/*
 * level2-arcade-life-extra.js (part A)
 * Level 2 (مهارات الحياة والقيادة / جيل يصنع التغيير) second canvas arcade per station.
 * Adds to the global L1_ARCADE, using the shared kit exposed by level1-arcade.js (L1_ARCADE._kit):
 *   discMix (station 0, «كلنا ميكس»), davidRun (station 1, «داود وجليات»)
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, missions, types, words, stones, taunts)
 * comes from the game's data; only generic UI strings live here. Plain global script, ES5,
 * no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt, emo = K.emo;
    var block = K.block, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var copticCross = K.copticCross, drawCross = K.drawCross;
    var figure = K.figure, createCore = K.createCore;
    var emojiSprite = K.emojiSprite;

    /* ============================================================ local helpers */
    // Exact best score for combo hits arriving in a fixed order (no sorting: the order is the plan's).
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
    function tint(hex, f) {
        var h = String(hex).replace('#', '');
        if (h.length !== 6) return hex;
        var out = '#';
        for (var i = 0; i < 3; i++) {
            var v = parseInt(h.substr(i * 2, 2), 16);
            v = f >= 0 ? v + (255 - v) * f : v * (1 + f);
            var s = Math.round(clamp(v, 0, 255)).toString(16);
            out += s.length < 2 ? '0' + s : s;
        }
        return out;
    }
    // Horizontally tiled layer: whole-pixel positions and copies overlapping by 1px, so the
    // smoothed (half-transparent) edge column of each copy never lets the sky show through.
    function tiled(ctx, c, off, y, W) {
        if (!c) return;
        var w = c._w, st = w - 1, x = Math.floor(-(((off % st) + st) % st));
        for (; x < W; x += st) ctx.drawImage(c, x, y, w, c._h);
    }
    // Periodic ridge (period w) filled a little past both tile edges, so tiled copies join without a gap.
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
    // Parchment speech bubble whose tail points at (x, y).
    function speech(ctx, s, x, y, maxW, size, W, a, who) {
        s = plain(s);
        if (!s) return;
        ctx.save();
        ctx.globalAlpha = a == null ? 1 : clamp(a, 0, 1);
        ctx.font = font(size, 800);
        var lines = K.wrap(ctx, s, maxW), w = 0, i;
        if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        if (who) { ctx.font = font(size * 0.8, 900); w = Math.max(w, ctx.measureText(plain(who)).width); }
        var lh = size * 1.4, bw = w + size * 1.6, bh = lines.length * lh + size * (who ? 1.9 : 0.9);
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
        if (who) { txt(ctx, plain(who), bx + bw / 2, by + size * 0.85, font(size * 0.8, 900), C.red); ty += size; }
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], bx + bw / 2, ty + i * lh, font(size, 800), C.ink);
        ctx.restore();
    }
    // Verse banner: «text» + reference, scales in and fades out over dur.
    function verseBanner(ctx, k, b, cx, cy, maxW, dur) {
        var a = b.tt < 0.35 ? eob(b.tt / 0.35) : clamp((dur - b.tt) / 0.5, 0, 1);
        if (a <= 0) return;
        var H = k.H, bw = Math.min(maxW, 480), bh = clamp(H * 0.17, 46, 68);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * clamp(a, 0, 1), 0.9 + 0.1 * clamp(a, 0, 1));
        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
        drawCross(ctx, bw / 2 - 16, 0, 9, C.red, k.dpr);
        if (b.icon) emo(ctx, b.icon, -bw / 2 + 18, 0, 18);
        block(ctx, '«' + b.s + '»', -2, b.ref ? -bh * 0.12 : 0, bw - 70, bh * 0.6, clamp(H * 0.048, 12, 16), 900, '#3c1a08', 2);
        if (b.ref) txt(ctx, b.ref, -2, bh * 0.31, font(11.5, 800), C.red);
        ctx.restore();
    }

    /* ======================================================================
     * A1. discMix -- كلنا ميكس (أنواع الشخصيات DISC)
     * A 6x6 board of tiles in the four DISC colours. Drag through 3+ touching
     * tiles of one colour to send them to the team the mission needs; they fall
     * and new tiles drop in. A chain of 5+ leaves a golden ✝️ tile («المسيح:
     * الشخصية الكاملة») that joins a chain of any colour. Each phase is a team
     * mission with a limited number of moves. Phase 1: one colour per tile.
     * Phase 2 (twist): «كلنا ميكس» -- two-colour tiles that fit either colour.
     * Phase 3: the mission also needs golden tiles (grow like Christ).
     * Data: types [{key, name, color, icon, traits[]}], christ {label, traits[4]},
     * missions [{title, text, roles{D,I,S,C}, need{D,I,S,C}, cross, moves}] x3,
     * questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.discMix = function (host, data, api) {
        data = data || {};
        var DEF = [['D', '#c0392b', '🦁'], ['I', '#e6a817', '🎉'], ['S', '#27ae60', '🕊️'], ['C', '#2e86c1', '🔍']];
        var src = (data.types || []).filter(function (t) { return t && t.key; }).slice(0, 4);
        var TY = [], i0;
        for (i0 = 0; i0 < 4; i0++) {
            var t0 = src[i0] || { key: DEF[i0][0] };
            TY.push({ key: plain(t0.key), name: plain(t0.name || t0.key), color: t0.color || DEF[i0][1], icon: t0.icon || DEF[i0][2], traits: strList(t0.traits), tc: 0 });
        }
        var christ = data.christ || {}, cLabel = plain(christ.label || ''), cTraits = strList(christ.traits);
        var DEFM = [{ need: [4, 4, 4, 4], cross: 0, moves: 14 }, { need: [5, 6, 5, 6], cross: 0, moves: 16 }, { need: [6, 6, 6, 6], cross: 2, moves: 20 }];
        var MS = [];
        for (i0 = 0; i0 < 3; i0++) {
            var m = (data.missions || [])[i0] || {}, dm = DEFM[i0], need = [], roles = [];
            for (var j0 = 0; j0 < 4; j0++) {
                var kk = TY[j0].key, nv = m.need && typeof m.need[kk] === 'number' ? m.need[kk] : dm.need[j0];
                need.push(Math.max(0, Math.round(nv)));
                roles.push(plain((m.roles && m.roles[kk]) || TY[j0].name));
            }
            MS.push({ title: plain(m.title || ''), text: plain(m.text || ''), need: need, roles: roles,
                cross: Math.max(0, Math.round(typeof m.cross === 'number' ? m.cross : dm.cross)),
                moves: Math.max(6, Math.round(m.moves || dm.moves)) });
        }
        var DUAL = [0, 0.18, 0.08], N = 6, R = 6, PT = 2, GOAL = 10, LEFT = 5, LEFTPT = 2;
        var U = 0, NG = 0;
        MS.forEach(function (ms) {
            for (var q = 0; q < 4; q++) if (ms.need[q] > 0) { U += ms.need[q]; NG++; }
            if (ms.cross > 0) { U += ms.cross; NG++; }
        });
        var S = { ph: -1, grid: [], chain: null, mask: 0, moves: 0, got: [0, 0, 0, 0], gotX: 0, active: false, busy: false,
            check: false, streak: 0, ghosts: [], ticker: null, bonusMoves: 0, bonusCross: 0, id: 0, done: [false, false, false, false, false],
            glow: 0, hint: 0, rays: 0 };

        function G(k) {
            var W = k.W, H = k.H, top = 50, land = W >= H * 1.15, cell, bx, by, px, py, pw, ph;
            if (land) {
                cell = Math.floor(Math.min((H - top - 10) / R, (W * 0.56 - 20) / N));
                var bw = cell * N, pw0 = clamp(W - bw - 48, 150, 380), tot = bw + 16 + pw0, x0 = Math.max(8, (W - tot) / 2);
                bx = x0; by = top + Math.max(0, (H - top - 10 - cell * R) / 2);
                px = x0 + bw + 16; py = top; pw = pw0; ph = H - top - 10;
            } else {
                cell = Math.floor(Math.min((W - 20) / N, (H * 0.58) / R));
                bx = (W - cell * N) / 2; by = H - cell * R - 10;
                px = 10; py = top; pw = W - 20; ph = by - top - 10;
            }
            return { W: W, H: H, land: land, cell: cell, bx: bx, by: by, bw: cell * N, bh: cell * R, px: px, py: py, pw: pw, ph: ph };
        }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H;
            S.g = g;
            S.bg = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, H, ['#1e1838', '#33224a', '#4a2a3a']); x.fillRect(0, 0, W, H);
                // church windows light: four coloured beams (one per type)
                for (var b = 0; b < 4; b++) {
                    var cx = W * (0.12 + b * 0.25);
                    var gr = x.createLinearGradient(cx, 0, cx + W * 0.08, H);
                    gr.addColorStop(0, mixA(TY[b].color, 0.22)); gr.addColorStop(1, mixA(TY[b].color, 0));
                    x.fillStyle = gr;
                    x.beginPath(); x.moveTo(cx - W * 0.03, 0); x.lineTo(cx + W * 0.03, 0); x.lineTo(cx + W * 0.14, H); x.lineTo(cx - W * 0.02, H); x.closePath(); x.fill();
                }
                for (var a = 0; a < 7; a++) {
                    var ax = W * (0.02 + a * 0.15), aw = W * 0.09;
                    x.fillStyle = 'rgba(226,179,77,0.06)'; x.beginPath(); x.arc(ax + aw / 2, H * 0.28, aw / 2, Math.PI, 0); x.lineTo(ax + aw, H * 0.95); x.lineTo(ax, H * 0.95); x.closePath(); x.fill();
                    copticCross(x, ax + aw / 2, H * 0.28, clamp(H * 0.025, 5, 10), 'rgba(226,179,77,0.18)');
                }
                // board tray
                x.fillStyle = 'rgba(0,0,0,0.35)'; rr(x, g.bx - 6, g.by - 4, g.bw + 12, g.bh + 12, 14); x.fill();
                x.fillStyle = 'rgba(28,16,34,0.92)'; rr(x, g.bx - 8, g.by - 8, g.bw + 16, g.bh + 16, 14); x.fill();
                x.strokeStyle = C.gold; x.lineWidth = 2; x.stroke();
                x.strokeStyle = 'rgba(226,179,77,0.35)'; x.lineWidth = 1; rr(x, g.bx - 4, g.by - 4, g.bw + 8, g.bh + 8, 11); x.stroke();
                for (var r = 0; r < R; r++) for (var c = 0; c < N; c++) {
                    x.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.08)';
                    rr(x, g.bx + c * g.cell + 2, g.by + r * g.cell + 2, g.cell - 4, g.cell - 4, g.cell * 0.18); x.fill();
                }
                // mission panel (parchment)
                x.fillStyle = 'rgba(0,0,0,0.3)'; rr(x, g.px + 3, g.py + 4, g.pw, g.ph, 14); x.fill();
                x.fillStyle = vgrad(x, g.py, g.py + g.ph, ['#fbf1d8', '#f2e2bb']); rr(x, g.px, g.py, g.pw, g.ph, 14); x.fill();
                x.strokeStyle = C.gold; x.lineWidth = 2; x.stroke();
                x.strokeStyle = 'rgba(142,31,31,0.35)'; x.lineWidth = 1; rr(x, g.px + 4, g.py + 4, g.pw - 8, g.ph - 8, 11); x.stroke();
            });
        }
        function newTile(col) {
            var M = MS[clamp(S.ph, 0, 2)], c = col, d = -1;
            if (c == null) {
                var w = [], tot = 0, q;
                for (q = 0; q < 4; q++) { w.push(1 + (S.got[q] < M.need[q] ? 0.7 : 0)); tot += w[q]; }
                var r = Math.random() * tot;
                for (c = 0; c < 3; c++) { r -= w[c]; if (r < 0) break; }
                if (Math.random() < DUAL[clamp(S.ph, 0, 2)]) { d = (c + 1 + Math.floor(Math.random() * 3)) % 4; }
            }
            return { c: c, d: d, oy: 0, vy: 0, sc: 1, land: 0, id: S.id++ };
        }
        function maskOf(t) { return t.c === 4 ? 15 : ((1 << t.c) | (t.d >= 0 ? (1 << t.d) : 0)); }
        // Is there a chain of 3+ in a colour the team still needs (any colour once only golden tiles are missing)?
        function hasMove() {
            var M = MS[clamp(S.ph, 0, 2)], want = 0, q0;
            for (q0 = 0; q0 < 4; q0++) if (S.got[q0] < M.need[q0]) want |= 1 << q0;
            if (!want) want = 15;
            for (var col = 0; col < 4; col++) {
                if (!(want & (1 << col))) continue;
                var seen = {}, bit = 1 << col;
                for (var r = 0; r < R; r++) for (var c = 0; c < N; c++) {
                    var t = S.grid[r][c];
                    if (!t || seen[r * N + c] || !(maskOf(t) & bit)) continue;
                    var stack = [[r, c]], n = 0;
                    seen[r * N + c] = 1;
                    while (stack.length) {
                        var p = stack.pop(); n++;
                        if (n >= 3) return true;
                        var nb = [[p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]];
                        for (var q = 0; q < 4; q++) {
                            var rr2 = nb[q][0], cc = nb[q][1];
                            if (rr2 < 0 || rr2 >= R || cc < 0 || cc >= N || seen[rr2 * N + cc]) continue;
                            var tt = S.grid[rr2][cc];
                            if (tt && (maskOf(tt) & bit)) { seen[rr2 * N + cc] = 1; stack.push([rr2, cc]); }
                        }
                    }
                }
            }
            return false;
        }
        function fillBoard(drop) {
            var tries = 0;
            do {
                S.grid = [];
                for (var r = 0; r < R; r++) {
                    var row = [];
                    for (var c = 0; c < N; c++) {
                        var t = newTile();
                        if (drop) { t.oy = -(R + 1) - (N - c) * 0.35; t.vy = 0; }
                        row.push(t);
                    }
                    S.grid.push(row);
                }
                tries++;
            } while (!hasMove() && tries < 30);
        }
        function reshuffle(k) {
            var tries = 0;
            do {
                for (var r = 0; r < R; r++) for (var c = 0; c < N; c++) {
                    var t = S.grid[r][c];
                    if (t && t.c !== 4) { var nt = newTile(); t.c = nt.c; t.d = nt.d; t.sc = 0.4; }
                }
                tries++;
            } while (!hasMove() && tries < 30);
            k.pop(S.g.bx + S.g.bw / 2, S.g.by + S.g.bh / 2, 'خلطنا البلاط 🔄', '#fff', 18);
            k.sfx('whoosh');
        }
        function center(r, c, oy) {
            var g = S.g;
            return { x: g.bx + c * g.cell + g.cell / 2, y: g.by + (r + (oy || 0)) * g.cell + g.cell / 2 };
        }
        function cellAt(p, strict) {
            var g = S.g, c = Math.floor((p.x - g.bx) / g.cell), r = Math.floor((p.y - g.by) / g.cell);
            if (c < 0 || c >= N || r < 0 || r >= R) return null;
            if (strict) {
                var ce = center(r, c), dx = p.x - ce.x, dy = p.y - ce.y;
                if (dx * dx + dy * dy > g.cell * g.cell * 0.2) return null;
            }
            return { r: r, c: c };
        }
        function chainMask() {
            var m = 15;
            for (var i = 0; i < S.chain.length; i++) m &= maskOf(S.grid[S.chain[i].r][S.chain[i].c]);
            return m;
        }
        // Pick the colour for a chain that fits several (dual / golden tiles): the one the team still needs most.
        function chooseColor(mask) {
            var M = MS[S.ph], best = -1, bestV = -1;
            for (var q = 0; q < 4; q++) {
                if (!(mask & (1 << q))) continue;
                var v = M.need[q] - S.got[q];
                if (v > bestV) { bestV = v; best = q; }
            }
            return best < 0 ? 0 : best;
        }
        function addToChain(k, cell) {
            S.chain.push(cell);
            var n = S.chain.length;
            try { k.audio.bell(523 * Math.pow(1.122, Math.min(n, 12)), 0.045); } catch (e) { /* ignore */ }
            var t = S.grid[cell.r][cell.c];
            t.sc = 1.18;
            if (n >= 5) { var p = center(cell.r, cell.c); k.emit(p.x, p.y, 4, { colors: [C.goldL, '#fff'], grav: 0, vmin: 20, vmax: 70, lmin: 0.25, lmax: 0.45 }); }
        }
        function tickerFor(col, hasCross) {
            if (hasCross && cTraits.length) return { s: '✝️ ' + cTraits[col % cTraits.length], c: C.gold, t: 0 };
            var T = TY[col];
            if (!T.traits.length) return null;
            return { s: T.key + ' ' + T.icon + ' ' + T.traits[(T.tc++) % T.traits.length], c: T.color, t: 0 };
        }
        function collect(k) {
            var ch = S.chain, n = ch.length, M = MS[S.ph], col = chooseColor(S.mask), i, crossN = 0;
            S.chain = null;
            S.moves--;
            for (i = 0; i < n; i++) if (S.grid[ch[i].r][ch[i].c].c === 4) crossN++;
            var rem = Math.max(0, M.need[col] - S.got[col]), useful = Math.min(n, rem);
            var remX = Math.max(0, M.cross - S.gotX), usefulX = Math.min(crossN, remX);
            S.got[col] += useful; S.gotX += usefulX;
            var last = ch[n - 1], lp = center(last.r, last.c), pts = PT * (useful + usefulX);
            // pop the tiles
            for (i = 0; i < n; i++) {
                var tc = S.grid[ch[i].r][ch[i].c], p = center(ch[i].r, ch[i].c);
                var cl = tc.c === 4 ? C.gold : TY[col].color;
                S.ghosts.push({ x: p.x, y: p.y, c: cl, t: -i * 0.035, gold: tc.c === 4 });
                k.emit(p.x, p.y, 6, { colors: [cl, tint(cl, 0.5), '#fff'], vmin: 50, vmax: 180, up: 60 });
                S.grid[ch[i].r][ch[i].c] = null;
            }
            if (pts > 0) {
                S.streak++;
                k.addScore(pts, lp.x, lp.y - S.g.cell * 0.6, TY[col].key + ' ', TY[col].color === '#e6a817' ? '#ffe7a3' : tint(TY[col].color, 0.55), 20);
                k.sfx(n >= 5 ? 'combo' : 'good', n);
                if (S.got[col] >= M.need[col] && M.need[col] > 0 && !S.done[col]) goalDone(k, col);
                if (M.cross > 0 && S.gotX >= M.cross && !S.done[4]) goalDone(k, 4);
            } else if (!(n >= 5 && S.gotX < M.cross)) {
                S.streak = 0;
                k.pop(lp.x, lp.y - S.g.cell * 0.6, 'الفريق مش محتاج ' + TY[col].key + ' دلوقتي', '#ffb0a0', 15);
                k.sfx('bad');
                k.shake(3, 0.15);
            }
            var lbl = n >= 7 ? 'أسطورة! 👑' : (n >= 5 ? 'نار! 🔥' : (n === 4 ? 'حلو!' : ''));
            if (lbl) k.pop(lp.x, lp.y - S.g.cell * 1.15, lbl, '#ffb347', n >= 7 ? 24 : 20);
            if (n >= 5) {
                // the golden tile: «المسيح: الشخصية الكاملة»
                var gt = newTile(4); gt.sc = 0;
                S.grid[last.r][last.c] = gt;
                k.glyphBurst(lp.x, lp.y, 7);
                k.emit(lp.x, lp.y, 22, { colors: [C.goldL, C.gold, '#fff'], up: 80 });
                k.shake(n >= 7 ? 8 : 5, 0.25);
                k.freeze(0.06);
                k.sfx('power');
                S.glow = 1;
                if (cLabel) k.pop(lp.x, lp.y + S.g.cell * 0.2, '✝️ ' + cLabel, C.goldL, 17);
            }
            var tk = tickerFor(col, crossN > 0);
            if (tk) S.ticker = tk;
            collapse();
            S.check = true;
        }
        function goalDone(k, q) {
            S.done[q] = true;
            var g = S.g, y = g.py + g.ph * 0.5;
            k.addScore(GOAL, g.px + g.pw / 2, y, '✔ ', '#9dffb0', 20);
            k.sfx('tier');
            k.fx(g.px + g.pw / 2, y, 18, q === 4 ? [C.goldL, C.gold, '#fff'] : [TY[q].color, C.goldL, '#fff']);
        }
        function collapse() {
            for (var c = 0; c < N; c++) {
                var write = R - 1, r;
                for (r = R - 1; r >= 0; r--) {
                    var t = S.grid[r][c];
                    if (!t) continue;
                    if (r !== write) { S.grid[write][c] = t; S.grid[r][c] = null; t.oy += r - write; }
                    write--;
                }
                for (r = write; r >= 0; r--) { var nt = newTile(); nt.oy = -(write + 1) - 0.15; S.grid[r][c] = nt; }
            }
        }
        function allMet() {
            var M = MS[S.ph];
            for (var q = 0; q < 4; q++) if (S.got[q] < M.need[q]) return false;
            return S.gotX >= M.cross;
        }
        function phaseDone(k, ok) {
            S.active = false; S.chain = null;
            var g = S.g, cx = g.bx + g.bw / 2, cy = g.by + g.bh / 2;
            if (ok) {
                var left = Math.min(S.moves, LEFT);
                k.pop(cx, cy - 20, 'الفريق كامل! 🎉', '#9dffb0', 24);
                if (left > 0) k.after(0.5, function () { k.addScore(left * LEFTPT, cx, cy + 16, 'حركات فاضلة ', C.goldL, 18); k.sfx('coin'); });
                k.sfx('tier');
                for (var q = 0; q < 4; q++) k.emit(cx + (q - 1.5) * g.cell, cy, 14, { colors: [TY[q].color, '#fff'], up: 120 });
            } else {
                k.pop(cx, cy, 'الحركات خلصت… الفريق ناقصه شوية', '#ffb0a0', 17);
                k.sfx('bad');
            }
            if (S.ph >= 2) {
                k.after(1.3, function () { k.finish({ title: ok ? 'فريق كامل على صورة المسيح! 🎨' : 'برافو! كلنا بنكمّل بعض 🎨', finaleT: 2.2 }); });
                return;
            }
            var n2 = S.ph + 1;
            k.after(1.5, function () { k.checkpoint(function () { startPhase(k, n2); }); });
        }
        function startPhase(k, n) {
            var M = MS[n];
            S.ph = n; S.active = false; S.chain = null; S.got = [0, 0, 0, 0]; S.gotX = 0; S.streak = 0;
            S.done = [M.need[0] <= 0, M.need[1] <= 0, M.need[2] <= 0, M.need[3] <= 0, M.cross <= 0];
            S.moves = M.moves + S.bonusMoves; S.bonusMoves = 0;
            fillBoard(true);
            if (S.bonusCross) {
                S.bonusCross = 0;
                var rr0 = 2 + Math.floor(Math.random() * 3), cc0 = 1 + Math.floor(Math.random() * 4), gt = newTile(4);
                gt.oy = S.grid[rr0][cc0].oy; S.grid[rr0][cc0] = gt;
            }
            k.phaseCard(n + 1, M.title || null);
            k.after(1.2, function () { k.fact(4.5); });
            k.after(2.5, function () { S.active = true; if (n === 0) S.hint = 6; });
        }
        function drawTile(ctx, k, t, x, y, s, inChain) {
            var sz = s * 0.86 * t.sc, h = sz / 2, rad = sz * 0.24, land = t.land > 0 ? Math.sin(t.land * Math.PI) * 0.12 : 0;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1 + land, 1 - land);
            if (t.c === 4) {
                var pul = 0.5 + 0.5 * Math.sin(k.rt * 4 + t.id);
                var gl = ctx.createRadialGradient(0, 0, sz * 0.1, 0, 0, sz * 0.85);
                gl.addColorStop(0, 'rgba(255,231,163,' + (0.55 + 0.3 * pul) + ')'); gl.addColorStop(1, 'rgba(255,231,163,0)');
                ctx.fillStyle = gl; ctx.beginPath(); circ(ctx, 0, 0, sz * 0.85); ctx.fill();
                var gg = ctx.createLinearGradient(0, -h, 0, h);
                gg.addColorStop(0, '#fff3c4'); gg.addColorStop(0.5, '#f0c75a'); gg.addColorStop(1, '#b07d1e');
                ctx.fillStyle = gg; rr(ctx, -h, -h, sz, sz, rad); ctx.fill();
                ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2; ctx.stroke();
                drawCross(ctx, 0, 0, sz * 0.3, '#8e1f1f', k.dpr);
            } else {
                var c1 = TY[t.c].color;
                ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -h + 1, -h + 3, sz, sz, rad); ctx.fill();
                ctx.save();
                rr(ctx, -h, -h, sz, sz, rad); ctx.clip();
                var g1 = ctx.createLinearGradient(0, -h, 0, h);
                g1.addColorStop(0, tint(c1, 0.35)); g1.addColorStop(0.55, c1); g1.addColorStop(1, tint(c1, -0.3));
                ctx.fillStyle = g1; ctx.fillRect(-h, -h, sz, sz);
                if (t.d >= 0) {
                    var c2 = TY[t.d].color, g2 = ctx.createLinearGradient(0, -h, 0, h);
                    g2.addColorStop(0, tint(c2, 0.35)); g2.addColorStop(0.55, c2); g2.addColorStop(1, tint(c2, -0.3));
                    ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(h, -h); ctx.lineTo(h, h); ctx.lineTo(-h, h); ctx.closePath(); ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h, -h); ctx.lineTo(-h, h); ctx.stroke();
                }
                ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ell(ctx, -h * 0.2, -h * 0.55, h * 0.75, h * 0.3); ctx.fill();
                ctx.restore();
                ctx.strokeStyle = inChain ? '#ffffff' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = inChain ? 2.6 : 1.2;
                rr(ctx, -h, -h, sz, sz, rad); ctx.stroke();
                if (t.d >= 0) {
                    txt(ctx, TY[t.c].key, -h * 0.38, -h * 0.36, font(sz * 0.3, 900), '#fff', 'center', 2.5, 'rgba(0,0,0,0.35)');
                    txt(ctx, TY[t.d].key, h * 0.38, h * 0.38, font(sz * 0.3, 900), '#fff', 'center', 2.5, 'rgba(0,0,0,0.35)');
                } else {
                    txt(ctx, TY[t.c].key, 0, -sz * 0.08, font(sz * 0.4, 900), '#fff', 'center', 3, 'rgba(0,0,0,0.35)');
                    var es = Math.round(clamp(s * 0.19, 9, 18)), sp = emojiSprite(TY[t.c].icon, es, k.dpr), ew = sp._w * t.sc, eh = sp._h * t.sc;
                    ctx.drawImage(sp, -ew / 2, sz * 0.24 - eh / 2, ew, eh);
                }
            }
            ctx.restore();
        }
        function drawPanel(ctx, k, g) {
            var M = MS[clamp(S.ph, 0, 2)], x = g.px, w = g.pw, y = g.py, h = g.ph, pad = 10, cx = x + w / 2;
            var tfs = clamp(h * 0.065, 13, 18), title = M.title;
            var yy = y + pad + tfs * 0.7;
            if (title) { txt(ctx, title, cx, yy, font(tfs, 900), C.red); yy += tfs * 0.9; }
            var textH = clamp(h * 0.17, 24, 46);
            if (M.text) { block(ctx, M.text, cx, yy + textH / 2, w - pad * 2.4, textH, clamp(h * 0.045, 11, 14), 700, C.ink, 2); yy += textH + 4; }
            // goal rows
            var rows = [], q;
            for (q = 0; q < 4; q++) if (M.need[q] > 0) rows.push(q);
            if (M.cross > 0) rows.push(4);
            var footH = clamp(h * 0.2, 40, 58), avail = y + h - pad - footH - yy, rh = clamp(avail / Math.max(1, rows.length), 18, 34);
            for (var i = 0; i < rows.length; i++) {
                q = rows[i];
                var ry = yy + rh * i + rh / 2, got = q === 4 ? S.gotX : S.got[q], need = q === 4 ? M.cross : M.need[q];
                var col = q === 4 ? C.gold : TY[q].color, done = got >= need, ms = Math.min(rh * 0.78, 24);
                var mx = x + w - pad - ms / 2;
                // mini tile
                ctx.fillStyle = col; rr(ctx, mx - ms / 2, ry - ms / 2, ms, ms, ms * 0.25); ctx.fill();
                if (q === 4) drawCross(ctx, mx, ry, ms * 0.32, C.red, k.dpr);
                else txt(ctx, TY[q].key, mx, ry + 1, font(ms * 0.55, 900), '#fff');
                // role + progress bar
                var lab = q === 4 ? (cLabel || '✝️') : M.roles[q], bx0 = x + pad + 34, bw0 = mx - ms / 2 - 8 - bx0;
                ctx.fillStyle = 'rgba(43,23,11,0.12)'; rr(ctx, bx0, ry - rh * 0.36, bw0, rh * 0.72, rh * 0.2); ctx.fill();
                var fr = clamp(got / Math.max(1, need), 0, 1);
                if (fr > 0) { ctx.fillStyle = mixA(col === C.gold ? '#e2b34d' : col, done ? 0.55 : 0.3); rr(ctx, bx0 + bw0 * (1 - fr), ry - rh * 0.36, bw0 * fr, rh * 0.72, rh * 0.2); ctx.fill(); }
                block(ctx, lab, bx0 + bw0 / 2, ry + 1, bw0 - 10, rh * 0.7, clamp(rh * 0.42, 10, 14), 800, done ? '#1d5a2c' : C.ink, 1, 'right');
                txt(ctx, done ? '✔' : ar(Math.min(got, need)) + ' من ' + ar(need), x + pad + 16, ry + 1, font(clamp(rh * 0.38, 10, 14), 900), done ? '#1d7a34' : C.red);
            }
            // footer: moves + streak, or the trait ticker
            var fy = y + h - pad - footH / 2;
            ctx.strokeStyle = 'rgba(142,31,31,0.25)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x + pad, fy - footH / 2); ctx.lineTo(x + w - pad, fy - footH / 2); ctx.stroke();
            if (S.ticker && S.ticker.t < 3.2) {
                var ta = S.ticker.t < 0.25 ? S.ticker.t / 0.25 : clamp((3.2 - S.ticker.t) / 0.4, 0, 1);
                ctx.save(); ctx.globalAlpha = ta;
                ctx.fillStyle = mixA(S.ticker.c === C.gold ? '#e2b34d' : S.ticker.c, 0.16); rr(ctx, x + pad, fy - footH * 0.42, w - pad * 2, footH * 0.84, 10); ctx.fill();
                block(ctx, S.ticker.s, cx, fy, w - pad * 3, footH * 0.8, clamp(footH * 0.3, 11, 15), 800, '#3c1a08', 2);
                ctx.restore();
            } else {
                var low = S.moves <= 3, mb = low ? 1 + 0.06 * Math.sin(k.rt * 10) : 1;
                ctx.save(); ctx.translate(x + w * 0.66, fy); ctx.scale(mb, mb);
                txt(ctx, 'الحركات: ' + ar(Math.max(0, S.moves)), 0, 0, font(clamp(footH * 0.36, 13, 19), 900), low ? '#c0392b' : C.ink);
                ctx.restore();
                if (S.streak > 1) txt(ctx, '🔥 ' + ar(S.streak), x + w * 0.2, fy, font(clamp(footH * 0.32, 12, 17), 900), '#c0602b');
            }
        }

        var k = createCore(host, data, api, {
            title: 'كلنا ميكس', icon: '🎨',
            howto: { kind: 'drag', text: 'اسحب صباعك على ٣ بلاطات أو أكتر جنب بعض من نفس اللون، وكمّل اللي الفريق محتاجه. سلسلة ٥ بتعمل بلاطة دهبية ✝️ تدخل مع أي لون!' },
            lives: 0, comboStep: 4, maxMult: 1, pad: [146.8, 220], factY: 0.79,
            rawMax: function (k) { return PT * U + GOAL * NG + 3 * LEFT * LEFTPT + 2 * k.askBonus; },
            init: function (k) { layout(k); fillBoard(false); S.moves = MS[0].moves; },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) { S.bonusMoves += 3; S.bonusCross = 1; return '✝️ +٣ حركات وبلاطة دهبية'; },
            update: function (k, dt) {
                var r, c, t, falling = false;
                S.glow = Math.max(0, S.glow - dt * 1.2);
                S.rays += dt;
                if (S.hint > 0) S.hint -= dt;
                if (S.ticker) S.ticker.t += dt;
                for (r = 0; r < R; r++) for (c = 0; c < N; c++) {
                    t = S.grid[r] && S.grid[r][c];
                    if (!t) continue;
                    if (t.oy < 0) {
                        falling = true;
                        t.vy += 46 * dt; t.oy += t.vy * dt;
                        if (t.oy >= 0) { t.oy = 0; if (t.vy > 5) t.land = 1; t.vy = 0; }
                    }
                    if (t.land > 0) t.land = Math.max(0, t.land - dt * 5);
                    var inC = false;
                    if (S.chain) for (var i = 0; i < S.chain.length; i++) if (S.chain[i].r === r && S.chain[i].c === c) { inC = true; break; }
                    var target = inC ? 1.1 : 1;
                    t.sc += (target - t.sc) * Math.min(1, dt * 12);
                }
                for (var gi = S.ghosts.length - 1; gi >= 0; gi--) { S.ghosts[gi].t += dt; if (S.ghosts[gi].t > 0.35) S.ghosts.splice(gi, 1); }
                S.busy = falling;
                if (S.chain && !k.pdown) S.chain = null;
                if (S.check && !falling && S.active) {
                    S.check = false;
                    if (allMet()) phaseDone(k, true);
                    else if (S.moves <= 0) phaseDone(k, false);
                    else if (!hasMove()) reshuffle(k);
                }
            },
            finale: function (k, dt) {
                if (k.info.win && Math.random() < dt * 8) {
                    var q = Math.floor(rand(0, 4));
                    k.emit(rand(0, k.W), k.H * 0.3, 3, { colors: [TY[q].color, C.goldL, '#fff'], grav: 80, up: 40 });
                }
            },
            down: function (k, p) {
                S.chain = null;
                if (!S.active || S.busy || S.moves <= 0) return;
                var cl = cellAt(p, false);
                if (!cl || !S.grid[cl.r][cl.c]) return;
                S.chain = [];
                addToChain(k, cl);
                S.mask = chainMask();
                S.hint = Math.min(S.hint, 1);
            },
            move: function (k, p) {
                if (!S.chain || !k.pdown) return;
                var cl = cellAt(p, true);
                if (!cl) return;
                var n = S.chain.length, last = S.chain[n - 1];
                if (cl.r === last.r && cl.c === last.c) return;
                if (n >= 2 && cl.r === S.chain[n - 2].r && cl.c === S.chain[n - 2].c) {
                    S.chain.pop(); S.mask = chainMask(); k.sfx('tick'); return;
                }
                if (Math.abs(cl.r - last.r) + Math.abs(cl.c - last.c) !== 1) return;
                for (var i = 0; i < n; i++) if (S.chain[i].r === cl.r && S.chain[i].c === cl.c) return;
                var t = S.grid[cl.r][cl.c];
                if (!t || t.oy < 0) return;
                var nm = S.mask & maskOf(t);
                if (!nm) return;
                S.mask = nm;
                addToChain(k, cl);
            },
            up: function (k, p, cancel) {
                if (!S.chain) return;
                if (!cancel && S.active && S.chain.length >= 3) collect(k);
                else { if (S.chain.length > 1) k.pop(S.g.bx + S.g.bw / 2, S.g.by - 2, 'محتاج ٣ على الأقل', '#ffe7a3', 14); S.chain = null; }
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, r, c, t, p, i;
                blit(ctx, S.bg, 0, 0);
                if (S.glow > 0) {
                    var gx = ctx.createRadialGradient(g.bx + g.bw / 2, g.by + g.bh / 2, 10, g.bx + g.bw / 2, g.by + g.bh / 2, g.bw * 0.8);
                    gx.addColorStop(0, 'rgba(255,231,163,' + S.glow * 0.35 + ')'); gx.addColorStop(1, 'rgba(255,231,163,0)');
                    ctx.fillStyle = gx; ctx.fillRect(g.bx - 20, g.by - 20, g.bw + 40, g.bh + 40);
                }
                // tiles (clipped to the tray so the falling ones slide in from the top edge)
                ctx.save();
                ctx.beginPath(); ctx.rect(g.bx - 6, g.by - 6, g.bw + 12, g.bh + 12); ctx.clip();
                var inChain = {};
                if (S.chain) for (i = 0; i < S.chain.length; i++) inChain[S.chain[i].r * N + S.chain[i].c] = 1;
                for (r = 0; r < R; r++) for (c = 0; c < N; c++) {
                    t = S.grid[r] && S.grid[r][c];
                    if (!t) continue;
                    p = center(r, c, t.oy);
                    drawTile(ctx, k, t, p.x, p.y, g.cell, !!inChain[r * N + c]);
                }
                for (i = 0; i < S.ghosts.length; i++) {
                    var gh = S.ghosts[i];
                    if (gh.t < 0) continue;
                    var ga = 1 - gh.t / 0.35, gs = g.cell * (0.45 + eo(gh.t / 0.35) * 0.35);
                    ctx.globalAlpha = clamp(ga, 0, 1);
                    ctx.strokeStyle = gh.c; ctx.lineWidth = 4 * ga + 1;
                    ctx.beginPath(); circ(ctx, gh.x, gh.y, gs); ctx.stroke();
                    ctx.globalAlpha = 1;
                }
                ctx.restore();
                // the chain line
                if (S.chain && S.chain.length) {
                    var single = -1;
                    for (i = 0; i < 4; i++) if (S.mask === (1 << i)) single = i;
                    var lc = single >= 0 ? TY[single].color : C.gold;
                    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                    for (var pass = 0; pass < 2; pass++) {
                        ctx.strokeStyle = pass ? lc : 'rgba(255,255,255,0.9)';
                        ctx.lineWidth = g.cell * (pass ? 0.13 : 0.2);
                        ctx.beginPath();
                        for (i = 0; i < S.chain.length; i++) {
                            p = center(S.chain[i].r, S.chain[i].c);
                            if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
                        }
                        if (k.pdown && k.px >= 0) ctx.lineTo(k.px, k.py);
                        ctx.stroke();
                    }
                    for (i = 0; i < S.chain.length; i++) {
                        p = center(S.chain[i].r, S.chain[i].c);
                        ctx.fillStyle = '#fff'; ctx.beginPath(); circ(ctx, p.x, p.y, g.cell * 0.09); ctx.fill();
                    }
                    var n = S.chain.length;
                    if (n >= 2) {
                        var lp = center(S.chain[n - 1].r, S.chain[n - 1].c);
                        chip(ctx, ar(n) + (n >= 5 ? ' ✝️' : ''), lp.x, lp.y - g.cell * 0.62, clamp(g.cell * 0.24, 11, 15), n >= 5 ? C.gold : 'rgba(20,10,30,0.85)', n >= 5 ? C.redD : '#fff', '#fff');
                    }
                }
                drawPanel(ctx, k, g);
                if (S.hint > 0 && S.active) {
                    ctx.globalAlpha = clamp(S.hint, 0, 1);
                    var hx = g.bx + g.bw / 2, hy = g.by + g.bh * 0.5;
                    chip(ctx, 'اسحب على ٣ بلاطات من نفس اللون 👆', hx, hy, clamp(g.cell * 0.28, 12, 16), 'rgba(20,10,30,0.88)', '#fff', C.gold);
                    ctx.globalAlpha = 1;
                }
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };

    /* ======================================================================
     * A2. davidRun -- داود وجليات (١ صم ١٧ ، اقبل نفسك)
     * Young David runs through the valley of Elah (وادي البطم). Tap to jump,
     * hold for a high jump. Discouraging words stand in the way as dark slabs
     * (jump over them); smooth stones from the brook float above the path, each
     * with a truth God says about you (jump to collect, 5 in all; a missed one
     * comes back). Phase 1: his brothers and Saul. Phase 2: comparison and
     * bullying -- some words fly at head height (stay on the ground) and Saul's
     * armour floats by (don't take it: be yourself, 1 Sam 17:39). Phase 3: the
     * sling -- hold to whirl, release when the needle is in the gold, hit Goliath
     * on the forehead. Data: words [[...], [...]] (string or {t, who}), stones
     * [{t, short, ref}] x5, armor {label, text, ref}, taunts[], reply {t, ref},
     * victory {t, ref}, questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.davidRun = function (host, data, api) {
        data = data || {};
        function normW(list) {
            return (list || []).map(function (w) {
                if (typeof w === 'string') return w ? { t: w, who: '' } : null;
                return w && w.t ? { t: plain(w.t), who: plain(w.who || '') } : null;
            }).filter(Boolean);
        }
        var WD = [normW(data.words && data.words[0]), normW(data.words && data.words[1])];
        if (!WD[0].length) WD[0] = [{ t: '…', who: '' }];
        if (!WD[1].length) WD[1] = WD[0];
        var ST = (data.stones || []).map(function (s) {
            return s && s.t ? { t: plain(s.t), short: plain(s.short || s.t), ref: plain(s.ref || '') } : null;
        }).filter(Boolean);
        var armor = data.armor || {}, taunts = strList(data.taunts), reply = data.reply || {}, victory = data.victory || {};
        var NST = 5, PASS = 5, STONE = 8, HIT = 60, SPARE = 8;
        var PH = [{ n: 8, st: 2, armor: 0, fly: 0, tall: 3, sp: 3.2, gap: 1.45 }, { n: 10, st: 3, armor: 2, fly: 3, tall: 3, sp: 3.7, gap: 1.22 }];
        // fixed plan: word / stone / armour order for both run phases (so the best score is exact)
        var PLAN = [[], []], wi = [0, 0], si = 0;
        (function () {
            for (var p = 0; p < 2; p++) {
                var P = PH[p], kinds = [], q;
                for (q = 0; q < P.n; q++) kinds.push(q < P.tall ? 'tall' : (q < P.tall + P.fly ? 'fly' : 'low'));
                kinds = shuffle(kinds);
                // ease in: the first two words are low slabs
                for (q = 0; q < 2; q++) if (kinds[q] !== 'low') { for (var z = 2; z < kinds.length; z++) if (kinds[z] === 'low') { var tmp = kinds[q]; kinds[q] = kinds[z]; kinds[z] = tmp; break; } }
                var words = shuffle(WD[p]), items = [];
                for (q = 0; q < P.n; q++) { var w = words[q % words.length]; items.push({ type: 'word', want: kinds[q], t: w.t, who: w.who }); }
                // stones and armour spread through the phase (never first)
                var extra = [];
                for (q = 0; q < P.st; q++) extra.push({ type: 'stone' });
                for (q = 0; q < P.armor; q++) extra.push({ type: 'armor' });
                extra = shuffle(extra);
                var step = items.length / (extra.length + 1);
                for (q = extra.length - 1; q >= 0; q--) items.splice(Math.round(step * (q + 1)), 0, extra[q]);
                PLAN[p] = items;
            }
        })();
        var SEQ = [];
        PLAN.forEach(function (pl) { pl.forEach(function (it) { SEQ.push(it.type === 'stone' ? STONE : PASS); }); });

        var S = { ph: -1, mode: 'run', plan: [], items: [], planT: 0, active: false, dist: 0, sp: 0,
            lift: 0, vy: 0, air: false, holdT: 0, buf: 0, inv: 0, heavy: 0, squash: 0, walk: 0, keyHeld: false,
            stones: 0, got: 0, banner: null, say: [], firstFly: true, firstArmor: true, id: 0, hint: 0,
            gol: null, gauge: false, whirl: false, whirlT: 0, needle: -1, zone: 0.15, shot: null, fall: 0, tauntI: 0, won: false, dust: 0 };

        function G(k) {
            var W = k.W, H = k.H, dh = clamp(H * 0.24, 56, 130);
            if (W < H) dh = clamp(Math.min(H * 0.2, W * 0.22), 56, 120);
            var gy = Math.round(H * 0.8);
            return { W: W, H: H, dh: dh, gy: gy, xd: W * (W < H ? 0.86 : 0.78), gh: clamp(H * 0.6, 150, 300), fs: clamp(dh * 0.15, 11, 15) };
        }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H, dpr = k.dpr;
            S.g = g;
            S.sky = layer(W, H, dpr, function (x) {
                x.fillStyle = vgrad(x, 0, g.gy, ['#6fb4e6', '#a9d6f2', '#f6e2b8']); x.fillRect(0, 0, W, g.gy);
                var sg = x.createRadialGradient(W * 0.86, H * 0.16, 2, W * 0.86, H * 0.16, H * 0.26);
                sg.addColorStop(0, 'rgba(255,240,190,0.9)'); sg.addColorStop(1, 'rgba(255,220,150,0)');
                x.fillStyle = sg; x.fillRect(0, 0, W, H * 0.5);
                x.fillStyle = '#fff3c6'; x.beginPath(); circ(x, W * 0.86, H * 0.16, H * 0.045); x.fill();
            });
            S.far = layer(W, g.gy, dpr, function (x) {
                ridgeFill(x, W, g.gy - H * 0.22, H * 0.1, 11, 3, g.gy, '#b9a173');
                ridgeFill(x, W, g.gy - H * 0.2, H * 0.08, 11, 3, g.gy, '#c4ae84');
                var r = seeded(5);
                for (var i = 0; i < 5; i++) {
                    // the camps on the hills (1 Sam 17:3)
                    var tx = W * (0.1 + i * 0.2 + r() * 0.06), ty = g.gy - H * 0.3 + r() * H * 0.04;
                    x.fillStyle = i % 2 ? '#e9dcc0' : '#d6c3a0';
                    x.beginPath(); x.moveTo(tx - 9, ty + 7); x.lineTo(tx, ty - 6); x.lineTo(tx + 9, ty + 7); x.closePath(); x.fill();
                    x.fillStyle = 'rgba(80,50,20,0.5)'; x.fillRect(tx - 1, ty + 1, 2, 6);
                }
            });
            S.near = layer(W, g.gy, dpr, function (x) {
                ridgeFill(x, W, g.gy - H * 0.08, H * 0.07, 23, 3, g.gy, '#8f9a52');
                var r = seeded(9);
                for (var i = 0; i < 6; i++) {
                    // terebinth (البطم) trees, drawn wrapped so the tile edges stay seamless
                    var tx0 = W * (0.04 + i / 6 + r() * 0.08), ty = g.gy - H * 0.06 - r() * H * 0.03, s = H * (0.05 + r() * 0.03);
                    for (var wr = -1; wr <= 1; wr++) {
                        var tx = tx0 + wr * W;
                        x.fillStyle = '#5a3d22'; x.fillRect(tx - s * 0.08, ty - s * 0.6, s * 0.16, s * 0.7);
                        x.fillStyle = i % 2 ? '#4e6b2c' : '#5d7a33';
                        x.beginPath(); ell(x, tx, ty - s * 0.85, s * 0.7, s * 0.45); ell(x, tx - s * 0.4, ty - s * 0.7, s * 0.4, s * 0.3); ell(x, tx + s * 0.4, ty - s * 0.72, s * 0.42, s * 0.3); x.fill();
                    }
                }
            });
            S.ground = layer(W, H - g.gy, dpr, function (x) {
                var h = H - g.gy;
                x.fillStyle = vgrad(x, 0, h, ['#d9b47a', '#c49a5a']); x.fillRect(0, 0, W, h);
                x.fillStyle = '#a3854e'; x.fillRect(0, 0, W, 3);
                // the brook at the bottom of the valley
                var by = h * 0.62;
                x.fillStyle = vgrad(x, by, h, ['#5fb3d9', '#2f7fb0']); x.fillRect(0, by, W, h - by);
                x.fillStyle = 'rgba(255,255,255,0.35)';
                var r = seeded(3);
                for (var i = 0; i < 18; i++) { x.fillRect(r() * W, by + 4 + r() * (h - by - 8), 10 + r() * 16, 1.5); }
                // pebbles and grass tufts on the path
                for (var j = 0; j < 40; j++) {
                    x.fillStyle = j % 3 ? 'rgba(120,85,45,0.35)' : 'rgba(235,225,205,0.7)';
                    x.beginPath(); ell(x, r() * W, 6 + r() * (by - 10), 1.5 + r() * 2.5, 1 + r() * 1.6); x.fill();
                }
                x.strokeStyle = '#6f8a3a'; x.lineWidth = 1.4;
                for (var q = 0; q < 14; q++) { var gx = r() * W; x.beginPath(); x.moveTo(gx, 4); x.lineTo(gx - 3, -3); x.moveTo(gx, 4); x.lineTo(gx + 1, -5); x.moveTo(gx, 4); x.lineTo(gx + 4, -2); x.stroke(); }
            });
        }
        function speedNow() { return S.ph >= 0 && S.ph < 2 ? PH[S.ph].sp : 0; }
        function startPhase(k, n) {
            S.ph = n; S.active = false; S.items = []; S.plan = PLAN[n].slice(); S.planT = 0.4;
            k.phaseCard(n + 1);
            k.after(1.2, function () { k.fact(5.5); });
            k.after(2.4, function () { S.active = true; if (n === 0) S.hint = 5; });
        }
        function spawn(k, it) {
            var g = S.g, ctx = k.ctx, o = { type: it.type, id: S.id++, st: 'on', t: 0, who: it.who || '', s: it.t || '' };
            if (it.type === 'word') {
                ctx.font = font(g.fs, 800);
                var tw = ctx.measureText(plain(o.s)).width / g.dh, kind = it.want;
                if (kind === 'low' && tw > 0.62) kind = 'tall';
                o.kind = kind;
                if (kind === 'low') { o.w = clamp(tw + 0.16, 0.42, 0.7); o.h = 0.42; o.y0 = 0; }
                else if (kind === 'tall') { o.w = clamp(tw / 2 + 0.2, 0.42, 0.62); o.h = 0.85; o.y0 = 0; }
                else { o.w = clamp(tw + 0.3, 0.6, 1.4); o.h = 0.42; o.y0 = 1.02; }
            } else if (it.type === 'stone') {
                o.kind = 'stone'; o.w = 0.3; o.h = 0.3; o.y0 = 1.08;
                o.st0 = ST.length ? ST[si % ST.length] : null; si++;
            } else {
                o.kind = 'armor'; o.w = 0.42; o.h = 0.46; o.y0 = 0.98;
            }
            o.x = -o.w / 2 - 0.4;
            S.items.push(o);
            if (o.kind === 'fly' && S.firstFly) { S.firstFly = false; k.pop(g.W * 0.5, g.gy - g.dh * 1.9, 'كلام طاير… اثبت مكانك! ✋', '#fff', 17); }
            if (o.kind === 'armor' && S.firstArmor) { S.firstArmor = false; o.first = true; }
            return o;
        }
        function addSay(s, x, y, dur, who) { if (plain(s)) S.say.push({ s: s, x: x, y: y, t: 0, dur: dur || 3.4, who: who }); }
        function davidBox() { var xd = S.g.xd / S.g.dh; return { x0: xd - 0.09, x1: xd + 0.09, y0: S.lift, y1: S.lift + 0.9 }; }
        function overlap(b, o, padX, padY) {
            return b.x1 > o.x - o.w / 2 + padX && b.x0 < o.x + o.w / 2 - padX && b.y1 > o.y0 + padY && b.y0 < o.y0 + o.h - padY;
        }
        function jump(k) {
            if (S.mode !== 'run' || !S.active) return;
            if (!S.air) {
                S.air = true; S.vy = 6 * (S.heavy > 0 ? 0.74 : 1); S.holdT = 0; S.buf = 0;
                k.sfx('jump');
                var g = S.g;
                k.emit(g.xd, g.gy, 6, { colors: ['#d9b47a', '#c49a5a', '#fff3d8'], grav: 200, up: 30, vmin: 30, vmax: 90, rmin: 1.5, rmax: 3 });
            } else S.buf = 0.14;
        }
        function hitWord(k, o) {
            var g = S.g, px = o.x * g.dh, py = g.gy - (o.y0 + o.h / 2) * g.dh;
            o.st = 'hit'; o.t = 0;
            k.emit(px, py, 18, { kind: 1, colors: ['#3a2a44', '#5a4466', '#9d8aa8'], grav: 300, vmin: 80, vmax: 220 });
            S.inv = 1.1;
            if (k.loseLife(g.xd, g.gy - g.dh * 1.3, 'ما تصدقهاش! 🚫') <= 0) {
                k.finish({ lose: true, title: 'ولا يهمك… ما تصدقش الكلام ده وجرّب تاني', finaleT: 1.3 });
            }
        }
        function takeStone(k, o) {
            var g = S.g, px = o.x * g.dh, py = g.gy - (o.y0 + o.h / 2) * g.dh;
            o.st = 'got'; o.t = 0; S.stones++; S.got++;
            k.hit(STONE, px, py - 24, { text: '🪨 ' });
            k.fx(px, py, 20, [C.goldL, '#e8e4da', '#fff']);
            k.glyphBurst(px, py, 4);
            k.sfx('coin');
            if (o.st0) S.banner = { s: o.st0.t, ref: o.st0.ref, icon: '🪨', tt: 0 };
        }
        function takeArmor(k, o) {
            var g = S.g;
            o.st = 'got'; o.t = 0; S.heavy = 3.5;
            k.breakCombo();
            k.sfx('thud');
            k.shake(4, 0.2);
            k.pop(g.xd, g.gy - g.dh * 1.5, 'تقيل! مش مقاسي 😓', '#ffe7a3', 17);
            if (armor.text) S.banner = { s: plain(armor.text), ref: plain(armor.ref || ''), icon: '🛡️', tt: 0 };
        }
        function passed(k, o) {
            var g = S.g;
            o.st = 'done';
            if (o.kind === 'stone') {
                S.plan.push({ type: 'stone' }); si--;
                k.breakCombo();
                k.pop(g.xd - g.dh * 0.6, g.gy - g.dh * 1.6, 'الحجر فاتك… هيرجع تاني', '#fff', 14);
            } else {
                k.hit(PASS, g.xd, g.gy - g.dh * 1.25, { size: 16, pitch: S.got });
            }
        }
        function startFinal(k) {
            S.ph = 2; S.mode = 'final'; S.active = false; S.items = []; S.keyHeld = false;
            if (S.stones < 1) S.stones = 1;
            S.gol = { x: -0.25, tx: 0.16, hit: 0 };
            k.phaseCard(3);
            k.sfx('horn');
            k.after(2.4, function () {
                if (reply.t) addSay(plain(reply.t) + (reply.ref ? ' ' + plain(reply.ref) : ''), S.g.xd, S.g.gy - S.g.dh * 1.15, 3.8, 'داود');
            });
            k.after(5.4, function () { S.gauge = true; S.active = true; });
        }
        function golHead() {
            var g = S.g, gx = g.W * S.gol.x + g.W * 0.06;
            return { x: gx + g.gh * 0.03, y: g.gy - g.gh * 0.86, r: g.gh * 0.06, gx: gx };
        }
        function fire(k) {
            var g = S.g, pos = S.needle, ok = Math.abs(pos) <= S.zone, hd = golHead();
            S.whirl = false; S.stones--;
            var sx = g.xd - g.dh * 0.1, sy = g.gy - g.dh * 1.05;
            var ty = ok ? hd.y : hd.y + (pos > 0 ? -1 : 1) * g.gh * (0.25 + Math.abs(pos) * 0.35);
            var tx = ok ? hd.x : hd.x - g.W * 0.25;
            S.shot = { sx: sx, sy: sy, tx: tx, ty: ty, t: 0, dur: ok ? 0.42 : 0.62, ok: ok };
            k.sfx('whoosh');
        }
        function shotLand(k) {
            var g = S.g, sh = S.shot, hd = golHead();
            S.shot = null;
            if (sh.ok) {
                S.won = true; S.gauge = false; S.active = false; S.mode = 'down'; S.fall = 0;
                k.freeze(0.12); k.shake(12, 0.5); k.flash('255,255,255', 0.35);
                k.sfx('thud'); k.vibrate(90);
                k.fx(hd.x, hd.y, 30, [C.goldL, '#fff', '#d6d0c4']);
                k.glyphBurst(hd.x, hd.y, 8);
                k.addScore(HIT, hd.x, hd.y - 40, '🎯 في الجبهة! ', C.goldL, 22);
                if (S.stones > 0) {
                    var sp = S.stones;
                    k.after(0.7, function () { k.addScore(sp * SPARE, g.W * 0.5, g.H * 0.4, '🪨 حجارة فاضلة ', '#fff', 18); k.sfx('coin'); });
                }
                k.after(1.6, function () { k.finish({ title: 'داود غلب جليات! 🎉', finaleT: 2.6 }); });
            } else {
                k.sfx('bad'); k.shake(4, 0.2);
                S.gol.tx = Math.min(0.4, S.gol.tx + 0.06);
                if (taunts.length) addSay(taunts[S.tauntI++ % taunts.length], hd.x + g.gh * 0.1, hd.y - g.gh * 0.1, 3.2, 'جليات');
                k.pop(g.W * 0.55, g.H * 0.36, S.needle > 0 ? 'عالي شوية…' : 'واطي شوية…', '#ffe7a3', 17);
                if (S.stones <= 0) {
                    S.gauge = false; S.active = false;
                    k.after(1.0, function () { k.finish({ lose: true, title: 'الحجارة خلصت… جرّب تاني وثق إن الحرب للرب', finaleT: 1.3 }); });
                }
            }
        }
        function gaugeRect() {
            var g = S.g, w = Math.min(g.W * 0.42, 300), h = clamp(g.H * 0.05, 14, 22);
            return { x: g.W * 0.58 - w / 2, y: clamp(g.H * 0.17, 56, 90), w: w, h: h };
        }
        function drawSlab(ctx, k, o, px, top, w, h) {
            var hit = o.st === 'hit', a = hit ? 1 - clamp(o.t / 0.35, 0, 1) : 1;
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a;
            if (o.kind === 'fly') {
                // a dark cloud of words
                ctx.fillStyle = 'rgba(40,28,52,0.9)';
                ctx.beginPath(); ell(ctx, px, top + h * 0.55, w * 0.5, h * 0.5); ell(ctx, px - w * 0.3, top + h * 0.6, w * 0.25, h * 0.4); ell(ctx, px + w * 0.32, top + h * 0.58, w * 0.24, h * 0.42); ell(ctx, px + w * 0.05, top + h * 0.2, w * 0.28, h * 0.35); ctx.fill();
                ctx.strokeStyle = 'rgba(255,120,120,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
                block(ctx, o.s, px, top + h * 0.55, w * 0.92, h * 0.85, S.g.fs, 800, '#ffd9d9', 2);
            } else {
                // a dark stone slab with the word carved on it
                var gr = ctx.createLinearGradient(0, top, 0, top + h);
                gr.addColorStop(0, '#5a4a66'); gr.addColorStop(1, '#2e2236');
                ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ell(ctx, px, top + h, w * 0.55, 4); ctx.fill();
                ctx.fillStyle = gr;
                ctx.beginPath(); ctx.moveTo(px - w / 2, top + h); ctx.lineTo(px - w / 2 + 2, top + 6); ctx.quadraticCurveTo(px - w / 2 + 3, top, px - w / 2 + 9, top + 1);
                ctx.lineTo(px + w / 2 - 8, top - 1); ctx.quadraticCurveTo(px + w / 2 - 1, top, px + w / 2 - 2, top + 7); ctx.lineTo(px + w / 2, top + h); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = 'rgba(255,120,120,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
                // thorns along the top
                ctx.fillStyle = '#2e2236';
                for (var s = 0; s < 4; s++) { var tx = px - w * 0.36 + s * w * 0.24; ctx.beginPath(); ctx.moveTo(tx - 3, top + 1); ctx.lineTo(tx, top - 6); ctx.lineTo(tx + 3, top + 1); ctx.closePath(); ctx.fill(); }
                block(ctx, o.s, px, top + h * 0.52, w - 8, h - 8, S.g.fs, 800, '#ffd9d9', o.kind === 'tall' ? 3 : 1);
            }
            if (o.who && !hit) chip(ctx, o.who, px, top - 12, 10.5, 'rgba(142,31,31,0.92)', '#ffe9b8');
            ctx.restore();
        }
        function drawStone(ctx, k, o, px, cy, r) {
            if (o.st === 'got') {
                var p = clamp(o.t / 0.5, 0, 1), g = S.g;
                px = lerp(px, g.xd, eo(p)); cy = lerp(cy, g.gy - g.dh * 0.55, eo(p)); r *= 1 - p * 0.5;
                if (p >= 1) return;
            }
            var bob = Math.sin(k.rt * 4 + o.id) * 3;
            var hg = ctx.createRadialGradient(px, cy + bob, 2, px, cy + bob, r * 2.4);
            hg.addColorStop(0, 'rgba(255,236,170,0.7)'); hg.addColorStop(1, 'rgba(255,236,170,0)');
            ctx.fillStyle = hg; ctx.beginPath(); circ(ctx, px, cy + bob, r * 2.4); ctx.fill();
            var sg = ctx.createRadialGradient(px - r * 0.3, cy + bob - r * 0.3, 1, px, cy + bob, r);
            sg.addColorStop(0, '#f4f1ea'); sg.addColorStop(1, '#9d978c');
            ctx.fillStyle = sg; ctx.beginPath(); ell(ctx, px, cy + bob, r, r * 0.78); ctx.fill();
            ctx.strokeStyle = '#6f685d'; ctx.lineWidth = 1; ctx.stroke();
            if (o.st === 'on' && o.st0) chip(ctx, o.st0.short, px, cy + bob - r - 14, clamp(S.g.fs * 0.85, 10, 13), C.gold, C.redD, '#fff3cf');
        }
        function drawArmor(ctx, k, o, px, cy, s) {
            var a = o.st === 'got' ? 1 - clamp(o.t / 0.4, 0, 1) : 1;
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a; ctx.translate(px, cy + Math.sin(k.rt * 3 + o.id) * 3);
            var gr = ctx.createLinearGradient(0, -s, 0, s);
            gr.addColorStop(0, '#d9dde2'); gr.addColorStop(1, '#7d858e');
            ctx.fillStyle = gr;
            ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.5); ctx.quadraticCurveTo(0, -s * 0.7, s * 0.55, -s * 0.5); ctx.lineTo(s * 0.45, s * 0.6); ctx.quadraticCurveTo(0, s * 0.8, -s * 0.45, s * 0.6); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#4a5058'; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.strokeStyle = 'rgba(74,80,88,0.6)'; ctx.lineWidth = 1;
            for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.15 + i * s * 0.25); ctx.quadraticCurveTo(0, s * 0.05 + i * s * 0.25, s * 0.42, -s * 0.15 + i * s * 0.25); ctx.stroke(); }
            ctx.restore();
            if (o.st === 'on' && armor.label) chip(ctx, armor.label, px, cy - s - 12, clamp(S.g.fs * 0.85, 10, 13), 'rgba(60,66,74,0.92)', '#fff');
            if (o.st === 'on' && o.first) chip(ctx, 'مش مقاسك… ما تنطّش عليه ✋', px, cy - s - 36, clamp(S.g.fs * 0.85, 10, 13), 'rgba(142,31,31,0.92)', '#ffe9b8');
        }
        function drawGoliath(ctx, k) {
            var g = S.g, hd = golHead(), gh = g.gh, gx = hd.gx, t = k.rt, G2 = S.gol;
            ctx.save();
            if (S.mode === 'down' || S.won) { ctx.translate(gx, g.gy); ctx.rotate(eo(S.fall) * 1.45); ctx.translate(-gx, -g.gy); }
            if (G2.hit > 0) ctx.translate(Math.sin(t * 50) * 4 * G2.hit, 0);
            ctx.strokeStyle = '#6b4220'; ctx.lineWidth = gh * 0.03; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(gx - gh * 0.12, g.gy - gh * 0.05); ctx.lineTo(gx - gh * 0.18, g.gy - gh * 1.1); ctx.stroke();
            ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.moveTo(gx - gh * 0.18, g.gy - gh * 1.1); ctx.lineTo(gx - gh * 0.2, g.gy - gh * 1.2); ctx.lineTo(gx - gh * 0.16, g.gy - gh * 1.1); ctx.fill();
            var walking = S.mode === 'final' && G2.x < G2.tx - 0.01;
            figure(ctx, { x: gx, y: g.gy, h: gh, dir: 1, robe: '#7a6a4a', mantle: null, skin: '#b07a50', hair: '#1b1209', beard: 1, beardColor: '#1b1209', arm: 0.6, arm2: 0.9, t: t, dpr: k.dpr, walk: walking ? t * 5 : -1 });
            ctx.save();
            ctx.beginPath(); ctx.rect(gx - gh * 0.14, g.gy - gh * 0.7, gh * 0.28, gh * 0.4); ctx.clip();
            ctx.fillStyle = '#a8864a';
            for (var yy = 0; yy < 8; yy++) for (var xx = 0; xx < 7; xx++) { ctx.beginPath(); ctx.arc(gx - gh * 0.14 + xx * gh * 0.045 + (yy % 2) * gh * 0.022, g.gy - gh * 0.7 + yy * gh * 0.05, gh * 0.024, 0, Math.PI); ctx.fill(); }
            ctx.restore();
            ctx.fillStyle = '#b8862b'; ctx.fillRect(gx - gh * 0.06, g.gy - gh * 0.14, gh * 0.04, gh * 0.12); ctx.fillRect(gx + gh * 0.02, g.gy - gh * 0.14, gh * 0.04, gh * 0.12);
            ctx.fillStyle = '#b8862b';
            ctx.beginPath(); ctx.arc(hd.x - gh * 0.01, hd.y - gh * 0.025, gh * 0.1, Math.PI, TAU); ctx.fill();
            ctx.fillStyle = '#8e1f1f'; ctx.fillRect(hd.x - gh * 0.02, hd.y - gh * 0.16, gh * 0.03, gh * 0.06);
            if (S.gauge && S.mode === 'final') {
                ctx.strokeStyle = 'rgba(255,60,40,' + (0.55 + 0.4 * Math.sin(t * 10)) + ')'; ctx.lineWidth = 2.5;
                ctx.beginPath(); circ(ctx, hd.x, hd.y + gh * 0.01, hd.r * 1.2); ctx.stroke();
                ctx.beginPath(); circ(ctx, hd.x, hd.y + gh * 0.01, hd.r * 0.35); ctx.stroke();
            }
            ctx.restore();
        }

        var k = createCore(host, data, api, {
            title: 'داود وجليات', icon: '🪨',
            howto: { kind: 'jump', text: 'اضغط عشان داود ينط فوق الكلام المحبط، ودوس مطوّل للنطة العالية. نط ولمّ ٥ حجارة ملس، وفي الآخر لف المقلاع وسيبه في الدهبي!' },
            lives: 3, comboStep: 4, maxMult: 3, pad: [130.8, 196], factY: 0.81,
            rawMax: function (k) { return seqMax(k, SEQ) + HIT + SPARE * (NST - 1) + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) {
                S.zone = Math.min(0.3, S.zone + 0.05);
                if (k.lives != null && k.lives < k.maxLives) { k.lives++; k.hud(); return '❤️ قلب زيادة و🎯 المقلاع أدق'; }
                return '🎯 المقلاع بقى أدق: الدهبي أوسع';
            },
            update: function (k, dt) {
                var g = S.g, i, o, b;
                for (i = S.say.length - 1; i >= 0; i--) { S.say[i].t += dt; if (S.say[i].t > S.say[i].dur) S.say.splice(i, 1); }
                if (S.banner) { S.banner.tt += dt; if (S.banner.tt > 3.4) S.banner = null; }
                if (S.hint > 0) S.hint -= dt;
                S.inv = Math.max(0, S.inv - dt);
                S.squash = Math.max(0, S.squash - dt * 4);
                if (S.heavy > 0) { S.heavy -= dt; if (S.heavy <= 0) k.pop(g.xd, g.gy - g.dh * 1.5, 'قلعت الدرع… خفيف تاني! 🏃', '#9dffb0', 15); }
                // scrolling speed eases toward the phase speed
                var tsp = S.mode === 'run' ? speedNow() * (S.heavy > 0 ? 0.85 : 1) : 0;
                S.sp += (tsp - S.sp) * Math.min(1, dt * 3);
                S.dist += S.sp * dt;
                if (S.mode === 'run') {
                    // David: jump physics in dh units (up = +)
                    var held = k.pdown || S.keyHeld;
                    if (S.air) {
                        var gr = 20;
                        if (held && S.vy > 0 && S.holdT < 0.22) { gr *= 0.4; S.holdT += dt; }
                        S.vy -= gr * dt; S.lift += S.vy * dt;
                        if (S.lift <= 0) {
                            S.lift = 0; S.air = false; S.vy = 0; S.squash = 1;
                            k.emit(g.xd, g.gy, 5, { colors: ['#d9b47a', '#fff3d8'], grav: 200, up: 20, vmin: 20, vmax: 70, rmin: 1.5, rmax: 3 });
                            if (S.buf > 0) jump(k);
                        }
                    } else if (S.sp > 0.5) {
                        S.walk += dt * S.sp * 3.3;
                        S.dust -= dt;
                        if (S.dust <= 0) { S.dust = 0.18; k.emit(g.xd + g.dh * 0.1, g.gy - 2, 1, { colors: ['#e6cfa0'], grav: -10, up: 10, vmin: 10, vmax: 40, rmin: 1.5, rmax: 3, lmin: 0.3, lmax: 0.5 }); }
                    }
                    S.buf = Math.max(0, S.buf - dt);
                    // spawn the plan
                    if (S.active && S.plan.length) {
                        S.planT -= dt;
                        if (S.planT <= 0) {
                            var it = S.plan.shift();
                            spawn(k, it);
                            S.planT = PH[S.ph].gap * (it.want === 'tall' ? 1.12 : 1) + rand(0, 0.18);
                        }
                    }
                    b = davidBox();
                    for (i = S.items.length - 1; i >= 0; i--) {
                        o = S.items[i];
                        o.t += dt;
                        o.x += S.sp * dt;
                        if (o.st === 'on') {
                            if (o.kind === 'stone') { if (overlap(b, o, -0.08, -0.08)) takeStone(k, o); }
                            else if (o.kind === 'armor') { if (overlap(b, o, 0.04, 0.04)) takeArmor(k, o); }
                            else if (S.inv <= 0 && overlap(b, o, 0.03, 0.03)) { hitWord(k, o); if (k.state !== 'play') return; }
                            if (o.st === 'on' && o.x - o.w / 2 > b.x1) passed(k, o);
                        }
                        if (o.x - o.w / 2 > g.W / g.dh + 0.5) S.items.splice(i, 1);
                    }
                    if (S.active && !S.plan.length && !S.items.length) {
                        S.active = false;
                        var nx = S.ph + 1;
                        k.after(0.6, function () { k.checkpoint(function () { if (nx >= 2) startFinal(k); else startPhase(k, nx); }); });
                    }
                } else {
                    // final: Goliath walks in; hold to whirl the sling, release to throw
                    S.lift = Math.max(0, S.lift - dt * 4);
                    if (S.gol) {
                        S.gol.x += (S.gol.tx - S.gol.x) * Math.min(1, dt * 0.9);
                        if (S.gol.hit > 0) S.gol.hit -= dt * 2;
                    }
                    if (S.whirl && !k.pdown && !S.keyHeld) S.whirl = false;
                    if (S.whirl) {
                        S.whirlT += dt;
                        S.needle = -Math.cos(S.whirlT * Math.PI / 0.75);
                        if (Math.floor(S.whirlT / 0.375) !== Math.floor((S.whirlT - dt) / 0.375)) k.sfx('tick');
                    }
                    if (S.shot) {
                        S.shot.t += dt;
                        if (S.shot.t >= S.shot.dur) shotLand(k);
                    }
                    if (S.mode === 'down') S.fall = Math.min(1, S.fall + dt * 1.4);
                }
            },
            finale: function (k, dt) {
                if (S.won) {
                    S.fall = Math.min(1, S.fall + dt * 1.4);
                    if (Math.random() < dt * 7) k.emit(rand(0, k.W), k.H * 0.3, 3, { colors: [C.goldL, '#fff', '#9dffb0'], grav: 60, up: 40 });
                }
            },
            down: function (k, p) {
                if (S.mode === 'run') jump(k);
                else if (S.mode === 'final' && S.gauge && S.active && !S.shot && S.stones > 0 && !S.whirl) {
                    S.whirl = true; S.whirlT = 0; S.needle = -1; S.hint = 0;
                    k.sfx('whoosh');
                }
            },
            up: function (k, p, cancel) {
                if (S.mode === 'final' && S.whirl) { if (cancel) { S.whirl = false; return; } fire(k); }
            },
            key: function (k, key, isDown) {
                if (key !== ' ' && key !== 'ArrowUp' && key !== 'w' && key !== 'Enter') return false;
                S.keyHeld = isDown;
                if (S.mode === 'run') { if (isDown) jump(k); return true; }
                if (S.mode === 'final') {
                    if (isDown && S.gauge && S.active && !S.shot && S.stones > 0 && !S.whirl) { S.whirl = true; S.whirlT = 0; S.needle = -1; k.sfx('whoosh'); }
                    else if (!isDown && S.whirl) fire(k);
                    return true;
                }
                return false;
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, dh = g.dh, t = k.rt, i, o;
                blit(ctx, S.sky, 0, 0);
                for (i = 0; i < 3; i++) {
                    var cx = ((i * 0.37 + t * 0.006 + S.dist * 0.004) % 1.25 - 0.12) * W, cy = H * (0.1 + i * 0.07);
                    ctx.fillStyle = 'rgba(255,250,240,0.55)';
                    ctx.beginPath(); ell(ctx, cx, cy, W * 0.06, H * 0.025); ell(ctx, cx - W * 0.03, cy + 3, W * 0.035, H * 0.02); ell(ctx, cx + W * 0.03, cy + 2, W * 0.03, H * 0.018); ctx.fill();
                }
                tiled(ctx, S.far, -S.dist * dh * 0.15, 0, W);
                tiled(ctx, S.near, -S.dist * dh * 0.45, 0, W);
                tiled(ctx, S.ground, -S.dist * dh, g.gy, W);
                // brook shimmer
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                for (i = 0; i < 6; i++) { var wx = ((i * 0.19 + t * 0.03) % 1.1) * W, wy = g.gy + (H - g.gy) * (0.7 + (i % 3) * 0.08); ctx.fillRect(wx, wy, 14, 1.5); }
                // items
                for (i = 0; i < S.items.length; i++) {
                    o = S.items[i];
                    var px = o.x * dh, top = g.gy - (o.y0 + o.h) * dh;
                    if (o.kind === 'stone') drawStone(ctx, k, o, px, g.gy - (o.y0 + o.h / 2) * dh, dh * 0.12);
                    else if (o.kind === 'armor') drawArmor(ctx, k, o, px, g.gy - (o.y0 + o.h / 2) * dh, dh * 0.22);
                    else if (o.st !== 'done' || o.x * dh < W + 60) drawSlab(ctx, k, o, px, top, o.w * dh, o.h * dh);
                }
                if (S.gol) drawGoliath(ctx, k);
                // David
                var blink = S.inv > 0 && Math.floor(S.inv * 12) % 2 === 0;
                ctx.save();
                if (blink) ctx.globalAlpha = 0.45;
                var sq = S.squash > 0 ? Math.sin(S.squash * Math.PI) * 0.1 : 0, dy = g.gy - S.lift * dh;
                ctx.translate(g.xd, dy); ctx.scale(1 + sq, 1 - sq); ctx.translate(-g.xd, -dy);
                var fin = S.mode !== 'run';
                var hand = figure(ctx, { x: g.xd, y: dy, h: dh * 1.05, dir: -1, robe: '#e9dcc0', mantle: '#6f8a3a', hair: '#8a4a1e', belt: '#8a5a2b', skin: '#d39a6a',
                    walk: !fin && !S.air && S.sp > 0.5 ? S.walk : -1, jump: S.air, lift: 0, prop: fin ? null : 'staff',
                    arm: fin ? (S.whirl ? 2.9 : 2.2) : (S.air ? 1.6 : null), arm2: S.air ? 0.9 : null, t: t, dpr: k.dpr, noShadow: S.air });
                if (S.heavy > 0) {
                    ctx.fillStyle = 'rgba(150,158,168,0.92)';
                    var s = dh * 1.05 / 100;
                    ctx.beginPath(); ctx.arc(g.xd - 1.5 * s, dy - 86 * s, 11 * s, Math.PI, TAU); ctx.fill();
                    rr(ctx, g.xd - 13 * s, dy - 68 * s, 26 * s, 30 * s, 5 * s); ctx.fill();
                    ctx.strokeStyle = '#4a5058'; ctx.lineWidth = 1; ctx.stroke();
                }
                ctx.restore();
                if (S.air && S.lift > 0.05) { ctx.fillStyle = 'rgba(0,0,0,' + (0.22 * (1 - Math.min(1, S.lift / 1.6))) + ')'; ctx.beginPath(); ell(ctx, g.xd, g.gy, dh * 0.17, dh * 0.035); ctx.fill(); }
                // the sling: a stone circling the raised hand
                if (fin && hand && (S.whirl || (S.gauge && !S.shot))) {
                    var ang = S.whirl ? S.whirlT * 18 : 0, rad = dh * 0.22;
                    ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + Math.cos(ang) * rad, hand.y + Math.sin(ang) * rad * 0.6); ctx.stroke();
                    ctx.fillStyle = '#d6d0c4'; ctx.beginPath(); circ(ctx, hand.x + Math.cos(ang) * rad, hand.y + Math.sin(ang) * rad * 0.6, dh * 0.045); ctx.fill();
                    if (S.whirl) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(hand.x, hand.y, rad, rad * 0.6, 0, 0, TAU); ctx.stroke(); }
                }
                if (S.shot) {
                    var sh = S.shot, pp = clamp(sh.t / sh.dur, 0, 1);
                    var bx = lerp(sh.sx, sh.tx, pp), by = lerp(sh.sy, sh.ty, pp) - Math.sin(pp * Math.PI) * H * 0.12;
                    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 14, by + 3); ctx.stroke();
                    ctx.fillStyle = '#d6d0c4'; ctx.beginPath(); ell(ctx, bx, by, dh * 0.06, dh * 0.05); ctx.fill();
                    ctx.strokeStyle = '#7d7466'; ctx.lineWidth = 1; ctx.stroke();
                }
                // stones in the bag
                if (S.ph >= 0) {
                    var sx0 = W - 20, sy0 = clamp(H * 0.17, 54, 80) + (fin ? 34 : 0);
                    txt(ctx, '🪨', sx0, sy0, font(14, 700), '#fff');
                    ctx.fillStyle = 'rgba(40,14,6,0.45)'; rr(ctx, sx0 - 22 - NST * 15 + 4, sy0 - 10, NST * 15 + 34, 20, 10); ctx.fill();
                    for (i = 0; i < NST; i++) {
                        ctx.beginPath(); ell(ctx, sx0 - 22 - i * 15, sy0, 6, 4.8);
                        if (i < S.stones) { ctx.fillStyle = '#e8e4da'; ctx.fill(); ctx.strokeStyle = '#6f685d'; ctx.lineWidth = 1.2; ctx.stroke(); }
                        else { ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.stroke(); }
                    }
                }
                // the aim gauge
                if (S.gauge && S.mode === 'final') {
                    var gr2 = gaugeRect(), zx = gr2.x + gr2.w / 2, zw = gr2.w * S.zone;
                    ctx.fillStyle = 'rgba(20,10,4,0.65)'; rr(ctx, gr2.x - 6, gr2.y - 6, gr2.w + 12, gr2.h + 12, (gr2.h + 12) / 2); ctx.fill();
                    var lg = ctx.createLinearGradient(gr2.x, 0, gr2.x + gr2.w, 0);
                    lg.addColorStop(0, '#8e1f1f'); lg.addColorStop(0.5, '#e8d9b0'); lg.addColorStop(1, '#8e1f1f');
                    ctx.fillStyle = lg; rr(ctx, gr2.x, gr2.y, gr2.w, gr2.h, gr2.h / 2); ctx.fill();
                    ctx.fillStyle = C.gold; rr(ctx, zx - zw, gr2.y, zw * 2, gr2.h, 4); ctx.fill();
                    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 1.5; ctx.stroke();
                    drawCross(ctx, zx, gr2.y + gr2.h / 2, gr2.h * 0.32, C.red, k.dpr);
                    var nx = zx + S.needle * gr2.w / 2;
                    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(nx, gr2.y - 2); ctx.lineTo(nx - 7, gr2.y - 12); ctx.lineTo(nx + 7, gr2.y - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.fillRect(nx - 1.5, gr2.y - 2, 3, gr2.h + 4);
                    txt(ctx, S.whirl ? 'سيب في الدهبي!' : 'دوس مطوّل ولف المقلاع', zx, gr2.y + gr2.h + 18, font(clamp(H * 0.04, 12, 15), 900), '#fff', 'center', 3);
                }
                // speech bubbles and the truth banner
                for (i = 0; i < S.say.length; i++) {
                    var sb = S.say[i], sa = sb.t < 0.3 ? sb.t / 0.3 : clamp((sb.dur - sb.t) / 0.4, 0, 1);
                    speech(ctx, sb.s, sb.x, sb.y, Math.min(W * 0.4, 290), clamp(H * 0.042, 11, 15), W, sa, sb.who);
                }
                if (S.banner) verseBanner(ctx, k, S.banner, W * 0.45, clamp(H * 0.28, 80, 140), W * 0.7, 3.4);
                if (S.hint > 0 && S.mode === 'run') {
                    ctx.globalAlpha = clamp(S.hint, 0, 1);
                    chip(ctx, 'اضغط = نطة 👆   دوس مطوّل = نطة عالية', W * 0.5, H * 0.42, clamp(H * 0.042, 12, 16), 'rgba(20,10,30,0.85)', '#fff', C.gold);
                    ctx.globalAlpha = 1;
                }
                if (S.won && S.mode === 'down' && victory.t) {
                    var va = clamp(S.fall * 2 - 0.6, 0, 1);
                    if (va > 0) { ctx.globalAlpha = va; chip(ctx, '«' + plain(victory.t) + '» ' + plain(victory.ref || ''), W * 0.5, H * 0.3, clamp(H * 0.045, 12, 17), 'rgba(251,241,216,0.96)', C.redD, C.gold); ctx.globalAlpha = 1; }
                }
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * Level 2 (مهارات الحياة والقيادة) second arcades for stations 2 and 3:
 *   smartArrow (هدف ذكي, station 2) and focusTime (ركّز ٢٥ دقيقة, station 3).
 * Adds both to the global L1_ARCADE using the shared kit exposed by level1-arcade.js
 * (L1_ARCADE._kit). Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, wishes, goals, SMART rows, items,
 * quadrant labels, break items) comes from the game's data; only generic UI strings live
 * here. Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt;
    var block = K.block, inRect = K.inRect, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var ridge = K.ridge, copticCross = K.copticCross, drawCross = K.drawCross, halo = K.halo;
    var figure = K.figure, flame = K.flame, emojiSprite = K.emojiSprite, createCore = K.createCore;

    /* ============================================================ local helpers */
    // Upper bound for a sequence of combo hits: ascending order puts the big values on the big multipliers.
    function bestSeq(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0, l = list.slice().sort(function (a, b) { return a - b; });
        for (var i = 0; i < l.length; i++) s += l[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function fill(n, v) { var out = []; for (var i = 0; i < n; i++) out.push(v); return out; }
    function pill(ctx, s, x, y, size, bg, fg, border) {
        s = plain(s);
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
    function puff(ctx, x, y, s, a) {
        ctx.fillStyle = 'rgba(255,250,240,' + a + ')';
        ctx.beginPath(); ell(ctx, x, y, s, s * 0.32); ell(ctx, x - s * 0.4, y + 2, s * 0.5, s * 0.25); ell(ctx, x + s * 0.45, y + 3, s * 0.45, s * 0.22); ell(ctx, x + s * 0.1, y - s * 0.18, s * 0.45, s * 0.28); ctx.fill();
    }
    // Coptic church silhouette: nave, dome, two bell towers, gold crosses.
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
        }
    }
    function person(ctx, k, x, y, h, dir, extra) {
        var f = { x: x, y: y, h: h, dir: dir, robe: '#f3ead6', mantle: '#8e1f1f', hair: '#2b1a0e', belt: C.gold, walk: -1, t: k.rt, dpr: k.dpr };
        if (extra) for (var e in extra) f[e] = extra[e];
        return figure(ctx, f);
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

    /* ======================================================================
     * 1. smartArrow -- هدف ذكي (نح ٢، لو ١٤: ٢٨)
     * Archery on a training field outside a monastery, Jerusalem's ruined wall on the
     * horizon. Each phase is one vague wish ("نفسي ..."), and it is turned into a SMART
     * goal letter by letter: for every letter (S M A R T) 3 targets stand in the field,
     * each labelled with a goal statement; only one fits the current letter. Drag back
     * anywhere to draw the bow (aim dots show the start of the arc), release to shoot;
     * arrows follow gravity. Bullseye 10, rings 7 / 5, the sign under the board 4.
     * Wrong goal = a life. 3 arrows per letter; if they all miss, the right goal is shown.
     * Only the boards decide (a wrong board costs a life); the right goal's sign also
     * catches arrows (4), the other signs never block. Each cleared letter shows Nehemiah's SMART row (phase 2: what the letter gives you)
     * and builds one more stretch of the far wall. Layout keeps a clear straight line
     * from the bow to the right goal (no board sits in front of it). Phase 1 static, phase 2 moving
     * targets, phase 3 wind (the aim dots ignore it). Checkpoint reward: a full golden
     * aim line that also reads the wind, for the next 5 letters.
     * Data: smart[5] {key, name, pick, miss, nehemiah, why},
     *       wishes[3] {wish, emoji, goal, targets[5] {good, bad[2-3]}},
     *       questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.smartArrow = function (host, data, api) {
        data = data || {};
        var SM = (data.smart || []).filter(function (s) { return s && s.key && s.name; }).slice(0, 5).map(function (s) {
            return { key: plain(s.key), name: plain(s.name), pick: plain(s.pick || s.name), miss: plain(s.miss || ''), nehemiah: plain(s.nehemiah || ''), why: plain(s.why || '') };
        });
        var WI = (data.wishes || []).map(function (w) {
            if (!w || !w.wish || !SM.length) return null;
            var tg = (w.targets || []).slice(0, SM.length);
            for (var i = 0; i < SM.length; i++) if (!tg[i] || !tg[i].good || strList(tg[i].bad).length < 1) return null;
            return { wish: plain(w.wish), emoji: plain(w.emoji || '🌠'), goal: plain(w.goal || ''), targets: tg };
        }).filter(function (w) { return !!w; });
        var NL = WI.length ? SM.length : 0, NR = NL * 3, QUIVER = 3, GUIDE_N = 5;
        var S = { ph: -1, li: -1, wish: null, mode: 'idle', modeT: 0, tok: 0, targets: [], arrow: null, grounded: [], aim: null,
            quiver: QUIVER, wind: 0, guide: 0, useGuide: false, done: [], built: 0, card: null, goal: null, tip: null,
            dir: { x: -0.93, y: -0.36 }, twang: 0, leaves: [], shots: 0, id: 0, gust: 0 };

        function G(k) {
            var W = k.W, H = k.H, u = Math.min(W, H), land = W >= H * 1.15;
            var ground = Math.round(H * 0.93), ah = clamp(H * (land ? 0.36 : 0.2), 70, 160);
            var ax = land ? W * 0.885 : W * 0.82;
            var bh = clamp(H * 0.13, 38, 56), by = 46, bw = Math.min(W - 16, land ? Math.max(W * 0.64, 360) : W - 16, 560);
            var y0 = by + bh + 34, y1 = land ? ground - 4 : H * 0.64;
            var x0 = W * 0.04, x1 = land ? W * 0.66 : W * 0.96;
            var grav = u * 1.9, maxPull = clamp(u * 0.3, 60, 150);
            var rowH = (y1 - y0) / 2, cellW = (x1 - x0) / 2;
            return { W: W, H: H, u: u, land: land, ground: ground, ah: ah, ax: ax, bh: bh, by: by, bw: bw, y0: y0, y1: y1, x0: x0, x1: x1,
                grav: grav, maxPull: maxPull, vmax: Math.sqrt(1.25 * Math.max(W, H) * grav), rowH: rowH, cellW: cellW,
                tr: clamp(rowH * 0.23, 13, 30), pw: clamp(Math.min(cellW * 0.86, land ? 999 : W * 0.38), 92, 210), plh: clamp(rowH * 0.4, 28, 52),
                AL: clamp(u * 0.1, 24, 42), hz: Math.round(H * (land ? 0.47 : 0.36)), bow: { x: ax - ah * 0.2, y: ground - ah * 0.66 } };
        }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H;
            S.g = g;
            S.bg = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, 0, g.hz, ['#86c0e8', '#c9e6f6', '#f8e8c4']); x.fillRect(0, 0, W, g.hz + 2);
                var sg = x.createRadialGradient(W * 0.32, g.hz * 0.35, 2, W * 0.32, g.hz * 0.35, H * 0.25);
                sg.addColorStop(0, 'rgba(255,240,190,0.9)'); sg.addColorStop(1, 'rgba(255,230,170,0)');
                x.fillStyle = sg; x.fillRect(0, 0, W, g.hz);
                x.fillStyle = '#fff3c4'; x.beginPath(); circ(x, W * 0.32, g.hz * 0.35, H * 0.035); x.fill();
                x.fillStyle = 'rgba(122,140,118,0.55)'; ridge(x, W, g.hz - H * 0.02, H * 0.08, 7, 3, g.hz + 4); x.fill();
                chapel(x, g.land ? W * 0.8 : W * 0.86, g.hz + 2, H * (g.land ? 0.13 : 0.08), 'rgba(104,88,74,0.85)', 'rgba(255,214,130,0.6)');
                x.fillStyle = vgrad(x, g.hz, H, ['#b3cc78', '#93b25a', '#6f8a3a']); x.fillRect(0, g.hz, W, H - g.hz);
                // mowed bands, then the shooting line under the archer
                for (var i = 0; i < 7; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,40,0,0.04)'; x.fillRect(0, g.hz + (H - g.hz) * i / 7, W, (H - g.hz) / 7); }
                var r = seeded(9);
                x.strokeStyle = 'rgba(60,90,30,0.35)'; x.lineWidth = 1;
                for (var t = 0; t < 70; t++) { var gx = r() * W, gy = g.hz + 6 + r() * (H - g.hz); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + 1.5, gy - 4); x.stroke(); }
                x.fillStyle = 'rgba(150,110,60,0.45)'; x.beginPath(); ell(x, g.ax, g.ground + 2, g.ah * 0.55, g.ah * 0.07); x.fill();
                x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2; x.setLineDash([6, 6]);
                x.beginPath(); x.moveTo(g.ax - g.ah * 0.42, g.ground + g.ah * 0.1); x.lineTo(g.ax - g.ah * 0.42, H); x.stroke(); x.setLineDash([]);
            });
            placeTargets();
        }

        /* ---- targets */
        function placeTargets() {
            var g = S.g;
            for (var i = 0; i < S.targets.length; i++) {
                var t = S.targets[i], col = t.cell % 2, row = Math.floor(t.cell / 2);
                t.sc = g.land && col === 0 ? 0.88 : 1;
                var slack = Math.max(0, (g.cellW - g.pw * t.sc) / 2) * 0.7;
                // portrait: the archer shoots upwards, so the rows are staggered to keep a clear line to every board
                t.bx = g.land ? g.x0 + (col + 0.5) * g.cellW + t.jx * slack : g.W * [0.26, 0.64, 0.36, 0.78][t.cell];
                t.by = g.y0 + row * g.rowH + g.tr * t.sc + 4;
                t.r = g.tr;
                if (t.st !== 'fall') { t.x = t.bx; t.y = t.by; }
            }
        }
        function plaqueRect(t) {
            var g = S.g, s = t.sc;
            return { x: t.x - g.pw * s / 2, y: t.y + t.r * s + 3, w: g.pw * s, h: g.plh * s };
        }
        function buildTargets() {
            var R = S.wish.targets[S.li];
            var list = [{ s: plain(R.good), good: true }].concat(shuffle(strList(R.bad)).slice(0, 2).map(function (b) { return { s: plain(b), good: false }; }));
            // 3 of the 4 cells; the cell that would sit in the straight line to the right goal stays empty
            var gc = Math.floor(Math.random() * 4), shadow = S.g.land ? { 0: 1, 2: 3 } : { 0: 2, 1: 3 };
            var rest = shuffle([0, 1, 2, 3].filter(function (c) { return c !== gc && c !== shadow[gc]; })).slice(0, list.length - 1);
            var cells = [gc].concat(rest);
            S.targets = list.map(function (o, i) {
                return { id: S.id++, s: o.s, good: o.good, cell: cells[i], jx: rand(-1, 1), ph: rand(0, TAU), sp: rand(1.1, 1.7),
                    st: 'in', t: 0, stuck: [], x: 0, y: 0, vy: 0, vx: 0, rot: 0, vr: 0, shake: 0, sc: 1, r: 10 };
            });
            placeTargets();
        }

        /* ---- flow */
        function startPhase(k, n) {
            S.ph = n; S.li = -1; S.done = []; S.wish = WI[n % WI.length]; S.targets = []; S.mode = 'idle'; S.card = null;
            k.phaseCard(n + 1);
            k.after(1.2, function () { k.fact(5); });
            var tok = ++S.tok;
            k.after(2.5, function () { if (tok === S.tok) nextRound(k); });
        }
        function nextRound(k) {
            var tok = ++S.tok;
            S.li++;
            if (S.li >= NL) { endPhase(k); return; }
            buildTargets();
            S.quiver = QUIVER; S.mode = 'aim'; S.modeT = 0; S.arrow = null; S.grounded = []; S.aim = null;
            S.useGuide = S.guide > 0; if (S.useGuide) S.guide--;
            S.wind = S.ph >= 2 ? (Math.random() < 0.5 ? -1 : 1) * rand(0.45, 1) : 0;
            k.sfx('page');
            return tok;
        }
        function endPhase(k) {
            S.mode = 'goal'; S.modeT = 0; S.targets = []; S.card = null;
            S.goal = { t: 0, dur: 3.3 };
            k.sfx('tier');
            k.emit(k.W / 2, k.H * 0.45, 26, { colors: [C.goldL, '#fff', '#9dffb0'] });
            k.glyphBurst(k.W / 2, k.H * 0.45, 6);
            var tok = ++S.tok;
            k.after(3.3, function () {
                if (tok !== S.tok) return;
                S.goal = null;
                if (S.ph >= 2) { k.finish({ title: 'أمنياتك بقت أهداف ذكية! 🏹', finaleT: 2.4 }); return; }
                var n2 = S.ph + 1;
                S.mode = 'idle';
                k.checkpoint(function () { startPhase(k, n2); });
            });
        }
        function clearDur() { return S.ph === 1 ? 1.9 : 2.4; }
        function showCard(missed) {
            var L = SM[S.li];
            S.card = { key: L.key, name: L.name, line: S.ph === 1 ? L.why : L.nehemiah, why: S.ph === 1, missed: !!missed, t: 0, dur: clearDur() + 0.1 };
        }
        function reveal(k) {
            S.mode = 'reveal'; S.modeT = 0;
            k.breakCombo();
            S.done[S.li] = -1;
            for (var i = 0; i < S.targets.length; i++) {
                var t = S.targets[i];
                if (t.good && (t.st === 'up' || t.st === 'in')) { t.st = 'show'; t.t = 0; k.pop(clamp(t.x, 70, k.W - 70), t.y - t.r - 18, 'الهدف الذكي كان ده 👇', '#fff', 15); }
                else if (t.st === 'up' || t.st === 'in') dropTarget(t);
            }
            showCard(true);
            k.sfx('lose');
            var tok = ++S.tok;
            k.after(clearDur() + 0.3, function () { if (tok === S.tok) nextRound(k); });
        }
        function dropTarget(t) { t.st = 'fall'; t.t = 0; t.vy = -rand(40, 120); t.vx = rand(-30, 30); t.vr = rand(-2.5, 2.5); }

        /* ---- shooting */
        function canShoot() { return S.mode === 'aim' && !S.arrow && S.quiver > 0; }
        function shotV(a) {
            var g = S.g, dx = a.x - a.sx, dy = a.y - a.sy, len = Math.sqrt(dx * dx + dy * dy);
            if (len < 2) return null;
            var p = Math.min(len, g.maxPull) / g.maxPull;
            return { dx: -dx / len, dy: -dy / len, p: p, vx: -dx / len * p * g.vmax, vy: -dy / len * p * g.vmax };
        }
        function windAx() { return S.wind * S.g.grav * 0.32; }
        function shoot(k) {
            var v = S.aim ? shotV(S.aim) : null;
            S.aim = null;
            if (!v || v.p < 0.16 || !canShoot()) return;
            var tip = S.tip || { x: S.g.bow.x - S.g.AL * 0.4, y: S.g.bow.y };
            S.arrow = { x: tip.x, y: tip.y, vx: v.vx, vy: v.vy, ang: Math.atan2(v.vy, v.vx), t: 0 };
            S.dir = { x: v.dx, y: v.dy };
            S.quiver--; S.shots++; S.twang = 1;
            k.sfx('whoosh');
        }
        function sim(x, y, vx, vy, ax, T) {
            var g = S.g, pts = [], h = 1 / 60, t = 0, n = 0;
            while (t < T) {
                vx += ax * h; vy += g.grav * h; x += vx * h; y += vy * h; t += h; n++;
                if (n % 4 === 0) pts.push(x, y);
                if (y > g.ground || x < -20 || x > g.W + 20 || y < -g.H) break;
            }
            return pts;
        }
        function hitTarget(k, t, where, d) {
            var a = S.arrow, g = S.g;
            S.arrow = null;
            t.stuck.push({ dx: (a.x - t.x) / t.sc, dy: (a.y - t.y) / t.sc, ang: a.ang });
            var px = clamp(t.x, 70, g.W - 70);
            if (t.good) {
                var bull = where === 'board' && d < 0.3, mid = where === 'board' && d < 0.65;
                var base = where === 'board' ? (bull ? 10 : (mid ? 7 : 5)) : 4;
                k.hit(base, px, t.y - t.r * t.sc - 16, { text: bull ? '🎯 ' : '' });
                if (bull) { k.freeze(0.1); k.shake(6, 0.3); k.flash('255,231,163', 0.25); k.pop(px, t.y - t.r - 48, 'في النص!', C.goldL, 22); }
                else k.shake(2.5, 0.15);
                k.fx(t.x, t.y, bull ? 30 : 18, [C.goldL, '#fff', '#9dffb0']);
                k.sfx('thud');
                t.st = 'win'; t.t = 0;
                S.done[S.li] = 1; S.built++;
                for (var i = 0; i < S.targets.length; i++) if (S.targets[i] !== t && (S.targets[i].st === 'up' || S.targets[i].st === 'in')) dropTarget(S.targets[i]);
                S.mode = 'clear'; S.modeT = 0;
                showCard(false);
                k.glyphBurst(t.x, t.y, 5);
                var tok = ++S.tok;
                k.after(clearDur(), function () { if (tok === S.tok) nextRound(k); });
            } else {
                t.st = 'wrong'; t.t = 0; t.shake = 1;
                k.emit(t.x, t.y, 14, { colors: ['#ff8a7a', '#fff', '#8e1f1f'] });
                k.sfx('thud');
                if (k.loseLife(px, t.y - t.r - 22, SM[S.li].miss || 'مش ده!') <= 0) {
                    S.mode = 'over';
                    k.finish({ lose: true, title: 'ولا يهمك… نشّن تاني على الهدف الذكي', finaleT: 1.3 });
                    return;
                }
                var tt = t;
                k.after(0.75, function () { if (tt.st === 'wrong') dropTarget(tt); });
                if (S.quiver <= 0) reveal(k);
            }
        }
        function missed(k) {
            S.arrow = null;
            k.breakCombo();
            if (S.quiver <= 0 && S.mode === 'aim') reveal(k);
        }
        // The boards face the archer, so the arrow's line through the board decides the ring:
        // follow the path across the board and keep the point closest to the centre.
        function closest(a, t, R, ax) {
            var x = a.x, y = a.y, vx = a.vx, vy = a.vy, h = 1 / 900, g = S.g;
            var best = { x: x, y: y, d: Math.sqrt((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y)) };
            for (var i = 0; i < 400; i++) {
                vx += ax * h; vy += g.grav * h; x += vx * h; y += vy * h;
                var d = Math.sqrt((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y));
                if (d > R) break;
                if (d < best.d) { best.x = x; best.y = y; best.d = d; }
            }
            return best;
        }
        // An arrow rising through the right sign on its way to the board above it is not stopped.
        function headsToBoard(a, t, R, ax) {
            var x = a.x, y = a.y, vx = a.vx, vy = a.vy, h = 1 / 240, g = S.g;
            for (var i = 0; i < 60; i++) {
                vx += ax * h; vy += g.grav * h; x += vx * h; y += vy * h;
                if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) <= R * R) return true;
            }
            return false;
        }
        function updateArrow(k, dt) {
            var a = S.arrow, g = S.g;
            if (!a) return;
            a.t += dt;
            var steps = 4, h = dt / steps, ax = windAx();
            for (var s = 0; s < steps; s++) {
                a.vx += ax * h; a.vy += g.grav * h; a.x += a.vx * h; a.y += a.vy * h;
                a.ang = Math.atan2(a.vy, a.vx);
                for (var i = 0; i < S.targets.length; i++) {
                    var t = S.targets[i];
                    if (t.st !== 'up' && t.st !== 'in') continue;
                    var dx = a.x - t.x, dy = a.y - t.y, R = t.r * t.sc;
                    if (dx * dx + dy * dy <= R * R) { var cl = closest(a, t, R, ax); a.x = cl.x; a.y = cl.y; hitTarget(k, t, 'board', cl.d / R); return; }
                    // only the right goal's sign catches arrows; the other signs never block a shot
                    if (t.good && inRect(a, plaqueRect(t)) && !headsToBoard(a, t, R, ax)) { hitTarget(k, t, 'plaque', 1); return; }
                }
                if (a.y >= g.ground) {
                    a.y = g.ground;
                    S.grounded.push({ x: a.x, y: a.y, ang: a.ang, t: 0 });
                    k.emit(a.x, a.y, 6, { colors: ['#8a6a3a', '#c9a36a'], grav: 400, vmin: 20, vmax: 90 });
                    k.sfx('tap');
                    k.pop(clamp(a.x, 50, g.W - 50), a.y - 24, 'فاتك!', '#ffe0c8', 14);
                    missed(k); return;
                }
                if (a.x < -60 || a.x > g.W + 60 || a.y > g.H + 60) { k.pop(clamp(a.x, 50, g.W - 50), clamp(a.y, 80, g.H - 30), 'برّه!', '#ffe0c8', 14); missed(k); return; }
            }
            if (Math.random() < dt * 30) k.emit(a.x - Math.cos(a.ang) * g.AL, a.y - Math.sin(a.ang) * g.AL, 1, { colors: ['rgba(255,255,255,0.8)'], grav: 0, vmin: 4, vmax: 12, up: 0.001, lmin: 0.2, lmax: 0.35, rmin: 1.2, rmax: 2 });
        }

        /* ---- drawing */
        function drawArrowShape(ctx, x, y, ang, L, alpha) {
            ctx.save();
            if (alpha != null) ctx.globalAlpha = alpha;
            ctx.translate(x, y); ctx.rotate(ang);
            ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = Math.max(2, L * 0.07); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L * 0.12, 0); ctx.stroke();
            ctx.fillStyle = '#d7dee6';
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.22, -L * 0.09); ctx.lineTo(-L * 0.17, 0); ctx.lineTo(-L * 0.22, L * 0.09); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#5b6670'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillStyle = C.red;
            ctx.beginPath(); ctx.moveTo(-L * 0.82, 0); ctx.lineTo(-L * 1.02, -L * 0.12); ctx.lineTo(-L * 0.96, 0); ctx.closePath(); ctx.fill();
            ctx.fillStyle = C.gold;
            ctx.beginPath(); ctx.moveTo(-L * 0.82, 0); ctx.lineTo(-L * 1.02, L * 0.12); ctx.lineTo(-L * 0.96, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
        }
        function drawBoard(ctx, r, st, t) {
            ctx.fillStyle = 'rgba(60,35,15,0.55)'; ctx.beginPath(); ell(ctx, r * 0.08, r * 0.1, r * 1.04, r * 1.04); ctx.fill();
            var cols = ['#f4efe4', '#2d2d2d', '#2f7fd1', '#d9453a', '#f2c14e'];
            for (var i = 0; i < 5; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); circ(ctx, 0, 0, r * (1 - i * 0.19)); ctx.fill(); }
            ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); circ(ctx, 0, 0, r); ctx.stroke();
            ctx.fillStyle = '#fff6cf'; ctx.beginPath(); circ(ctx, 0, 0, r * 0.07); ctx.fill();
            if (st === 'win' || st === 'show') {
                ctx.strokeStyle = 'rgba(157,255,176,' + (0.55 + 0.4 * Math.sin(t * 10)) + ')'; ctx.lineWidth = 4;
                ctx.beginPath(); circ(ctx, 0, 0, r + 5); ctx.stroke();
            } else if (st === 'wrong') {
                ctx.fillStyle = 'rgba(200,30,20,0.45)'; ctx.beginPath(); circ(ctx, 0, 0, r); ctx.fill();
                crossMark(ctx, 0, 0, r * 0.9, '#fff', Math.max(3, r * 0.16));
            }
        }
        function drawTarget(k, ctx, t) {
            var g = S.g, s = t.sc, a = 1, sc = 1;
            if (t.st === 'in') sc = eob(clamp(t.t / 0.35, 0, 1));
            if (t.st === 'fall') a = clamp(1 - (t.t - 0.6) / 0.6, 0, 1);
            if (t.st === 'win') { sc = 1 + 0.12 * Math.sin(clamp(t.t / 0.4, 0, 1) * Math.PI); a = clamp(1 - (t.t - clearDur() + 0.5) / 0.5, 0, 1); }
            if (a <= 0) return;
            var sx = t.shake > 0 ? Math.sin(t.t * 60) * 5 * t.shake : 0;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(t.x + sx, t.y); ctx.rotate(t.rot); ctx.scale(s * sc, s * sc);
            var r = t.r, pw = g.pw, ph = g.plh, py = r + 3;
            // stand: two short legs under the sign
            ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-pw * 0.3, py + ph - 2); ctx.lineTo(-pw * 0.34, py + ph + 8); ctx.moveTo(pw * 0.3, py + ph - 2); ctx.lineTo(pw * 0.34, py + ph + 8); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, r * 0.6); ctx.lineTo(0, py + 2); ctx.stroke();
            // the goal sign
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -pw / 2 + 2, py + 3, pw, ph, 8); ctx.fill();
            var sg = t.st === 'win' || t.st === 'show' ? '#e9ffe9' : (t.st === 'wrong' ? '#ffe1dc' : '#fbf1d8');
            ctx.fillStyle = sg; rr(ctx, -pw / 2, py, pw, ph, 8); ctx.fill();
            ctx.strokeStyle = t.st === 'win' || t.st === 'show' ? '#2e8b57' : (t.st === 'wrong' ? '#c0392b' : '#8a5a2b'); ctx.lineWidth = 2; ctx.stroke();
            block(ctx, t.s, 0, py + ph / 2 + 1, pw - 12, ph - 6, clamp(ph * 0.3, 10, 14), 800, C.ink, 3);
            drawBoard(ctx, r, t.st, k.rt);
            for (var i = 0; i < t.stuck.length; i++) { var st = t.stuck[i]; drawArrowShape(ctx, st.dx + Math.cos(st.ang) * g.AL * 0.2, st.dy + Math.sin(st.ang) * g.AL * 0.2, st.ang, g.AL * 0.85); }
            ctx.restore();
        }
        function drawBow(k, ctx, hx, hy, d, pull) {
            var g = S.g, bl = g.ah * 0.27, nx = -d.y, ny = d.x;
            var t1x = hx + nx * bl - d.x * bl * 0.22, t1y = hy + ny * bl - d.y * bl * 0.22;
            var t2x = hx - nx * bl - d.x * bl * 0.22, t2y = hy - ny * bl - d.y * bl * 0.22;
            var cx = hx + d.x * bl * 0.55, cy = hy + d.y * bl * 0.55;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = Math.max(3, bl * 0.11);
            ctx.beginPath(); ctx.moveTo(t1x, t1y); ctx.quadraticCurveTo(cx, cy, t2x, t2y); ctx.stroke();
            ctx.strokeStyle = '#9a6430'; ctx.lineWidth = Math.max(1.5, bl * 0.05);
            ctx.beginPath(); ctx.moveTo(t1x, t1y); ctx.quadraticCurveTo(cx, cy, t2x, t2y); ctx.stroke();
            var gx = hx + d.x * bl * 0.17, gy = hy + d.y * bl * 0.17;
            ctx.strokeStyle = C.gold; ctx.lineWidth = Math.max(3, bl * 0.13);
            ctx.beginPath(); ctx.moveTo(gx + nx * bl * 0.1, gy + ny * bl * 0.1); ctx.lineTo(gx - nx * bl * 0.1, gy - ny * bl * 0.1); ctx.stroke();
            var back = bl * 0.2 + pull * bl * 1.05, vib = S.twang > 0 ? Math.sin(k.rt * 70) * S.twang * 4 : 0;
            var nkx = hx - d.x * back + nx * vib, nky = hy - d.y * back + ny * vib;
            ctx.strokeStyle = 'rgba(255,250,235,0.95)'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(t1x, t1y); ctx.lineTo(nkx, nky); ctx.lineTo(t2x, t2y); ctx.stroke();
            return { x: nkx, y: nky };
        }
        function drawArcher(k, ctx) {
            var g = S.g, v = S.aim ? shotV(S.aim) : null;
            var d = v && v.p > 0.04 ? { x: v.dx, y: v.dy } : S.dir, pull = v ? v.p : 0;
            var a = clamp(Math.atan2(-d.x, d.y), 0.35, 3.05);
            var hand = person(ctx, k, g.ax, g.ground, g.ah, -1, { mantle: '#2f6f8f', arm: a, arm2: clamp(a - 0.35 - pull * 0.4, 0.2, 2.9), headband: C.gold });
            var nock = drawBow(k, ctx, hand.x, hand.y, d, pull);
            S.tip = { x: nock.x + d.x * g.AL, y: nock.y + d.y * g.AL };
            if (canShoot()) drawArrowShape(ctx, S.tip.x, S.tip.y, Math.atan2(d.y, d.x), g.AL);
            // quiver count + guide badge above the archer
            var qy = g.ground - g.ah - 18;
            pill(ctx, '🏹 ×' + ar(S.quiver), g.ax, qy, 12, 'rgba(40,14,6,0.72)', '#ffe9b8', 'rgba(226,179,77,0.8)');
            if (S.useGuide && S.mode === 'aim') pill(ctx, '👁️ تنشين ذهبي', g.ax, qy - 24, 11, 'rgba(142,31,31,0.85)', '#ffe9b8', C.gold);
            if (v && v.p >= 0.16 && canShoot()) {
                var T = S.useGuide ? 3 : (S.ph === 0 ? 0.6 : S.ph === 1 ? 0.42 : 0.34);
                var pts = sim(S.tip.x, S.tip.y, v.vx, v.vy, S.useGuide ? windAx() : 0, T);
                for (var i = 0; i < pts.length; i += 2) {
                    var f = 1 - i / Math.max(2, pts.length);
                    ctx.fillStyle = S.useGuide ? 'rgba(255,215,90,' + (0.4 + 0.5 * f) + ')' : 'rgba(255,255,255,' + (0.25 + 0.6 * f) + ')';
                    ctx.beginPath(); circ(ctx, pts[i], pts[i + 1], S.useGuide ? 3 : 2.6); ctx.fill();
                }
                txt(ctx, ar(Math.round(v.p * 100)) + '٪', g.ax - g.ah * 0.1, g.ground - g.ah * 1.05 - 40, font(12, 900), '#fff', 'center', 3);
            } else if (S.ph === 0 && S.li === 0 && S.shots === 0 && S.mode === 'aim') {
                // first-shot hint: a ghost finger pulling back from the bow
                var ph = (k.rt % 1.6) / 1.6, hx = g.bow.x + eo(ph) * g.maxPull * 0.7, hy = g.bow.y + eo(ph) * g.maxPull * 0.3;
                ctx.globalAlpha = 0.85 * (1 - ph * 0.6);
                emoji(ctx, k, '👆', hx, hy + 14, 22);
                ctx.globalAlpha = 1;
                pill(ctx, 'اسحب لورا وسيب', g.ax - g.ah * 0.1, g.ground - g.ah * 1.05 - 40, 12, 'rgba(142,31,31,0.9)', '#fff', C.gold);
            }
        }
        function drawWallFar(ctx, W, H) {
            var g = S.g, n = Math.max(1, NR), x0 = W * 0.04, x1 = g.land ? W * 0.62 : W * 0.7, sw = (x1 - x0) / n, y = g.hz + 3, wh = clamp(H * 0.035, 7, 16);
            for (var i = 0; i < n; i++) {
                var sx = x1 - (i + 1) * sw;
                if (i < S.built) {
                    ctx.fillStyle = '#c9b089'; ctx.fillRect(sx, y - wh, sw + 0.5, wh);
                    ctx.fillStyle = '#b39a74'; for (var c = 0; c < 2; c++) ctx.fillRect(sx + c * sw / 2 + sw * 0.1, y - wh - wh * 0.35, sw * 0.28, wh * 0.35);
                } else {
                    ctx.fillStyle = 'rgba(125,106,85,0.7)';
                    ctx.beginPath(); ell(ctx, sx + sw * 0.3, y - 2, sw * 0.25, 2.5); ell(ctx, sx + sw * 0.72, y - 1.5, sw * 0.2, 2); ctx.fill();
                }
            }
        }
        function drawBanner(k, ctx, W, H) {
            var g = S.g, w = S.wish;
            if (!w) return;
            var bw = g.bw, bh = g.bh, bx = (W - bw) / 2, by = g.by;
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, bx + 2, by + 3, bw, bh, 12); ctx.fill();
            ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
            ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
            // SMART badges, read left to right like the word
            var bs = clamp(bh * 0.44, 15, 24), gap = bs * 0.28, tw = NL * bs + (NL - 1) * gap, sx0 = bx + 12;
            for (var i = 0; i < NL; i++) {
                var cx = sx0 + i * (bs + gap) + bs / 2, cy = by + bh / 2, d = S.done[i], cur = i === S.li && (S.mode === 'aim' || S.mode === 'reveal');
                var sc = cur ? 1 + 0.1 * Math.sin(k.rt * 6) : 1;
                ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
                ctx.fillStyle = d === 1 ? C.gold : (d === -1 ? 'rgba(120,80,30,0.25)' : (cur ? C.red : 'rgba(142,31,31,0.12)'));
                rr(ctx, -bs / 2, -bs / 2, bs, bs, bs * 0.28); ctx.fill();
                ctx.strokeStyle = d === 1 ? C.goldD : 'rgba(142,31,31,0.6)'; ctx.lineWidth = 1.3; ctx.stroke();
                ctx.direction = 'ltr';
                txt(ctx, SM[i].key, 0, 1, font(bs * 0.62, 900), d === 1 ? '#4a2c0a' : (cur ? '#fff' : 'rgba(90,40,10,0.75)'));
                ctx.direction = 'rtl';
                ctx.restore();
            }
            var tx0 = sx0 + tw + 12, tx1 = bx + bw - 10;
            emoji(ctx, k, w.emoji, tx1 - bh * 0.32, by + bh / 2, clamp(bh * 0.42, 14, 22));
            block(ctx, '«' + w.wish + '»', (tx0 + tx1 - bh * 0.7) / 2, by + bh / 2 + 1, tx1 - tx0 - bh * 0.7, bh - 8, clamp(bh * 0.34, 12, 18), 900, '#3c1a08', 2);
            // what to aim for now + wind
            if (S.mode === 'aim' && S.li >= 0 && S.li < NL) {
                var L = SM[S.li], py = by + bh + 15, pw = pill(ctx, L.key + ' • ' + L.pick, W / 2, py, clamp(H * 0.036, 11, 14), 'rgba(142,31,31,0.92)', '#fff', C.gold);
                if (S.wind) {
                    var n = Math.abs(S.wind) > 0.78 ? 3 : (Math.abs(S.wind) > 0.6 ? 2 : 1);
                    var wx = W / 2 - pw / 2 - 52;
                    pill(ctx, '💨 ' + new Array(n + 1).join(S.wind < 0 ? '◀' : '▶'), Math.max(40, wx), py, 12, 'rgba(30,60,90,0.85)', '#dff3ff', '#9fd3f5');
                }
            }
        }
        function drawFlag(k, ctx, W, H) {
            if (S.ph < 2) return;
            var g = S.g, px = g.land ? (g.x1 + g.ax) / 2 - g.ah * 0.15 : W * 0.5, top = g.land ? g.y0 + 4 : g.y1 + 8, bot = g.land ? g.ground : g.y1 + g.ah * 0.6;
            ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(px, bot); ctx.lineTo(px, top); ctx.stroke();
            var L = 20 + Math.abs(S.wind) * 34, dir = S.wind < 0 ? -1 : 1, t = k.rt;
            ctx.fillStyle = C.red;
            ctx.beginPath(); ctx.moveTo(px, top + 2);
            for (var i = 1; i <= 6; i++) { var f = i / 6; ctx.lineTo(px + dir * L * f, top + 2 + f * 6 + Math.sin(t * 9 - f * 5) * 4 * f); }
            for (var j = 6; j >= 0; j--) { var f2 = j / 6; ctx.lineTo(px + dir * L * f2, top + 16 + Math.sin(t * 9 - f2 * 5) * 4 * f2 - f2 * 4); }
            ctx.closePath(); ctx.fill();
            drawCross(ctx, px + dir * L * 0.4, top + 10, 4, C.goldL, k.dpr);
        }
        function drawCard(k, ctx, W, H) {
            var c = S.card, g = S.g;
            if (!c) return;
            var a = c.t < 0.3 ? eob(c.t / 0.3) : clamp((c.dur - c.t) / 0.35, 0, 1);
            if (a <= 0) return;
            var w = Math.min(W * (g.land ? 0.56 : 0.9), 440), h = clamp(H * 0.2, 58, 84);
            var cx = g.land ? (g.x0 + g.x1) / 2 + W * 0.02 : W / 2, cy = g.land ? g.y0 + g.rowH : g.y0 + g.rowH;
            ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(cx, cy); ctx.scale(0.85 + 0.15 * a, 0.85 + 0.15 * a);
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 14); ctx.fill();
            ctx.fillStyle = 'rgba(70,12,12,0.95)'; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
            ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
            var R = h * 0.32, lx = w / 2 - R - 12;
            ctx.fillStyle = c.missed ? 'rgba(255,255,255,0.2)' : C.gold; ctx.beginPath(); circ(ctx, lx, 0, R); ctx.fill();
            ctx.strokeStyle = '#ffe7a3'; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.direction = 'ltr'; txt(ctx, c.key, lx, 1, font(R * 1.05, 900), c.missed ? '#fff' : '#4a1a0a'); ctx.direction = 'rtl';
            var tx = lx - R - 10, tw = tx + w / 2 - 12;
            txt(ctx, c.name + (c.missed ? '' : ' ✔'), tx, -h * 0.27, font(clamp(h * 0.2, 12, 16), 900), '#ffe7a3', 'right');
            var label = (c.why ? '💡 فايدته: ' : '🧱 عند نحميا: ') + c.line;
            block(ctx, label, tx - tw / 2, h * 0.12, tw, h * 0.58, clamp(h * 0.17, 11, 14), 700, '#fff5df', 2);
            ctx.restore();
        }
        function drawGoal(k, ctx, W, H) {
            var gl = S.goal;
            if (!gl || !S.wish) return;
            var a = gl.t < 0.35 ? eob(gl.t / 0.35) : clamp((gl.dur - gl.t) / 0.4, 0, 1);
            var w = Math.min(W * 0.82, 560), h = clamp(H * 0.34, 96, 150);
            ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(W / 2, H * 0.56); ctx.scale(0.8 + 0.2 * a, 0.8 + 0.2 * a);
            k.panel(ctx, { x: -w / 2, y: -h / 2, w: w, h: h });
            txt(ctx, '🎯 الأمنية بقت هدف ذكي', 0, -h * 0.26, font(clamp(h * 0.14, 14, 20), 900), C.red);
            block(ctx, S.wish.goal || S.wish.wish, 0, h * 0.1, w * 0.8, h * 0.46, clamp(h * 0.12, 12, 17), 800, '#3c1a08', 3);
            ctx.restore();
        }

        var k = createCore(host, data, api, {
            title: 'هدف ذكي', icon: '🏹',
            howto: { kind: 'drag', text: 'اسحب لورا من أي حتة وسيب عشان ترمي السهم. نشّن على الهدف اللي فيه حرف SMART المطلوب، ولو جه في النص 🎯 تاخد نقط أكتر.' },
            comboStep: 4, maxMult: 3, pad: [146.8, 220], lives: 3, factY: 0.8,
            rawMax: function (k) { return bestSeq(k, fill(NR, 10)) + 2 * k.askBonus; },
            init: function (k) {
                layout(k);
                for (var i = 0; i < 12; i++) S.leaves.push({ x: Math.random(), y: rand(0.15, 0.85), ph: rand(0, TAU), s: rand(0.7, 1.2) });
            },
            layout: function (k) { layout(k); },
            start: function (k) {
                if (!NL) { k.finish({ title: 'هدف ذكي', finaleT: 0.5 }); return; }
                startPhase(k, 0);
            },
            reward: function (k) { S.guide = GUIDE_N; return '👁️ تنشين ذهبي بيقرا الريح: ' + ar(GUIDE_N) + ' أهداف'; },
            update: function (k, dt) {
                var g = S.g, i;
                S.modeT += dt;
                if (S.twang > 0) S.twang = Math.max(0, S.twang - dt * 3);
                if (S.card) { S.card.t += dt; if (S.card.t >= S.card.dur) S.card = null; }
                if (S.goal) S.goal.t += dt;
                for (i = S.targets.length - 1; i >= 0; i--) {
                    var t = S.targets[i];
                    t.t += dt;
                    if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 2);
                    if (t.st === 'in' && t.t >= 0.35) { t.st = 'up'; t.t = 0; }
                    if (t.st === 'fall') {
                        t.vy += 900 * dt; t.y += t.vy * dt; t.x += t.vx * dt; t.rot += t.vr * dt;
                        if (t.t > 1.3) S.targets.splice(i, 1);
                        continue;
                    }
                    if (t.st === 'win' && t.t > 0.45) { t.y -= dt * 40 * (t.t - 0.45); }
                    if (S.ph === 1 && t.st !== 'win') {
                        t.x = t.bx + Math.cos(k.t * t.sp * 0.7 + t.ph) * g.cellW * 0.09;
                        t.y = t.by + Math.sin(k.t * t.sp + t.ph) * g.rowH * 0.14;
                    }
                }
                updateArrow(k, dt);
                for (i = S.grounded.length - 1; i >= 0; i--) { S.grounded[i].t += dt; if (S.grounded[i].t > 2.5) S.grounded.splice(i, 1); }
                for (i = 0; i < S.leaves.length; i++) {
                    var lf = S.leaves[i];
                    lf.x += (S.wind * 0.22 + 0.01) * dt * lf.s; lf.ph += dt * 3;
                    if (lf.x > 1.05) lf.x = -0.05; if (lf.x < -0.05) lf.x = 1.05;
                }
            },
            finale: function (k, dt) {
                if (k.info.win && Math.random() < dt * 5) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.15, k.H * 0.4), 10, { colors: [C.goldL, '#ff8fa3', '#fff', '#9dffb0'], grav: 120 });
            },
            down: function (k, p) { if (canShoot()) S.aim = { sx: p.x, sy: p.y, x: p.x, y: p.y }; },
            move: function (k, p) { if (S.aim) { S.aim.x = p.x; S.aim.y = p.y; } },
            up: function (k, p, cancel) {
                if (!S.aim) return;
                if (cancel) { S.aim = null; return; }
                S.aim.x = p.x; S.aim.y = p.y;
                shoot(k);
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, t = k.rt, i;
                blit(ctx, S.bg, 0, 0);
                for (var c = 0; c < 3; c++) puff(ctx, ((c * 0.37 + t * 0.008) % 1.2 - 0.1) * W, g.hz * (0.2 + c * 0.14), W * 0.05, 0.55);
                drawWallFar(ctx, W, H);
                drawFlag(k, ctx, W, H);
                if (S.ph >= 2 && S.mode !== 'goal') {
                    for (i = 0; i < S.leaves.length; i++) {
                        var lf = S.leaves[i], lx = lf.x * W, ly = lf.y * H + Math.sin(lf.ph) * 8;
                        ctx.save(); ctx.translate(lx, ly); ctx.rotate(lf.ph * 0.6);
                        ctx.fillStyle = i % 3 ? 'rgba(111,138,58,0.85)' : 'rgba(201,163,106,0.85)';
                        ctx.beginPath(); ell(ctx, 0, 0, 5 * lf.s, 2.2 * lf.s); ctx.fill();
                        ctx.restore();
                    }
                }
                for (i = 0; i < S.targets.length; i++) drawTarget(k, ctx, S.targets[i]);
                for (i = 0; i < S.grounded.length; i++) { var ga = S.grounded[i]; drawArrowShape(ctx, ga.x + Math.cos(ga.ang) * g.AL * 0.3, ga.y + Math.sin(ga.ang) * g.AL * 0.3, ga.ang, g.AL, clamp(2.5 - ga.t, 0, 1)); }
                if (S.arrow) drawArrowShape(ctx, S.arrow.x, S.arrow.y, S.arrow.ang, g.AL);
                drawArcher(k, ctx);
                drawBanner(k, ctx, W, H);
                drawCard(k, ctx, W, H);
                drawGoal(k, ctx, W, H);
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };

    /* ======================================================================
     * 2. focusTime -- ركّز ٢٥ دقيقة (البومودورو، مصفوفة أيزنهاور، أف ٥: ١٥-١٦)
     * A study desk in a Coptic home: the Pomodoro ring fills while you keep focus
     * (25 "minutes" in about 20 s). Pop-up cards jump up around the desk, each tagged
     * with its Eisenhower square. Time-wasters and "traps" (urgent, not important)
     * drain the focus bar while they stay up: tap or swipe them away fast. Important
     * ones (prayer bell, mum needs help, the exam moved to tomorrow) must be accepted
     * with ✔ -- dismissing one costs a life, ✔ on a distraction pulls you away.
     * Focus at zero costs a life. Between Pomodoros: a 5-minute break (tap water /
     * stretch / window). Round 3 is exam night: the square tags are hidden until you
     * act. Checkpoint reward: a do-not-disturb shield that bats distractions away
     * for a few seconds (important ones still come through).
     * Data: quads[5] (0 prayer, 1 urgent+important, 2 important, 3 trap, 4 waste),
     *       items[{t, e, q}], breakItems[3]{e, t}, breakTitle, dnd, pomodoro{work, rest},
     *       questions, intro, outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.focusTime = function (host, data, api) {
        data = data || {};
        var QN = (data.quads || []).map(function (s) { return plain(s || ''); });
        while (QN.length < 5) QN.push('');
        var pool = (data.items || []).filter(function (it) { return it && it.t && typeof it.q === 'number' && it.q >= 0 && it.q <= 4; })
            .map(function (it) { return { t: plain(it.t), e: plain(it.e || ''), q: it.q | 0 }; });
        var GOOD = pool.filter(function (it) { return it.q <= 2; }), BAD = pool.filter(function (it) { return it.q >= 3; });
        if (!GOOD.length) GOOD.push({ t: '…', e: '✅', q: 1 });
        if (!BAD.length) BAD.push({ t: '…', e: '📱', q: 4 });
        var BRK = (data.breakItems || []).filter(function (b) { return b && b.t; }).slice(0, 3).map(function (b) { return { t: plain(b.t), e: plain(b.e || '') }; });
        var pomo = data.pomodoro || {}, WORK = Math.max(1, Math.round(+pomo.work || 25)), REST = Math.max(1, Math.round(+pomo.rest || 5));
        var RD = [
            { n: 8, imp: 2, life: 4.8, ilife: 5.4, drain: 7, max: 2, dur: 20 },
            { n: 10, imp: 3, life: 4.1, ilife: 5, drain: 8, max: 3, dur: 21 },
            { n: 12, imp: 4, life: 3.5, ilife: 4.6, drain: 9.5, max: 4, dur: 22 }
        ];
        var TOTAL = RD[0].n + RD[1].n + RD[2].n, BREAK_T = 5.5, FAST = 1.6, CLEAN = 10, BRK_PTS = 5;
        var QCOL = ['#7d5fb0', '#d9453a', '#2e8b57', '#e6a817', '#7f8c8d'];
        var GQ = shuffle(GOOD), BQ = shuffle(BAD), gi = 0, bi = 0;
        function nextGood() { if (gi >= GQ.length) { GQ = shuffle(GOOD); gi = 0; } return GQ[gi++]; }
        function nextBad() { if (bi >= BQ.length) { BQ = shuffle(BAD); bi = 0; } return BQ[bi++]; }
        var S = { round: -1, mode: 'idle', modeT: 0, prog: 0, focus: 100, plan: [], at: [], next: 0, cards: [], id: 0,
            dnd: 0, pauseT: 0, doing: null, clean: true, brk: [], brkT: 0, lastTick: 0, bgs: [], lowT: 0, hint: { good: false, bad: false } };

        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.1;
            var deskY = Math.round(H * (land ? 0.78 : 0.84));
            var rr0 = land ? clamp(H * 0.12, 24, 60) : clamp(W * 0.11, 26, 56);
            var rcy = land ? Math.max(48 + rr0, H * 0.25) : Math.max(54 + rr0, H * 0.16);
            var cw = land ? Math.min(W * 0.3, 260) : Math.min(W * 0.86, 360), ch = land ? clamp(H * 0.16, 46, 66) : clamp(H * 0.085, 46, 66);
            var slots = [], i;
            if (land) { var fy = [0.24, 0.45, 0.66]; for (i = 0; i < 3; i++) { slots.push({ x: W * 0.79, y: H * fy[i] }); slots.push({ x: W * 0.21, y: H * fy[i] }); } }
            else for (i = 0; i < 5; i++) slots.push({ x: W / 2 + (i % 2 ? -1 : 1) * W * 0.025, y: rcy + rr0 + 44 + ch * 0.6 + i * (ch + 14) });
            var sh = land ? clamp(H * 0.46, 90, 220) : clamp(H * 0.3, 90, 200);
            return { W: W, H: H, land: land, deskY: deskY, rr: rr0, rcx: W / 2, rcy: rcy, fw: clamp(W * 0.24, 120, 230), fy: rcy + rr0 + 16,
                cw: cw, ch: ch, slots: slots, sx: W / 2, sh: sh, sfeet: deskY + sh * 0.42 };
        }
        function bgFor(k, n) {
            if (S.bgs[n]) return S.bgs[n];
            var g = S.g, W = g.W, H = g.H;
            S.bgs[n] = layer(W, H, k.dpr, function (x) {
                var wall = [['#f3e2c2', '#e8cfa2'], ['#efd3ac', '#dcb183'], ['#5e5470', '#3f3a55']][n];
                x.fillStyle = vgrad(x, 0, g.deskY, wall); x.fillRect(0, 0, W, g.deskY + 2);
                // window with the sky of this Pomodoro and a church far away
                var wx = g.land ? W * 0.05 : W * 0.06, wy = H * 0.1, ww = g.land ? W * 0.2 : W * 0.28, wh = g.land ? H * 0.38 : H * 0.16;
                var sky = [['#7fc2ee', '#cfe9f7'], ['#f2a36b', '#f7c77e'], ['#141a3d', '#2c2f5c']][n];
                x.fillStyle = vgrad(x, wy, wy + wh, sky); x.fillRect(wx, wy, ww, wh);
                if (n === 2) { var r = seeded(4); x.fillStyle = '#fff'; for (var s = 0; s < 14; s++) { x.beginPath(); circ(x, wx + r() * ww, wy + r() * wh * 0.6, 0.6 + r()); x.fill(); } x.fillStyle = '#fff4cf'; x.beginPath(); circ(x, wx + ww * 0.75, wy + wh * 0.25, wh * 0.08); x.fill(); }
                else { x.fillStyle = n === 1 ? '#ffd27a' : '#fff3c4'; x.beginPath(); circ(x, wx + ww * 0.7, wy + wh * (n === 1 ? 0.62 : 0.3), wh * 0.09); x.fill(); }
                x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip();
                chapel(x, wx + ww * 0.36, wy + wh, wh * 0.5, n === 2 ? '#0b0f26' : 'rgba(110,85,70,0.85)', n === 2 ? 'rgba(255,214,130,0.9)' : null);
                x.restore();
                x.strokeStyle = '#7a4a22'; x.lineWidth = 5; x.strokeRect(wx, wy, ww, wh);
                x.lineWidth = 3; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
                x.fillStyle = '#8a5a2b'; x.fillRect(wx - 6, wy + wh, ww + 12, 6);
                // icon of Christ on the wall (gold frame, halo, cross)
                var ix = g.land ? W * 0.86 : W * 0.86, iy = H * (g.land ? 0.1 : 0.05), iw = g.land ? W * 0.085 : W * 0.14, ih = iw * 1.3;
                x.fillStyle = '#9a6b1c'; rr(x, ix - iw / 2 - 4, iy - 4, iw + 8, ih + 8, 4); x.fill();
                x.fillStyle = n === 2 ? '#3a2a40' : '#6e1a1a'; x.fillRect(ix - iw / 2, iy, iw, ih);
                halo(x, ix, iy + ih * 0.36, iw * 0.24, k.dpr);
                x.fillStyle = '#c98d5f'; x.beginPath(); ell(x, ix, iy + ih * 0.38, iw * 0.13, iw * 0.16); x.fill();
                x.fillStyle = '#3b5f86'; x.beginPath(); x.moveTo(ix - iw * 0.38, iy + ih); x.quadraticCurveTo(ix, iy + ih * 0.5, ix + iw * 0.38, iy + ih); x.fill();
                copticCross(x, ix, iy - 12, 6, C.gold, '#5a3a10', 1);
                // shelf with books (landscape only, it would sit behind the cards in portrait)
                if (g.land) {
                    var shx = W * 0.62, shy = H * 0.16;
                    x.fillStyle = '#7a4a22'; x.fillRect(shx, shy + 26, W * 0.13, 5);
                    var bc = ['#8e1f1f', '#2e6f8f', '#e2b34d', '#2e8b57', '#6b4a8a', '#c0392b'];
                    for (var b = 0; b < 6; b++) { x.fillStyle = bc[b]; x.fillRect(shx + 4 + b * W * 0.019, shy + 4 + (b % 3) * 2, W * 0.015, 22 - (b % 3) * 2); }
                }
                // floor shadow under the desk area
                x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, g.deskY - 4, W, 4);
            });
            return S.bgs[n];
        }
        function deskLayer(k) {
            var g = S.g, W = g.W, H = g.H;
            S.fg = layer(W, H, k.dpr, function (x) {
                x.fillStyle = vgrad(x, g.deskY, H, ['#9a6634', '#7a4a22', '#5c3517']); x.fillRect(0, g.deskY, W, H - g.deskY);
                x.fillStyle = '#b37a43'; x.fillRect(0, g.deskY, W, 6);
                x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, g.deskY, W, 2);
                x.strokeStyle = 'rgba(40,20,5,0.22)'; x.lineWidth = 1;
                for (var i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, g.deskY + 14 + i * 13); x.bezierCurveTo(W * 0.3, g.deskY + 10 + i * 13, W * 0.7, g.deskY + 18 + i * 13, W, g.deskY + 12 + i * 13); x.stroke(); }
                // open notebook in front of the student
                var nx = g.sx, ny = g.deskY + 2, nw = Math.min(W * 0.2, 150), nh = Math.min(H * 0.05, 18);
                x.fillStyle = '#fffdf5'; x.beginPath(); x.moveTo(nx - nw / 2, ny - nh); x.lineTo(nx + nw / 2, ny - nh); x.lineTo(nx + nw / 2 + 8, ny + 4); x.lineTo(nx - nw / 2 - 8, ny + 4); x.closePath(); x.fill();
                x.strokeStyle = 'rgba(46,111,143,0.45)'; for (var l = 1; l < 3; l++) { x.beginPath(); x.moveTo(nx - nw / 2 + 6, ny - nh + l * nh / 3); x.lineTo(nx + nw / 2 - 6, ny - nh + l * nh / 3); x.stroke(); }
                x.strokeStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.moveTo(nx, ny - nh); x.lineTo(nx, ny + 4); x.stroke();
                // book stack (right) and lamp (left)
                var bx = g.land ? W * 0.68 : W * 0.78, bcol = ['#2e6f8f', '#8e1f1f', '#e2b34d'];
                for (var b = 0; b < 3; b++) { x.fillStyle = bcol[b]; rr(x, bx - 26 + b * 3, g.deskY - 9 - b * 9, 52, 9, 2); x.fill(); }
                var lx = g.land ? W * 0.32 : W * 0.18;
                x.strokeStyle = '#3d3d3d'; x.lineWidth = 3; x.lineCap = 'round';
                x.beginPath(); x.moveTo(lx, g.deskY); x.lineTo(lx + 8, g.deskY - 34); x.lineTo(lx - 10, g.deskY - 52); x.stroke();
                x.fillStyle = '#2e8b57'; x.beginPath(); x.moveTo(lx - 26, g.deskY - 40); x.lineTo(lx - 2, g.deskY - 58); x.lineTo(lx + 6, g.deskY - 46); x.closePath(); x.fill();
                x.fillStyle = '#3d3d3d'; x.beginPath(); ell(x, lx, g.deskY, 12, 3); x.fill();
            });
        }
        function layout(k) {
            S.g = G(k); S.bgs = [];
            deskLayer(k);
            for (var i = 0; i < S.cards.length; i++) { var c = S.cards[i], s = S.g.slots[c.slot % S.g.slots.length]; c.x = s.x; c.y = s.y; }
            for (var j = 0; j < S.brk.length; j++) placeBreak(j);
        }

        /* ---- plan and cards */
        function makePlan(R) {
            var plan = [], imp = {}, j;
            for (j = 0; j < R.imp; j++) imp[Math.min(R.n - 1, 1 + Math.round((j + 0.5) * (R.n - 1) / R.imp))] = 1;
            for (j = 0; j < R.n; j++) plan.push(imp[j] ? nextGood() : nextBad());
            return plan;
        }
        function liveCount() { var n = 0; for (var i = 0; i < S.cards.length; i++) if (isLive(S.cards[i])) n++; return n; }
        function isLive(c) { return c.st === 'in' || c.st === 'live' || c.st === 'blk'; }
        function freeSlot() {
            var used = {}, free = [], i;
            for (i = 0; i < S.cards.length; i++) used[S.cards[i].slot] = 1;
            for (i = 0; i < S.g.slots.length; i++) if (!used[i]) free.push(i);
            return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
        }
        function spawn(k) {
            var slot = freeSlot();
            if (slot < 0) return false;
            var it = S.plan[S.next++], R = RD[S.round], s = S.g.slots[slot], good = it.q <= 2;
            var c = { id: S.id++, it: it, good: good, slot: slot, x: s.x, y: s.y, st: 'in', t: 0, age: 0, life: good ? R.ilife : R.life,
                vx: 0, vy: 0, rot: 0, vr: 0, wob: rand(0, TAU), tag: S.round < 2 };
            if (!good && S.dnd > 0) c.st = 'blk';
            S.cards.push(c);
            if (it.q === 0 && k.audio.ac) { k.audio.bell(784, 0.07); k.audio.bell(988, 0.05, 0.18); }
            else k.sfx('tap');
            if (S.round === 0 && c.st !== 'blk') {
                if (good && !S.hint.good) { S.hint.good = true; k.pop(clamp(c.x, 90, k.W - 90), c.y - S.g.ch * 0.9, 'دي مهمة: دوس ✔', '#9dffb0', 15); }
                else if (!good && !S.hint.bad) { S.hint.bad = true; k.pop(clamp(c.x, 90, k.W - 90), c.y - S.g.ch * 0.9, 'اضغط عليه عشان تطرده', '#ffe0c8', 15); }
            }
            return true;
        }
        function cardRect(c) { var g = S.g; return { x: c.x - g.cw / 2, y: c.y - g.ch / 2, w: g.cw, h: g.ch }; }
        function okBtn(c) { var g = S.g, r = Math.min(g.ch * 0.33, 19); return { x: c.x - g.cw / 2 + r + 8, y: c.y, r: r }; }
        function points(c) { return c.age <= FAST ? 10 : 7; }
        function accept(k, c) {
            var g = S.g;
            c.tag = true;
            if (c.good) {
                c.st = 'acc'; c.t = 0;
                k.hit(points(c), clamp(c.x, 70, k.W - 70), c.y - g.ch * 0.75, { text: '✔ ' });
                k.emit(c.x, c.y, 16, { colors: ['#9dffb0', '#fff', C.goldL] });
                if (c.it.q === 0) k.glyphBurst(c.x, c.y, 5);
                S.pauseT = Math.max(S.pauseT, 0.9); S.doing = { e: c.it.e, t: 0, dur: 1.1 };
            } else {
                c.st = 'won'; c.t = 0;
                k.breakCombo(); S.clean = false;
                S.focus = Math.max(0, S.focus - 25); S.pauseT = Math.max(S.pauseT, 1.5);
                S.doing = { e: c.it.e, t: 0, dur: 1.5, bad: true };
                k.pop(clamp(c.x, 80, k.W - 80), c.y - g.ch * 0.75, 'اتسحبت! ' + (QN[c.it.q] || ''), '#ffb0a0', 16);
                k.sfx('bad'); k.shake(4, 0.2); k.flash('255,160,120', 0.25);
            }
        }
        function dismiss(k, c) {
            var g = S.g, dir = c.x >= g.W / 2 ? 1 : -1;
            c.tag = true;
            if (!c.good) {
                c.st = 'gone'; c.t = 0; c.vx = dir * rand(380, 520); c.vy = rand(-200, -80); c.vr = dir * rand(4, 8);
                k.hit(points(c), clamp(c.x, 70, k.W - 70), c.y - g.ch * 0.75, { text: '👋 ' });
                k.emit(c.x, c.y, 12, { colors: ['#fff', '#cfd8e3', QCOL[c.it.q]] });
                k.sfx('whoosh');
            } else {
                c.st = 'bad'; c.t = 0; S.clean = false;
                if (k.loseLife(clamp(c.x, 80, k.W - 80), c.y - g.ch * 0.75, 'دي كانت مهمة!') <= 0) {
                    S.mode = 'over';
                    k.finish({ lose: true, title: 'ولا يهمك… ركّز وجرّب تاني', finaleT: 1.3 });
                }
            }
        }
        function shieldBounce(k, c) {
            var g = S.g, dir = c.x >= g.W / 2 ? 1 : -1;
            c.st = 'gone'; c.t = 0; c.vx = dir * 520; c.vy = -260; c.vr = dir * 9; c.tag = true;
            k.hit(10, clamp(c.x, 70, k.W - 70), c.y - g.ch * 0.75, { text: '🛡️ ', silent: true });
            k.emit(c.x, c.y, 10, { colors: ['#bfe6ff', '#fff'] });
            k.sfx('coin');
        }
        function expire(k, c) {
            var g = S.g;
            c.tag = true; S.clean = false; c.t = 0;
            k.breakCombo();
            if (c.good) { c.st = 'miss'; S.focus = Math.max(0, S.focus - 10); k.pop(clamp(c.x, 80, k.W - 80), c.y - g.ch * 0.75, 'فاتتك! ' + (QN[c.it.q] || ''), '#ffd0c0', 15); k.sfx('lose'); }
            else { c.st = 'won'; S.focus = Math.max(0, S.focus - 15); k.pop(clamp(c.x, 80, k.W - 80), c.y - g.ch * 0.75, 'اتشتت!', '#ffb0a0', 16); k.sfx('bad'); k.shake(3, 0.18); }
        }
        function focusLost(k) {
            S.clean = false;
            for (var i = 0; i < S.cards.length; i++) { var c = S.cards[i]; if (!c.good && isLive(c)) { c.st = 'gone'; c.t = 0; c.vx = (c.x >= S.g.W / 2 ? 1 : -1) * 420; c.vy = -150; c.vr = 6; } }
            if (k.loseLife(S.g.rcx, S.g.fy + 26, 'تركيزك خلص!') <= 0) {
                S.mode = 'over';
                k.finish({ lose: true, title: 'ولا يهمك… اقفل الإشعارات وجرّب تاني', finaleT: 1.3 });
                return;
            }
            S.focus = 60; S.pauseT = Math.max(S.pauseT, 1);
        }

        /* ---- flow */
        function startRound(k, n) {
            var R = RD[n];
            S.round = n; S.mode = 'intro'; S.modeT = 0; S.prog = 0; S.focus = 100; S.next = 0; S.cards = []; S.clean = true; S.lastTick = 0;
            S.plan = makePlan(R); S.at = [];
            for (var i = 0; i < R.n; i++) S.at.push(0.05 + i * 0.83 / R.n);
            k.phaseCard(n + 1);
            k.after(1.2, function () { k.fact(5); });
            k.after(2.5, function () {
                S.mode = 'work'; S.modeT = 0; k.sfx('tick');
                if (n === 2) k.pop(k.W / 2, S.g.fy + 40, 'المربعات مستخبية… اقرا كويس!', '#ffe7a3', 16);
            });
        }
        function endRound(k) {
            S.mode = 'done'; S.modeT = 0;
            k.pop(k.W / 2, S.g.fy + 36, '🍅 بومودورو ' + ar(S.round + 1) + ' خلص!', C.goldL, 22);
            if (S.clean) k.addScore(CLEAN, k.W / 2, S.g.fy + 70, 'تركيز كامل ');
            k.sfx('tier');
            k.emit(S.g.rcx, S.g.rcy, 30, { colors: ['#e8533f', C.goldL, '#9dffb0', '#fff'] });
            k.glyphBurst(S.g.rcx, S.g.rcy, 6);
            var n = S.round;
            k.after(1.5, function () {
                if (n >= 2) { k.finish({ title: 'ذاكرت ٣ بومودورو بتركيز! 🍅', finaleT: 2.4 }); return; }
                startBreak(k, n);
            });
        }
        function placeBreak(i) {
            var g = S.g, b = S.brk[i];
            if (!b) return;
            var pos = g.land ? [{ x: g.W * 0.21, y: g.H * 0.42 }, { x: g.W * 0.79, y: g.H * 0.42 }, { x: g.W * 0.79, y: g.H * 0.66 }][i]
                : [{ x: g.W * 0.25, y: g.slots[0].y + 10 }, { x: g.W * 0.75, y: g.slots[0].y + 10 }, { x: g.W * 0.5, y: g.slots[2].y }][i];
            b.x = pos.x; b.y = pos.y;
        }
        function startBreak(k, n) {
            S.mode = 'break'; S.modeT = 0; S.brkT = 0; S.cards = []; S.next = 0;
            S.brk = BRK.map(function (b) { return { b: b, done: false, t: 0, x: 0, y: 0 }; });
            for (var i = 0; i < S.brk.length; i++) placeBreak(i);
            k.sfx('power');
            S.afterBreak = n + 1;
        }
        function endBreak(k) {
            S.mode = 'idle'; S.brk = [];
            var n2 = S.afterBreak;
            k.checkpoint(function () { startRound(k, n2); });
        }

        /* ---- drawing */
        function drawCardBox(k, ctx, c) {
            var g = S.g, w = g.cw, h = g.ch, a = 1, sc = 1, rot = 0, x = c.x, y = c.y;
            if (c.st === 'in') sc = eob(clamp(c.t / 0.28, 0, 1));
            else if (c.st === 'live') rot = c.age < 0.6 ? Math.sin(c.age * 40) * 0.04 * (1 - c.age / 0.6) : 0;
            else if (c.st === 'gone') { a = clamp(1 - c.t / 0.55, 0, 1); rot = c.rot; }
            else if (c.st === 'acc') { var p = eo(clamp(c.t / 0.45, 0, 1)); x = lerp(c.x, g.sx, p); y = lerp(c.y, g.deskY - g.sh * 0.35, p); sc = 1 - p * 0.7; a = 1 - p * 0.6; }
            else if (c.st === 'won') { var q = eo(clamp(c.t / 0.55, 0, 1)); x = lerp(c.x, g.rcx, q); y = lerp(c.y, g.rcy, q); sc = 1 - q * 0.6; a = 1 - q * 0.7; }
            else if (c.st === 'miss') a = clamp(1 - c.t / 0.6, 0, 1);
            else if (c.st === 'bad') { a = clamp(1 - (c.t - 0.4) / 0.4, 0, 1); x += Math.sin(c.t * 50) * 5 * (1 - clamp(c.t / 0.5, 0, 1)); }
            if (a <= 0) return;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
            var good = c.good, revealed = c.tag;
            ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 12); ctx.fill();
            var body = c.st === 'bad' ? '#ffd9d2' : (c.st === 'acc' ? '#e4ffe8' : '#fdf6e6');
            ctx.fillStyle = body; rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
            ctx.strokeStyle = revealed ? QCOL[c.it.q] : '#8a5a2b'; ctx.lineWidth = 2.2; ctx.stroke();
            // emoji at the right, text in the middle, the ✔ button at the left
            var er = h * 0.36;
            ctx.fillStyle = revealed ? 'rgba(0,0,0,0.06)' : 'rgba(138,90,43,0.1)'; ctx.beginPath(); circ(ctx, w / 2 - er - 6, 0, er); ctx.fill();
            emoji(ctx, k, c.it.e, w / 2 - er - 6, 1, er * 1.15);
            var b = okBtn(c), bx = b.x - c.x;
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); circ(ctx, bx + 1, 2, b.r); ctx.fill();
            ctx.fillStyle = '#2e8b57'; ctx.beginPath(); circ(ctx, bx, 0, b.r); ctx.fill();
            ctx.strokeStyle = '#d5ffe0'; ctx.lineWidth = 1.5; ctx.stroke();
            checkMark(ctx, bx, 0, b.r * 0.8, '#fff', Math.max(2.5, b.r * 0.22));
            var tx0 = bx + b.r + 6, tx1 = w / 2 - er * 2 - 12;
            block(ctx, c.it.t, (tx0 + tx1) / 2, 1, Math.max(30, tx1 - tx0), h - 10, clamp(h * 0.22, 11, 15), 800, C.ink, 3);
            // small ✖ hint at the top corner: tapping the card sends it away
            ctx.fillStyle = 'rgba(120,60,30,0.75)'; ctx.beginPath(); circ(ctx, w / 2 - 4, -h / 2 + 4, 8); ctx.fill();
            crossMark(ctx, w / 2 - 4, -h / 2 + 4, 6, '#fff', 1.8);
            // life bar
            if (c.st === 'live' || c.st === 'in') {
                var left = clamp(1 - c.age / c.life, 0, 1);
                ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-w / 2 + 12, h / 2 - 6, w - 24, 3);
                ctx.fillStyle = left > 0.35 ? C.gold : '#e0443a'; ctx.fillRect(-w / 2 + 12, h / 2 - 6, (w - 24) * left, 3);
            }
            if (revealed && QN[c.it.q]) pill(ctx, QN[c.it.q], -w * 0.12, -h / 2, 10, QCOL[c.it.q], '#fff', 'rgba(255,255,255,0.7)');
            else if (!revealed) pill(ctx, '؟', -w * 0.12, -h / 2, 10, '#5b3212', '#ffe9b8');
            if (c.st === 'blk') {
                ctx.fillStyle = 'rgba(150,210,255,0.35)'; rr(ctx, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 14); ctx.fill();
                ctx.strokeStyle = 'rgba(190,230,255,0.95)'; ctx.lineWidth = 2; ctx.stroke();
                emoji(ctx, k, '🛡️', 0, 0, h * 0.5);
            }
            ctx.restore();
        }
        function drawRing(k, ctx) {
            var g = S.g, cx = g.rcx, cy = g.rcy, r = g.rr, brk = S.mode === 'break';
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); circ(ctx, cx + 2, cy + 4, r + 8); ctx.fill();
            var face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r + 8);
            face.addColorStop(0, '#fffaf0'); face.addColorStop(1, brk ? '#cfeedd' : '#f6dcc8');
            ctx.fillStyle = face; ctx.beginPath(); circ(ctx, cx, cy, r + 8); ctx.fill();
            ctx.strokeStyle = brk ? '#2e8b57' : '#b8402e'; ctx.lineWidth = 2; ctx.stroke();
            var frac = brk ? 1 - S.brkT / BREAK_T : S.prog;
            arcRing(ctx, cx, cy, r - 2, frac, brk ? '#3fbf7f' : '#e8533f', Math.max(6, r * 0.2), 'rgba(120,40,20,0.15)');
            for (var i = 0; i < 12; i++) {
                var an = i / 12 * TAU;
                ctx.fillStyle = 'rgba(90,40,20,0.35)'; ctx.beginPath(); circ(ctx, cx + Math.cos(an) * (r * 0.68), cy + Math.sin(an) * (r * 0.68), i % 3 ? 1 : 2); ctx.fill();
            }
            emoji(ctx, k, brk ? '🧃' : '🍅', cx, cy - r - 6, clamp(r * 0.42, 14, 24));
            var mins = brk ? Math.max(0, Math.ceil(REST * (1 - S.brkT / BREAK_T))) : Math.min(WORK, Math.floor(S.prog * WORK));
            txt(ctx, ar(mins), cx, cy - r * 0.08, font(r * 0.62, 900), brk ? '#1d5a2c' : '#7a1f12');
            txt(ctx, brk ? 'دقايق بريك' : ('من ' + ar(WORK) + ' دقيقة'), cx, cy + r * 0.42, font(clamp(r * 0.2, 9, 13), 800), '#5b3212');
            if (!brk) {
                // focus bar
                var fw = g.fw, fx = cx - fw / 2, fy = g.fy, f = S.focus / 100;
                ctx.fillStyle = 'rgba(40,14,6,0.6)'; rr(ctx, fx - 4, fy - 9, fw + 8, 18, 9); ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, fx, fy - 5, fw, 10, 5); ctx.fill();
                var col = f > 0.6 ? '#3fbf7f' : (f > 0.3 ? '#e6a817' : '#e0443a');
                if (f <= 0.3 && Math.sin(k.rt * 14) > 0) col = '#ff7b6b';
                ctx.fillStyle = col; rr(ctx, fx, fy - 5, Math.max(4, fw * f), 10, 5); ctx.fill();
                emoji(ctx, k, '🧠', fx + fw + 16, fy, 15);
            }
        }
        function drawStudent(k, ctx) {
            var g = S.g, t = k.rt, brk = S.mode === 'break';
            var lift = brk ? 10 + Math.abs(Math.sin(t * 3)) * 6 : 0;
            var writing = S.mode === 'work' && S.pauseT <= 0;
            var arm = brk ? 2.9 + Math.sin(t * 3) * 0.1 : (writing ? 1.2 + Math.sin(t * 11) * 0.1 : 0.9);
            var hand = person(ctx, k, g.sx, g.sfeet, g.sh, -1, { mantle: '#2e6f8f', arm: arm, arm2: brk ? 2.9 : 0.5, lift: lift, noShadow: true });
            if (!brk) {
                ctx.strokeStyle = '#1d3d5c'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x - 4, hand.y + 9); ctx.stroke();
            }
            return hand;
        }
        function drawBreak(k, ctx, W, H) {
            var g = S.g, a = clamp(S.brkT / 0.4, 0, 1);
            if (data.breakTitle) pill(ctx, plain(data.breakTitle), W / 2, g.fy + 2, clamp(H * 0.04, 12, 16), 'rgba(29,90,44,0.92)', '#fff', '#9dffb0');
            for (var i = 0; i < S.brk.length; i++) {
                var b = S.brk[i], r = clamp(g.ch * 0.62, 26, 40), bob = Math.sin(k.rt * 3 + i) * 4;
                ctx.save(); ctx.globalAlpha = a * (b.done ? 0.65 : 1); ctx.translate(b.x, b.y + bob);
                var s = b.done ? 1 + 0.15 * eob(clamp(b.t / 0.3, 0, 1)) - 0.15 : 1 + Math.sin(k.rt * 5 + i) * 0.04;
                ctx.scale(s, s);
                ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); circ(ctx, 2, 4, r); ctx.fill();
                ctx.fillStyle = b.done ? '#d8f7e1' : '#fffaf0'; ctx.beginPath(); circ(ctx, 0, 0, r); ctx.fill();
                ctx.strokeStyle = b.done ? '#2e8b57' : '#3fbf7f'; ctx.lineWidth = 3; ctx.stroke();
                emoji(ctx, k, b.b.e, 0, -2, r * 0.95);
                if (b.done) checkMark(ctx, r * 0.55, r * 0.5, r * 0.4, '#2e8b57', 4);
                ctx.restore();
                txt(ctx, b.b.t, b.x, b.y + bob + r + 14, font(clamp(H * 0.036, 11, 14), 900), '#fff', 'center', 3.5, 'rgba(20,40,20,0.7)');
            }
        }
        function drawShield(k, ctx, W, H) {
            if (S.dnd <= 0 || S.mode !== 'work') return;
            var g = S.g, cy = g.deskY, rx = g.land ? W * 0.2 : W * 0.44, ry = cy - (g.rcy - g.rr - 12);
            var a = clamp(S.dnd / 1, 0, 1);
            ctx.save(); ctx.globalAlpha = a;
            ctx.fillStyle = 'rgba(120,190,255,0.1)';
            ctx.beginPath(); ctx.ellipse(g.rcx, cy, rx, ry, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(170,220,255,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -k.rt * 30;
            ctx.beginPath(); ctx.ellipse(g.rcx, cy, rx, ry, 0, Math.PI, TAU); ctx.stroke(); ctx.setLineDash([]);
            ctx.restore();
            pill(ctx, '🛡️ ' + ar(Math.ceil(S.dnd)), g.rcx + g.fw / 2 + 52, g.fy, 12, 'rgba(30,60,90,0.88)', '#dff3ff', '#9fd3f5');
        }

        var k = createCore(host, data, api, {
            title: 'ركّز ٢٥ دقيقة', icon: '⏱️',
            howto: { kind: 'tap', text: 'اضغط على المشتتات (📞 المقالب و🗑️ الضياع) بسرعة عشان تطردها قبل ما تسحب تركيزك. لكن المهم بجد دوس عليه ✔ متطردهوش!' },
            comboStep: 4, maxMult: 3, pad: [164.8, 247], lives: 3, factY: 0.8,
            rawMax: function (k) { return bestSeq(k, fill(TOTAL, 10)) + 3 * CLEAN + 2 * BRK.length * BRK_PTS + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startRound(k, 0); },
            reward: function (k) { S.dnd = 7; return plain(data.dnd) || '🛡️ وضع عدم الإزعاج'; },
            update: function (k, dt) {
                var g = S.g, i, c;
                S.modeT += dt;
                if (S.doing) { S.doing.t += dt; if (S.doing.t > S.doing.dur) S.doing = null; }
                for (i = S.cards.length - 1; i >= 0; i--) {
                    c = S.cards[i];
                    c.t += dt;
                    if (c.st === 'gone') { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 900 * dt; c.rot += c.vr * dt; if (c.t > 0.6) S.cards.splice(i, 1); continue; }
                    if ((c.st === 'acc' && c.t > 0.5) || (c.st === 'won' && c.t > 0.6) || (c.st === 'miss' && c.t > 0.65) || (c.st === 'bad' && c.t > 0.85)) { S.cards.splice(i, 1); continue; }
                }
                if (S.mode === 'break') {
                    S.brkT += dt;
                    for (i = 0; i < S.brk.length; i++) if (S.brk[i].done) S.brk[i].t += dt;
                    if (S.brkT >= BREAK_T) endBreak(k);
                    return;
                }
                if (S.mode !== 'work') return;
                var R = RD[S.round], drain = 0;
                if (S.dnd > 0) S.dnd = Math.max(0, S.dnd - dt);
                while (S.next < S.plan.length && S.prog >= S.at[S.next] && liveCount() < R.max) { if (!spawn(k)) break; }
                for (i = 0; i < S.cards.length; i++) {
                    c = S.cards[i];
                    if (c.st === 'in' && c.t >= 0.28) { c.st = 'live'; }
                    if (c.st === 'blk') { if (c.t >= 0.5) shieldBounce(k, c); continue; }
                    if (c.st === 'live' || c.st === 'in') {
                        c.age += dt;
                        if (!c.good) {
                            drain += R.drain;
                            if (S.round < 2 && Math.random() < dt * 6) {
                                var fx = g.rcx + rand(-g.fw / 2, g.fw / 2);
                                k.emit(c.x, c.y, 1, { colors: ['rgba(255,110,90,0.9)'], dir: Math.atan2(g.fy - c.y, fx - c.x), spread: 0.15, vmin: 160, vmax: 230, grav: 0, up: 0.001, lmin: 0.5, lmax: 0.8, rmin: 1.5, rmax: 2.6 });
                            }
                        }
                        if (c.age >= c.life) expire(k, c);
                    }
                }
                if (drain > 0) S.focus -= drain * dt;
                else S.focus = Math.min(100, S.focus + 12 * dt);
                if (S.focus <= 0) { S.focus = 0; focusLost(k); if (S.mode === 'over') return; }
                if (S.pauseT > 0) S.pauseT -= dt;
                else S.prog += dt / R.dur * (0.3 + 0.7 * S.focus / 100);
                var pending = S.next < S.plan.length || liveCount() > 0;
                if (pending) S.prog = Math.min(S.prog, 0.985);
                var tick = Math.floor(S.prog * WORK / 5);
                if (tick > S.lastTick) { S.lastTick = tick; k.sfx('tick'); }
                if (!pending && S.prog >= 1) { S.prog = 1; endRound(k); }
            },
            finale: function (k, dt) {
                if (k.info.win && Math.random() < dt * 5) k.emit(rand(k.W * 0.1, k.W * 0.9), rand(k.H * 0.15, k.H * 0.4), 10, { colors: ['#e8533f', C.goldL, '#fff', '#9dffb0'], grav: 120 });
            },
            down: function (k, p) {
                var i, c;
                if (S.mode === 'break') {
                    for (i = 0; i < S.brk.length; i++) {
                        var b = S.brk[i], r = clamp(S.g.ch * 0.62, 26, 40) + 10;
                        if (b.done || (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y) > r * r) continue;
                        b.done = true; b.t = 0;
                        k.addScore(BRK_PTS, b.x, b.y - r - 8, '✔ ');
                        k.emit(b.x, b.y, 14, { colors: ['#9dffb0', '#fff', '#bfe6ff'] });
                        k.sfx('coin');
                        var all = true; for (var j = 0; j < S.brk.length; j++) if (!S.brk[j].done) all = false;
                        if (all) S.brkT = Math.max(S.brkT, BREAK_T - 0.9);
                        return;
                    }
                    return;
                }
                if (S.mode !== 'work') return;
                for (i = S.cards.length - 1; i >= 0; i--) {
                    c = S.cards[i];
                    if (c.st !== 'in' && c.st !== 'live') continue;
                    if (!inRect(p, cardRect(c), 4)) continue;
                    var ob = okBtn(c);
                    if ((p.x - ob.x) * (p.x - ob.x) + (p.y - ob.y) * (p.y - ob.y) <= (ob.r + 7) * (ob.r + 7)) accept(k, c);
                    else dismiss(k, c);
                    return;
                }
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, n = Math.max(0, S.round), i;
                blit(ctx, bgFor(k, n), 0, 0);
                if (n === 2) {
                    var lx = g.land ? W * 0.32 - 18 : W * 0.18 - 18, gl = ctx.createRadialGradient(lx, g.deskY - 40, 4, lx, g.deskY - 20, H * 0.45);
                    gl.addColorStop(0, 'rgba(255,220,140,0.45)'); gl.addColorStop(1, 'rgba(255,220,140,0)');
                    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
                }
                var hand = drawStudent(k, ctx);
                blit(ctx, S.fg, 0, 0);
                // the phone on the desk lights up while a distraction is live
                var buzz = false;
                for (i = 0; i < S.cards.length; i++) if (!S.cards[i].good && S.cards[i].st === 'live') buzz = true;
                var phx = g.land ? W * 0.6 : W * 0.66, phy = g.deskY + 10;
                ctx.save(); ctx.translate(phx + (buzz ? Math.sin(k.rt * 60) * 1.5 : 0), phy);
                ctx.fillStyle = '#222'; rr(ctx, -14, -6, 28, 12, 3); ctx.fill();
                ctx.fillStyle = buzz ? 'rgba(120,200,255,0.9)' : '#3a3a3a'; rr(ctx, -12, -4, 24, 8, 2); ctx.fill();
                ctx.restore();
                drawRing(k, ctx);
                drawShield(k, ctx, W, H);
                if (S.doing) {
                    var da = clamp(1 - (S.doing.t - S.doing.dur + 0.3) / 0.3, 0, 1);
                    ctx.save(); ctx.globalAlpha = da;
                    var dx = hand ? g.sx : W / 2, dy = g.sfeet - g.sh - 18;
                    ctx.fillStyle = S.doing.bad ? 'rgba(255,220,210,0.95)' : 'rgba(228,255,232,0.95)'; ctx.beginPath(); circ(ctx, dx, dy, 18); ctx.fill();
                    ctx.strokeStyle = S.doing.bad ? '#c0392b' : '#2e8b57'; ctx.lineWidth = 2; ctx.stroke();
                    emoji(ctx, k, S.doing.e, dx, dy, 18);
                    ctx.restore();
                } else if (S.mode === 'work' && S.focus < 35) emoji(ctx, k, '😵‍💫', g.sx, g.sfeet - g.sh - 16, 18);
                for (i = 0; i < S.cards.length; i++) drawCardBox(k, ctx, S.cards[i]);
                if (S.mode === 'break') drawBreak(k, ctx, W, H);
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);

/*
 * level2-arcade-life-extra.js (part C)
 * Level 2 (مهارات الحياة والقيادة / جيل يصنع التغيير): second canvas arcade for stations 4 and 5.
 * Adds two games to the global L1_ARCADE using the shared kit exposed by level1-arcade.js:
 *   roofFriends (أصحاب المفلوج, مر ٢), wallGuard (حراس السور, نح ٤ و ٦)
 * Interface: docs/superpowers/specs/2026-09-29-level1-contracts.md (section B).
 * All lesson / Bible text (intro, outro, facts, phases, excuses, boosts, wars, responses,
 * finale lines, rewards) comes from the game's data; only generic UI strings live here.
 * Plain global script, ES5, no image files. Must load after level1-arcade.js.
 */
(function (K) {
    'use strict';
    if (!K || typeof L1_ARCADE === 'undefined') return;

    var C = K.C, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp, rand = K.rand;
    var eo = K.eo, eob = K.eob, shuffle = K.shuffle, seeded = K.seeded, ar = K.ar, plain = K.plain;
    var font = K.font, strList = K.strList, rr = K.rr, circ = K.circ, ell = K.ell, txt = K.txt;
    var block = K.block, inRect = K.inRect, vgrad = K.vgrad, layer = K.layer, blit = K.blit;
    var blitTiled = K.blitTiled, ridge = K.ridge, drawCross = K.drawCross, heartPath = K.heartPath;
    var figure = K.figure, flame = K.flame, tinyPerson = K.tinyPerson, emojiSprite = K.emojiSprite;
    var createCore = K.createCore;

    /* ============================================================ local helpers */
    // Exact raw score of a run of combo hits taken in this order (mirrors k.hit's multiplier).
    function seqRaw(k, list) {
        var st = k.opt.comboStep || 4, mx = k.opt.maxMult || 4, s = 0;
        for (var i = 0; i < list.length; i++) s += list[i] * Math.min(mx, 1 + Math.floor((i + 1) / st));
        return s;
    }
    function rep(n, v, out) { out = out || []; for (var i = 0; i < n; i++) out.push(v); return out; }
    function obj(d) { return d && typeof d === 'object' ? d : {}; }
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
    function speech(ctx, s, x, y, maxW, size, W, a, who) {
        s = plain(s);
        if (!s) return;
        ctx.save();
        ctx.globalAlpha = a == null ? 1 : clamp(a, 0, 1);
        ctx.font = font(size, 800);
        var lines = K.wrap(ctx, s, maxW), w = 0, i;
        if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] += '…'; }
        for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
        if (who) { ctx.font = font(size * 0.8, 900); w = Math.max(w, ctx.measureText(plain(who)).width); }
        var lh = size * 1.4, bw = w + size * 1.6, bh = lines.length * lh + size * (who ? 1.9 : 0.9);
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
        if (who) { txt(ctx, plain(who), bx + bw / 2, by + size * 0.85, font(size * 0.8, 900), C.red); ty += size; }
        for (i = 0; i < lines.length; i++) txt(ctx, lines[i], bx + bw / 2, ty + i * lh, font(size, 800), C.ink);
        ctx.restore();
    }
    function ring(ctx, x, y, r, frac, col, lw) {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = lw || 3.5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0.001, 1)); ctx.stroke();
    }
    function cloud(ctx, x, y, s, a) {
        ctx.fillStyle = 'rgba(255,248,235,' + a + ')';
        ctx.beginPath(); ell(ctx, x, y, s, s * 0.32); ell(ctx, x - s * 0.4, y + 2, s * 0.5, s * 0.25); ell(ctx, x + s * 0.45, y + 3, s * 0.45, s * 0.22); ell(ctx, x + s * 0.1, y - s * 0.18, s * 0.45, s * 0.28); ctx.fill();
    }
    function palm(ctx, x, y, h, sway) {
        ctx.save(); ctx.translate(x, y);
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(2, h * 0.05); ctx.lineCap = 'round';
        var tx = h * 0.12 + sway * h * 0.04, ty = -h;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(h * 0.02, -h * 0.55, tx, ty); ctx.stroke();
        ctx.strokeStyle = '#3f6a2a'; ctx.lineWidth = Math.max(1.5, h * 0.035);
        for (var i = 0; i < 7; i++) {
            var a = -Math.PI / 2 + (i - 3) * 0.48 + sway * 0.06, L = h * (0.42 + (i % 2) * 0.08);
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.7 - L * 0.1, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.6 + L * 0.35); ctx.stroke();
        }
        ctx.restore();
    }
    function sky(x, W, h, stops, sun) {
        x.fillStyle = vgrad(x, 0, h, stops); x.fillRect(0, 0, W, h);
        if (sun) {
            var g = x.createRadialGradient(sun[0], sun[1], 2, sun[0], sun[1], sun[2] * 6);
            g.addColorStop(0, 'rgba(255,236,170,0.85)'); g.addColorStop(1, 'rgba(255,200,120,0)');
            x.fillStyle = g; x.fillRect(0, 0, W, h);
            x.fillStyle = '#ffe9a8'; x.beginPath(); circ(x, sun[0], sun[1], sun[2]); x.fill();
        }
    }
    function emoAt(ctx, k, e, x, y, size) {
        var c = emojiSprite(e, Math.max(8, size), k.dpr);
        ctx.drawImage(c, x - c._w / 2, y - c._h / 2, c._w, c._h);
    }
    // Flat-roofed house of the period (white-washed box, dark door, outside stair).
    function house(x, hx, gy, w, h, col, r) {
        x.fillStyle = col; x.fillRect(hx, gy - h, w, h);
        x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(hx + w * 0.82, gy - h, w * 0.18, h);
        x.fillStyle = 'rgba(120,90,60,0.55)'; x.fillRect(hx - 2, gy - h - 3, w + 4, 4);
        x.fillStyle = '#5a3a22';
        x.beginPath(); x.moveTo(hx + w * 0.38, gy); x.lineTo(hx + w * 0.38, gy - h * 0.42); x.arc(hx + w * 0.47, gy - h * 0.42, w * 0.09, Math.PI, 0); x.lineTo(hx + w * 0.56, gy); x.closePath(); x.fill();
        x.fillStyle = 'rgba(60,40,25,0.7)'; x.fillRect(hx + w * 0.12, gy - h * 0.72, w * 0.1, h * 0.12);
        if (r > 0.5) {
            x.strokeStyle = 'rgba(120,90,60,0.6)'; x.lineWidth = 2;
            x.beginPath();
            for (var s = 0; s < 5; s++) { x.moveTo(hx + w + s * 3, gy - s * h / 5); x.lineTo(hx + w + s * 3 + 4, gy - s * h / 5); }
            x.stroke();
        }
    }

    /* ======================================================================
     * roofFriends -- أصحاب المفلوج (مر ٢: ١-١٢)
     * Phase 1: four friends carry the bed through the crowded street of
     *   Capernaum: tap or drag to a lane, dodge the crowd and the floating
     *   excuses, pick up the love / faith boosts (four boosts = a short shield).
     * Phase 2: on the roof: tap the numbered tiles in order to uncover and dig
     *   through the roof before time runs out (two layers; excuse tiles are traps).
     * Phase 3: lower the bed: hold the left / right half to pay out each rope and
     *   keep the bed level all the way down to Jesus. Finale: «فلما رأى يسوع إيمانهم»,
     *   and the man walks out carrying his bed.
     * Data: excuses[], boosts[], roofLine, roofRef, finale{faith, who, forgive,
     * forgiveRef, rise, riseRef, crowd, crowdRef}, rewards[2], questions, intro,
     * outro, facts, phases.
     * ==================================================================== */
    L1_ARCADE.roofFriends = function (host, data, api) {
        data = data || {};
        var excuses = shuffle(strList(data.excuses)), boosts = strList(data.boosts), fin = obj(data.finale), rewards = strList(data.rewards);
        if (!excuses.length) excuses = ['…'];
        if (!boosts.length) boosts = ['💛'];
        var NC = 16, NE = 8, NBO = 8, NT = [8, 10], NX = [0, 2], COLS = [4, 4], ROWS = [2, 3], TT = [9, 12], NMK = 8;
        var VAL = { crowd: 2, ex: 5, boost: 8 }, TILE = 5, LAYER = 10, MARK = 10;
        var ROBES = ['#8e1f1f', '#3f6a8a', '#5b7d3a', '#c08a3e', '#7d5a8c', '#a0522d', '#4a5a6a'];
        var HEADS = ['#3a2414', '#e9e1cf', '#7a2a1a', '#2b3a5a', '#d8c08a', '#5a3517'];
        var S = {
            ph: -1, active: false, say: [], id: 0, fade: 0,
            // phase 1: the street
            waves: [], wi: 0, acc: 0, items: [], lane: 1, ly: 1, inv: 0, faith: 0, shield: 0, sp: 0, dist: 0, walk: 0, midFact: false,
            // phase 2: the roof
            layerN: 0, live: false, tiles: [], cols: 4, rows: 2, next: 1, need: 0, tT: 0, tMax: 1, idle: 0, debris: [], extra: 1, open: 0, dig: 0,
            // phase 3: the ropes
            Ll: 0, Lr: 0, D: 1, marks: [], stun: 0, slipT: 3, steady: 0, sway: 0, swayV: 0, lastD: 0, keyL: 0, keyR: 0, lean: 0,
            fin: 0
        };
        S.waves = buildPlan();
        var ptrs = {}, core = null;

        // Waves of the street: each wave keeps one lane free; boosts only ever sit in the free lane,
        // so a perfect run can dodge everything and still collect every boost.
        function buildPlan() {
            var out = [], c = NC, e = NE, b = NBO, w = 0, ei = 0, bi = 0;
            while (c + e > 0 || b > 0) {
                var free = Math.floor(Math.random() * 3);
                var lanes = shuffle([0, 1, 2].filter(function (l) { return l !== free; }));
                var n = Math.min(c + e, w < 4 ? 1 : (Math.random() < 0.45 ? 2 : 1)), items = [], i;
                for (i = 0; i < n; i++) {
                    if (e > 0 && (c <= 0 || Math.random() < e / (c + e))) { e--; items.push({ lane: lanes[i], kind: 'ex', s: excuses[ei++ % excuses.length] }); }
                    else { c--; items.push({ lane: lanes[i], kind: 'crowd' }); }
                }
                if (b > 0 && (n === 0 || w % 2 === 1)) { b--; items.push({ lane: free, kind: 'boost', s: boosts[bi++ % boosts.length] }); }
                // judged in array order on the same frame: ascending value = the best combo order
                items.sort(function (p, q) { return VAL[p.kind] - VAL[q.kind]; });
                if (items.length) out.push(items);
                w++;
            }
            return out;
        }
        function perfectList() {
            var l = [], i, j;
            for (i = 0; i < S.waves.length; i++) for (j = 0; j < S.waves[i].length; j++) l.push(VAL[S.waves[i][j].kind]);
            rep(NT[0] + NT[1], TILE, l);
            rep(NMK, MARK, l);
            return l;
        }

        function G(k) {
            var W = k.W, H = k.H, top = Math.round(H * 0.42), lh = (H - top - 6) / 3;
            var gw = Math.min(W * 0.56, 460), gh = Math.min(H * 0.42, 220), pad = clamp(W * 0.08, 34, 70);
            var roofY = Math.round(clamp(H * 0.2, 56, 140));
            var bedW = clamp(Math.min(W * 0.16, H * 0.34), 84, 160);
            var gcy = Math.max(H * 0.56, 64 + gh / 2 + 24);
            return {
                W: W, H: H, top: top, lh: lh, lanes: [top + lh * 0.5, top + lh * 1.5, top + lh * 2.5],
                fh: clamp(lh * 0.92, 40, 120), gx: W * 0.7, bedW: bedW, gap: Math.max(W * 0.5, bedW * 2.4),
                gw: gw, gh: gh, pad: pad, gcx: W * 0.5, gcy: gcy,
                roofY: roofY, cx: W * 0.47, b0: roofY + 34, b1: H - 24, jh: clamp(H * 0.3, 80, 170),
                cfh: clamp(roofY * 0.78, 38, 96), br: clamp(H * 0.09, 26, 46)
            };
        }
        function feetY(lane) { var g = S.g; return lerp(g.lanes[0], g.lanes[2], lane / 2) + g.lh * 0.32; }
        function layout(k) {
            var g = G(k), W = g.W, H = g.H;
            S.g = g;
            S.D = g.b1 - g.b0;
            // phase 1 layers
            S.town = layer(W, g.top + 2, k.dpr, function (x, w, h) {
                sky(x, w, h, ['#4f86c0', '#9cc7e6', '#f6dfb0'], [w * 0.22, h * 0.24, Math.max(8, h * 0.07)]);
                x.fillStyle = 'rgba(120,130,150,0.45)'; ridge(x, w, h * 0.5, h * 0.1, 41, 3, h); x.fill();
                x.fillStyle = vgrad(x, h * 0.52, h * 0.7, ['#6fb1d4', '#3d7fa8']); x.fillRect(0, h * 0.52, w, h * 0.18);
                x.fillStyle = 'rgba(255,255,255,0.35)';
                for (var i = 0; i < 9; i++) x.fillRect(w * (0.05 + i * 0.11), h * (0.57 + (i % 3) * 0.035), w * 0.04, 1.5);
            });
            S.houses = layer(W, g.top + 2, k.dpr, function (x, w, h) {
                var r = seeded(7), hx = 6, gy = h;
                while (hx < w - 40) {
                    var hw = clamp(w * (0.08 + r() * 0.06), 46, 120), hh = h * (0.28 + r() * 0.22);
                    if (hx + hw > w - 8) break;
                    house(x, hx, gy, hw, hh, ['#efe3c8', '#e2cfa6', '#d6bf92', '#e9d9b8'][Math.floor(r() * 4)], r());
                    hx += hw + 8 + r() * 14;
                    if (r() > 0.6 && hx < w - 30) { palm(x, hx + 6, gy, h * 0.5, r() - 0.5); hx += 16; }
                }
            });
            S.road = layer(W, H - g.top + 2, k.dpr, function (x, w, h) {
                x.fillStyle = vgrad(x, 0, h, ['#d8b27a', '#c9a36a', '#a8844f']); x.fillRect(0, 0, w, h);
                var r = seeded(31);
                for (var i = 0; i < 70; i++) {
                    x.fillStyle = r() > 0.5 ? 'rgba(90,60,30,0.2)' : 'rgba(255,240,200,0.18)';
                    x.beginPath(); ell(x, r() * w, r() * h, 3 + r() * 9, 2 + r() * 4); x.fill();
                }
            });
            // phase 2 layer: the house and its flat roof
            S.roofBg = layer(W, H, k.dpr, function (x) {
                var gx0 = g.gcx - g.gw / 2, gx1 = g.gcx + g.gw / 2, gy0 = g.gcy - g.gh / 2, gy1 = g.gcy + g.gh / 2;
                var rx0 = gx0 - g.pad, rx1 = gx1 + g.pad, ry0 = gy0 - 14, ry1 = gy1 + 14;
                sky(x, W, H, ['#5a8cc4', '#a9cde6', '#f3dfb4'], [W * 0.84, H * 0.12, Math.max(10, H * 0.035)]);
                var r = seeded(19);
                for (var i = 0; i < 14; i++) {
                    var bw = W * (0.05 + r() * 0.05), bh = H * (0.06 + r() * 0.1), bx = i * W * 0.075 - 10;
                    x.fillStyle = 'rgba(150,120,95,' + (0.35 + r() * 0.2) + ')'; x.fillRect(bx, ry0 - bh + 10, bw, bh);
                }
                x.fillStyle = 'rgba(0,0,0,0.18)'; rr(x, rx0 + 6, ry0 + 8, rx1 - rx0, ry1 - ry0, 8); x.fill();
                x.fillStyle = vgrad(x, ry0, ry1, ['#d3b382', '#c19f6c']); rr(x, rx0, ry0, rx1 - rx0, ry1 - ry0, 8); x.fill();
                x.strokeStyle = 'rgba(90,60,30,0.35)'; x.lineWidth = 1.2; x.stroke();
                x.fillStyle = '#ece0c6'; x.fillRect(rx0 - 6, ry1, rx1 - rx0 + 12, 12);
                x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(rx0 - 6, ry1 + 10, rx1 - rx0 + 12, 2);
                x.fillStyle = vgrad(x, ry1 + 12, H, ['#efe4cc', '#d9c7a2']); x.fillRect(rx0 + 8, ry1 + 12, rx1 - rx0 - 16, H - ry1 - 12);
                // outside stair up to the roof
                x.fillStyle = '#d8c7a4';
                for (var s = 0; s < 6; s++) x.fillRect(rx1 + 4 + s * 7, ry1 + 12 + s * (H - ry1 - 12) / 6, 10, (H - ry1 - 12) / 6 + 1);
                // crowd pressing at the door
                var n = Math.ceil((rx1 - rx0) / 16);
                for (var c = 0; c < n; c++) {
                    var px = rx0 + 8 + c * 16 + r() * 6;
                    tinyPerson(x, px, H + 4, clamp(H * 0.13, 26, 60), ROBES[c % ROBES.length], HEADS[c % HEADS.length], -1, 0);
                }
            });
            // phase 3 layer: inside the house, the roof cut open above
            S.room = layer(W, H, k.dpr, function (x) {
                var hx0 = g.cx - g.bedW / 2 - 8, hx1 = g.cx + g.bedW / 2 + 8;
                x.fillStyle = vgrad(x, 0, g.roofY, ['#4f86c0', '#9cc7e6']); x.fillRect(0, 0, W, g.roofY);
                x.fillStyle = vgrad(x, g.roofY, H, ['#efe4cc', '#ddcba6', '#c9b38a']); x.fillRect(0, g.roofY, W, H - g.roofY);
                // niches
                for (var a = 0; a < 2; a++) {
                    var ax = a ? W * 0.84 : W * 0.14, aw = clamp(W * 0.07, 24, 60), ay = g.roofY + (H - g.roofY) * 0.25;
                    x.fillStyle = 'rgba(110,80,50,0.35)';
                    x.beginPath(); x.moveTo(ax - aw / 2, ay + aw * 1.6); x.lineTo(ax - aw / 2, ay); x.arc(ax, ay, aw / 2, Math.PI, 0); x.lineTo(ax + aw / 2, ay + aw * 1.6); x.closePath(); x.fill();
                }
                // light shaft through the hole
                var lg = x.createLinearGradient(0, g.roofY, 0, H);
                lg.addColorStop(0, 'rgba(255,240,190,0.5)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
                x.fillStyle = lg;
                x.beginPath(); x.moveTo(hx0, g.roofY); x.lineTo(hx1, g.roofY); x.lineTo(hx1 + 40, H); x.lineTo(hx0 - 40, H); x.closePath(); x.fill();
                // floor
                x.fillStyle = '#b39468'; x.fillRect(0, H - 12, W, 12);
                // the roof: beams and packed earth, with the hole
                x.fillStyle = '#8f6a45'; x.fillRect(0, g.roofY, hx0, 20); x.fillRect(hx1, g.roofY, W - hx1, 20);
                x.fillStyle = '#6b4a2a';
                for (var b = 8; b < W; b += 34) if (b < hx0 - 6 || b > hx1 + 2) x.fillRect(b, g.roofY + 16, 8, 8);
                x.fillStyle = '#c9a877'; x.fillRect(0, g.roofY - 4, hx0, 5); x.fillRect(hx1, g.roofY - 4, W - hx1, 5);
                x.fillStyle = '#7d6a55';
                for (var d = 0; d < 6; d++) { x.beginPath(); ell(x, hx0 + 3 - d * 4, g.roofY + 2 + d * 2, 5, 3); ell(x, hx1 - 3 + d * 4, g.roofY + 2 + d * 2, 5, 3); x.fill(); }
                // the crowd inside, packed on both sides
                var r = seeded(23), jx = g.cx + g.bedW * 0.9, ch = clamp(H * 0.16, 30, 80);
                for (var row = 0; row < 2; row++) {
                    for (var px = 10 + row * 9; px < W - 6; px += ch * 0.42) {
                        if (px > g.cx - g.bedW * 0.75 && px < jx + ch * 0.6) continue;
                        tinyPerson(x, px, H - 10 - (1 - row) * ch * 0.22, ch * (row ? 1 : 0.86), ROBES[Math.floor(r() * ROBES.length)], HEADS[Math.floor(r() * HEADS.length)], -1, px < g.cx ? 1 : -1);
                    }
                }
            });
        }

        /* ---- phases */
        function startPhase(k, n) {
            S.ph = n; S.active = false; S.fade = n > 0 ? 1 : 0;
            if (n === 0) {
                S.wi = 0; S.acc = S.g.gap * 0.45; S.items = []; S.lane = 1; S.ly = 1;
                k.after(1.2, function () { k.fact(5.5); });
            } else if (n === 1) {
                S.layerN = 0; S.tiles = []; S.debris = []; S.open = 0; S.live = false;
                k.after(2.4, function () { setupLayer(k, 0); });
            } else {
                S.Ll = 0; S.Lr = 0; S.stun = 0; S.slipT = 3.2; S.sway = 0; S.swayV = 0; S.lastD = 0; ptrs = {};
                S.marks = [];
                for (var i = 0; i < NMK; i++) S.marks.push({ at: S.D * (i + 1) / (NMK + 1), st: 'on', g: 0 });
                k.after(0.5, function () { k.fact(4.5); });
            }
            k.phaseCard(n + 1);
            k.after(2.4, function () { S.active = true; });
        }
        function endPhase(k, delay) {
            S.active = false;
            var n2 = S.ph + 1;
            k.after(delay || 0.8, function () { k.checkpoint(function () { startPhase(k, n2); }); });
        }
        function lose(k) {
            k.finish({ lose: true, title: 'ولا يهمك… أصحاب المفلوج ما استسلموش، جرّب تاني', finaleT: 1.2 });
        }

        /* ---- phase 1: the street */
        function spawnWave() {
            var w = S.waves[S.wi++];
            for (var i = 0; i < w.length; i++) S.items.push({ id: S.id++, lane: w[i].lane, kind: w[i].kind, s: w[i].s || '', x: -70, st: 'on', t: 0 });
        }
        function judgeA(k, it, cur) {
            var g = S.g, y = feetY(it.lane) - g.fh * 0.9;
            if (it.lane === cur) {
                if (it.kind === 'boost') {
                    it.st = 'got'; it.t = 0;
                    k.hit(VAL.boost, g.gx, y, { text: plain(it.s) + ' ' });
                    k.emit(g.gx, y + 10, 14, { colors: ['#ff6b6b', C.goldL, '#fff'], grav: -60, up: 60 });
                    S.faith += 1;
                    if (S.faith >= 4) {
                        S.faith = 0; S.shield = 4.5;
                        k.pop(g.gx, y - 34, '💪 درع الإيمان!', '#9dffb0', 18);
                        k.sfx('power');
                    }
                    return false;
                }
                if (S.shield > 0 || S.inv > 0) {
                    it.st = 'bump'; it.t = 0;
                    if (S.shield > 0) { k.pop(g.gx, y, '🛡️', '#fff', 20); k.sfx('whoosh'); }
                    return false;
                }
                it.st = 'hit'; it.t = 0; S.inv = 1.4;
                k.emit(g.gx - g.bedW * 0.4, y + 20, 12, { colors: ['#b8a58a', '#fff', '#e0443a'], grav: 300 });
                if (k.loseLife(g.gx, y, it.kind === 'ex' ? '«' + plain(it.s) + '» وقّفتكم!' : 'اتزنقنا!') <= 0) { lose(k); return true; }
                return false;
            }
            if (it.kind === 'boost') { it.st = 'miss'; it.t = 0; return false; }
            it.st = 'pass'; it.t = 0;
            if (it.kind === 'ex') { k.hit(VAL.ex, it.x, y, { text: '🚫 ' }); k.emit(it.x, y + 10, 8, { colors: ['#6a5a7a', '#fff', C.goldL] }); }
            else k.hit(VAL.crowd, it.x, y + 14, { silent: true, size: 15 });
            return false;
        }
        function updA(k, dt) {
            var g = S.g, i, it;
            S.ly += clamp(S.lane - S.ly, -dt * 9, dt * 9);
            S.inv = Math.max(0, S.inv - dt); S.shield = Math.max(0, S.shield - dt);
            if (!S.active) return;
            S.sp = g.W * lerp(0.3, 0.42, clamp(S.wi / Math.max(1, S.waves.length), 0, 1));
            S.dist += S.sp * dt; S.walk += dt * 9;
            if (S.wi < S.waves.length) {
                S.acc += S.sp * dt;
                if (S.acc >= g.gap) { S.acc -= g.gap; spawnWave(); }
                if (!S.midFact && S.wi >= S.waves.length / 2) { S.midFact = true; k.fact(5); }
            }
            var cur = Math.round(S.ly), live = 0;
            for (i = 0; i < S.items.length; i++) {
                it = S.items[i];
                if (it.st === 'on') {
                    it.x += S.sp * dt;
                    if (it.x >= g.gx) { if (judgeA(k, it, cur)) return; }
                    else live++;
                } else { it.t += dt; it.x += S.sp * dt * (it.st === 'hit' || it.st === 'bump' ? 0.3 : 1); }
            }
            for (i = S.items.length - 1; i >= 0; i--) { it = S.items[i]; if (it.x > g.W + 90 || (it.st !== 'on' && it.st !== 'pass' && it.st !== 'miss' && it.t > 1)) S.items.splice(i, 1); }
            if (S.wi >= S.waves.length && !live) endPhase(k, 1);
        }

        /* ---- phase 2: the roof */
        function setupLayer(k, n) {
            var cells = [], r, c, i;
            S.layerN = n; S.cols = COLS[n]; S.rows = ROWS[n];
            for (r = 0; r < S.rows; r++) for (c = 0; c < S.cols; c++) cells.push({ c: c, r: r });
            cells = shuffle(cells);
            S.tiles = [];
            for (i = 0; i < cells.length; i++) {
                var t = { c: cells[i].c, r: cells[i].r, n: 0, s: '', st: 'on', wig: 0, pop: 0 };
                if (i < NT[n]) t.n = i + 1;
                else if (i < NT[n] + NX[n]) t.s = excuses[(i + n * 3) % excuses.length];
                else t.st = 'off';
                S.tiles.push(t);
            }
            S.next = 1; S.need = NT[n]; S.tMax = TT[n] * S.extra; S.tT = S.tMax; S.idle = 0; S.live = true;
            k.sfx('page');
        }
        function tileRect(t) {
            var g = S.g, cw = g.gw / S.cols, ch = g.gh / S.rows;
            return { x: g.gcx - g.gw / 2 + t.c * cw + 3, y: g.gcy - g.gh / 2 + t.r * ch + 3, w: cw - 6, h: ch - 6 };
        }
        function knock(k, t, hard) {
            var b = tileRect(t), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
            t.st = 'off';
            S.debris.push({ x: cx, y: cy, w: b.w, h: b.h, vx: rand(-80, 80), vy: rand(-260, -160), rot: 0, vr: rand(-6, 6), t: 0, look: S.layerN, ex: !!t.s });
            k.emit(cx, cy, hard ? 10 : 6, { colors: S.layerN ? ['#9b734b', '#6b4a2a', '#d8c39a'] : ['#e0c07a', '#b48a48', '#fff3cf'], grav: 420, vmin: 40, vmax: 200 });
        }
        function layerDone(k, late) {
            var g = S.g, i;
            S.live = false;
            for (i = 0; i < S.tiles.length; i++) if (S.tiles[i].st === 'on') knock(k, S.tiles[i], false);
            if (!late) {
                var f = S.tT / S.tMax, b = f >= 0.4 ? LAYER : Math.round(f / 0.4 * LAYER);
                if (b > 0) k.addScore(b, g.gcx, g.gcy - g.gh * 0.3, b >= LAYER ? 'بسرعة! ' : '', C.goldL, 22);
            }
            k.shake(4, 0.25); k.sfx('thud');
            if (S.layerN === 0) {
                k.after(1.1, function () { setupLayer(k, 1); });
            } else {
                S.open = 0.001;
                k.sfx('power');
                k.glyphBurst(g.gcx, g.gcy, 10);
                if (data.roofLine) k.after(0.5, function () { S.say.push({ s: '«' + plain(data.roofLine) + '»', who: plain(data.roofRef || ''), x: g.gcx, y: g.gcy - g.gh * 0.55, t: 0, dur: 3.4 }); });
                endPhase(k, 3.2);
            }
        }
        function downB(k, p) {
            if (!S.live) return;
            for (var i = 0; i < S.tiles.length; i++) {
                var t = S.tiles[i];
                if (t.st !== 'on' || !inRect(p, tileRect(t), 2)) continue;
                var b = tileRect(t), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
                S.idle = 0;
                if (t.n && t.n === S.next) {
                    knock(k, t, true);
                    k.hit(TILE, cx, cy - 14, { pitch: S.next % 7 });
                    k.shake(2, 0.1);
                    S.dig = 1; S.next++;
                    if (S.next > S.need) layerDone(k, false);
                } else if (t.s) {
                    t.wig = 0.5; S.tT = Math.max(0.01, S.tT - 1.5);
                    k.breakCombo(); k.sfx('bad'); k.shake(4, 0.2);
                    k.pop(cx, cy - 18, '«' + plain(t.s) + '»… ده عذر!', '#ffb0a0', 15);
                } else {
                    t.wig = 0.5; S.tT = Math.max(0.01, S.tT - 1);
                    k.breakCombo(); k.sfx('bad');
                    k.pop(cx, cy - 18, 'الدور على ' + ar(S.next), '#ffd0c0', 15);
                }
                return;
            }
        }
        function updB(k, dt) {
            var g = S.g, i;
            S.dig = Math.max(0, S.dig - dt * 3);
            for (i = 0; i < S.tiles.length; i++) S.tiles[i].wig = Math.max(0, S.tiles[i].wig - dt);
            for (i = S.debris.length - 1; i >= 0; i--) {
                var d = S.debris[i];
                d.t += dt; d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
                if (d.t > 1.4 || d.y > g.H + 60) S.debris.splice(i, 1);
            }
            if (S.open > 0) S.open = Math.min(1, S.open + dt * 0.8);
            if (!S.active || !S.live) return;
            S.tT -= dt; S.idle += dt;
            if (S.tT <= 0) {
                S.tT = 0;
                if (k.loseLife(g.gcx, g.gcy - g.gh * 0.3, 'اتأخرنا!') <= 0) { lose(k); return; }
                layerDone(k, true);
            }
        }

        /* ---- phase 3: the ropes */
        function holdL() { if (S.keyL) return true; for (var id in ptrs) if (ptrs[id] < 0) return true; return false; }
        function holdR() { if (S.keyR) return true; for (var id in ptrs) if (ptrs[id] > 0) return true; return false; }
        function bedPos() {
            var g = S.g;
            return { x: g.cx + S.sway, y: g.b0 + (S.Ll + S.Lr) / 2, a: Math.atan2(S.Lr - S.Ll, g.bedW) };
        }
        function updC(k, dt) {
            var g = S.g, i;
            S.steady = Math.max(0, S.steady - dt);
            var L = holdL(), R = holdR(), st = S.steady > 0;
            S.lean += ((L || R ? 1 : 0) - S.lean) * Math.min(1, dt * 8);
            S.swayV += -S.sway * 16 * dt; S.swayV *= Math.exp(-1.4 * dt); S.sway += S.swayV * dt;
            if (!S.active) return;
            if (S.stun > 0) { S.stun -= dt; return; }
            var v = S.D / 17, amp = st ? 0.06 : 0.36;
            var mL = 1 + amp * Math.sin(k.t * 1.7 + 0.6) + (st ? 0 : 0.12 * Math.sin(k.t * 4.3));
            var mR = 1 + amp * Math.sin(k.t * 1.23 + 2.2) + (st ? 0 : 0.12 * Math.sin(k.t * 3.7 + 1));
            if (L) S.Ll = Math.min(S.D, S.Ll + v * mL * dt);
            if (R) S.Lr = Math.min(S.D, S.Lr + v * mR * dt);
            if (!st && Math.min(S.Ll, S.Lr) < S.D * 0.92) {
                S.slipT -= dt;
                var amt = g.bedW * rand(0.1, 0.15), nextAt = S.D * 2;
                for (i = 0; i < S.marks.length; i++) if (S.marks[i].st === 'on') { nextAt = S.marks[i].at; break; }
                // a slip never lands just before a mark: a quick player can always level it in time
                if (S.slipT <= 0 && nextAt - (S.Ll + S.Lr) / 2 < amt * 1.3 + 8) S.slipT = 0.3;
                else if (S.slipT <= 0) {
                    S.slipT = rand(2.6, 4.2);
                    var side = Math.random() < 0.5 ? -1 : 1;
                    if (side < 0) S.Ll = Math.min(S.D, S.Ll + amt); else S.Lr = Math.min(S.D, S.Lr + amt);
                    S.swayV += side * 30;
                    var bp0 = bedPos();
                    k.sfx('thud'); k.shake(3, 0.2);
                    k.pop(bp0.x + side * g.bedW * 0.5, bp0.y - 30, 'الحبل فلت شوية!', '#ffe0b0', 14);
                }
            }
            var d = (S.Ll - S.Lr) / g.bedW;
            S.swayV += (d - S.lastD) * 50; S.lastD = d;
            var bp = bedPos();
            if (Math.abs(d) > 0.42) {
                var mid = (S.Ll + S.Lr) / 2;
                S.Ll = S.Lr = mid; S.lastD = 0; S.stun = 0.9;
                if (k.loseLife(bp.x, bp.y - 30, 'السرير مال!') <= 0) { lose(k); return; }
                return;
            }
            var avg = (S.Ll + S.Lr) / 2;
            for (i = 0; i < S.marks.length; i++) {
                var m = S.marks[i];
                if (m.st !== 'on' || avg < m.at) continue;
                m.st = 'past';
                var a = Math.abs(d);
                if (a < 0.08) { m.g = 3; k.hit(MARK, bp.x, bp.y - 40, { text: 'متزن! ' }); k.glyphBurst(bp.x, bp.y - 20, 3); }
                else if (a < 0.2) { m.g = 2; k.hit(6, bp.x, bp.y - 40); }
                else { m.g = 1; k.hit(2, bp.x, bp.y - 40, { text: 'مال شوية ' }); }
            }
            if (S.Ll >= S.D - 0.5 && S.Lr >= S.D - 0.5) {
                S.active = false; ptrs = {}; S.fin = 0;
                k.sfx('thud'); k.shake(3, 0.2);
                k.emit(bp.x, g.b1 + 8, 16, { colors: ['#d8c39a', '#fff', C.goldL], grav: 200 });
                k.finish({ title: 'وصّلوا صاحبهم ليسوع! 🛏️', finaleT: 6.4 });
            }
        }

        /* ---- drawing */
        function friend(ctx, x, y, h, robe, head, ph, hx, hy) {
            var s = h / 30;
            tinyPerson(ctx, x, y, h, robe, head, ph, -1);
            ctx.strokeStyle = robe; ctx.lineWidth = Math.max(2, 2.6 * s); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x, y - 18 * s); ctx.lineTo(hx, hy); ctx.stroke();
            ctx.fillStyle = C.skin; ctx.beginPath(); circ(ctx, hx, hy, Math.max(1.5, 1.8 * s)); ctx.fill();
        }
        function drawMan(ctx, u, w, t) {
            // lying on the mat, head toward the left end
            ctx.fillStyle = '#f3ead6'; ctx.beginPath(); ell(ctx, -w * 0.37, -9 * u, 9 * u, 4.5 * u); ctx.fill();
            ctx.fillStyle = C.skin; ctx.beginPath(); circ(ctx, -w * 0.36, -14 * u, 7 * u); ctx.fill();
            ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.arc(-w * 0.36, -14 * u, 7.4 * u, Math.PI * 0.55, Math.PI * 1.45); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#3a2414'; ctx.lineWidth = Math.max(1, u);
            ctx.beginPath(); ctx.moveTo(-w * 0.33, -16 * u); ctx.lineTo(-w * 0.3, -16 * u); ctx.stroke();
            ctx.fillStyle = '#6f8fb0';
            ctx.beginPath(); ctx.moveTo(-w * 0.29, -7 * u); ctx.quadraticCurveTo(-w * 0.05, -21 * u + Math.sin(t * 2) * 0.6, w * 0.38, -11 * u); ctx.lineTo(w * 0.42, -6 * u); ctx.lineTo(-w * 0.29, -6 * u); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, 1.5 * u);
            ctx.beginPath(); ctx.moveTo(-w * 0.12, -15 * u); ctx.lineTo(-w * 0.1, -6.5 * u); ctx.moveTo(w * 0.12, -14 * u); ctx.lineTo(w * 0.13, -6.5 * u); ctx.stroke();
        }
        function drawBed(ctx, x, y, w, ang, t, empty) {
            var u = w / 100;
            ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
            ctx.fillStyle = '#7a4a1e'; rr(ctx, -w / 2, -2 * u, w, 7 * u, 3 * u); ctx.fill();
            ctx.fillStyle = '#d8c39a'; rr(ctx, -w / 2 + 3 * u, -7 * u, w - 6 * u, 7 * u, 3 * u); ctx.fill();
            ctx.strokeStyle = 'rgba(90,60,20,0.5)'; ctx.lineWidth = 1; ctx.stroke();
            if (!empty) drawMan(ctx, u, w, t);
            ctx.restore();
        }
        function drawGroup(ctx, k, x, y) {
            var g = S.g, h = g.fh, bw = g.bedW, ph = S.active ? S.walk : -1, by = y - h * 0.68 + (S.active ? Math.sin(S.walk * 2) * 1.2 : 0);
            ctx.save();
            if (S.inv > 0 && Math.floor(k.rt * 12) % 2 === 0) ctx.globalAlpha = 0.45;
            if (S.shield > 0) {
                var sg = ctx.createRadialGradient(x, y - h * 0.5, 4, x, y - h * 0.5, bw * 0.9);
                sg.addColorStop(0, 'rgba(255,231,163,0.5)'); sg.addColorStop(1, 'rgba(255,231,163,0)');
                ctx.fillStyle = sg; ctx.beginPath(); circ(ctx, x, y - h * 0.5, bw * 0.9); ctx.fill();
            }
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ell(ctx, x, y, bw * 0.6, 5); ctx.fill();
            friend(ctx, x - bw * 0.38, y - h * 0.1, h * 0.9, ROBES[1], HEADS[0], ph < 0 ? -1 : ph + 1.6, x - bw * 0.36, by + 2);
            friend(ctx, x + bw * 0.38, y - h * 0.1, h * 0.9, ROBES[2], HEADS[2], ph < 0 ? -1 : ph + 4.7, x + bw * 0.36, by + 2);
            drawBed(ctx, x, by, bw, 0, k.rt);
            friend(ctx, x - bw * 0.3, y, h, ROBES[0], HEADS[1], ph, x - bw * 0.33, by + 3);
            friend(ctx, x + bw * 0.3, y, h, ROBES[3], HEADS[3], ph < 0 ? -1 : ph + 3.1, x + bw * 0.33, by + 3);
            ctx.restore();
        }
        function drawItem(ctx, k, it) {
            var g = S.g, y = feetY(it.lane), h = g.fh, a = 1, t = it.t;
            if (it.st === 'got' || it.st === 'hit' || it.st === 'bump' || (it.kind === 'ex' && it.st === 'pass')) a = clamp(1 - t / 0.7, 0, 1);
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a;
            if (it.kind === 'crowd') {
                var jy = it.st === 'hit' || it.st === 'bump' ? -Math.sin(Math.min(1, t * 2) * Math.PI) * h * 0.3 : Math.sin(k.rt * 3 + it.id) * 1.2;
                for (var j = 0; j < 2; j++) {
                    var px = it.x + (j ? h * 0.18 : -h * 0.2);
                    tinyPerson(ctx, px, y + jy - j * 3, h * (j ? 0.86 : 0.95), ROBES[(it.id + j * 3) % ROBES.length], HEADS[(it.id + j) % HEADS.length], -1, 1);
                }
                if (it.st === 'hit') txt(ctx, '💢', it.x, y - h * 1.1, font(18, 900), '#fff');
            } else if (it.kind === 'ex') {
                var ey = y - h * 0.62 + Math.sin(k.rt * 3 + it.id) * 4 - (it.st === 'pass' ? t * 40 : 0), sc = it.st === 'hit' ? 1 + t : (it.st === 'pass' ? 1 - t * 0.5 : 1);
                ctx.translate(it.x, ey); ctx.scale(sc, sc);
                ctx.fillStyle = 'rgba(40,25,50,0.35)'; ctx.beginPath(); ell(ctx, 0, 6, 50, 22); ctx.fill();
                ctx.fillStyle = 'rgba(70,60,90,0.85)'; ctx.beginPath(); ell(ctx, -16, -14, 16, 10); ell(ctx, 4, -18, 18, 12); ell(ctx, 20, -12, 13, 9); ctx.fill();
                chip(ctx, it.s, 0, 0, clamp(g.H * 0.042, 12, 16), 'rgba(40,25,50,0.92)', '#f0d9ff', 'rgba(200,160,255,0.7)');
            } else {
                var by = y - h * 0.55 + Math.sin(k.rt * 4 + it.id) * 3, r = clamp(h * 0.2, 10, 22);
                if (it.st === 'got') { by -= t * 60; }
                var hg = ctx.createRadialGradient(it.x, by, 2, it.x, by, r * 2.4);
                hg.addColorStop(0, 'rgba(255,220,140,0.75)'); hg.addColorStop(1, 'rgba(255,220,140,0)');
                ctx.fillStyle = hg; ctx.beginPath(); circ(ctx, it.x, by, r * 2.4); ctx.fill();
                ctx.save(); ctx.translate(it.x, by); ctx.scale(1 + Math.sin(k.rt * 6) * 0.06, 1 + Math.sin(k.rt * 6) * 0.06);
                heartPath(ctx, 0, 0, r * 1.25); ctx.fillStyle = '#e0443a'; ctx.fill(); ctx.strokeStyle = C.goldL; ctx.lineWidth = 2; ctx.stroke();
                ctx.restore();
                chip(ctx, it.s, it.x, by + r * 1.4, clamp(g.H * 0.036, 11, 14), 'rgba(142,31,31,0.9)', '#ffe9b8', C.gold);
            }
            ctx.restore();
        }
        function drawA(k, ctx, W, H) {
            var g = S.g, i, L;
            blit(ctx, S.town, 0, 0);
            for (var c = 0; c < 3; c++) cloud(ctx, ((c * 0.37 + k.rt * 0.006) % 1.2 - 0.1) * W, g.top * (0.16 + c * 0.07), W * 0.05, 0.4);
            blitTiled(ctx, S.houses, -S.dist * 0.35, 0, W);
            blitTiled(ctx, S.road, -S.dist, g.top - 2, W);
            ctx.strokeStyle = 'rgba(255,245,220,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([14, 12]);
            ctx.lineDashOffset = -S.dist;
            ctx.beginPath();
            for (L = 1; L < 3; L++) { var ly = g.top + g.lh * L; ctx.moveTo(0, ly); ctx.lineTo(W, ly); }
            ctx.stroke(); ctx.setLineDash([]);
            var gy = feetY(S.ly), cur = Math.round(S.ly);
            for (L = 0; L < 3; L++) {
                for (i = 0; i < S.items.length; i++) if (S.items[i].lane === L && S.items[i].kind !== 'ex') drawItem(ctx, k, S.items[i]);
                if (cur === L) drawGroup(ctx, k, g.gx, gy);
            }
            for (i = 0; i < S.items.length; i++) if (S.items[i].kind === 'ex') drawItem(ctx, k, S.items[i]);
            // faith pips
            var fy = W < 520 ? 60 : 22, fx = W / 2;
            ctx.fillStyle = 'rgba(40,14,6,0.55)'; rr(ctx, fx - 62, fy - 13, 124, 26, 13); ctx.fill();
            for (var p = 0; p < 4; p++) {
                heartPath(ctx, fx + 36 - p * 24, fy + 1, 8);
                ctx.fillStyle = p < S.faith ? '#e0443a' : 'rgba(255,255,255,0.2)'; ctx.fill();
            }
            if (S.shield > 0) ring(ctx, fx + 76, fy, 10, S.shield / 4.5, C.goldL, 3);
            if (S.ph === 0 && S.active && k.t < 9) {
                ctx.globalAlpha = clamp(9 - k.t, 0, 1) * (0.6 + 0.4 * Math.sin(k.rt * 5));
                txt(ctx, '👆 اضغط على الحارة اللي عايز تروحها', W * 0.32, g.top + g.lh * 0.5, font(clamp(H * 0.045, 13, 18), 900), '#fff', 'center', 4);
                ctx.globalAlpha = 1;
            }
        }
        function drawTile(ctx, k, t, b) {
            var x = b.x + Math.sin(t.wig * 40) * 5 * t.wig, look = S.layerN;
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, x + 2, b.y + 3, b.w, b.h, 6); ctx.fill();
            if (t.s) {
                ctx.fillStyle = vgrad(ctx, b.y, b.y + b.h, ['#5a4a6a', '#3a2c48']); rr(ctx, x, b.y, b.w, b.h, 6); ctx.fill();
                ctx.strokeStyle = 'rgba(200,160,255,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
                block(ctx, t.s, x + b.w / 2, b.y + b.h / 2, b.w - 10, b.h - 8, clamp(b.h * 0.2, 11, 15), 800, '#f0d9ff', 2);
                return;
            }
            ctx.fillStyle = look ? vgrad(ctx, b.y, b.y + b.h, ['#a27a50', '#86603c']) : vgrad(ctx, b.y, b.y + b.h, ['#e6c47e', '#c99d58']);
            rr(ctx, x, b.y, b.w, b.h, 6); ctx.fill();
            ctx.save(); rr(ctx, x, b.y, b.w, b.h, 6); ctx.clip();
            ctx.strokeStyle = look ? 'rgba(60,40,20,0.3)' : 'rgba(140,100,40,0.45)'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            if (look) { for (var q = 0; q < 6; q++) { ctx.moveTo(x + (q * 37 % b.w), b.y + (q * 23 % b.h)); ctx.lineTo(x + (q * 37 % b.w) + 6, b.y + (q * 23 % b.h) + 2); } }
            else { for (var s = -b.h; s < b.w; s += 9) { ctx.moveTo(x + s, b.y + b.h); ctx.lineTo(x + s + b.h, b.y); } }
            ctx.stroke(); ctx.restore();
            var r = Math.min(b.w, b.h) * 0.27;
            if (t.n === S.next && S.idle > 2.2) {
                ctx.strokeStyle = 'rgba(255,231,163,' + (0.55 + 0.45 * Math.sin(k.rt * 9)) + ')'; ctx.lineWidth = 3.5;
                rr(ctx, x - 2, b.y - 2, b.w + 4, b.h + 4, 8); ctx.stroke();
            }
            ctx.fillStyle = t.n < S.next ? '#ccc' : '#fbf1d8'; ctx.beginPath(); circ(ctx, x + b.w / 2, b.y + b.h / 2, r); ctx.fill();
            ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
            txt(ctx, ar(t.n), x + b.w / 2, b.y + b.h / 2 + 1, font(r * 1.15, 900), C.red);
        }
        function drawB(k, ctx, W, H) {
            var g = S.g, i, gx0 = g.gcx - g.gw / 2, gy0 = g.gcy - g.gh / 2, gx1 = g.gcx + g.gw / 2, gy1 = g.gcy + g.gh / 2;
            blit(ctx, S.roofBg, 0, 0);
            // what lies under the tiles: packed earth, then the room with Jesus' light
            var openF = S.layerN === 1 ? (S.need ? (S.next - 1) / S.need : 0) : 0;
            if (S.layerN === 0 && S.open <= 0) {
                ctx.fillStyle = '#7d5a38'; rr(ctx, gx0, gy0, g.gw, g.gh, 6); ctx.fill();
            } else {
                var lg = ctx.createRadialGradient(g.gcx, g.gcy, 4, g.gcx, g.gcy, Math.max(g.gw, g.gh) * 0.7);
                var gl = clamp(0.25 + openF * 0.5 + S.open * 0.4, 0, 1);
                lg.addColorStop(0, 'rgba(255,236,170,' + gl + ')'); lg.addColorStop(0.6, 'rgba(120,80,40,0.9)'); lg.addColorStop(1, '#3a2414');
                ctx.fillStyle = lg; rr(ctx, gx0, gy0, g.gw, g.gh, 6); ctx.fill();
                if (S.open > 0) {
                    ctx.save(); ctx.globalAlpha = S.open * (0.5 + 0.2 * Math.sin(k.rt * 3));
                    for (var ray = 0; ray < 7; ray++) {
                        var ra = -Math.PI / 2 + (ray - 3) * 0.22;
                        ctx.fillStyle = 'rgba(255,240,190,0.35)';
                        ctx.beginPath(); ctx.moveTo(g.gcx, g.gcy); ctx.lineTo(g.gcx + Math.cos(ra - 0.05) * g.H, g.gcy + Math.sin(ra - 0.05) * g.H); ctx.lineTo(g.gcx + Math.cos(ra + 0.05) * g.H, g.gcy + Math.sin(ra + 0.05) * g.H); ctx.closePath(); ctx.fill();
                    }
                    ctx.restore();
                    drawCross(ctx, g.gcx, g.gcy, clamp(g.gh * 0.16, 12, 28), C.gold, k.dpr);
                }
            }
            for (i = 0; i < S.tiles.length; i++) if (S.tiles[i].st === 'on') drawTile(ctx, k, S.tiles[i], tileRect(S.tiles[i]));
            // friends digging on both sides, the bed waiting at the edge
            var fh = clamp(g.gh * 0.5, 40, 110), fy = g.gcy + g.gh * 0.3, dig = Math.sin(S.dig * Math.PI) * 8;
            var hands = [gx0 + 4, gx0 + 4, gx1 - 4, gx1 - 4];
            var fxs = [gx0 - g.pad * 0.3, gx0 - g.pad * 0.72, gx1 + g.pad * 0.3, gx1 + g.pad * 0.72];
            for (i = 0; i < 4; i++) friend(ctx, fxs[i], fy - (i % 2) * 6, fh * (i % 2 ? 0.9 : 1), ROBES[i], HEADS[i], -1, lerp(fxs[i], hands[i], 0.5), fy - fh * 0.62 + (i < 2 ? dig : -dig));
            drawBed(ctx, g.gcx - g.gw * 0.3, gy1 + 16, clamp(g.gw * 0.3, 70, 130), 0, k.rt);
            for (i = 0; i < S.debris.length; i++) {
                var d = S.debris[i];
                ctx.save(); ctx.globalAlpha = clamp(1.4 - d.t, 0, 1); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
                ctx.fillStyle = d.ex ? '#4a3c5a' : (d.look ? '#94704a' : '#d9b36c');
                rr(ctx, -d.w * 0.4, -d.h * 0.4, d.w * 0.8, d.h * 0.8, 5); ctx.fill();
                ctx.restore();
            }
            // timer + whose turn
            if (S.live || S.tT > 0) {
                var f = clamp(S.tT / S.tMax, 0, 1), ty = gy0 - 26;
                ctx.fillStyle = 'rgba(40,14,6,0.6)'; rr(ctx, gx0, ty - 6, g.gw, 12, 6); ctx.fill();
                ctx.fillStyle = f > 0.4 ? C.goldL : (f > 0.2 ? '#ffb347' : '#e0443a'); rr(ctx, gx0 + 2, ty - 4, (g.gw - 4) * f, 8, 4); ctx.fill();
                if (S.extra > 1) chip(ctx, '⏳ +', gx1 + 26, ty, 12, 'rgba(29,90,44,0.9)', '#fff', C.goldL);
                if (S.live && S.next <= S.need) chip(ctx, 'الدور على: ' + ar(S.next), g.gcx, ty - 22, clamp(g.H * 0.04, 12, 15), 'rgba(142,31,31,0.9)', '#ffe9b8', C.gold);
            }
        }
        function drawC(k, ctx, W, H) {
            var g = S.g, i, bp = bedPos(), fw = k.state === 'finale' || k.state === 'outro', win = fw && k.info && k.info.win;
            blit(ctx, S.room, 0, 0);
            // Jesus, with the light around Him
            var jx = g.cx + g.bedW * 0.9, jy = H - 10, jhy = jy - g.jh * 0.86;
            var lg = ctx.createRadialGradient(jx, jy - g.jh * 0.5, 6, jx, jy - g.jh * 0.5, g.jh * 0.9);
            lg.addColorStop(0, 'rgba(255,236,170,' + (0.45 + 0.1 * Math.sin(k.rt * 2)) + ')'); lg.addColorStop(1, 'rgba(255,236,170,0)');
            ctx.fillStyle = lg; ctx.beginPath(); circ(ctx, jx, jy - g.jh * 0.5, g.jh * 0.9); ctx.fill();
            figure(ctx, { x: jx, y: jy, h: g.jh, dir: -1, robe: '#8e1f1f', mantle: '#1f4f8a', hair: '#4a2c14', beard: 0.85, halo: true, arm: win && S.fin > 0.4 ? 1.9 : 0.4, t: k.rt, dpr: k.dpr });
            // friends on the roof holding the ropes
            var hx0 = g.cx - g.bedW / 2 - 8, hx1 = g.cx + g.bedW / 2 + 8, hy = g.roofY - g.cfh * 0.42 + S.lean * g.cfh * 0.12;
            var hL = { x: hx0 + 2, y: hy }, hR = { x: hx1 - 2, y: hy };
            friend(ctx, hx0 - g.cfh * 0.22, g.roofY - 2, g.cfh, ROBES[0], HEADS[1], -1, hL.x, hL.y);
            friend(ctx, hx0 - g.cfh * 0.58, g.roofY - 4, g.cfh * 0.92, ROBES[1], HEADS[0], -1, hL.x - 6, hL.y + 2);
            friend(ctx, hx1 + g.cfh * 0.22, g.roofY - 2, g.cfh, ROBES[3], HEADS[3], -1, hR.x, hR.y);
            friend(ctx, hx1 + g.cfh * 0.58, g.roofY - 4, g.cfh * 0.92, ROBES[2], HEADS[2], -1, hR.x + 6, hR.y + 2);
            var rose = win && S.fin > 3.4;
            if (!rose || S.fin < 3.6) {
                // ropes to both ends of the bed
                var ca = Math.cos(bp.a), sa = Math.sin(bp.a), eL = { x: bp.x - ca * g.bedW * 0.48, y: bp.y - sa * g.bedW * 0.48 }, eR = { x: bp.x + ca * g.bedW * 0.48, y: bp.y + sa * g.bedW * 0.48 };
                ctx.strokeStyle = S.steady > 0 ? C.goldL : '#8a6a3a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(hL.x, hL.y); ctx.quadraticCurveTo(hL.x - 3, (hL.y + eL.y) / 2, eL.x, eL.y - 4);
                ctx.moveTo(hR.x, hR.y); ctx.quadraticCurveTo(hR.x + 3, (hR.y + eR.y) / 2, eR.x, eR.y - 4); ctx.stroke();
            }
            if (!rose) {
                drawBed(ctx, bp.x, bp.y, g.bedW, bp.a, k.rt);
            } else {
                // «قم واحمل سريرك»: he stands, rolls the mat on his shoulder and walks out
                var rise = clamp((S.fin - 3.4) / 0.8, 0, 1), walkT = Math.max(0, S.fin - 4.3), mx = bp.x - walkT * g.W * 0.09;
                ctx.save(); ctx.translate(mx, g.b1 + 6); ctx.rotate(-(1 - eo(rise)) * Math.PI / 2);
                var hand = figure(ctx, { x: 0, y: 0, h: g.jh * 0.86, dir: -1, robe: '#e9e1cf', mantle: '#6f8fb0', hair: '#3a2414', arm: 2.2, walk: walkT > 0 ? walkT * 7 : -1, t: k.rt, dpr: k.dpr, noShadow: true });
                if (rise >= 1) {
                    var rl = g.bedW * 0.55, rh = clamp(g.bedW * 0.11, 8, 16), rx = hand.x - rl * 0.6, ry = hand.y - rh * 0.2;
                    ctx.fillStyle = '#d8c39a'; rr(ctx, rx, ry, rl, rh, rh / 2); ctx.fill();
                    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 1.5; ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(rx + rl * 0.3, ry); ctx.lineTo(rx + rl * 0.3, ry + rh); ctx.moveTo(rx + rl * 0.7, ry); ctx.lineTo(rx + rl * 0.7, ry + rh); ctx.stroke();
                }
                ctx.restore();
            }
            // level bubble on the bed
            if (S.active) {
                var lw = g.bedW * 0.6, ly = bp.y - g.bedW * 0.32, dd = clamp((S.Ll - S.Lr) / g.bedW, -0.45, 0.45);
                ctx.fillStyle = 'rgba(40,14,6,0.6)'; rr(ctx, bp.x - lw / 2, ly - 6, lw, 12, 6); ctx.fill();
                ctx.fillStyle = 'rgba(111,208,140,0.7)'; rr(ctx, bp.x - lw * 0.09, ly - 5, lw * 0.18, 10, 5); ctx.fill();
                var ok = Math.abs(dd) < 0.08;
                ctx.fillStyle = ok ? '#9dffb0' : (Math.abs(dd) > 0.3 ? '#ff6b5a' : C.goldL);
                ctx.beginPath(); circ(ctx, bp.x - dd / 0.45 * lw * 0.45, ly, 5); ctx.fill();
            }
            // depth gauge with the marks
            var gx = 18, t0 = g.b0, t1 = g.b1;
            ctx.fillStyle = 'rgba(40,14,6,0.45)'; rr(ctx, gx - 4, t0, 8, t1 - t0, 4); ctx.fill();
            for (i = 0; i < S.marks.length; i++) {
                var m = S.marks[i], my = t0 + m.at, col = m.st === 'on' ? 'rgba(255,255,255,0.5)' : (m.g === 3 ? '#9dffb0' : (m.g === 2 ? C.goldL : '#ffb0a0'));
                ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(gx, my - 5); ctx.lineTo(gx + 5, my); ctx.lineTo(gx, my + 5); ctx.lineTo(gx - 5, my); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = C.red; ctx.beginPath(); circ(ctx, gx, t0 + (S.Ll + S.Lr) / 2, 5); ctx.fill();
            // hold zones
            if (!fw) {
                var L = holdL(), R = holdR(), br = g.br;
                var bxs = [{ x: br + 14, on: L }, { x: W - br - 14, on: R }];
                for (i = 0; i < 2; i++) {
                    var b = bxs[i], by = H - br - 14;
                    ctx.fillStyle = b.on ? 'rgba(226,179,77,0.85)' : 'rgba(40,14,6,0.45)'; ctx.beginPath(); circ(ctx, b.x, by, br * (b.on ? 0.92 : 1)); ctx.fill();
                    ctx.strokeStyle = C.goldL; ctx.lineWidth = 2; ctx.stroke();
                    txt(ctx, '⬇', b.x, by - br * 0.15, font(br * 0.7, 900), '#fff');
                    txt(ctx, 'الحبل', b.x, by + br * 0.45, font(clamp(br * 0.32, 11, 14), 900), '#fff');
                }
                if (S.active && k.t - S.cT < 5) {
                    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(k.rt * 5);
                    txt(ctx, 'دوس على الناحيتين وخلّي السرير متزن', W / 2, H * 0.47, font(clamp(H * 0.045, 13, 18), 900), '#fff', 'center', 4);
                    ctx.globalAlpha = 1;
                }
                if (S.steady > 0) { chip(ctx, '🤝', W / 2 - 50, g.b0 + 6, 13, 'rgba(29,90,44,0.9)', '#fff', C.goldL); ring(ctx, W / 2 - 22, g.b0 + 6, 9, S.steady / 9, C.goldL, 3); }
            }
            // finale: «فلما رأى يسوع إيمانهم»
            if (win) {
                var f = S.fin, sz = clamp(H * 0.05, 15, 24);
                if (fin.faith) {
                    var fa = clamp(f / 0.5, 0, 1);
                    ctx.save(); ctx.globalAlpha = fa; ctx.translate(W / 2, g.roofY + 40); ctx.scale(0.8 + 0.2 * eob(fa), 0.8 + 0.2 * eob(fa));
                    txt(ctx, '«' + plain(fin.faith) + '»', 0, 0, font(sz * 1.2, 900), C.goldL, 'center', 5, 'rgba(70,12,12,0.85)');
                    ctx.restore();
                }
                if (fin.forgive && f > 0.7 && f < 3.4) speech(ctx, '«' + plain(fin.forgive) + '»', jx - 6, jhy, Math.min(W * 0.4, 280), sz * 0.72, W, Math.min(1, (f - 0.7) / 0.3, (3.4 - f) / 0.3), plain(fin.who || '') + (fin.forgiveRef ? ' • ' + plain(fin.forgiveRef) : ''));
                if (fin.rise && f > 3.4 && f < 6) speech(ctx, '«' + plain(fin.rise) + '»', jx - 6, jhy, Math.min(W * 0.4, 280), sz * 0.72, W, Math.min(1, (f - 3.4) / 0.3, (6 - f) / 0.3), plain(fin.who || '') + (fin.riseRef ? ' • ' + plain(fin.riseRef) : ''));
                if (fin.crowd && f > 4.7) speech(ctx, '«' + plain(fin.crowd) + '»', W * 0.16, H - clamp(H * 0.16, 30, 80) - 6, Math.min(W * 0.36, 240), sz * 0.66, W, Math.min(1, (f - 4.7) / 0.3), plain(fin.crowdRef || ''));
            }
        }

        core = createCore(host, data, api, {
            title: 'أصحاب المفلوج', icon: '🛏️',
            howto: { kind: 'lanes', text: 'اضغط على الحارة اللي عايز تروحها (أو اسحب لفوق وتحت): لم القلوب وابعد عن الزحمة والأعذار. بعدها اكشف السقف بالترتيب، ودلّي السرير وانت ماسك الحبلين!' },
            comboStep: 5, maxMult: 3, pad: [146.8, 220], lives: 3,
            rawMax: function (k) { return seqRaw(k, perfectList()) + 2 * LAYER + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) {
                if (S.ph <= 0) { S.extra = 1.4; return rewards[0] || '⏳ +'; }
                S.steady = 9; return rewards[1] || '🤝';
            },
            update: function (k, dt) {
                S.fade = Math.max(0, S.fade - dt * 2.5);
                for (var i = S.say.length - 1; i >= 0; i--) { S.say[i].t += dt; if (S.say[i].t > S.say[i].dur) S.say.splice(i, 1); }
                if (S.ph === 0) updA(k, dt);
                else if (S.ph === 1) updB(k, dt);
                else if (S.ph === 2) { if (S.cT == null || !S.active) S.cT = k.t; updC(k, dt); }
            },
            finale: function (k, dt) {
                S.fin += dt;
                if (k.info.win && S.ph === 2) {
                    if (S.fin > 3.4 && S.fin < 4.4 && Math.random() < dt * 30) k.emit(S.g.cx, S.g.b1 - 20, 2, { colors: [C.goldL, '#fff'], grav: -40, up: 60 });
                    if (S.fin > 4.6 && Math.random() < dt * 6) k.emit(rand(0, k.W), k.H * 0.3, 3, { colors: [C.goldL, '#fff', '#9dffb0'], grav: 60, up: 40 });
                }
            },
            down: function (k, p) {
                if (S.ph === 0) { S.lane = clamp(Math.floor((p.y - S.g.top) / S.g.lh), 0, 2); }
                else if (S.ph === 1) downB(k, p);
            },
            move: function (k, p) {
                if (S.ph === 0 && k.pdown) S.lane = clamp(Math.floor((p.y - S.g.top) / S.g.lh), 0, 2);
            },
            key: function (k, key, isDown) {
                if (S.ph === 0 && isDown && (key === 'ArrowUp' || key === 'ArrowDown')) { S.lane = clamp(S.lane + (key === 'ArrowUp' ? -1 : 1), 0, 2); return true; }
                if (S.ph === 2 && (key === 'ArrowLeft' || key === 'ArrowRight')) { if (key === 'ArrowLeft') S.keyL = isDown ? 1 : 0; else S.keyR = isDown ? 1 : 0; return true; }
                return false;
            },
            destroy: function () {
                var cv = core && core.canvas;
                if (cv) {
                    cv.removeEventListener('pointerdown', onPD);
                    cv.removeEventListener('pointermove', onPM);
                    cv.removeEventListener('pointerup', onPU);
                    cv.removeEventListener('pointercancel', onPU);
                }
                window.removeEventListener('pointerup', onPU);
                window.removeEventListener('pointercancel', onPU);
                window.removeEventListener('blur', onBlur);
                ptrs = {};
            },
            draw: function (k, ctx, W, H) {
                if (S.ph <= 0) drawA(k, ctx, W, H);
                else if (S.ph === 1) drawB(k, ctx, W, H);
                else drawC(k, ctx, W, H);
                for (var s = 0; s < S.say.length; s++) {
                    var sb = S.say[s], sa = sb.t < 0.3 ? sb.t / 0.3 : clamp((sb.dur - sb.t) / 0.4, 0, 1);
                    speech(ctx, sb.s, sb.x, sb.y, Math.min(W * 0.5, 340), clamp(H * 0.045, 12, 16), W, sa, sb.who);
                }
                if (S.fade > 0) { ctx.fillStyle = 'rgba(12,6,2,' + S.fade + ')'; ctx.fillRect(0, 0, W, H); }
            }
        });
        // Multi-touch for the two ropes: the core tracks one pointer, so track every pointer here.
        function side(e) { var r = core.canvas.getBoundingClientRect(); return (e.clientX - r.left) < core.W / 2 ? -1 : 1; }
        function onPD(e) {
            if (core.destroyed || core.state !== 'play' || S.ph !== 2) return;
            var r = core.canvas.getBoundingClientRect();
            if (e.clientX - r.left < 48 && e.clientY - r.top < 48) return;
            ptrs[e.pointerId] = side(e);
        }
        function onPM(e) { if (ptrs[e.pointerId] != null) ptrs[e.pointerId] = side(e); }
        function onPU(e) { delete ptrs[e.pointerId]; }
        function onBlur() { ptrs = {}; S.keyL = S.keyR = 0; }
        core.canvas.addEventListener('pointerdown', onPD);
        core.canvas.addEventListener('pointermove', onPM);
        core.canvas.addEventListener('pointerup', onPU);
        core.canvas.addEventListener('pointercancel', onPU);
        window.addEventListener('pointerup', onPU);
        window.addEventListener('pointercancel', onPU);
        window.addEventListener('blur', onBlur);
        S.g = S.g || G(core);
        return core.api2();
    };

    /* ======================================================================
     * wallGuard -- حراس السور (نح ٤ و ٦، إدارة الأزمات)
     * Lane defense: attacks march down toward 4-5 sections of the wall. Each is one
     * of Nehemiah's four wars (mockery, rumour, intimidation; grumbling rises
     * from inside, on the wall itself). Tap an attack (or let the front one be the
     * target) and tap / drag the right answer from the bottom bar. A wrong answer
     * or an attack that gets through cracks the wall; a broken section costs a
     * heart until the builders repair it. Builders keep building between waves;
     * the wall grows to its 52 days. Checkpoint rewards: a guard who blocks the
     * attacks for a while (نح ٤: ٩), then the wall repaired as well.
     * Data: wars[{name, look, icon, say, ref, answer, inside}], responses[{t, icon,
     * quote, ref}], days, done{text, ref}, rewards[2], questions, intro, outro,
     * facts, phases.
     * ==================================================================== */
    L1_ARCADE.wallGuard = function (host, data, api) {
        data = data || {};
        var resp = (data.responses || []).filter(function (r) { return r && r.t; }).slice(0, 4);
        if (!resp.length) resp = [{ t: '✔', icon: '✔' }];
        var wars = (data.wars || []).filter(function (w) { return w && w.name && typeof w.answer === 'number' && w.answer >= 0 && w.answer < resp.length; }).slice(0, 4);
        if (!wars.length) wars = [{ name: '…', look: 'shadow', answer: 0 }];
        var rewards = strList(data.rewards), done = obj(data.done), DAYS = Math.max(1, Math.round(+data.days || 52));
        var WV = [
            { n: 8, T: 9.5, gap: [2.3, 3.1], max: 2, kinds: [0, 1] },
            { n: 10, T: 8.2, gap: [1.8, 2.5], max: 3, kinds: [0, 1, 2, 3] },
            { n: 12, T: 7.2, gap: [1.4, 2], max: 4, kinds: [0, 1, 2, 3] }
        ];
        WV.forEach(function (w) { w.kinds = w.kinds.filter(function (i) { return i < wars.length; }); if (!w.kinds.length) w.kinds = [0]; });
        var TOTAL = WV[0].n + WV[1].n + WV[2].n, HIT = 10;
        var RC = [['#e2b34d', '#9a6b1c'], ['#3f8fc0', '#1f4f7a'], ['#c0392b', '#7a1c12'], ['#3f9a5a', '#1d5a2c']];
        var S = {
            ph: -1, active: false, foes: [], plan: [], spawnT: 0, sel: null, order: [], hp: [], rep: [], hw: 0,
            days: 0, dayShow: 0, guard: 0, gxp: -1, gCool: 0, spears: [], drag: null, id: 0, hint: null, banner: null,
            build: 0, press: [], fin: 0, horn: 0, hammer: 0
        };
        var i0;
        for (i0 = 0; i0 < 5; i0++) { S.hp.push(2); S.rep.push(0); }
        for (i0 = 0; i0 < resp.length; i0++) { S.order.push(i0); S.press.push(0); }

        function G(k) {
            var W = k.W, H = k.H, land = W >= H * 1.1, n = land ? 5 : 4, brows = W < 480 && resp.length > 2 ? 2 : 1;
            var bh = brows > 1 ? clamp(H * 0.19, 84, 124) : clamp(H * 0.15, 44, 74), by = H - bh - 6;
            var wallBot = by - 4, wallH = clamp(H * 0.15, 34, 90), wallTop = wallBot - wallH;
            var side = land ? Math.max(70, W * 0.12) : 0, x0 = 8, x1 = W - 8 - side;
            var lw = (x1 - x0) / n, lanes = [];
            for (var i = 0; i < n; i++) lanes.push(x1 - (i + 0.5) * lw);
            var fs = clamp(Math.min(lw * 0.6, H * 0.13), 30, 72);
            return { W: W, H: H, land: land, n: n, bh: bh, by: by, wallBot: wallBot, wallH: wallH, wallTop: wallTop,
                brows: brows, x0: x0, x1: x1, lw: lw, lanes: lanes, fs: fs, cap: land ? 62 : 98, top: land ? 84 : 120, nx: W - 8 - side / 2, side: side };
        }
        function wTop() { var g = S.g; return g.wallBot - g.wallH * (0.4 + 0.6 * clamp(S.dayShow / DAYS, 0, 1)); }
        function laneOf(f) { return f.lane % S.g.n; }
        function foePos(f) {
            var g = S.g, x = g.lanes[laneOf(f)], y;
            if (f.inside) y = wTop() - g.fs * 0.32;
            else y = lerp(g.top + g.fs * 0.5, wTop() - g.fs * 0.45, clamp(f.p, 0, 1));
            if (f.look === 'shadow' && !f.inside) x += Math.sin(f.t * 2.4 + f.id) * g.lw * 0.12;
            if (f.wob > 0) x += Math.sin(f.wob * 50) * 6 * f.wob;
            return { x: x, y: y };
        }
        function btnRect(b) {
            var g = S.g, gap = 6, per = Math.ceil(resp.length / g.brows), row = Math.floor(b / per), col = b % per;
            var bw = (g.W - 12 - (per - 1) * gap) / per, bh = (g.bh - (g.brows - 1) * gap) / g.brows;
            return { x: g.W - 6 - (col + 1) * bw - col * gap, y: g.by + row * (bh + gap), w: bw, h: bh };
        }
        function btnAt(p) { for (var b = 0; b < resp.length; b++) if (inRect(p, btnRect(b), 2)) return b; return -1; }
        function foeAt(p, mul) {
            var g = S.g, best = null, bd = 1e9, R = Math.max(26, g.fs * 0.62) * (mul || 1);
            for (var i = 0; i < S.foes.length; i++) {
                var f = S.foes[i];
                if (f.st !== 'on') continue;
                var q = foePos(f), d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y));
                if (d < R && d < bd) { bd = d; best = f; }
            }
            return best;
        }
        function target() {
            if (S.sel && S.sel.st === 'on') return S.sel;
            S.sel = null;
            var best = null;
            for (var i = 0; i < S.foes.length; i++) { var f = S.foes[i]; if (f.st === 'on' && (!best || f.p > best.p)) best = f; }
            return best;
        }
        function onCount() { var c = 0; for (var i = 0; i < S.foes.length; i++) if (S.foes[i].st === 'on') c++; return c; }
        function setDays() { var P = WV[clamp(S.ph, 0, 2)]; S.days = DAYS * (S.ph + clamp(S.hw / P.n, 0, 1)) / 3; }

        function layout(k) {
            var g = G(k), W = g.W, H = g.H;
            S.g = g;
            S.bg = layer(W, H, k.dpr, function (x) {
                sky(x, W, g.top + 30, ['#2c3566', '#8a5a7a', '#e8a070'], [W * 0.18, g.top * 0.7, Math.max(8, H * 0.03)]);
                x.fillStyle = 'rgba(90,60,80,0.75)'; ridge(x, W, g.top + 14, H * 0.05, 9, 3, g.top + 40); x.fill();
                // the enemies' camp on the hills (Sanballat, Tobiah)
                var r = seeded(5);
                for (var t = 0; t < 7; t++) {
                    var tx = W * (0.06 + t * 0.14) + r() * 20, ty = g.top + 16 + r() * 6, ts = clamp(H * 0.03, 8, 18);
                    x.fillStyle = t % 2 ? '#5a3a4a' : '#6a4050';
                    x.beginPath(); x.moveTo(tx - ts, ty); x.lineTo(tx, ty - ts * 1.1); x.lineTo(tx + ts, ty); x.closePath(); x.fill();
                }
                x.fillStyle = vgrad(x, g.top + 20, g.wallBot, ['#b48a5c', '#d8b47e', '#e6c690']); x.fillRect(0, g.top + 20, W, g.wallBot - g.top - 20);
                x.fillStyle = 'rgba(110,70,30,0.18)';
                for (var p = 0; p < 50; p++) { x.beginPath(); ell(x, r() * W, g.top + 26 + r() * (g.wallBot - g.top - 30), 2 + r() * 5, 1 + r() * 2); x.fill(); }
                // lane paths
                x.strokeStyle = 'rgba(255,245,220,0.18)'; x.lineWidth = 1; x.setLineDash([6, 8]);
                for (var l = 1; l < g.n; l++) { var lx = g.x1 - l * g.lw; x.beginPath(); x.moveTo(lx, g.top + 24); x.lineTo(lx, g.wallBot); x.stroke(); }
                x.setLineDash([]);
                x.fillStyle = vgrad(x, g.by - 4, H, ['#5a2a18', '#3a1a0e']); x.fillRect(0, g.by - 4, W, H - g.by + 4);
            });
        }

        /* ---- waves */
        function mkPlan(P) {
            var out = P.kinds.slice();
            while (out.length < P.n) out.push(P.kinds[Math.floor(Math.random() * P.kinds.length)]);
            return shuffle(out);
        }
        function pickLane(inside) {
            var g = S.g, ls = shuffle([0, 1, 2, 3, 4].slice(0, g.n)), i, j;
            for (i = 0; i < ls.length; i++) {
                var okL = true;
                for (j = 0; j < S.foes.length; j++) {
                    var f = S.foes[j];
                    if (f.st !== 'on' || laneOf(f) !== ls[i]) continue;
                    if (inside ? f.inside : (!f.inside && f.p < 0.4)) { okL = false; break; }
                }
                if (okL) return ls[i];
            }
            return ls[0];
        }
        function spawn(k) {
            var P = WV[S.ph], kind = S.plan.shift(), w = wars[kind] || wars[0];
            S.foes.push({ id: S.id++, kind: kind, lane: pickLane(!!w.inside), p: 0, st: 'on', t: 0, T: w.inside ? P.T * 0.85 : P.T, wob: 0, inside: !!w.inside, look: w.look || '' });
            k.sfx(w.inside ? 'tick' : 'whoosh');
        }
        function startPhase(k, n) {
            S.ph = n; S.active = false; S.plan = mkPlan(WV[n]); S.hw = 0; S.spawnT = 0.6; S.sel = null;
            if (n > 0) S.order = shuffle(S.order);
            setDays();
            k.phaseCard(n + 1);
            k.after(1, function () { k.fact(4.5); });
            k.after(k.hasFacts() ? 4.6 : 2.4, function () { S.active = true; });
        }
        function afterBuild(k) {
            if (S.ph >= 2) {
                S.days = DAYS;
                k.finish({ title: 'السور كمل في ' + ar(DAYS) + ' يوم! 🧱', finaleT: 3.6 });
                return;
            }
            var n2 = S.ph + 1;
            k.checkpoint(function () { startPhase(k, n2); });
        }

        /* ---- hits */
        function damage(k, lane, x, y, label) {
            k.breakCombo(); k.shake(5, 0.25); k.sfx('thud');
            k.emit(x, y, 14, { colors: ['#cdb48c', '#8c7a63', '#fff'], grav: 420, vmin: 60, vmax: 220 });
            if (S.hp[lane] > 0) S.hp[lane]--;
            if (S.hp[lane] <= 0) {
                S.rep[lane] = 3;
                if (k.loseLife(x, y - 24, 'ثغرة في السور!') <= 0) {
                    k.finish({ lose: true, title: 'ولا يهمك… نحميا ما استسلمش، جرّب تاني', finaleT: 1.4 });
                    return true;
                }
            } else k.pop(x, y - 24, label, '#ffb0a0', 15);
            return false;
        }
        function apply(k, f, ri) {
            if (!f || f.st !== 'on' || !S.active) return;
            var g = S.g, w = wars[f.kind] || wars[0], q = foePos(f);
            for (var b = 0; b < S.order.length; b++) if (S.order[b] === ri) S.press[b] = 1;
            if (w.answer === ri) {
                f.st = 'won'; f.t = 0; f.ri = ri; f.wx = q.x; f.wy = q.y; S.hw++; setDays();
                if (S.sel === f) S.sel = null;
                k.hit(HIT, q.x, q.y - g.fs * 0.7);
                k.fx(q.x, q.y, 18, [RC[ri % 4][0], '#fff', C.goldL]);
                k.glyphBurst(q.x, q.y, 3);
                k.sfx(['coin', 'page', 'drum', 'horn'][ri % 4]);
                if (ri === 3) S.horn = 1.2;
                S.banner = { s: plain(resp[ri].quote || resp[ri].t), ref: plain(resp[ri].ref || ''), t: 0, dur: 2.8 };
                S.hint = null;
            } else {
                f.wob = 0.6;
                S.hint = { ri: w.answer, t: 0, dur: 1.8 };
                k.pop(q.x, q.y - g.fs * 0.9, 'مش ده الرد', '#ffd0c0', 15);
                damage(k, laneOf(f), q.x, wTop() + 6, 'السور اتشرخ!');
            }
        }
        function reach(k, f) {
            var q = foePos(f);
            f.st = 'through'; f.t = 0; f.wx = q.x; f.wy = q.y; S.hw++; setDays();
            if (S.sel === f) S.sel = null;
            return damage(k, laneOf(f), q.x, wTop() + 6, f.inside ? 'الشغل وقف!' : 'الهجوم وصل للسور!');
        }
        function guardStep(k, dt) {
            var g = S.g, i, tgt = null;
            S.guard = Math.max(0, S.guard - dt); S.gCool -= dt;
            if (S.gxp < 0) S.gxp = g.lanes[Math.floor(g.n / 2)];
            for (i = 0; i < S.foes.length; i++) { var f = S.foes[i]; if (f.st === 'on' && !f.inside && f.p >= 0.5 && (!tgt || f.p > tgt.p)) tgt = f; }
            var aim = tgt ? foePos(tgt).x : g.lanes[Math.floor(g.n / 2)];
            S.gxp += clamp(aim - S.gxp, -g.W * 0.9 * dt, g.W * 0.9 * dt);
            if (tgt && tgt.p >= 0.62 && S.gCool <= 0 && Math.abs(S.gxp - aim) < g.lw * 0.6) {
                var q = foePos(tgt);
                tgt.st = 'blocked'; tgt.t = 0; tgt.wx = q.x; tgt.wy = q.y; S.hw++; setDays();
                if (S.sel === tgt) S.sel = null;
                S.spears.push({ x0: S.gxp, y0: wTop() - g.fs * 0.9, x1: q.x, y1: q.y, t: 0 });
                k.addScore(3, q.x, q.y - g.fs * 0.6, '🛡️ ', '#cfe8ff', 16);
                k.sfx('thud'); k.emit(q.x, q.y, 10, { colors: ['#cfe8ff', '#fff', C.goldL] });
                S.gCool = 0.55;
            }
        }

        /* ---- drawing */
        function drawFoe(ctx, k, f) {
            var g = S.g, w = wars[f.kind] || wars[0], q = f.st === 'on' ? foePos(f) : { x: f.wx, y: f.wy }, s = g.fs, t = f.t, a = 1;
            if (f.st !== 'on') a = clamp(1 - t / 0.85, 0, 1);
            if (a <= 0) return;
            ctx.save(); ctx.globalAlpha = a;
            var x = q.x, y = q.y;
            if (f.st === 'won') {
                // the answer's light falls on it
                ctx.fillStyle = 'rgba(255,236,170,' + (0.45 * a) + ')';
                ctx.beginPath(); ctx.moveTo(x - s * 0.3, 0); ctx.lineTo(x + s * 0.3, 0); ctx.lineTo(x + s * 0.6, y + s * 0.4); ctx.lineTo(x - s * 0.6, y + s * 0.4); ctx.closePath(); ctx.fill();
            }
            if (f.st === 'through') { y += Math.sin(t * 30) * 3; }
            if (f.st === 'blocked') { y -= t * s * 0.8; }
            var look = f.look;
            if (look === 'fox') {
                var hop = f.st === 'on' ? -Math.abs(Math.sin(k.rt * 7 + f.id)) * s * 0.14 : 0;
                if (f.st === 'won') { ctx.translate(x, y - t * s * 1.6); ctx.rotate(t * 6); x = 0; y = 0; }
                emoAt(ctx, k, w.icon || '🦊', x, y + hop, Math.round(s * 0.9));
            } else if (look === 'letter') {
                if (f.st === 'won') {
                    for (var hf = -1; hf <= 1; hf += 2) {
                        ctx.save(); ctx.translate(x + hf * t * s * 0.8, y + t * t * s); ctx.rotate(hf * t * 2);
                        ctx.fillStyle = '#f3e3b5'; ctx.fillRect(hf < 0 ? -s * 0.45 : 0, -s * 0.3, s * 0.45, s * 0.6);
                        ctx.restore();
                    }
                } else {
                    var fl = 0.82 + 0.18 * Math.sin(k.rt * 9 + f.id);
                    ctx.save(); ctx.translate(x, y); ctx.scale(1, fl); ctx.rotate(Math.sin(k.rt * 2 + f.id) * 0.12);
                    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-s * 0.42, -s * 0.26, s * 0.9, s * 0.6);
                    ctx.fillStyle = '#f3e3b5'; ctx.fillRect(-s * 0.45, -s * 0.3, s * 0.9, s * 0.6);
                    ctx.strokeStyle = 'rgba(120,80,30,0.6)'; ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.3); ctx.lineTo(0, s * 0.02); ctx.lineTo(s * 0.45, -s * 0.3); ctx.stroke();
                    for (var ln = 0; ln < 3; ln++) { ctx.beginPath(); ctx.moveTo(-s * 0.32, s * (0.08 + ln * 0.07)); ctx.lineTo(s * 0.3, s * (0.08 + ln * 0.07)); ctx.stroke(); }
                    ctx.fillStyle = '#b02a20'; ctx.beginPath(); circ(ctx, 0, s * 0.02, s * 0.09); ctx.fill();
                    ctx.restore();
                    ctx.fillStyle = 'rgba(255,255,255,0.5)';
                    for (var d = 1; d <= 3; d++) { ctx.beginPath(); circ(ctx, x + Math.sin(k.rt * 3 + d) * 6, y - s * 0.3 - d * 7, 1.8); ctx.fill(); }
                }
            } else if (look === 'shadow') {
                var sc = f.st === 'won' ? 1 - t * 0.9 : 1;
                ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
                var sg = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 0.8);
                sg.addColorStop(0, 'rgba(40,20,60,0.5)'); sg.addColorStop(1, 'rgba(40,20,60,0)');
                ctx.fillStyle = sg; ctx.beginPath(); circ(ctx, 0, 0, s * 0.8); ctx.fill();
                ctx.fillStyle = '#2b1a3a';
                ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.quadraticCurveTo(s * 0.32, -s * 0.48, s * 0.3, -s * 0.1);
                ctx.lineTo(s * 0.4, s * 0.42); ctx.quadraticCurveTo(0, s * 0.32 + Math.sin(k.rt * 6) * 2, -s * 0.4, s * 0.42);
                ctx.lineTo(-s * 0.3, -s * 0.1); ctx.quadraticCurveTo(-s * 0.32, -s * 0.48, 0, -s * 0.5); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ff4a3a';
                ctx.beginPath(); ell(ctx, -s * 0.09, -s * 0.22, s * 0.05, s * 0.025); ell(ctx, s * 0.09, -s * 0.22, s * 0.05, s * 0.025); ctx.fill();
                ctx.restore();
            } else if (look === 'tired') {
                var up = f.st === 'won' ? clamp(t / 0.3, 0, 1) : 0;
                tinyPerson(ctx, x, y + s * 0.3, s * (0.62 + up * 0.25), '#8a6a4a', '#3a2414', -1, 0);
                ctx.fillStyle = '#a77a45'; ctx.beginPath(); ell(ctx, x + s * 0.3, y + s * 0.22, s * 0.16, s * 0.1); ctx.fill();
                emoAt(ctx, k, up > 0 ? '💪' : (w.icon || '😩'), x, y - s * 0.4, Math.round(s * 0.42));
                if (f.st === 'on') ring(ctx, x + s * 0.45, y - s * 0.4, Math.max(7, s * 0.16), 1 - f.p, f.p > 0.7 ? '#e0443a' : C.goldL, 3);
            } else {
                emoAt(ctx, k, w.icon || '❓', x, y, Math.round(s * 0.8));
            }
            ctx.restore();
            if (f.st === 'on') {
                var pc = foePos(f);
                chip(ctx, w.name, pc.x, pc.y + s * (f.inside ? 0.52 : 0.56), clamp(s * 0.24, 11, 14), f.inside ? 'rgba(29,70,44,0.9)' : 'rgba(70,12,12,0.88)', '#fff', 'rgba(255,231,163,0.6)');
            }
        }
        function drawWall(ctx, k) {
            var g = S.g, top = wTop(), i;
            for (i = 0; i < g.n; i++) {
                var cx = g.lanes[i], l = cx - g.lw / 2 + 1, r = cx + g.lw / 2 - 1, hp = S.hp[i];
                if (hp <= 0) {
                    // breach: rubble while the builders repair it
                    var f = 1 - clamp(S.rep[i] / 3, 0, 1);
                    ctx.fillStyle = vgrad(ctx, top, g.wallBot, ['#cdb48c', '#a88c66']);
                    ctx.fillRect(l, g.wallBot - (g.wallBot - top) * f, r - l, (g.wallBot - top) * f);
                    ctx.fillStyle = '#7d6a55';
                    for (var q = 0; q < 5; q++) { ctx.beginPath(); ell(ctx, l + (q + 0.5) * (r - l) / 5, g.wallBot - 4 - (q % 2) * 4, (r - l) * 0.1, 5); ctx.fill(); }
                    continue;
                }
                ctx.fillStyle = vgrad(ctx, top, g.wallBot, ['#d8c09a', '#b39a72']);
                ctx.fillRect(l, top, r - l, g.wallBot - top);
                ctx.strokeStyle = 'rgba(70,45,20,0.3)'; ctx.lineWidth = 1;
                var sh = clamp((g.wallBot - top) / 4, 8, 20), row = 0;
                ctx.beginPath();
                for (var yy = g.wallBot; yy > top; yy -= sh, row++) {
                    ctx.moveTo(l, yy); ctx.lineTo(r, yy);
                    for (var bx = l + (row % 2) * sh; bx < r; bx += sh * 1.8) { ctx.moveTo(bx, yy); ctx.lineTo(bx, Math.max(top, yy - sh)); }
                }
                ctx.stroke();
                ctx.fillStyle = '#c9b089';
                for (var cr = l + 3; cr < r - 6; cr += 14) ctx.fillRect(cr, top - 6, 8, 6);
                if (hp < 2) {
                    ctx.strokeStyle = 'rgba(50,25,10,0.8)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(cx - 4, top); ctx.lineTo(cx + 6, top + (g.wallBot - top) * 0.35); ctx.lineTo(cx - 3, top + (g.wallBot - top) * 0.6); ctx.lineTo(cx + 5, g.wallBot - 4); ctx.stroke();
                }
            }
            // builders on top, still building (faster between waves)
            var sp = S.build > 0 ? 14 : 6;
            for (i = 0; i < g.n; i++) {
                var busy = false;
                for (var j = 0; j < S.foes.length; j++) if (S.foes[j].inside && S.foes[j].st === 'on' && laneOf(S.foes[j]) === i) busy = true;
                if (busy || S.hp[i] <= 0) continue;
                var bx2 = g.lanes[i] + g.lw * 0.22, hh = clamp(g.fs * 0.55, 20, 40), sw = Math.sin(k.rt * sp + i * 1.3);
                tinyPerson(ctx, bx2, top - 1, hh, ['#6f8fb0', '#a0522d', '#5b7d3a', '#c08a3e', '#7d5a8c'][i % 5], '#3a2414', -1, -1);
                ctx.strokeStyle = '#5a3517'; ctx.lineWidth = 2; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(bx2 - 2, top - hh * 0.62); ctx.lineTo(bx2 - hh * 0.3, top - hh * (0.75 + sw * 0.18)); ctx.stroke();
                ctx.fillStyle = '#8c7a63'; ctx.fillRect(bx2 - hh * 0.38, top - hh * (0.8 + sw * 0.18), 6, 4);
            }
        }
        function drawButtons(ctx, k) {
            var g = S.g;
            for (var b = 0; b < S.order.length; b++) {
                var ri = S.order[b], r = resp[ri], R = btnRect(b), pr = S.press[b], col = RC[ri % 4];
                var hint = S.hint && S.hint.ri === ri ? 0.5 + 0.5 * Math.sin(k.rt * 12) : 0;
                ctx.save();
                ctx.translate(R.x + R.w / 2, R.y + R.h / 2); ctx.scale(1 - pr * 0.06, 1 - pr * 0.06);
                ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, -R.w / 2, -R.h / 2 + 3, R.w, R.h, 12); ctx.fill();
                ctx.fillStyle = vgrad(ctx, -R.h / 2, R.h / 2, [col[0], col[1]]); rr(ctx, -R.w / 2, -R.h / 2, R.w, R.h, 12); ctx.fill();
                ctx.strokeStyle = hint ? 'rgba(255,255,255,' + hint + ')' : 'rgba(255,240,200,0.75)'; ctx.lineWidth = hint ? 3.5 : 1.5; ctx.stroke();
                var es = clamp(R.h * 0.42, 16, 30), tw = R.w - es - 16;
                if (r.icon) emoAt(ctx, k, r.icon, R.w / 2 - es * 0.75, 0, es);
                block(ctx, r.t, -es * 0.45, 1, tw, R.h - 8, clamp(R.h * 0.25, 11, 16), 900, '#fff', 2);
                if (g.W >= 520 && b < 9) txt(ctx, ar(b + 1), -R.w / 2 + 10, -R.h / 2 + 10, font(10, 800), 'rgba(255,255,255,0.6)');
                ctx.restore();
            }
        }

        var k = createCore(host, data, api, {
            title: 'حراس السور', icon: '🛡️',
            howto: { kind: 'tap', text: 'اضغط على الهجوم، وبعدين اختار الرد الصح من الزراير اللي تحت (أو اسحب الرد عليه). لو ما اخترتش، الرد بيروح لأقرب هجوم للسور. الرد الغلط أو الهجوم اللي يوصل بيشرخ السور!' },
            comboStep: 4, maxMult: 3, pad: [130.8, 196], lives: 3,
            rawMax: function (k) { return seqRaw(k, rep(TOTAL, HIT)) + 2 * k.askBonus; },
            init: function (k) { layout(k); },
            layout: function (k) { layout(k); },
            start: function (k) { startPhase(k, 0); },
            reward: function (k) {
                var g = S.g;
                if (S.ph <= 0) { S.guard = 14; S.gxp = -1; return rewards[0] || '🛡️'; }
                for (var i = 0; i < 5; i++) { S.hp[i] = 2; S.rep[i] = 0; }
                S.guard = 10; S.gxp = -1;
                k.emit(g.W / 2, wTop(), 24, { colors: [C.goldL, '#cdb48c', '#fff'], grav: 120 });
                return rewards[1] || '💪';
            },
            update: function (k, dt) {
                var g = S.g, P = WV[clamp(S.ph, 0, 2)], i, f;
                S.dayShow += (S.days - S.dayShow) * Math.min(1, dt * 2.5);
                S.horn = Math.max(0, S.horn - dt);
                for (i = 0; i < S.press.length; i++) S.press[i] = Math.max(0, S.press[i] - dt * 5);
                if (S.hint) { S.hint.t += dt; if (S.hint.t > S.hint.dur) S.hint = null; }
                if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; }
                for (i = S.spears.length - 1; i >= 0; i--) { S.spears[i].t += dt; if (S.spears[i].t > 0.5) S.spears.splice(i, 1); }
                for (i = 0; i < g.n; i++) if (S.rep[i] > 0) {
                    S.rep[i] -= dt;
                    if (S.rep[i] <= 0) { S.rep[i] = 0; S.hp[i] = 2; k.pop(g.lanes[i], wTop() - 20, '🧱 رمّموا الثغرة', '#d9f5c0', 14); k.sfx('drum'); }
                }
                for (i = S.foes.length - 1; i >= 0; i--) {
                    f = S.foes[i];
                    f.t += dt; f.wob = Math.max(0, f.wob - dt);
                    if (f.st !== 'on' && f.t > 0.9) S.foes.splice(i, 1);
                }
                if (S.build > 0) {
                    S.build -= dt; S.hammer -= dt;
                    if (S.hammer <= 0) { S.hammer = 0.28; k.sfx('tap'); k.emit(rand(g.x0, g.x1), wTop() - 4, 3, { colors: ['#cdb48c', '#fff'], grav: 300, vmin: 30, vmax: 90 }); }
                    if (S.build <= 0) { S.build = 0; afterBuild(k); }
                    return;
                }
                if (!S.active) return;
                if (S.plan.length) {
                    S.spawnT -= dt;
                    if (S.spawnT <= 0 && onCount() < P.max) { spawn(k); S.spawnT = rand(P.gap[0], P.gap[1]); }
                }
                for (i = 0; i < S.foes.length; i++) {
                    f = S.foes[i];
                    if (f.st !== 'on') continue;
                    f.p += dt / f.T;
                    if (f.p >= 1 && reach(k, f)) return;
                }
                if (S.guard > 0) guardStep(k, dt);
                if (!S.plan.length && !onCount()) {
                    S.active = false; S.sel = null; S.drag = null;
                    S.days = DAYS * (S.ph + 1) / 3;
                    S.build = 2.2; S.hammer = 0;
                    k.pop(g.W / 2, g.H * 0.4, 'البنّايين بيكمّلوا البنا… 🧱', '#fff5d6', 18);
                }
            },
            finale: function (k, dt) {
                S.fin += dt;
                if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; }
                if (k.info.win) {
                    S.dayShow += (DAYS - S.dayShow) * Math.min(1, dt * 3);
                    if (Math.random() < dt * 7) k.emit(rand(0, k.W), k.H * rand(0.15, 0.4), 4, { colors: [C.goldL, '#fff', '#9dffb0', '#ffb347'], grav: 80, up: 30 });
                }
            },
            down: function (k, p) {
                if (!S.active) return;
                var b = btnAt(p);
                if (b >= 0) { S.drag = { b: b, ri: S.order[b], x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false }; S.press[b] = 1; k.sfx('tap'); return; }
                var f = foeAt(p, 1.2);
                S.sel = f;
                if (f) k.sfx('tap');
            },
            move: function (k, p) {
                var d = S.drag;
                if (!d) return;
                d.x = p.x; d.y = p.y;
                if (!d.moved && Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 18) d.moved = true;
            },
            up: function (k, p, cancel) {
                var d = S.drag;
                S.drag = null;
                if (!d || cancel || !S.active) return;
                if (d.moved && btnAt(p) !== d.b) { var f = foeAt(p, 1.5); if (f) apply(k, f, d.ri); return; }
                var t = target();
                if (t) apply(k, t, d.ri);
            },
            key: function (k, key, isDown) {
                if (!isDown || !S.active) return false;
                var n = parseInt(key, 10);
                if (n >= 1 && n <= S.order.length) { var t = target(); if (t) apply(k, t, S.order[n - 1]); return true; }
                if (key === 'ArrowLeft' || key === 'ArrowRight') {
                    var on = S.foes.filter(function (f) { return f.st === 'on'; }).sort(function (a, b) { return foePos(a).x - foePos(b).x; });
                    if (!on.length) return true;
                    var cur = on.indexOf(target()), nx = cur + (key === 'ArrowRight' ? 1 : -1);
                    S.sel = on[(nx + on.length) % on.length];
                    return true;
                }
                return false;
            },
            draw: function (k, ctx, W, H) {
                var g = S.g, i, top = wTop();
                blit(ctx, S.bg, 0, 0);
                // outside attacks, far ones first
                var outs = S.foes.filter(function (f) { return !f.inside; }).sort(function (a, b) { return a.p - b.p; });
                for (i = 0; i < outs.length; i++) drawFoe(ctx, k, outs[i]);
                drawWall(ctx, k);
                for (i = 0; i < S.foes.length; i++) if (S.foes[i].inside) drawFoe(ctx, k, S.foes[i]);
                // Nehemiah on the tower (landscape)
                if (g.land) {
                    var tx = g.nx, tw = g.side * 0.7;
                    ctx.fillStyle = vgrad(ctx, top - 10, g.wallBot, ['#d8c09a', '#a88c66']); ctx.fillRect(tx - tw / 2, top - 10, tw, g.wallBot - top + 10);
                    ctx.fillStyle = '#c9b089'; for (var cr = tx - tw / 2 + 2; cr < tx + tw / 2 - 6; cr += 12) ctx.fillRect(cr, top - 16, 7, 6);
                    var nh = clamp(H * 0.2, 46, 110);
                    figure(ctx, { x: tx, y: top - 10, h: nh, dir: -1, robe: '#f3ead6', mantle: '#1f4f8a', hair: '#3a2414', beard: 0.7, belt: C.gold, prop: 'trumpet', arm: S.horn > 0 ? 2.5 : 1.2, t: k.rt, dpr: k.dpr });
                }
                // the guard (reward)
                if (S.guard > 0 && S.gxp >= 0) {
                    var gh = clamp(g.fs * 0.8, 26, 56), gyy = top - 2;
                    ctx.save(); ctx.globalAlpha = clamp(S.guard, 0, 1);
                    tinyPerson(ctx, S.gxp, gyy, gh, '#8e1f1f', '#6b4a2a', -1, 1);
                    ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(S.gxp + gh * 0.22, gyy); ctx.lineTo(S.gxp + gh * 0.22, gyy - gh * 1.2); ctx.stroke();
                    ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.moveTo(S.gxp + gh * 0.22, gyy - gh * 1.36); ctx.lineTo(S.gxp + gh * 0.28, gyy - gh * 1.18); ctx.lineTo(S.gxp + gh * 0.16, gyy - gh * 1.18); ctx.closePath(); ctx.fill();
                    ctx.fillStyle = C.gold; ctx.beginPath(); circ(ctx, S.gxp - gh * 0.16, gyy - gh * 0.45, gh * 0.2); ctx.fill();
                    ctx.strokeStyle = C.goldD; ctx.lineWidth = 1.2; ctx.stroke();
                    ctx.restore();
                }
                for (i = 0; i < S.spears.length; i++) {
                    var sp = S.spears[i], st = clamp(sp.t / 0.18, 0, 1), sx = lerp(sp.x0, sp.x1, st), sy = lerp(sp.y0, sp.y1, st);
                    ctx.strokeStyle = 'rgba(207,232,255,' + (1 - sp.t * 2) + ')'; ctx.lineWidth = 3; ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(lerp(sp.x0, sp.x1, Math.max(0, st - 0.35)), lerp(sp.y0, sp.y1, Math.max(0, st - 0.35))); ctx.lineTo(sx, sy); ctx.stroke();
                }
                // the current target and what it says
                var tg = k.state === 'play' && S.active ? target() : null;
                if (tg) {
                    var tq = foePos(tg), tr = Math.max(22, g.fs * 0.6), w = wars[tg.kind] || wars[0];
                    ctx.save(); ctx.translate(tq.x, tq.y); ctx.rotate(k.rt * 1.5);
                    ctx.strokeStyle = S.sel ? C.goldL : 'rgba(255,231,163,0.75)'; ctx.lineWidth = S.sel ? 3 : 2; ctx.setLineDash([7, 6]);
                    ctx.beginPath(); ctx.arc(0, 0, tr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
                    ctx.restore();
                    if (w.say) {
                        var cw = Math.min(W - 16, 560), chh = clamp(H * 0.085, 28, 40), cl = (W - cw) / 2, cy0 = g.cap - chh / 2, cs = clamp(H * 0.036, 11, 13);
                        ctx.strokeStyle = 'rgba(255,231,163,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
                        ctx.beginPath(); ctx.moveTo(clamp(tq.x, cl + 16, cl + cw - 16), cy0 + chh); ctx.lineTo(tq.x, tq.y - tr); ctx.stroke(); ctx.setLineDash([]);
                        ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, cl + 2, cy0 + 3, cw, chh, 10); ctx.fill();
                        ctx.fillStyle = 'rgba(251,241,216,0.97)'; rr(ctx, cl, cy0, cw, chh, 10); ctx.fill();
                        ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.stroke();
                        ctx.font = font(cs, 800);
                        var nw = ctx.measureText(plain(w.name)).width + cs * 1.3;
                        chip(ctx, w.name, cl + cw - 6 - nw / 2, g.cap, cs, tg.inside ? 'rgba(29,70,44,0.92)' : 'rgba(70,12,12,0.92)', '#fff');
                        block(ctx, '«' + plain(w.say) + '»' + (w.ref ? ' (' + plain(w.ref) + ')' : ''), cl + (cw - nw - 12) / 2 + 4, g.cap + 1, cw - nw - 22, chh - 4, clamp(chh * 0.36, 11, 15), 800, C.ink, 2);
                    }
                }
                drawButtons(ctx, k);
                if (S.drag && S.drag.moved) {
                    var dr = resp[S.drag.ri];
                    ctx.fillStyle = 'rgba(40,14,6,0.6)'; ctx.beginPath(); circ(ctx, S.drag.x, S.drag.y, 24); ctx.fill();
                    ctx.strokeStyle = C.goldL; ctx.lineWidth = 2; ctx.stroke();
                    emoAt(ctx, k, dr.icon || '✔', S.drag.x, S.drag.y, 24);
                }
                // response quote banner over the wall
                if (S.banner) {
                    var bnA = Math.min(1, S.banner.t / 0.25, (S.banner.dur - S.banner.t) / 0.4), bw = Math.min(W * 0.72, 540), bh = clamp(H * 0.1, 32, 50), byy = (top + g.wallBot) / 2 - bh / 2;
                    ctx.save(); ctx.globalAlpha = clamp(bnA, 0, 1);
                    ctx.fillStyle = 'rgba(251,241,216,0.96)'; rr(ctx, (W - bw) / 2, byy, bw, bh, 10); ctx.fill();
                    ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.stroke();
                    block(ctx, '«' + S.banner.s + '»' + (S.banner.ref ? ' (' + S.banner.ref + ')' : ''), W / 2, byy + bh / 2, bw - 20, bh - 6, clamp(bh * 0.3, 11, 15), 800, C.ink, 2);
                    ctx.restore();
                }
                // the 52 days
                var dw = Math.min(W * 0.34, 240), dy = W < 520 ? 62 : 24, dx = W / 2 - dw / 2, df = clamp(S.dayShow / DAYS, 0, 1);
                ctx.fillStyle = 'rgba(40,14,6,0.62)'; rr(ctx, dx, dy - 12, dw, 24, 12); ctx.fill();
                ctx.fillStyle = vgrad(ctx, dy - 10, dy + 10, ['#ffe7a3', '#c9962e']); rr(ctx, dx + 2, dy - 10, Math.max(20, (dw - 4) * df), 20, 10); ctx.fill();
                txt(ctx, '🧱 اليوم ' + ar(Math.round(S.dayShow)) + ' من ' + ar(DAYS), W / 2, dy + 1, font(12.5, 900), '#fff', 'center', 3);
                if (S.guard > 0) { chip(ctx, '🛡️', dx - 26, dy, 12, 'rgba(29,60,110,0.9)', '#fff', '#cfe8ff'); ring(ctx, dx - 26, dy, 15, S.guard / 14, '#cfe8ff', 2.5); }
                if (S.ph === 0 && S.active && k.t < 10 && S.foes.length) {
                    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(k.rt * 5);
                    txt(ctx, '👇 اختار الرد الصح', W / 2, top - g.fs * 0.9, font(clamp(H * 0.04, 12, 16), 900), '#fff', 'center', 4);
                    ctx.globalAlpha = 1;
                }
                // finale: «وكمل السور»
                if ((k.state === 'finale' || k.state === 'outro') && k.info && k.info.win && done.text) {
                    var fa = clamp(S.fin / 0.6, 0, 1);
                    ctx.save(); ctx.globalAlpha = fa;
                    ctx.fillStyle = 'rgba(255,231,163,' + 0.25 * fa + ')'; ctx.fillRect(0, top - 10, W, g.wallBot - top + 10);
                    var fz = clamp(H * 0.055, 15, 26);
                    txt(ctx, '«' + plain(done.text) + '»', W / 2, H * 0.32, font(fz, 900), C.goldL, 'center', 5, 'rgba(70,12,12,0.85)');
                    if (done.ref) txt(ctx, plain(done.ref), W / 2, H * 0.32 + fz * 1.3, font(fz * 0.6, 800), '#fff', 'center', 3);
                    ctx.restore();
                }
            }
        });
        S.g = S.g || G(k);
        return k.api2();
    };
})(typeof L1_ARCADE !== 'undefined' ? L1_ARCADE._kit : null);
