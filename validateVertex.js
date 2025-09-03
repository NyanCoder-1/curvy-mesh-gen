'use strict';

const VertexValidator = (function () {
	function isFiniteArrayOfLen(x, len) {
		return Array.isArray(x) && x.length === len && x.every(function (v) {
			return typeof v === "number" && Number.isFinite(v);
		});
	}

	function normalizePos(raw) {
		if (isFiniteArrayOfLen(raw, 2)) return [raw[0], raw[1], 0];
		if (isFiniteArrayOfLen(raw, 3)) return raw;
		throw new Error("pos must be a 2-number or 3-number array " + JSON.stringify(raw))
	}

	function mapUvShortcut(u) {
		if (u === 0) return [0, 0];
		if (u === 1) return [0.5, 0];
		if (u === 2) return [1, 1];
		throw new Error("uv number must be 0, 1 or 2; got " + String(u));
	}

	function normalizeUv(raw) {
		if (typeof raw === "number") return mapUvShortcut(raw);
		if (isFiniteArrayOfLen(raw, 2)) return [raw[0], raw[1]];
		throw new Error("uv must be a 2-number array or 0|1|2; got " + JSON.stringify(raw));
	}

	function cloneVec(arr, len) {
		let out = new Array(len);
		for (let i = 0; i < len; i++) out[i] = arr[i];
		return out;
	}

	function validateVertex(v) {
		if (typeof v !== "object" || v === null) throw new Error("vertex must be an object");

		if (!isFiniteArrayOfLen(v.pos, 3)) throw new Error("pos must be [number,number,number]");
		if (v.type !== true && v.type !== false) throw new Error("type must be boolean true or false");
		if (!isFiniteArrayOfLen(v.color1, 4)) throw new Error("color1 must be [number,number,number,number]");

		if (v.type === false) {
			if (v.uv === undefined) throw new Error("uv required when type === true");
			if (v.color2 === undefined) throw new Error("color2 required when type === true");
			const uv = normalizeUv(v.uv);
			if (!isFiniteArrayOfLen(v.color2, 4)) throw new Error("color2 must be [number,number,number,number]");
			return {
				pos: cloneVec(v.pos, 3),
				uv: uv,
				type: 0,
				color1: cloneVec(v.color1, 4),
				color2: cloneVec(v.color2, 4)
			};
		} else {
			const uv2 = (v.uv === undefined) ? [0, 0] : normalizeUv(v.uv);
			const color2 = (v.color2 === undefined) ? [0, 0, 0, 0] : v.color2;
			if (!isFiniteArrayOfLen(color2, 4)) throw new Error("color2 must be [number,number,number,number]");
			return {
				pos: cloneVec(v.pos, 3),
				uv: uv2,
				type: 1,
				color1: cloneVec(v.color1, 4),
				color2: cloneVec(color2, 4)
			};
		}
	}

	function normalizeBatch(arr) {
		if (!Array.isArray(arr)) throw new Error("expected array");
		let out = new Array(arr.length);
		for (let i = 0; i < arr.length; i++) {
			try {
				out[i] = validateVertex(arr[i]);
			} catch (e) {
				// Attach index info and rethrow. Preserve original message.
				const msg = (e && e.message) ? e.message : String(e);
				throw new Error("index " + i + ": " + msg);
			}
		}
		return out;
	}

	return {
		validateVertex: validateVertex,
		normalizeBatch: normalizeBatch
	};
})();

// Example usage:
// let v = VertexValidator.validateVertex({pos:[0,0,0], type:false, color1:[1,1,1,1]});
// let batch = VertexValidator.normalizeBatch([ ... ]);
