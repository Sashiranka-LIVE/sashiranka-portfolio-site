// The little WebGL both layers need.
// Phones get no multisampling (the shaders smooth their own edges) and the browser's own GPU choice:
// that keeps both layers well inside what a phone gives a page before it takes the graphics away.
export const phone = () => matchMedia('(pointer: coarse)').matches || innerWidth <= 900;
export function context(canvas, light = phone()) {
  return canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: !light, powerPreference: light ? 'default' : 'high-performance' });
}
export function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type); gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p);
  const u = new Proxy({}, { get: (c, k) => (k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k))) });
  return { p, u };
}
/** One interleaved float buffer: layout = [[attribute name, size], …]. */
export function mesh(gl, prog, layout, data, usage = gl.STATIC_DRAW) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer(), stride = layout.reduce((n, [, k]) => n + k, 0);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  let at = 0;
  for (const [name, k] of layout) { const l = gl.getAttribLocation(prog.p, name); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, stride * 4, at * 4); } at += k; }
  gl.bindVertexArray(null);
  return { vao, count: data.length / stride, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(buf); } };
}
