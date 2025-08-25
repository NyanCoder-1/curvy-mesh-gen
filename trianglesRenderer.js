'use strict';

class TrianglesRenderer {
	#canvas = null;
	#resizeObserver = null;
	#gl = null;
	#program = null;
	#uniformLocationMatModel = null;
	#uniformLocationMatViewProjection = null;
	#vao = null;
	#indexCount = 0;
	#width = 1280;
	#height = 720;
	static #attribPos = 0;
	static #attribColor = 1;
	static #attribUv = 2;
	static #attribColor2 = 3;

	constructor(canvas, vs, fs) {
		this.#canvas = canvas;
		this.#gl = canvas.getContext('webgl2', {premultipliedAlpha: false});
		if (this.#gl === null) {
			throw "No WebGL context";
		}

		this.#resizeObserver = new ResizeObserver(() => {this.#onResize(); this.render();});
		this.#resizeObserver.observe(canvas);
		this.#onResize();

		this.#program = this.constructor.#createProgram(this.#gl, vs, fs);
		this.#uniformLocationMatModel = this.#gl.getUniformLocation(this.#program, "matModel");
		this.#uniformLocationMatViewProjection = this.#gl.getUniformLocation(this.#program, "matViewProjection");

		this.#vao = this.constructor.#genBuffers(this.#gl);

		this.render();
	}

	render() {
		this.#gl.clearColor(0.0, 0.0, 0.0, 0.0);
		this.#gl.clear(this.#gl.COLOR_BUFFER_BIT);

		this.#gl.useProgram(this.#program);
		const matIdentity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
		this.#gl.uniformMatrix4fv(this.#uniformLocationMatModel, this.#gl.FALSE, matIdentity);
		const w = this.#width > this.#height ? this.#width / this.#height : 1;
		const h = this.#width > this.#height ? 1 : this.#height / this.#width;
		const matView = new Float32Array([1/w,0,0,0,0,-1/h,0,0,0,0,1,0,0,0,0,1]);
		this.#gl.uniformMatrix4fv(this.#uniformLocationMatViewProjection, this.#gl.TRUE, matView);
		this.#gl.bindVertexArray(this.#vao);
		this.#gl.drawElements(this.#gl.TRIANGLES, this.#indexCount, this.#gl.UNSIGNED_SHORT, 0);

		this.#gl.bindVertexArray(null);
	}

	setTriangles(vertices, indices) {
		const [valid, reason] = this.constructor.#validateInput(vertices, indices);
		if (valid) {
			this.#gl.bindVertexArray(this.#vao);
			let verts = [];
			for (const vertex of vertices) {
				const toAdd = [vertex.pos[0], vertex.pos[1], vertex.pos[2], vertex.type ? 0 : vertex.uv[0], vertex.type ? 0 : vertex.uv[1], vertex.type, vertex.color1[0], vertex.color1[1], vertex.color1[2], vertex.color1[3], vertex.type ? 0 : vertex.color2[0], vertex.type ? 0 : vertex.color2[1], vertex.type ? 0 : vertex.color2[2], vertex.type ? 0 : vertex.color2[3]];
				Array.prototype.push.call(verts, ...toAdd);
			}
			this.#gl.bufferData(this.#gl.ARRAY_BUFFER, new Float32Array(verts), this.#gl.STATIC_DRAW);
			this.#gl.bufferData(this.#gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), this.#gl.STATIC_DRAW);
			this.#indexCount = indices.length;
		}
		else {
			console.warning(`TrianglesRenderer: ${reason}`);
		}
		this.render();
	}

	static #genBuffers(gl) {
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		const vbo = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
		const ibo = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

		const byte = 1;
		const f32 = 4 * byte;
		// { inPos: (3 * f32), inUv: (3 * f32), inColor: (4 * f32), inColor2: (4 * f32) }
		gl.enableVertexAttribArray(this.#attribPos);
		gl.vertexAttribPointer(this.#attribPos, 3, gl.FLOAT, gl.FALSE, (3 + 3 + 4 + 4) * f32, f32 * 0);
		gl.enableVertexAttribArray(this.#attribUv);
		gl.vertexAttribPointer(this.#attribUv, 3, gl.FLOAT, gl.FALSE, (3 + 3 + 4 + 4) * f32, f32 * 3);
		gl.enableVertexAttribArray(this.#attribColor);
		gl.vertexAttribPointer(this.#attribColor, 4, gl.FLOAT, gl.FALSE, (3 + 3 + 4 + 4) * f32, f32 *6);
		gl.enableVertexAttribArray(this.#attribColor2);
		gl.vertexAttribPointer(this.#attribColor2, 4, gl.FLOAT, gl.FALSE, (3 + 3 + 4 + 4) * f32, f32 * 10);

		gl.bindVertexArray(null);
		return vao;
	}
	static #createProgram(gl, vs, fs) {
		const vertexShader = gl.createShader(gl.VERTEX_SHADER);
		gl.shaderSource(vertexShader, vs);
		gl.compileShader(vertexShader);
		const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
		gl.shaderSource(fragmentShader, fs);
		gl.compileShader(fragmentShader);
		const program = gl.createProgram();
		gl.attachShader(program, vertexShader);
		gl.attachShader(program, fragmentShader);

		gl.bindAttribLocation(program, this.#attribPos, "inPos");
		gl.bindAttribLocation(program, this.#attribColor, "inColor");
		gl.bindAttribLocation(program, this.#attribUv, "inUv");
		gl.bindAttribLocation(program, this.#attribColor2, "inColor2");

		gl.linkProgram(program);
		gl.detachShader(program, vertexShader);
		gl.detachShader(program, fragmentShader);
		gl.deleteShader(vertexShader);
		gl.deleteShader(fragmentShader);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			const linkErrLog = gl.getProgramInfoLog(program);
			console.error(`Shader program did not link successfully. Error log: ${linkErrLog}`);
			return null;
		}
		return program;
	}
	#onResize() {
		const dpr = window.devicePixelRatio || 1;
		this.#width = this.#canvas.clientWidth;
		this.#height = this.#canvas.clientHeight;

		this.#canvas.width = this.#width * dpr;
		this.#canvas.height = this.#height * dpr;
		this.#gl.viewport(0, 0, this.#canvas.width, this.#canvas.height);
	}
	static #validateInput(verticesCount, indices) {
		for (const i of indices) {
			if (i > 0xFFFF)
				return [false, `Index "${i}" exceeds the maximum value that can be stored in a UInt16`];
			if (i > verticesCount)
				return [false, `Index "${i}" exceeds the total number of vertices`];
			if (i < 0)
				return [false, "Negative index values are not permitted"];
			if (Number.isNaN(i))
				return [false, `Index "${i}" cannot be parsed as a valid number`];
		}
		return [true, "Good"];
	}
}

//function setTrianglesRenderer(canvas, vs, fs) {
//	const gl = canvas.getContext('webgl2', {premultipliedAlpha: false});
//	if (gl == null) {
//		console.error("No WegGL context");
//		return;
//	}
//
//	const program = (function createProgram(gl, vs, fs) {
//		const vertexShader = gl.createShader(gl.VERTEX_SHADER);
//		gl.shaderSource(vertexShader, vs);
//		gl.compileShader(vertexShader);
//		const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
//		gl.shaderSource(fragmentShader, fs);
//		gl.compileShader(fragmentShader);
//		const program = gl.createProgram();
//		gl.attachShader(program, vertexShader);
//		gl.attachShader(program, fragmentShader);
//		gl.linkProgram(program);
//		gl.detachShader(program, vertexShader);
//		gl.detachShader(program, fragmentShader);
//		gl.deleteShader(vertexShader);
//		gl.deleteShader(fragmentShader);
//		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
//			const linkErrLog = gl.getProgramInfoLog(program);
//			console.error(`Shader program did not link successfully. Error log: ${linkErrLog}`);
//			return null;
//		}
//		return program;
//	})(gl, vs, fs);
//	function cleanup() {
//		gl.useProgram(null);
//		// if (buffer) {
//		// 	gl.deleteBuffer(buffer);
//		//}
//		if (program) {
//			gl.deleteProgram(program);
//		}
//	}
//	if (program === null) {
//		cleanup();
//		return [null, null]
//	}
//
//	gl.clearColor(0.0, 0.0, 0.0, 0.0);
//	gl.clear(gl.COLOR_BUFFER_BIT);
//	window.addEventListener("beforeunload", cleanup, true);
//	return [gl, program];
//}
