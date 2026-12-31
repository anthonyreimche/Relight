var e = 2048, t = {
	min: -.5,
	max: 1.5
}, n = [
	1 / 16,
	4 / 16,
	6 / 16,
	4 / 16,
	1 / 16
], r = [
	-1 / 8,
	-2 / 8,
	0,
	2 / 8,
	1 / 8
], i = {
	ambient: 100,
	detail: 50,
	depth: 50,
	invert: !1,
	lights: []
}, a = {
	height: 40,
	falloff: 50,
	intensity: 80,
	hue: 35,
	saturation: 0
}, o = {
	ambient: {
		min: 0,
		max: 100,
		step: 1
	},
	detail: {
		min: 0,
		max: 100,
		step: 1
	},
	depth: {
		min: 0,
		max: 100,
		step: 1
	},
	height: {
		min: 0,
		max: 100,
		step: 1
	},
	falloff: {
		min: 0,
		max: 100,
		step: 1
	},
	intensity: {
		min: 0,
		max: 200,
		step: 1
	},
	hue: {
		min: 0,
		max: 360,
		step: 1
	},
	saturation: {
		min: 0,
		max: 100,
		step: 1
	}
};
function s(e) {
	return e.lights.slice(0, 4).filter((e) => e.intensity > 0);
}
function c(e) {
	return s(e).length > 0;
}
function l(e) {
	return e.ambient !== 100 || c(e);
}
function u(e) {
	return .03 * 2 ** (7 * (1 - e / 100));
}
var d = (e) => e <= .0031308 ? 12.92 * e : 1.055 * e ** (1 / 2.4) - .055;
function f(e, t) {
	let n = e / 60, r = t / 100, i = (e) => {
		let t = Math.min(Math.max(Math.abs(((n + e) % 6 + 6) % 6 - 3) - 1, 0), 1);
		return 1 - r + r * t;
	};
	return [
		i(0),
		i(4),
		i(2)
	];
}
function p([e, t, n]) {
	let r = Math.max(e, t, n), i = r - Math.min(e, t, n);
	return r <= 0 || i <= 0 ? {
		hue: 0,
		saturation: 0,
		lightness: 50
	} : {
		hue: ((e === r ? (t - n) / i : t === r ? 2 + (n - e) / i : 4 + (e - t) / i) * 60 % 360 + 360) % 360,
		saturation: 100 * i / r,
		lightness: 50
	};
}
function m(e) {
	let t = e / 100, n = [
		1 + .3 * t,
		1,
		Math.max(1 - .45 * t, 0)
	], r = Math.max(...n), [i, a, o] = n.map((e) => d(e / r)), s = Math.max(i, a, o), c = s - Math.min(i, a, o);
	return c <= 0 ? {
		hue: 0,
		saturation: 0
	} : {
		hue: ((i === s ? (a - o) / c : a === s ? 2 + (o - i) / c : 4 + (i - a) / c) * 60 % 360 + 360) % 360,
		saturation: 100 * c / s
	};
}
//#endregion
//#region src/params.ts
var h = "relight", g = `${h}.light`, _ = `${h}.view`, v = `${h}.panel`, y = `${h}.overlay`, ee = [
	"on",
	"lit",
	"ambient",
	"detail",
	"depth",
	"invert",
	"lightCount",
	"levels",
	"shade"
], b = ["lightPlace", "lightTone"], x = (e) => `${g}.${e}`, S = (e) => `${_}.${e}`, C = (e) => typeof e == "number" && Number.isFinite(e);
function w(e, t, n, r) {
	let i = e[x(t)];
	return C(i) ? Math.min(Math.max(i, n.min), n.max) : r;
}
var T = (e, t) => Math.min(Math.max(e, t.min), t.max), te = {
	min: -100,
	max: 100
};
function ne(e) {
	let n = e[x("lightPlace")], r = e[x("lightTone")], i = w(e, "lightCount", {
		min: 0,
		max: 4
	}, 0);
	if (!Array.isArray(n) || !Array.isArray(r) || n.length !== 16 || r.length !== 16) return [];
	let a = [];
	for (let e = 0; e < Math.floor(i); e++) {
		let i = [...n.slice(e * 4, e * 4 + 4), ...r.slice(e * 4, e * 4 + 4)].filter(C);
		if (i.length !== 8) continue;
		let [s, c, l, u, d, f, p, h] = i, g = f === 0 ? {
			hue: p,
			saturation: h
		} : m(T(f, te));
		a.push({
			u: T(s, t),
			v: T(c, t),
			height: T(l, o.height),
			falloff: T(u, o.falloff),
			intensity: T(d, o.intensity),
			hue: T(g.hue, o.hue),
			saturation: T(g.saturation, o.saturation)
		});
	}
	return a;
}
function E(e) {
	return {
		ambient: w(e, "ambient", o.ambient, i.ambient),
		detail: w(e, "detail", o.detail, i.detail),
		depth: w(e, "depth", o.depth, i.depth),
		invert: w(e, "invert", {
			min: 0,
			max: 1
		}, 0) > .5,
		lights: ne(e)
	};
}
function re(e) {
	let t = Array(16).fill(0), n = Array(16).fill(0);
	return e.slice(0, 4).forEach((e, r) => {
		t.splice(r * 4, 4, e.u, e.v, e.height, e.falloff), n.splice(r * 4, 4, e.intensity, 0, e.hue, e.saturation);
	}), {
		place: t,
		tone: n
	};
}
function D(e) {
	let t = e.lights.slice(0, 4), { place: n, tone: r } = re(t), i = c(e);
	return {
		[x("on")]: +!!l(e),
		[x("lit")]: +!!i,
		[x("ambient")]: e.ambient,
		[x("detail")]: e.detail,
		[x("depth")]: e.depth,
		[x("invert")]: +!!e.invert,
		[x("lightCount")]: t.length,
		[x("lightPlace")]: n,
		[x("lightTone")]: r,
		[x("levels")]: i ? 9 : 0,
		[x("shade")]: +!!i
	};
}
function ie(e) {
	let t = D(E(e));
	return {
		on: Number(t[x("on")]),
		lit: Number(t[x("lit")]),
		levels: Number(t[x("levels")]),
		shade: Number(t[x("shade")])
	};
}
function ae() {
	return [...ee, ...b].map(x);
}
var oe = [
	"on",
	"lit",
	"levels",
	"shade"
], se = [
	"ambient",
	"detail",
	"depth",
	"invert",
	"lightCount",
	"lightPlace",
	"lightTone"
];
function ce(e) {
	if (!se.some((t) => x(t) in e)) return null;
	let t = D(E(e));
	if (!oe.some((n) => {
		let r = e[x(n)];
		return (C(r) ? r : 0) !== t[x(n)];
	})) return null;
	let n = {};
	for (let e of oe) n[x(e)] = t[x(e)];
	return n;
}
function O(e, t) {
	return {
		...e,
		depth: t.depth,
		detail: t.detail,
		invert: t.invert
	};
}
var le = [
	"depth",
	"detail",
	"invert"
];
function ue(e, t) {
	let n = E(t), r = D(n), i = !1, a = e.map((e) => {
		let t = e.bag;
		return !t || !se.some((e) => x(e) in t) || le.every((e) => t[x(e)] === r[x(e)]) ? e : (i = !0, {
			...e,
			bag: {
				...t,
				...D(O(E(t), n))
			}
		});
	});
	return i ? a : null;
}
function de(e, t) {
	return e === 0 ? null : {
		[S("view")]: e,
		[S("detail")]: t.detail,
		[S("depth")]: t.depth,
		[S("invert")]: +!!t.invert,
		[S("levels")]: 9,
		[S("shade")]: 1,
		[x("on")]: 0,
		[x("levels")]: 0,
		[x("shade")]: 0
	};
}
//#endregion
//#region src/rt.ts
var k, A;
function fe(e) {
	A = e, k = e.react;
}
//#endregion
//#region src/store.ts
var j = null;
function pe() {
	j = A.stores.create()((e) => ({
		selected: -1,
		view: 0,
		panels: 0,
		placing: !1,
		scope: null,
		spawn: null,
		select: (t) => e(t >= 0 ? {
			selected: t,
			placing: !0
		} : { selected: t }),
		place: (t) => e(t ? { placing: t } : {
			placing: t,
			selected: -1
		}),
		setView: (t) => e({ view: t }),
		panelShown: (t) => e((e) => {
			let n = Math.max(0, e.panels + (t ? 1 : -1));
			return n === 0 ? {
				panels: n,
				view: 0,
				placing: !1,
				selected: -1
			} : { panels: n };
		}),
		editScope: (t) => e({
			scope: t,
			selected: -1
		}),
		leaveMask: (t) => e((e) => e.scope?.maskId === t ? {
			scope: null,
			selected: -1
		} : {}),
		setSpawn: (t) => e({ spawn: t })
	}));
}
function M() {
	if (!j) throw Error("Relight's store is used before activate()");
	return j;
}
//#endregion
//#region src/edit.ts
var N = () => E(A.stores.useDevelopStore.getState().paramBag), P = {
	read: N,
	write: (e) => {
		let t = A.stores.useDevelopStore.getState(), n = N(), r = D(e);
		if (t.setDynParams(r), n.depth === e.depth && n.detail === e.detail && n.invert === e.invert) return;
		let i = ue(t.params.masks, r);
		i && t.setParam("masks", i);
	},
	commit: (e, t) => void A.stores.useDevelopStore.getState().commitEdit(`Relight ${e}`, t ? { detail: t } : void 0)
};
function me(e) {
	return {
		read: () => O(E(e.getParams()), N()),
		write: (t) => e.setParams(D(O(t, N()))),
		commit: (t, n) => e.commit(`Relight ${t}`, n ? { detail: n } : void 0)
	};
}
function he() {
	let e = M().getState().scope;
	return e ? me(e) : P;
}
var F = (e) => Math.min(Math.max(e, t.min), t.max);
function ge(e, t, n) {
	let r = e.read();
	return r.lights.length >= 4 ? -1 : (e.write({
		...r,
		lights: [...r.lights, {
			u: F(t),
			v: F(n),
			...a
		}]
	}), e.commit("add light", `Light ${r.lights.length + 1}`), r.lights.length);
}
var I = ["Delete", "Backspace"];
function _e(e, t) {
	let n = e.read();
	t < 0 || t >= n.lights.length || (e.write({
		...n,
		lights: n.lights.filter((e, n) => n !== t)
	}), e.commit("remove light", `Light ${t + 1}`));
}
function L(e, t, n) {
	let r = e.read(), i = r.lights[t];
	if (!i) return;
	let a = {
		...i,
		...n
	};
	a.u = F(a.u), a.v = F(a.v), e.write({
		...r,
		lights: r.lights.map((e, n) => n === t ? a : e)
	});
}
function R(e, t) {
	e.write({
		...e.read(),
		...t
	});
}
//#endregion
//#region src/mapping.ts
function ve(e) {
	let { rect: t, toScreen: n, toImage: r, radiusToScreen: i, imageAspect: a } = e;
	return !t || !n || !r || !i ? null : {
		rect: t,
		toScreen: n,
		toImage: r,
		radiusToScreen: i,
		imageAspect: a
	};
}
function ye(e, t) {
	return e * Math.max(t, 1);
}
//#endregion
//#region src/styles.ts
var z = "safelight-relight", be = "relight.styles", B = {
	panel: `${z}-panel`,
	swatch: `${z}-swatch`,
	editor: `${z}-editor`
};
function xe({ hue: e, saturation: t }) {
	let [n, r, i] = f(e, t).map((e) => Math.round(255 * e));
	return `rgb(${n}, ${r}, ${i})`;
}
function Se(e) {
	return `
:where(.${B.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${B.swatch}) { height: 0.625rem; width: 0.625rem; flex-shrink: 0; border-radius: 9999px; border: 1px solid ${e.borderSubtle}; }
:where(.${B.editor}) { border-top: 1px solid ${e.borderSubtle}; padding-top: 0.5rem; }
`;
}
//#endregion
//#region src/Overlay.tsx
var Ce = {
	overlay: Te,
	zoomable: !0,
	onEscape: () => M().getState().place(!1)
};
function we() {
	let e = A.develop.useDevelopOverlay(), t = ve(e), n = M()((e) => e.placing && e.panels > 0), r = M()((e) => e.scope !== null), i = A.develop.usePickDragHeld(), a = n && r && !i, o = A.develop.useCanvasToolHeld(), s = k.useRef(!1);
	k.useEffect(() => {
		let e = t;
		if (!e) return;
		let n = e.toImage(e.rect.x + e.rect.w / 3, e.rect.y + e.rect.h / 3);
		M().getState().setSpawn({
			u: n.x,
			v: n.y
		});
	}, [
		e.nonce,
		t?.rect.x,
		t?.rect.y,
		t?.rect.w,
		t?.rect.h
	]);
	let c = n && !i;
	return k.useEffect(() => c ? A.ui.onEscape(() => M().getState().place(!1)) : void 0, [c]), k.useEffect(() => {
		if (a) return A.develop.setCanvasTool(Ce), () => A.develop.setCanvasTool(null);
	}, [a]), k.useEffect(() => {
		a ? o ? s.current = !0 : s.current && (s.current = !1, M().getState().place(!1)) : s.current = !1;
	}, [a, o]), a ? null : /* @__PURE__ */ k.createElement(Te, null);
}
function Te() {
	let e = A.develop.useDevelopOverlay(), t = A.i18n.useT(), n = ve(e);
	A.stores.useDevelopStore((e) => e.paramBag), A.stores.useDevelopStore((e) => e.params.masks), M()((e) => e.scope);
	let r = A.stores.useDevelopStore((e) => e.photoId), i = M()((e) => e.placing && e.panels > 0), a = M()((e) => e.selected), o = k.useRef(null), s = k.useRef(null);
	k.useEffect(() => {
		s.current = null;
	}, [r]);
	let c = he(), l = c.read().lights;
	if (!n || !i || !r || l.length === 0) return null;
	let d = n, f = (e) => o.current ? A.develop.framePoint(o.current, e.clientX, e.clientY) : null, p = (e) => (t) => {
		if (t.button !== 0) return;
		let n = f(t);
		if (!n) return;
		t.preventDefault(), t.stopPropagation(), t.currentTarget.setPointerCapture(t.pointerId), t.currentTarget.focus(), M().getState().select(e);
		let r = d.toScreen(l[e].u, l[e].v);
		s.current = {
			index: e,
			pointerId: t.pointerId,
			grab: {
				x: n.x - r.x,
				y: n.y - r.y
			},
			moved: !1
		};
	}, m = (e) => {
		let t = s.current;
		if (!t || t.pointerId !== e.pointerId) return;
		let n = f(e);
		if (!n) return;
		let r = d.toImage(n.x - t.grab.x, n.y - t.grab.y);
		t.moved = !0, L(c, t.index, {
			u: r.x,
			v: r.y
		});
	}, h = (e) => {
		let t = s.current;
		t && t.pointerId === e.pointerId && (s.current = null, e.currentTarget.hasPointerCapture(e.pointerId) && e.currentTarget.releasePointerCapture(e.pointerId), t.moved && c.commit("move light", `Light ${t.index + 1}`));
	}, g = (e) => (t) => {
		I.includes(t.key) && (t.preventDefault(), t.stopPropagation(), _e(c, e), M().getState().select(-1));
	}, _ = a >= 0 && a < l.length ? l[a] : null, { HandleDot: v, HandleRing: y } = A.develop;
	return /* @__PURE__ */ k.createElement("div", {
		ref: o,
		style: {
			position: "absolute",
			inset: 0,
			overflow: "hidden",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ k.createElement("svg", {
		width: "100%",
		height: "100%",
		style: {
			position: "absolute",
			inset: 0,
			overflow: "visible"
		}
	}, _ ? /* @__PURE__ */ k.createElement(y, {
		"data-relight-ring": "",
		at: d.toScreen(_.u, _.v),
		radius: d.radiusToScreen(ye(u(_.falloff), d.imageAspect)),
		dashed: !0
	}) : null, l.map((e, n) => {
		let r = /* @__PURE__ */ k.createElement(v, {
			key: n,
			"data-relight-light": n,
			"data-own-keys": I.join(" "),
			at: d.toScreen(e.u, e.v),
			swatch: xe(e),
			selected: n === a,
			label: t("Light {n}", { n: n + 1 }),
			title: t("Light {n}: drag to move, Delete to remove", { n: n + 1 }),
			onPointerDown: p(n),
			onPointerMove: m,
			onPointerUp: h,
			onPointerCancel: h,
			onKeyDown: g(n)
		});
		return e.intensity > 0 ? r : /* @__PURE__ */ k.createElement("g", {
			key: n,
			"data-relight-dim": "",
			opacity: .5
		}, r);
	})));
}
//#endregion
//#region src/Panel.tsx
var Ee = "The shape Relight reads from the photo: brighter parts stand nearer. Lights fall across this shape, so they model the subject instead of laying a flat glow on it.", De = [
	{
		value: "0",
		label: "Photo",
		title: "Show the photo"
	},
	{
		value: "1",
		label: "Normals",
		title: "Preview which way each part of the surface faces, as colours"
	},
	{
		value: "2",
		label: "Height",
		title: "Preview the surface's height: lighter is nearer"
	}
], Oe = { paramBag: { [x("on")]: 0 } }, ke = "Lit on the photo's surface: Depth, Detail and Invert are set in the Relight panel.", Ae = (e) => e === "1" ? 1 : e === "2" ? 2 : 0, V = (e, t) => Math.round(e / t) * t, je = [{
	key: "depth",
	label: "Depth",
	range: o.depth,
	defaultValue: 50,
	read: (e) => e.depth,
	tip: "How deep the surface is: higher makes lights model the shapes more strongly"
}, {
	key: "detail",
	label: "Detail",
	range: o.detail,
	defaultValue: 50,
	read: (e) => e.detail,
	tip: "Higher follows fine texture, lower follows broad shapes"
}], Me = [
	{
		key: "intensity",
		label: "Intensity",
		range: o.intensity,
		defaultValue: 80,
		read: (e) => e.intensity
	},
	{
		key: "height",
		label: "Height",
		range: o.height,
		defaultValue: 40,
		read: (e) => e.height
	},
	{
		key: "falloff",
		label: "Falloff",
		range: o.falloff,
		defaultValue: 50,
		read: (e) => e.falloff
	},
	{
		key: "hue",
		label: "Hue",
		range: o.hue,
		defaultValue: a.hue,
		read: (e) => e.hue,
		track: () => A.ui.gradients.hue({ toRgb: f })
	},
	{
		key: "saturation",
		label: "Saturation",
		range: o.saturation,
		defaultValue: a.saturation,
		read: (e) => e.saturation,
		track: (e) => A.ui.gradients.saturation(e.hue, { toRgb: f })
	}
];
function Ne() {
	let e = A.develop.useParamScope();
	return e.maskId === null ? /* @__PURE__ */ k.createElement(Pe, null) : /* @__PURE__ */ k.createElement(Fe, { scope: e });
}
function Pe() {
	let { Slider: e } = A.components, { SegmentedControl: t, Section: n, Stack: r, Toggle: i } = A.ui, a = A.stores.useDevelopStore((e) => e.paramBag), o = M()((e) => e.view), s = A.i18n.useT(), c = E(a);
	return /* @__PURE__ */ k.createElement("div", {
		className: B.panel,
		style: { padding: 12 }
	}, /* @__PURE__ */ k.createElement(n, {
		title: s("Surface"),
		titleTip: s(Ee)
	}, /* @__PURE__ */ k.createElement(t, {
		size: "sm",
		value: String(o),
		options: De.map((e) => ({
			...e,
			label: s(e.label),
			title: s(e.title)
		})),
		onChange: (e) => M().getState().setView(Ae(e))
	}), /* @__PURE__ */ k.createElement(r, { gap: 2 }, je.map((t) => /* @__PURE__ */ k.createElement(e, {
		key: t.key,
		label: s(t.label),
		title: s(t.tip),
		value: V(t.read(c), t.range.step),
		min: t.range.min,
		max: t.range.max,
		step: t.range.step,
		defaultValue: t.defaultValue,
		onChange: (e) => R(P, { [t.key]: e }),
		onCommit: () => P.commit(t.label.toLowerCase(), String(V(t.read(c), t.range.step)))
	})), /* @__PURE__ */ k.createElement(i, {
		label: s("Invert"),
		title: s("Darker is nearer: for photos where the subject is darker than what's behind it"),
		checked: c.invert,
		onChange: (e) => {
			R(P, { invert: e }), P.commit("invert");
		}
	}))), /* @__PURE__ */ k.createElement(Ie, {
		target: P,
		p: c,
		scope: null
	}));
}
function Fe({ scope: e }) {
	let { maskId: t } = e;
	A.stores.useDevelopStore((e) => e.params.masks);
	let n = me(e);
	return k.useEffect(() => {
		if (t !== null) return M().getState().editScope(e), () => M().getState().leaveMask(t);
	}, [t]), /* @__PURE__ */ k.createElement("div", { className: B.panel }, /* @__PURE__ */ k.createElement(Ie, {
		target: n,
		p: n.read(),
		scope: e
	}));
}
function Ie({ target: e, p: t, scope: n }) {
	let { Slider: r } = A.components, { Badge: i, Button: a, ColourField: s, List: c, ListRow: l, Section: u, Stack: d } = A.ui, m = M()((e) => (e.scope?.maskId ?? null) === (n?.maskId ?? null)), h = M()((e) => e.selected), g = M()((e) => e.placing) && m, _ = A.i18n.useT(), v = m && h >= 0 && h < t.lights.length ? h : -1, y = () => {
		m || M().getState().editScope(n);
	};
	k.useEffect(() => (M().getState().panelShown(!0), () => M().getState().panelShown(!1)), []);
	let ee = () => {
		let t = M().getState().spawn ?? {
			u: .5,
			v: .5
		}, n = ge(e, t.u, t.v);
		y(), n >= 0 && M().getState().select(n);
	}, b = (t) => {
		if (_e(e, t), !m) return;
		let n = M().getState();
		n.selected === t ? n.select(-1) : n.selected > t && n.select(n.selected - 1);
	}, x = t.lights.length >= 4, S = v >= 0 ? t.lights[v] : null;
	return /* @__PURE__ */ k.createElement(u, {
		title: _("Lights"),
		titleTip: n ? _(ke) : void 0,
		right: /* @__PURE__ */ k.createElement(i, null, `${t.lights.length}/4`)
	}, /* @__PURE__ */ k.createElement(r, {
		label: _("Ambient"),
		value: V(t.ambient, o.ambient.step),
		min: o.ambient.min,
		max: o.ambient.max,
		step: o.ambient.step,
		defaultValue: 100,
		onChange: (t) => R(e, { ambient: t }),
		onCommit: () => e.commit("ambient", String(V(t.ambient, o.ambient.step)))
	}), /* @__PURE__ */ k.createElement(a, {
		size: "sm",
		full: !0,
		disabled: x,
		title: x ? _("Light limit reached ({max})", { max: 4 }) : _("Add a light, then drag it on the photo. Lower Ambient to deepen the shadows the lights bring back."),
		onClick: ee
	}, _("+ Add Light")), t.lights.length > 0 ? /* @__PURE__ */ k.createElement(a, {
		size: "sm",
		full: !0,
		active: g,
		title: _(g ? "Take the lights off the photo (Esc)" : "Show the lights on the photo, to choose and move them"),
		onClick: () => {
			if (g) return M().getState().place(!1);
			y(), M().getState().place(!0);
		}
	}, _(g ? "Done" : "Edit Lights")) : null, t.lights.length > 0 ? /* @__PURE__ */ k.createElement(c, { ariaLabel: _("Lights") }, t.lights.map((e, t) => /* @__PURE__ */ k.createElement(l, {
		key: t,
		label: _("Light {n}", { n: t + 1 }),
		leading: /* @__PURE__ */ k.createElement("span", {
			className: B.swatch,
			style: { background: xe(e) }
		}),
		selected: t === v,
		title: _("Edit this light"),
		onClick: () => {
			y(), M().getState().select(t);
		},
		"data-own-keys": I.join(" "),
		onKeyDown: (e) => {
			I.includes(e.key) && (e.preventDefault(), b(t));
		},
		onRemove: () => b(t),
		removeLabel: _("Delete Light {n}", { n: t + 1 })
	}))) : null, S ? /* @__PURE__ */ k.createElement("div", { className: B.editor }, /* @__PURE__ */ k.createElement(d, { gap: 2 }, Me.map((t) => /* @__PURE__ */ k.createElement(k.Fragment, { key: t.key }, t.key === "hue" ? /* @__PURE__ */ k.createElement(s, {
		label: _("Colour"),
		title: _("The light's colour. The eyedropper takes it from the photo as it is without Relight."),
		hue: Math.round(S.hue),
		saturation: Math.round(S.saturation),
		toRgb: f,
		fromRgb: p,
		pick: Oe,
		onChange: (t) => L(e, v, {
			hue: Math.round(t.hue),
			saturation: Math.round(t.saturation ?? S.saturation)
		}),
		onCommit: () => e.commit("light colour", `Light ${v + 1} colour ${Math.round(S.hue)}° · ${Math.round(S.saturation)}%`)
	}) : null, /* @__PURE__ */ k.createElement(r, {
		label: _(t.label),
		value: V(t.read(S), t.range.step),
		min: t.range.min,
		max: t.range.max,
		step: t.range.step,
		defaultValue: t.defaultValue,
		trackBackground: t.track?.(S),
		onChange: (n) => L(e, v, { [t.key]: n }),
		onCommit: () => e.commit(`light ${t.label.toLowerCase()}`, `Light ${v + 1} ${t.label.toLowerCase()} ${V(t.read(S), t.range.step)}`)
	}))))) : null);
}
function Le() {
	P.write(i), P.commit("reset"), M().getState().select(-1);
}
//#endregion
//#region src/glsl.ts
function Re(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var H = Re;
function ze(e) {
	return e === "linear" ? "vec3 rlInput(vec3 p) { return p; }" : "vec3 rlInput(vec3 p) {\n  vec3 a = abs(p);\n  return sign(p) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));\n}";
}
var U = "precision highp int;", Be = "\nfloat rlLevelRaw(float beta, int k) { return exp2(beta * float(4 - k)); }\nfloat rlSigmaUnits(int k) { return sqrt((exp2(2.0 * float(k) + 2.0) - 1.0) / 3.0); }\nfloat rlLevelWeight(int k) {\n  float beta = (detail - 50.0) / 50.0;\n  float sum = 0.0;\n  for (int j = 0; j < 9; j++) {\n    sum += rlLevelRaw(beta, j);\n  }\n  return rlLevelRaw(beta, k) / sum;\n}\nfloat rlSlopeWeight(int k) { return rlLevelWeight(k) * rlSigmaUnits(k) / exp2(float(k)); }\nfloat rlHeightWeight(int k) {\n  float beta = (detail - 50.0) / 50.0;\n  float sum = 0.0;\n  for (int j = 0; j < 9; j++) {\n    sum += rlLevelRaw(beta, j) * rlSigmaUnits(j);\n  }\n  return rlLevelRaw(beta, k) * rlSigmaUnits(k) / sum;\n}";
function Ve(e) {
	return `${U}
${ze(e)}
float rlB3(int d) { int a = d < 0 ? -d : d; return a == 0 ? ${H(n[2])} : (a == 1 ? ${H(n[1])} : ${H(n[0])}); }
float rlDB3(int d) { int a = d < 0 ? -d : d; float m = a == 0 ? 0.0 : (a == 1 ? ${H(r[3])} : ${H(r[4])}); return d < 0 ? -m : m; }
float rlLogLum(vec3 p) { return log2(max(luma(rlInput(p)), 0.0) + ${H(.00390625)}); }
${Be}
`;
}
var He = `
{
  float longEdge = max(1.0 / uTexel.x, 1.0 / uTexel.y);
  float s = longEdge / ${H(e)} * exp2(float(uPassIndex));
  bool first = uPassIndex == 0;
  float sum = 0.0;
  float sx = 0.0;
  float sy = 0.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec4 p = readPrev4(vUv + vec2(float(i), float(j)) * s * uTexel);
      float t = first ? rlLogLum(p.rgb) : p.r;
      float bi = rlB3(i);
      float bj = rlB3(j);
      sum += bi * bj * t;
      sx += rlDB3(i) * bj * t;
      sy += bi * rlDB3(j) * t;
    }
  }
  vec3 acc = first ? vec3(0.0) : c.gba;
  float sw = rlSlopeWeight(uPassIndex);
  c = vec4(sum, acc + vec3(sw * sx, sw * sy, rlHeightWeight(uPassIndex) * sum));
}
`, Ue = `
vec3 rlNormal(float gx, float gy) {
  float d = (invert > 0.5 ? -1.0 : 1.0) * depth / ${H(25)};
  return normalize(vec3(-d * gx, -d * gy, 1.0));
}`, We = "\nvec3 rlColour(vec4 tone) {\n  float t = tone.y * 0.01;\n  vec3 warmth = vec3(1.0 + 0.3 * t, 1.0, max(1.0 - 0.45 * t, 0.0));\n  vec3 hue = clamp(abs(mod(tone.z / 60.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);\n  vec3 e = mix(vec3(1.0), hue, clamp(tone.w * 0.01, 0.0, 1.0));\n  vec3 k = warmth * mix(e / 12.92, pow((e + 0.055) / 1.055, vec3(2.4)), step(0.04045, e));\n  return k / luma(k);\n}\nfloat rlShade(vec4 place, vec2 xy, vec2 aspect, vec3 n) {\n  float h = place.z * 0.01;\n  float e = 0.01 + h * h;\n  float r = 0.03 * exp2(7.0 * (1.0 - place.w * 0.01));\n  vec3 v = vec3(place.xy * aspect - xy, e);\n  float d2 = dot(v, v);\n  float lambert = max(dot(n, v) * inversesqrt(d2), 0.0);\n  return lambert * (r * r + e * e) / (r * r + d2);\n}\n", Ge = `${U}
${Ue}${We}`, Ke = "\n{\n  vec2 size = 1.0 / uTexel;\n  vec2 aspect = size / max(size.x, size.y);\n  vec3 n = rlNormal(c.g, c.b);\n  vec2 xy = vUv * aspect;\n  vec3 g = vec3(ambient * 0.01);\n  for (int i = 0; i < 4; i++) {\n    if (float(i) < lightCount && lightTone[i].x > 0.0) {\n      g += lightTone[i].x * 0.01 * rlShade(lightPlace[i], xy, aspect, n) * rlColour(lightTone[i]);\n    }\n  }\n  c = vec4(g, 1.0);\n}\n", qe = `${U}
${Ue}
float rlGrey(float h) {
  float g = clamp((h + 8.0) / 9.0, 0.0, 1.0);
  return invert > 0.5 ? 1.0 - g : g;
}
`, Je = "\n{\n  vec3 n = rlNormal(c.g, c.b);\n  vec3 shown = view < 1.5 ? vec3(0.5 + 0.5 * n.x, 0.5 - 0.5 * n.y, 0.5 + 0.5 * n.z) : vec3(rlGrey(c.a));\n  c = vec4(shown, 1.0);\n}\n", Ye = "\nif (on > 0.5) {\n  lin *= lit > 0.5 ? max(stageResult, vec3(0.0)) : vec3(ambient * 0.01);\n}\n", Xe = `${We}
vec3 rlFlat(vec2 uv) {
  vec2 aspect = vec2(uImageAspect, 1.0) / max(uImageAspect, 1.0);
  vec3 g = vec3(ambient * 0.01);
  for (int i = 0; i < 4; i++) {
    if (float(i) < lightCount && lightTone[i].x > 0.0) {
      g += lightTone[i].x * 0.01 * rlShade(lightPlace[i], uv * aspect, aspect, vec3(0.0, 0.0, 1.0)) * rlColour(lightTone[i]);
    }
  }
  return g;
}
vec3 rlOver(vec2 there, vec2 here) { return clamp(rlFlat(there) / max(rlFlat(here), vec3(1e-4)), 0.0, 16.0); }
`, Ze = "\nif (on > 0.5 && slPlaceUv.x > -100.0) {\n  vec3 rlGain = lit > 0.5 ? max(stageResult, vec3(0.0)) : vec3(ambient * 0.01);\n  if (lit > 0.5 && slPlaceUv != srcUv) {\n    vec2 rlEdge = clamp(slPlaceUv, vec2(0.0), vec2(1.0));\n    rlGain *= rlOver(rlEdge + srcUv - slPlaceUv, srcUv) * rlOver(slPlaceUv, rlEdge);\n  }\n  lin *= rlGain;\n}\n", Qe = "\nif (view > 0.5) {\n  c = stageResult;\n}\n", W = (e, t, n, r, i = {}) => ({
	key: e,
	glslType: "float",
	default: t,
	...n ? { range: { ...n } } : {},
	...r ? { label: r } : {},
	...i
}), G = (e, t) => W(e, 0, t, void 0, { computed: !0 }), K = (e) => ({
	key: e,
	glslType: "vec4",
	length: 4,
	default: Array(16).fill(0)
}), $e = {
	min: 0,
	max: 9,
	step: 1
}, q = {
	min: 0,
	max: 1,
	step: 1
}, et = () => W("detail", i.detail, o.detail, "detail"), J = () => W("depth", i.depth, o.depth, "depth"), Y = () => W("invert", 0, q, "invert", { display: { options: ["Off", "On"] } }), X = () => W("ambient", i.ambient, o.ambient, "ambient"), tt = () => G("levels", $e), Z = () => G("shade", q);
function nt(e) {
	return {
		glsl: He,
		helpers: Ve(e),
		channels: 4,
		iterations: {
			key: "levels",
			max: 9
		},
		uniforms: [et(), tt()],
		keep: !0
	};
}
function rt() {
	return [
		G("on", q),
		G("lit", q),
		X(),
		et(),
		J(),
		Y(),
		W("lightCount", 0, {
			min: 0,
			max: 4,
			step: 1
		}),
		K("lightPlace"),
		K("lightTone"),
		tt(),
		Z()
	];
}
function it(e) {
	return {
		id: g,
		name: "Relight",
		phase: "scene-linear",
		priority: 65,
		...e ? {
			glsl: Ze,
			helpers: Xe
		} : { glsl: Ye },
		uniforms: rt(),
		passes: [nt("linear"), {
			glsl: Ke,
			helpers: Ge,
			channels: 4,
			iterations: {
				key: "shade",
				max: 1
			},
			uniforms: [
				J(),
				Y(),
				X(),
				W("lightCount", 0, {
					min: 0,
					max: 4,
					step: 1
				}),
				K("lightPlace"),
				K("lightTone"),
				Z()
			]
		}],
		computeUniforms: ({ paramBag: e }) => ie(e),
		presetScope: "global",
		edgeResult: { as: "factor" },
		dormantWhen: { on: 0 },
		mask: { maskable: !0 }
	};
}
function at() {
	return {
		id: _,
		name: "Relight surface view",
		phase: "output-encode",
		priority: 1e5,
		space: {
			encoding: "perceptual",
			primaries: "rec709"
		},
		glsl: Qe,
		uniforms: [W("view", 0, {
			min: 0,
			max: 2,
			step: 1
		})],
		passes: [nt("perceptual"), {
			glsl: Je,
			helpers: qe,
			channels: 4,
			iterations: {
				key: "shade",
				max: 1
			},
			uniforms: [
				W("view", 0, {
					min: 0,
					max: 2,
					step: 1
				}),
				J(),
				Y(),
				Z()
			]
		}],
		presetScope: "per-image",
		dormantWhen: { view: 0 }
	};
}
function ot(e) {
	return [it(e), at()];
}
//#endregion
//#region src/view.ts
function st() {
	let e = "null", t = () => {
		let t = de(M().getState().view, E(A.stores.useDevelopStore.getState().paramBag)), n = JSON.stringify(t);
		n !== e && (e = n, A.develop.setViewValues(t));
	}, n = M().subscribe(t), r = A.stores.useDevelopStore.subscribe((e, n) => {
		e.paramBag !== n.paramBag && t();
	});
	return t(), () => {
		n(), r(), e !== "null" && A.develop.setViewValues(null), e = "null";
	};
}
//#endregion
//#region src/index.tsx
var Q = null, $ = [], ct = (e) => "registerLibraryGrouping" in e;
function lt(e) {
	fe(e), pe(), Q = e;
	for (let t of ot(ct(e))) e.registerProcessingStage(t);
	e.registerStylesheet({
		id: be,
		css: Se(e.ui.tokens)
	}), e.registerPanel({
		id: v,
		title: "Relight",
		component: Ne,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Le,
		mask: {
			component: Ne,
			owns: ae()
		}
	}), e.registerSlot({
		id: y,
		slot: "develop-canvas-overlay",
		component: we
	}), $ = [e.stores.useDevelopStore.subscribe((e, t) => {
		if (e.paramBag === t.paramBag) return;
		let n = ce(e.paramBag);
		n && e.setDynParams(n);
	}), st()];
}
function ut() {
	let e = Q;
	if (e) {
		Q = null;
		try {
			for (let e of $) e();
			$ = [];
			for (let t of [g, _]) e.unregisterProcessingStage(t);
		} catch (e) {
			console.warn("[relight] deactivate failed:", e);
		}
	}
}
//#endregion
export { h as EXT_ID, v as PANEL_ID, lt as activate, ut as deactivate };

//# sourceMappingURL=index.js.map