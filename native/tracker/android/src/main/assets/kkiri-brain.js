var __root = this;
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
};
var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
var kkiriBrainModule = (function (exports) {
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    ({}).VITE_VWORLD_KEY;
    var UPLOAD = {
        minIntervalMs: 1e4,
        minMoveM: 15,
        movingMaxMs: 6e4,
        stillMaxMs: 18e4
    };
    var NEAR_M = 1e3;
    // src/services/geo.js
    var R = 6371e3;
    var rad = function (d) { return d * Math.PI / 180; };
    /** 두 좌표 사이 거리(m) */
    function distanceM(a, b) {
        var dLat = rad(b.lat - a.lat);
        var dLng = rad(b.lng - a.lng);
        var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
    }
    /** a 에서 b 를 바라보는 방향(도, 북쪽 0) */
    function bearing(a, b) {
        var y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
        var x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
        return Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
    }
    // src/services/geofence.js
    var signature = function (p) { return "".concat(p.lat.toFixed(5), ",").concat(p.lng.toFixed(5), ",").concat(p.radius); };
    /**
    * 장소 도착/출발 판정 (순수 함수).
    * - 반경 경계에서 알림이 반복되지 않도록, 나갈 때는 여유 거리를 두고 2번 연속 확인한다.
    * - 장소를 막 등록했거나 위치·반경을 바꾼 직후 첫 판정은 상태만 기억하고 기록은 남기지 않는다.
    *
    * - '곧 도착'(near)은 멀리서 반경 밖 1km 안으로 들어올 때 한 번만. 다시 울리려면 300m 더 멀어졌다 와야 한다.
    *
    * @param prev  { [placeId]: { inside, out, sig, since, near } } (since = 그 장소에 머물기 시작한 시각)
    * @returns { state, events: [{ type: 'near'|'arrive'|'leave', place }] }
    */
    function evaluateGeofences(prev, places, fix, now) {
        var e_1, _a;
        var _b;
        if (now === void 0) { now = Date.now(); }
        var state = {};
        var events = [];
        try {
            for (var places_1 = __values(places), places_1_1 = places_1.next(); !places_1_1.done; places_1_1 = places_1.next()) {
                var place = places_1_1.value;
                var sig = signature(place);
                var before = ((_b = prev[place.id]) === null || _b === void 0 ? void 0 : _b.sig) === sig ? prev[place.id] : null;
                var accuracy = fix.accuracy || 0;
                if (accuracy > Math.max(100, place.radius)) {
                    if (before)
                        state[place.id] = before;
                    continue;
                }
                var d = distanceM(place, fix);
                var near = d - place.radius <= ((before === null || before === void 0 ? void 0 : before.near) ? 1300 : NEAR_M);
                if (!before) {
                    state[place.id] = {
                        inside: d <= place.radius,
                        out: 0,
                        sig: sig,
                        since: now,
                        near: near
                    };
                    continue;
                }
                if (!before.inside) {
                    var inside = d <= place.radius;
                    if (inside)
                        events.push({
                            type: "arrive",
                            place: place
                        });
                    else if (near && before.near === false)
                        events.push({
                            type: "near",
                            place: place
                        });
                    state[place.id] = {
                        inside: inside,
                        out: 0,
                        sig: sig,
                        since: now,
                        near: near
                    };
                    continue;
                }
                var margin = Math.min(50, Math.max(15, accuracy / 2));
                var out = d > place.radius + margin ? before.out + 1 : 0;
                if (out >= 2) {
                    events.push({
                        type: "leave",
                        place: place
                    });
                    state[place.id] = {
                        inside: false,
                        out: 0,
                        sig: sig,
                        since: now,
                        near: near
                    };
                }
                else
                    state[place.id] = {
                        inside: true,
                        out: out,
                        sig: sig,
                        since: before.since || now,
                        near: near
                    };
            }
        }
        catch (e_1_1) { e_1 = { error: e_1_1 }; }
        finally {
            try {
                if (places_1_1 && !places_1_1.done && (_a = places_1.return)) _a.call(places_1);
            }
            finally { if (e_1) throw e_1.error; }
        }
        return {
            state: state,
            events: events
        };
    }
    /** 지금 머무는 장소 하나. 겹치면 반경이 작은(더 구체적인) 곳 */
    function currentStay(state, places) {
        var _a = __read(places.filter(function (p) { var _a; return (_a = state[p.id]) === null || _a === void 0 ? void 0 : _a.inside; }).sort(function (a, b) { return a.radius - b.radius; }), 1), place = _a[0];
        return place ? {
            id: place.id,
            since: state[place.id].since
        } : null;
    }
    // src/services/hexGrid.js
    /** 다녀온 동네를 칠하는 육각형 칸 (한 변 약 130m) */
    var S = 130;
    var KY = 110540;
    var KX = 111320 * Math.cos(36 * Math.PI / 180);
    var R3 = Math.sqrt(3);
    function cellOf(_a) {
        var lat = _a.lat, lng = _a.lng;
        var x = lng * KX;
        var y = lat * KY;
        var fq = (R3 / 3 * x - y / 3) / S;
        var fr = 2 / 3 * y / S;
        var q = Math.round(fq);
        var r = Math.round(fr);
        var s = Math.round(-fq - fr);
        var dq = Math.abs(q - fq);
        var dr = Math.abs(r - fr);
        var ds = Math.abs(s + fq + fr);
        if (dq > dr && dq > ds)
            q = -r - s;
        else if (dr > ds)
            r = -q - s;
        return "".concat(q, ",").concat(r);
    }
    /** 두 지점 사이에 지나간 칸들. 너무 멀면(GPS 끊김) 도착한 칸만 */
    function cellsBetween(a, b) {
        var d = a ? distanceM(a, b) : 0;
        if (!a || d > 3e3)
            return [cellOf(b)];
        var steps = Math.max(1, Math.ceil(d / 50));
        var out = /* @__PURE__ */ new Set();
        for (var i = 0; i <= steps; i++) {
            var k = i / steps;
            out.add(cellOf({
                lat: a.lat + (b.lat - a.lat) * k,
                lng: a.lng + (b.lng - a.lng) * k
            }));
        }
        return __spreadArray([], __read(out), false);
    }
    3 * R3 / 2 * S * S / 1e6;
    // src/services/motion.js
    function statusFromSpeed(kmh) {
        if (kmh >= 15)
            return "vehicle";
        if (kmh >= 1.5)
            return "walk";
        return "still";
    }
    /**
    * GPS 값을 받아 속도(km/h)와 이동 상태를 계산한다.
    * 기기가 속도를 주면 그대로 쓰고, 안 주면(실내·일부 브라우저) 이동 거리로 계산한다.
    * 한 번 튄 값에 상태가 바뀌지 않도록 최근 3개의 가운데 값을 쓴다.
    * init: 앞서 save() 로 저장해 둔 값 (네이티브가 앱을 껐다 켠 뒤 이어서 계산할 때)
    */
    function createMotion(init) {
        var prev = (init === null || init === void 0 ? void 0 : init.prev) || null;
        var recent = (init === null || init === void 0 ? void 0 : init.recent) || [];
        return {
            update: function (fix) {
                var kmh = null;
                if (Number.isFinite(fix.speed) && fix.speed >= 0)
                    kmh = fix.speed * 3.6;
                else if (prev) {
                    var dt = (fix.time - prev.time) / 1e3;
                    if (dt >= 1) {
                        var d = distanceM(prev, fix);
                        kmh = d <= Math.max(prev.accuracy || 0, fix.accuracy || 0) / 2 ? 0 : d / dt * 3.6;
                    }
                }
                if (kmh === null)
                    kmh = recent.length ? recent[recent.length - 1] : 0;
                if (kmh > 400)
                    return null;
                prev = fix;
                recent = __spreadArray(__spreadArray([], __read(recent), false), [kmh], false).slice(-3);
                var mid = __spreadArray([], __read(recent), false).sort(function (a, b) { return a - b; })[Math.floor((recent.length - 1) / 2)];
                var speedKmh = Math.round(mid * 10) / 10;
                return {
                    speedKmh: speedKmh,
                    status: statusFromSpeed(speedKmh)
                };
            },
            save: function () { return ({
                prev: prev,
                recent: recent
            }); },
            /** 새 GPS 값이 한동안 없으면 멈춘 것으로 본다 */
            settle: function () {
                recent = [0];
                return {
                    speedKmh: 0,
                    status: "still"
                };
            }
        };
    }
    // src/services/packNear.js
    /** '곧 도착' 기록을 보안 규칙이 받는 모양(msg)으로. 웹과 네이티브가 함께 쓴다 */
    var packNear = function (ev) { return ev.type === "near" ? __assign(__assign({}, ev), { type: "msg", kind: "near", text: "".concat(ev.placeName, " \uACE7 \uB3C4\uCC29") }) : ev; };
    // src/services/time.js
    var two = function (n) { return String(n).padStart(2, "0"); };
    function dayKey(ms) {
        var d = new Date(ms);
        return "".concat(d.getFullYear()).concat(two(d.getMonth() + 1)).concat(two(d.getDate()));
    }
    function hourStart(ms) {
        var d = new Date(ms);
        d.setMinutes(0, 0, 0);
        return d.getTime();
    }
    // src/native/brain.js
    /**
    * 아이폰·안드로이드 앱이 닫혀 있을 때 위치를 판단하는 '머리'.
    * 웹 화면 없이 네이티브 안에서 혼자 돌아야 하므로 화면·저장소·시계에 기대지 않는 순수 함수다.
    * 네이티브는 새 위치가 올 때마다 kkiriBrain() 을 부르고, 돌려받은 commits 를 Firestore 로 보내기만 한다.
    * (npm run build:brain 으로 native/tracker 안에 넣는다)
    *
    * 입력 { config, state, fix, battery, charging, now, foreground, force }
    *   config.rooms: [{ gid, nickname, places: [{ id, name, lat, lng, radius, notify }] }]  공유를 켠 그룹만
    * 출력 { state, mode: 'active' | 'rest', commits: [{ gid, kind, writes }] }
    *   wake: 쉬다가 자리를 벗어났다고 폰이 알려 온 경우, foreground: 앱 화면이 열려 있음, force: 바로 한 번 올리기
    *   mode 가 rest 면 GPS 를 끄고, 이 자리에서 벗어날 때 깨어나게 해 두면 된다
    */
    var REST_AFTER_MS = 18e4;
    var HOLD_M = 40;
    var REST_BEAT_MS = 6e5;
    var BACK_MIN_MS = 2e4;
    function value(v) {
        if (v === null || v === void 0)
            return { nullValue: null };
        if (typeof v === "string")
            return { stringValue: v };
        if (typeof v === "boolean")
            return { booleanValue: v };
        if (typeof v === "number")
            return Math.floor(v) === v ? { integerValue: String(v) } : { doubleValue: v };
        if (Array.isArray(v))
            return { arrayValue: { values: v.map(value) } };
        return { mapValue: { fields: fields(v) } };
    }
    function fields(o) {
        var out = {};
        Object.keys(o).forEach(function (k) {
            out[k] = value(o[k]);
        });
        return out;
    }
    function brain(input) {
        var config = input.config, fix = input.fix, now = input.now;
        var st = input.state || {};
        var motion = createMotion(st.motion);
        var commits = [];
        var current = st.current || null;
        var lastFixAt = st.lastFixAt || 0;
        var anchor = st.anchor || null;
        var sent = st.sent || null;
        var lastPoint = st.lastPoint || null;
        var rooms = {};
        config.rooms.forEach(function (r) {
            rooms[r.gid] = st.rooms && st.rooms[r.gid] || {
                fences: {},
                stay: null,
                cells: [],
                isNew: true
            };
        });
        var base = "projects/".concat(config.projectId, "/databases/(default)/documents/groups/");
        var set = function (gid, path, data) { return ({ update: {
                name: "".concat(base).concat(gid, "/").concat(path),
                fields: fields(data)
            } }); };
        var append = function (gid, path, data, field, items) { return ({
            update: {
                name: "".concat(base).concat(gid, "/").concat(path),
                fields: fields(data)
            },
            updateMask: { fieldPaths: Object.keys(data) },
            updateTransforms: [{
                    fieldPath: field,
                    appendMissingElements: { values: items.map(value) }
                }]
        }); };
        var usable = Boolean(fix);
        if (input.wake && anchor)
            anchor = __assign(__assign({}, anchor), { at: now });
        if (fix && current && sent && sent.rest && !input.wake && fix.accuracy > 60 && distanceM(current, fix) <= fix.accuracy + HOLD_M)
            usable = false;
        if (fix && current && fix.accuracy > 200 && fix.accuracy > (current.accuracy || 0) * 2 && now - lastFixAt < 12e4)
            usable = false;
        if (usable) {
            var m = motion.update(fix);
            if (m) {
                lastFixAt = now;
                var heading = m.status === "still" ? null : current && current.heading !== void 0 ? current.heading : null;
                if (m.status !== "still") {
                    if (typeof fix.heading === "number" && fix.heading >= 0)
                        heading = Math.round(fix.heading);
                    else if (current && distanceM(current, fix) > 4)
                        heading = bearing(current, fix);
                }
                current = {
                    lat: fix.lat,
                    lng: fix.lng,
                    accuracy: fix.accuracy,
                    heading: heading,
                    speedKmh: m.speedKmh,
                    status: m.status
                };
            }
            else
                usable = false;
        }
        else if (current && current.status !== "still" && now - lastFixAt > 6e4) {
            var m = motion.settle();
            current = __assign(__assign(__assign({}, current), m), { heading: null });
        }
        if (current) {
            var reach = Math.max(HOLD_M, Math.min(100, current.accuracy || 0));
            if (!anchor || current.status === "vehicle" || distanceM(anchor, current) > reach)
                anchor = {
                    lat: current.lat,
                    lng: current.lng,
                    at: now
                };
        }
        var rest = Boolean(anchor && !input.foreground && now - anchor.at >= REST_AFTER_MS);
        var placeChanged = false;
        if (current)
            config.rooms.forEach(function (r) {
                var room = rooms[r.gid];
                var sinceBefore = room.stay && room.stay.since;
                if (!usable && !room.isNew)
                    return;
                var _a = evaluateGeofences(room.fences, r.places, current, now), state = _a.state, events = _a.events;
                room.fences = state;
                var stay = currentStay(state, r.places);
                if ((stay && stay.id) !== (room.stay && room.stay.id) || (stay && stay.since) !== sinceBefore)
                    placeChanged = true;
                room.stay = stay;
                events.forEach(function (_a) {
                    var type = _a.type, place = _a.place;
                    commits.push({
                        gid: r.gid,
                        kind: "event",
                        writes: [set(r.gid, "events/".concat(config.uid, "_").concat(place.id, "_").concat(now), packNear({
                                type: type,
                                uid: config.uid,
                                nickname: r.nickname,
                                placeId: place.id,
                                placeName: place.name,
                                notify: Boolean(place.notify),
                                at: now
                            }))]
                    });
                });
            });
        var fresh = config.rooms.some(function (r) { return rooms[r.gid].isNew; });
        if (current && config.rooms.length) {
            var moved = sent ? distanceM(sent, current) : 1e400;
            var elapsed = sent ? now - sent.at : 1e400;
            var changed = !sent || sent.status !== current.status || sent.rest !== rest;
            var gap = input.foreground ? UPLOAD.minIntervalMs : BACK_MIN_MS;
            var maxWait = rest ? REST_BEAT_MS : current.status === "still" ? UPLOAD.stillMaxMs : UPLOAD.movingMaxMs;
            if (fresh || input.force || placeChanged || changed || moved >= UPLOAD.minMoveM && elapsed >= gap || elapsed >= maxWait) {
                var walked = !sent || sent.status !== current.status || moved >= UPLOAD.minMoveM;
                var point_1 = null;
                var passed_1 = [];
                if (walked) {
                    point_1 = {
                        t: now,
                        lat: current.lat,
                        lng: current.lng,
                        v: current.speedKmh,
                        s: current.status
                    };
                    passed_1 = cellsBetween(lastPoint && now - lastPoint.t < 3e5 ? lastPoint : null, point_1);
                    lastPoint = point_1;
                }
                config.rooms.forEach(function (r) {
                    var room = rooms[r.gid];
                    var writes = [set(r.gid, "locations/".concat(config.uid), {
                            lat: current.lat,
                            lng: current.lng,
                            accuracy: Math.round(current.accuracy || 0),
                            speedKmh: current.speedKmh,
                            status: current.status,
                            heading: current.heading === void 0 ? null : current.heading,
                            battery: input.battery === void 0 ? null : input.battery,
                            charging: input.charging === void 0 ? null : input.charging,
                            updatedAt: now,
                            place: room.stay,
                            rest: rest
                        })];
                    commits.push({
                        gid: r.gid,
                        kind: "location",
                        writes: writes
                    });
                    if (point_1) {
                        var day = dayKey(now);
                        var hour = hourStart(now);
                        var hh = "0".concat(new Date(hour).getHours()).slice(-2);
                        var trail = [append(r.gid, "tracks/".concat(config.uid, "_").concat(day, "_").concat(hh), {
                                uid: config.uid,
                                day: day,
                                hour: hour
                            }, "points", [point_1])];
                        var cells = passed_1.filter(function (c) { return room.cells.indexOf(c) < 0; });
                        if (cells.length) {
                            room.cells = room.cells.concat(cells).slice(-400);
                            trail.push({ transform: {
                                    document: "".concat(base).concat(r.gid, "/visited/").concat(config.uid),
                                    fieldTransforms: [{
                                            fieldPath: "cells",
                                            appendMissingElements: { values: cells.map(value) }
                                        }]
                                } });
                        }
                        commits.push({
                            gid: r.gid,
                            kind: "trail",
                            writes: trail
                        });
                    }
                    room.isNew = false;
                });
                sent = {
                    lat: current.lat,
                    lng: current.lng,
                    status: current.status,
                    rest: rest,
                    at: now
                };
            }
        }
        return {
            state: {
                motion: motion.save(),
                current: current,
                lastFixAt: lastFixAt,
                anchor: anchor,
                sent: sent,
                lastPoint: lastPoint,
                rooms: rooms
            },
            mode: rest ? "rest" : "active",
            commits: commits
        };
    }
    /** 네이티브가 부르는 입구: 글자(JSON)로 주고받는다 */
    __root.kkiriBrain = function (json) { return JSON.stringify(brain(JSON.parse(json))); };
    exports.brain = brain;
    return exports;
})({});
