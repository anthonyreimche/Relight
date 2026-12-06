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
var h = "relight", g = `${h}.light`, _ = `${h}.view`, v = `${h}.panel`, ee = `${h}.overlay`, y = [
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
function ie() {
	return [...y, ...b].map(x);
}
var ae = [
	"on",
	"lit",
	"levels",
	"shade"
], oe = [
	"ambient",
	"detail",
	"depth",
	"invert",
	"lightCount",
	"lightPlace",
	"lightTone"
];
function se(e) {
	if (!oe.some((t) => x(t) in e)) return null;
	let t = D(E(e));
	if (!ae.some((n) => {
		let r = e[x(n)];
		return (C(r) ? r : 0) !== t[x(n)];
	})) return null;
	let n = {};
	for (let e of ae) n[x(e)] = t[x(e)];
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
var ce = [
	"depth",
	"detail",
	"invert"
];
function le(e, t) {
	let n = E(t), r = D(n), i = !1, a = e.map((e) => {
		let t = e.bag;
		return !t || !oe.some((e) => x(e) in t) || ce.every((e) => t[x(e)] === r[x(e)]) ? e : (i = !0, {
			...e,
			bag: {
				...t,
				...D(O(E(t), n))
			}
		});
	});
	return i ? a : null;
}
function ue(e, t) {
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
function de(e) {
	A = e, k = e.react;
}
//#endregion
//#region src/store.ts
var j = null;
function fe() {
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
		let i = le(t.params.masks, r);
		i && t.setParam("masks", i);
	},
	commit: (e) => void A.stores.useDevelopStore.getState().commitEdit(`Relight ${e}`)
};
function F(e) {
	return {
		read: () => O(E(e.getParams()), N()),
		write: (t) => e.setParams(D(O(t, N()))),
		commit: (t) => e.commit(`Relight ${t}`)
	};
}
function pe() {
	let e = M().getState().scope;
	return e ? F(e) : P;
}
var I = (e) => Math.min(Math.max(e, t.min), t.max);
function me(e, t, n) {
	let r = e.read();
	return r.lights.length >= 4 ? -1 : (e.write({
		...r,
		lights: [...r.lights, {
			u: I(t),
			v: I(n),
			...a
		}]
	}), e.commit("add light"), r.lights.length);
}
var L = ["Delete", "Backspace"];
function R(e, t) {
	let n = e.read();
	t < 0 || t >= n.lights.length || (e.write({
		...n,
		lights: n.lights.filter((e, n) => n !== t)
	}), e.commit("remove light"));
}
function z(e, t, n) {
	let r = e.read(), i = r.lights[t];
	if (!i) return;
	let a = {
		...i,
		...n
	};
	a.u = I(a.u), a.v = I(a.v), e.write({
		...r,
		lights: r.lights.map((e, n) => n === t ? a : e)
	});
}
function B(e, t) {
	e.write({
		...e.read(),
		...t
	});
}
//#endregion
//#region src/mapping.ts
function he(e) {
	let { rect: t, toScreen: n, toImage: r, radiusToScreen: i, imageAspect: a } = e;
	return !t || !n || !r || !i ? null : {
		rect: t,
		toScreen: n,
		toImage: r,
		radiusToScreen: i,
		imageAspect: a
	};
}
function ge(e, t) {
	return e * Math.max(t, 1);
}
//#endregion
//#region src/styles.ts
var V = "safelight-relight", _e = "relight.styles", H = {
	panel: `${V}-panel`,
	swatch: `${V}-swatch`,
	editor: `${V}-editor`
};
function ve({ hue: e, saturation: t }) {
	let [n, r, i] = f(e, t).map((e) => Math.round(255 * e));
	return `rgb(${n}, ${r}, ${i})`;
}
function ye(e) {
	return `
:where(.${H.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${H.swatch}) { height: 0.625rem; width: 0.625rem; flex-shrink: 0; border-radius: 9999px; border: 1px solid ${e.borderSubtle}; }
:where(.${H.editor}) { border-top: 1px solid ${e.borderSubtle}; padding-top: 0.5rem; }
`;
}
//#endregion
//#region src/Overlay.tsx
var be = {
	overlay: Se,
	zoomable: !0,
	onEscape: () => M().getState().place(!1)
};
function xe() {
	let e = A.develop.useDevelopOverlay(), t = he(e), n = M()((e) => e.placing && e.panels > 0), r = M()((e) => e.scope !== null), i = A.develop.usePickDragHeld(), a = n && r && !i, o = A.develop.useCanvasToolHeld(), s = k.useRef(!1);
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
		if (a) return A.develop.setCanvasTool(be), () => A.develop.setCanvasTool(null);
	}, [a]), k.useEffect(() => {
		a ? o ? s.current = !0 : s.current && (s.current = !1, M().getState().place(!1)) : s.current = !1;
	}, [a, o]), a ? null : /* @__PURE__ */ k.createElement(Se, null);
}
function Se() {
	let e = he(A.develop.useDevelopOverlay());
	A.stores.useDevelopStore((e) => e.paramBag), A.stores.useDevelopStore((e) => e.params.masks), M()((e) => e.scope);
	let t = A.stores.useDevelopStore((e) => e.photoId), n = M()((e) => e.placing && e.panels > 0), r = M()((e) => e.selected), i = k.useRef(null), a = k.useRef(null);
	k.useEffect(() => {
		a.current = null;
	}, [t]);
	let o = pe(), s = o.read().lights;
	if (!e || !n || !t || s.length === 0) return null;
	let c = e, l = (e) => i.current ? A.develop.framePoint(i.current, e.clientX, e.clientY) : null, d = (e) => (t) => {
		if (t.button !== 0) return;
		let n = l(t);
		if (!n) return;
		t.preventDefault(), t.stopPropagation(), t.currentTarget.setPointerCapture(t.pointerId), t.currentTarget.focus(), M().getState().select(e);
		let r = c.toScreen(s[e].u, s[e].v);
		a.current = {
			index: e,
			pointerId: t.pointerId,
			grab: {
				x: n.x - r.x,
				y: n.y - r.y
			},
			moved: !1
		};
	}, f = (e) => {
		let t = a.current;
		if (!t || t.pointerId !== e.pointerId) return;
		let n = l(e);
		if (!n) return;
		let r = c.toImage(n.x - t.grab.x, n.y - t.grab.y);
		t.moved = !0, z(o, t.index, {
			u: r.x,
			v: r.y
		});
	}, p = (e) => {
		let t = a.current;
		t && t.pointerId === e.pointerId && (a.current = null, e.currentTarget.hasPointerCapture(e.pointerId) && e.currentTarget.releasePointerCapture(e.pointerId), t.moved && o.commit("move light"));
	}, m = (e) => (t) => {
		L.includes(t.key) && (t.preventDefault(), t.stopPropagation(), R(o, e), M().getState().select(-1));
	}, h = r >= 0 && r < s.length ? s[r] : null, { HandleDot: g, HandleRing: _ } = A.develop;
	return /* @__PURE__ */ k.createElement("div", {
		ref: i,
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
	}, h ? /* @__PURE__ */ k.createElement(_, {
		"data-relight-ring": "",
		at: c.toScreen(h.u, h.v),
		radius: c.radiusToScreen(ge(u(h.falloff), c.imageAspect)),
		dashed: !0
	}) : null, s.map((e, t) => {
		let n = /* @__PURE__ */ k.createElement(g, {
			key: t,
			"data-relight-light": t,
			"data-own-keys": L.join(" "),
			at: c.toScreen(e.u, e.v),
			swatch: ve(e),
			selected: t === r,
			label: `Light ${t + 1}`,
			title: `Light ${t + 1}: drag to move, Delete to remove`,
			onPointerDown: d(t),
			onPointerMove: f,
			onPointerUp: p,
			onPointerCancel: p,
			onKeyDown: m(t)
		});
		return e.intensity > 0 ? n : /* @__PURE__ */ k.createElement("g", {
			key: t,
			"data-relight-dim": "",
			opacity: .5
		}, n);
	})));
}
//#endregion
//#region src/Panel.tsx
var Ce = "The shape Relight reads from the photo: brighter parts stand nearer. Lights fall across this shape, so they model the subject instead of laying a flat glow on it.", we = [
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
], Te = { paramBag: { [x("on")]: 0 } }, Ee = "Lit on the photo's surface: Depth, Detail and Invert are set in the Relight panel.", De = (e) => e === "1" ? 1 : e === "2" ? 2 : 0, U = (e, t) => Math.round(e / t) * t, Oe = [{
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
}], ke = [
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
function Ae() {
	let e = A.develop.useParamScope();
	return e.maskId === null ? /* @__PURE__ */ k.createElement(je, null) : /* @__PURE__ */ k.createElement(Me, { scope: e });
}
function je() {
	let { Slider: e } = A.components, { SegmentedControl: t, Section: n, Stack: r, Toggle: i } = A.ui, a = A.stores.useDevelopStore((e) => e.paramBag), o = M()((e) => e.view), s = E(a);
	return /* @__PURE__ */ k.createElement("div", {
		className: H.panel,
		style: { padding: 12 }
	}, /* @__PURE__ */ k.createElement(n, {
		title: "Surface",
		titleTip: Ce
	}, /* @__PURE__ */ k.createElement(t, {
		size: "sm",
		value: String(o),
		options: we,
		onChange: (e) => M().getState().setView(De(e))
	}), /* @__PURE__ */ k.createElement(r, { gap: 2 }, Oe.map((t) => /* @__PURE__ */ k.createElement(e, {
		key: t.key,
		label: t.label,
		title: t.tip,
		value: U(t.read(s), t.range.step),
		min: t.range.min,
		max: t.range.max,
		step: t.range.step,
		defaultValue: t.defaultValue,
		onChange: (e) => B(P, { [t.key]: e }),
		onCommit: () => P.commit(t.label.toLowerCase())
	})), /* @__PURE__ */ k.createElement(i, {
		label: "Invert",
		title: "Darker is nearer: for photos where the subject is darker than what's behind it",
		checked: s.invert,
		onChange: (e) => {
			B(P, { invert: e }), P.commit("invert");
		}
	}))), /* @__PURE__ */ k.createElement(Ne, {
		target: P,
		p: s,
		scope: null
	}));
}
function Me({ scope: e }) {
	let { maskId: t } = e;
	A.stores.useDevelopStore((e) => e.params.masks);
	let n = F(e);
	return k.useEffect(() => {
		if (t !== null) return M().getState().editScope(e), () => M().getState().leaveMask(t);
	}, [t]), /* @__PURE__ */ k.createElement("div", { className: H.panel }, /* @__PURE__ */ k.createElement(Ne, {
		target: n,
		p: n.read(),
		scope: e
	}));
}
function Ne({ target: e, p: t, scope: n }) {
	let { Slider: r } = A.components, { Badge: i, Button: a, ColourField: s, List: c, ListRow: l, Section: u, Stack: d } = A.ui, m = M()((e) => (e.scope?.maskId ?? null) === (n?.maskId ?? null)), h = M()((e) => e.selected), g = M()((e) => e.placing) && m, _ = m && h >= 0 && h < t.lights.length ? h : -1, v = () => {
		m || M().getState().editScope(n);
	};
	k.useEffect(() => (M().getState().panelShown(!0), () => M().getState().panelShown(!1)), []);
	let ee = () => {
		let t = M().getState().spawn ?? {
			u: .5,
			v: .5
		}, n = me(e, t.u, t.v);
		v(), n >= 0 && M().getState().select(n);
	}, y = (t) => {
		if (R(e, t), !m) return;
		let n = M().getState();
		n.selected === t ? n.select(-1) : n.selected > t && n.select(n.selected - 1);
	}, b = t.lights.length >= 4, x = _ >= 0 ? t.lights[_] : null;
	return /* @__PURE__ */ k.createElement(u, {
		title: "Lights",
		titleTip: n ? Ee : void 0,
		right: /* @__PURE__ */ k.createElement(i, null, `${t.lights.length}/4`)
	}, /* @__PURE__ */ k.createElement(r, {
		label: "Ambient",
		value: U(t.ambient, o.ambient.step),
		min: o.ambient.min,
		max: o.ambient.max,
		step: o.ambient.step,
		defaultValue: 100,
		onChange: (t) => B(e, { ambient: t }),
		onCommit: () => e.commit("ambient")
	}), /* @__PURE__ */ k.createElement(a, {
		size: "sm",
		full: !0,
		disabled: b,
		title: b ? "Light limit reached (4)" : "Add a light, then drag it on the photo. Lower Ambient to deepen the shadows the lights bring back.",
		onClick: ee
	}, "+ Add Light"), t.lights.length > 0 ? /* @__PURE__ */ k.createElement(a, {
		size: "sm",
		full: !0,
		active: g,
		title: g ? "Take the lights off the photo (Esc)" : "Show the lights on the photo, to choose and move them",
		onClick: () => {
			if (g) return M().getState().place(!1);
			v(), M().getState().place(!0);
		}
	}, g ? "Done" : "Edit Lights") : null, t.lights.length > 0 ? /* @__PURE__ */ k.createElement(c, { ariaLabel: "Lights" }, t.lights.map((e, t) => /* @__PURE__ */ k.createElement(l, {
		key: t,
		label: `Light ${t + 1}`,
		leading: /* @__PURE__ */ k.createElement("span", {
			className: H.swatch,
			style: { background: ve(e) }
		}),
		selected: t === _,
		title: "Edit this light",
		onClick: () => {
			v(), M().getState().select(t);
		},
		"data-own-keys": L.join(" "),
		onKeyDown: (e) => {
			L.includes(e.key) && (e.preventDefault(), y(t));
		},
		onRemove: () => y(t),
		removeLabel: `Delete Light ${t + 1}`
	}))) : null, x ? /* @__PURE__ */ k.createElement("div", { className: H.editor }, /* @__PURE__ */ k.createElement(d, { gap: 2 }, ke.map((t) => /* @__PURE__ */ k.createElement(k.Fragment, { key: t.key }, t.key === "hue" ? /* @__PURE__ */ k.createElement(s, {
		label: "Colour",
		title: "The light's colour. The eyedropper takes it from the photo as it is without Relight.",
		hue: Math.round(x.hue),
		saturation: Math.round(x.saturation),
		toRgb: f,
		fromRgb: p,
		pick: Te,
		onChange: (t) => z(e, _, {
			hue: Math.round(t.hue),
			saturation: Math.round(t.saturation ?? x.saturation)
		}),
		onCommit: () => e.commit("light colour")
	}) : null, /* @__PURE__ */ k.createElement(r, {
		label: t.label,
		value: U(t.read(x), t.range.step),
		min: t.range.min,
		max: t.range.max,
		step: t.range.step,
		defaultValue: t.defaultValue,
		trackBackground: t.track?.(x),
		onChange: (n) => z(e, _, { [t.key]: n }),
		onCommit: () => e.commit(`light ${t.label.toLowerCase()}`)
	}))))) : null);
}
function Pe() {
	P.write(i), P.commit("reset"), M().getState().select(-1);
}
//#endregion
//#region src/glsl.ts
function Fe(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var W = Fe;
function Ie(e) {
	return e === "linear" ? "vec3 rlInput(vec3 p) { return p; }" : "vec3 rlInput(vec3 p) {\n  vec3 a = abs(p);\n  return sign(p) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));\n}";
}
var G = "precision highp int;", Le = "\nfloat rlLevelRaw(float beta, int k) { return exp2(beta * float(4 - k)); }\nfloat rlSigmaUnits(int k) { return sqrt((exp2(2.0 * float(k) + 2.0) - 1.0) / 3.0); }\nfloat rlLevelWeight(int k) {\n  float beta = (detail - 50.0) / 50.0;\n  float sum = 0.0;\n  for (int j = 0; j < 9; j++) {\n    sum += rlLevelRaw(beta, j);\n  }\n  return rlLevelRaw(beta, k) / sum;\n}\nfloat rlSlopeWeight(int k) { return rlLevelWeight(k) * rlSigmaUnits(k) / exp2(float(k)); }\nfloat rlHeightWeight(int k) {\n  float beta = (detail - 50.0) / 50.0;\n  float sum = 0.0;\n  for (int j = 0; j < 9; j++) {\n    sum += rlLevelRaw(beta, j) * rlSigmaUnits(j);\n  }\n  return rlLevelRaw(beta, k) * rlSigmaUnits(k) / sum;\n}";
function Re(e) {
	return `${G}
${Ie(e)}
float rlB3(int d) { int a = d < 0 ? -d : d; return a == 0 ? ${W(n[2])} : (a == 1 ? ${W(n[1])} : ${W(n[0])}); }
float rlDB3(int d) { int a = d < 0 ? -d : d; float m = a == 0 ? 0.0 : (a == 1 ? ${W(r[3])} : ${W(r[4])}); return d < 0 ? -m : m; }
float rlLogLum(vec3 p) { return log2(max(luma(rlInput(p)), 0.0) + ${W(.00390625)}); }
${Le}
`;
}
var ze = `
{
  float longEdge = max(1.0 / uTexel.x, 1.0 / uTexel.y);
  float s = longEdge / ${W(e)} * exp2(float(uPassIndex));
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
`, Be = `
vec3 rlNormal(float gx, float gy) {
  float d = (invert > 0.5 ? -1.0 : 1.0) * depth / ${W(25)};
  return normalize(vec3(-d * gx, -d * gy, 1.0));
}`, Ve = `${G}
${Be}
vec3 rlColour(vec4 tone) {
  float t = tone.y * 0.01;
  vec3 warmth = vec3(1.0 + 0.3 * t, 1.0, max(1.0 - 0.45 * t, 0.0));
  vec3 hue = clamp(abs(mod(tone.z / 60.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  vec3 e = mix(vec3(1.0), hue, clamp(tone.w * 0.01, 0.0, 1.0));
  vec3 k = warmth * mix(e / 12.92, pow((e + 0.055) / 1.055, vec3(2.4)), step(0.04045, e));
  return k / luma(k);
}
float rlShade(vec4 place, vec2 xy, vec2 aspect, vec3 n) {
  float h = place.z * 0.01;
  float e = 0.01 + h * h;
  float r = 0.03 * exp2(7.0 * (1.0 - place.w * 0.01));
  vec3 v = vec3(place.xy * aspect - xy, e);
  float d2 = dot(v, v);
  float lambert = max(dot(n, v) * inversesqrt(d2), 0.0);
  return lambert * (r * r + e * e) / (r * r + d2);
}
`, He = "\n{\n  vec2 size = 1.0 / uTexel;\n  vec2 aspect = size / max(size.x, size.y);\n  vec3 n = rlNormal(c.g, c.b);\n  vec2 xy = vUv * aspect;\n  vec3 g = vec3(ambient * 0.01);\n  for (int i = 0; i < 4; i++) {\n    if (float(i) < lightCount && lightTone[i].x > 0.0) {\n      g += lightTone[i].x * 0.01 * rlShade(lightPlace[i], xy, aspect, n) * rlColour(lightTone[i]);\n    }\n  }\n  c = vec4(g, 1.0);\n}\n", Ue = `${G}
${Be}
float rlGrey(float h) {
  float g = clamp((h + 8.0) / 9.0, 0.0, 1.0);
  return invert > 0.5 ? 1.0 - g : g;
}
`, We = "\n{\n  vec3 n = rlNormal(c.g, c.b);\n  vec3 shown = view < 1.5 ? vec3(0.5 + 0.5 * n.x, 0.5 - 0.5 * n.y, 0.5 + 0.5 * n.z) : vec3(rlGrey(c.a));\n  c = vec4(shown, 1.0);\n}\n", Ge = "\nif (on > 0.5) {\n  lin *= lit > 0.5 ? max(stageResult, vec3(0.0)) : vec3(ambient * 0.01);\n}\n", Ke = "\nif (view > 0.5) {\n  c = stageResult;\n}\n", K = (e, t, n, r) => ({
	key: e,
	glslType: "float",
	default: t,
	...n ? { range: { ...n } } : {},
	...r ? { label: r } : {}
}), q = (e) => ({
	key: e,
	glslType: "vec4",
	length: 4,
	default: Array(16).fill(0)
}), qe = {
	min: 0,
	max: 9,
	step: 1
}, J = {
	min: 0,
	max: 1,
	step: 1
}, Je = () => K("detail", i.detail, o.detail, "detail"), Y = () => K("depth", i.depth, o.depth, "depth"), X = () => K("invert", 0, J, "invert"), Ye = () => K("ambient", i.ambient, o.ambient, "ambient"), Xe = () => K("levels", 0, qe), Z = () => K("shade", 0, J);
function Ze(e) {
	return {
		glsl: ze,
		helpers: Re(e),
		channels: 4,
		iterations: {
			key: "levels",
			max: 9
		},
		uniforms: [Je(), Xe()],
		keep: !0
	};
}
function Qe() {
	return [
		K("on", 0, J),
		K("lit", 0, J),
		Ye(),
		Je(),
		Y(),
		X(),
		K("lightCount", 0, {
			min: 0,
			max: 4,
			step: 1
		}),
		q("lightPlace"),
		q("lightTone"),
		Xe(),
		Z()
	];
}
function $e() {
	return {
		id: g,
		name: "Relight",
		phase: "scene-linear",
		priority: 65,
		glsl: Ge,
		uniforms: Qe(),
		passes: [Ze("linear"), {
			glsl: He,
			helpers: Ve,
			channels: 4,
			iterations: {
				key: "shade",
				max: 1
			},
			uniforms: [
				Y(),
				X(),
				Ye(),
				K("lightCount", 0, {
					min: 0,
					max: 4,
					step: 1
				}),
				q("lightPlace"),
				q("lightTone"),
				Z()
			]
		}],
		presetScope: "global",
		dormantWhen: { on: 0 },
		mask: { maskable: !0 }
	};
}
function et() {
	return {
		id: _,
		name: "Relight surface view",
		phase: "output-encode",
		priority: 1e5,
		space: {
			encoding: "perceptual",
			primaries: "rec709"
		},
		glsl: Ke,
		uniforms: [K("view", 0, {
			min: 0,
			max: 2,
			step: 1
		})],
		passes: [Ze("perceptual"), {
			glsl: We,
			helpers: Ue,
			channels: 4,
			iterations: {
				key: "shade",
				max: 1
			},
			uniforms: [
				K("view", 0, {
					min: 0,
					max: 2,
					step: 1
				}),
				Y(),
				X(),
				Z()
			]
		}],
		presetScope: "per-image",
		dormantWhen: { view: 0 }
	};
}
function tt() {
	return [$e(), et()];
}
//#endregion
//#region src/view.ts
function nt() {
	let e = "null", t = () => {
		let t = ue(M().getState().view, E(A.stores.useDevelopStore.getState().paramBag)), n = JSON.stringify(t);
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
var Q = null, $ = [];
function rt(e) {
	de(e), fe(), Q = e;
	for (let t of tt()) e.registerProcessingStage(t);
	e.registerStylesheet({
		id: _e,
		css: ye(e.ui.tokens)
	}), e.registerPanel({
		id: v,
		title: "Relight",
		component: Ae,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Pe,
		mask: {
			component: Ae,
			owns: ie()
		}
	}), e.registerSlot({
		id: ee,
		slot: "develop-canvas-overlay",
		component: xe
	}), $ = [e.stores.useDevelopStore.subscribe((e, t) => {
		if (e.paramBag === t.paramBag) return;
		let n = se(e.paramBag);
		n && e.setDynParams(n);
	}), nt()];
}
function it() {
	let e = Q;
	if (e) {
		Q = null;
		try {
			for (let e of $) e();
			$ = [];
			for (let t of tt()) e.unregisterProcessingStage(t.id);
		} catch (e) {
			console.warn("[relight] deactivate failed:", e);
		}
	}
}
//#endregion
export { h as EXT_ID, v as PANEL_ID, rt as activate, it as deactivate };

//# sourceMappingURL=index.js.map