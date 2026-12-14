// The points sample OpenVL's cover image. The measured survey is hosted by Nira.
const vertexSource = `#version 300 es
  precision highp float;
  uniform vec2 dims, crop, shift;
  uniform sampler2D scene;
  uniform float edge, pointSize, time;
  out vec4 col;

  float noise(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    int w = int(dims.x);
    vec2 ij = vec2(gl_VertexID % w, gl_VertexID / w);
    float a = noise(ij + .323), b = noise(ij + 7.31), r = noise(ij + .927);
    vec2 uv = (ij + vec2(a, b)) / dims;
    vec3 c = texture(scene, uv * crop + shift).rgb;
    float lum = dot(c, vec3(.27, .6, .13));
    float v = smoothstep(edge - .052, edge + .02, uv.x);
    if (lum < .024 || v < .001) {
      gl_Position = vec4(2., 2., 2., 1.);
      gl_PointSize = 1.;
      col = vec4(0.);
      return;
    }

    float d = exp(-abs(uv.x - edge) * 19.);
    float drift = pow(r, 12.) * (.26 + .74 * d);
    float flicker = sin(8. * a + time * 1.7);
    vec2 delta = vec2((b - .48) * .16, (a - .65) * .26 - .045 + .032 * flicker) * drift;
    gl_Position = vec4((uv + delta) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    gl_PointSize = pointSize * (.84 + .63 * r + .36 * d);
    vec3 warm = mix(c, lum * vec3(1.17, 1.06, .87), .55);
    warm = pow(warm, vec3(.7)) * (1.24 + .22 * b) + d * vec3(.15, .086, .028);
    col = vec4(warm, v * mix(.4, 1., b));
  }`;

const fragmentSource = `#version 300 es
  precision mediump float;
  in vec4 col;
  out vec4 pixel;

  void main() {
    float a = col.a * (1. - smoothstep(.29, .50, length(gl_PointCoord - .5)));
    pixel = vec4(col.rgb * a, a);
  }`;

export function mountPlate(root, {animate = true} = {}) {
  const plate = root.querySelector('.plate');
  const photo = plate.querySelector('img');
  const canvas = plate.querySelector('canvas');
  const dial = root.querySelector('#reveal');
  const slider = dial.closest('.reveal');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const {signal} = events;
  let gl, program, texture, uniforms, observer;
  let count = 0, frame = 0, amount = .76;

  // Also serves as the still-image fallback on a failed upload or context loss.
  function dispose() {
    if (signal.aborted) return;
    events.abort();
    cancelAnimationFrame(frame);
    observer?.disconnect();
    slider.hidden = true;
    canvas.hidden = true;
    photo.style.maskImage = 'none';
    if (!gl || gl.isContextLost()) return;
    gl.useProgram(null);
    if (texture) gl.deleteTexture(texture);
    if (program) gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  function init() {
    gl = canvas.getContext('webgl2', {alpha: true, antialias: false, powerPreference: 'low-power'});
    if (!gl) return false;
    canvas.addEventListener('webglcontextlost', dispose, {signal});
    program = gl.createProgram();
    if (!program) return false;
    for (const [type, code] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader); // Released along with its program, even on a failed link.
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    uniforms = {};
    for (const name of ['crop', 'shift', 'dims', 'pointSize', 'edge', 'time']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    texture = gl.createTexture();
    if (!texture) return false;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return gl.getError() === gl.NO_ERROR;
  }

  function paint(value) {
    if (signal.aborted) return;
    amount = value;
    // Push the entire feathered edge off-screen at both endpoints.
    const edge = value === 0 ? -8 : value === 1 ? 108 : 3 + value * 94;
    photo.style.maskImage = `linear-gradient(90deg, black ${edge - 4}%, transparent ${edge + 3}%)`;
    slider.style.setProperty('--pct', value * 100 + '%');
    dial.valueAsNumber = Math.round(value * 1000);
    dial.setAttribute('aria-valuetext', Math.round(value * 100) + '% image');
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (value === 1) return;
    gl.uniform1f(uniforms.edge, edge / 100);
    gl.uniform1f(uniforms.time, reduced.matches ? 0 : performance.now() / 1000);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  function resize() {
    const w = plate.clientWidth, h = plate.clientHeight;
    if (signal.aborted || !w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Match the photograph's object-fit: cover and object-position: 50% 25%.
    const aspect = (w / h) / (photo.naturalWidth / photo.naturalHeight);
    const cx = Math.min(1, aspect), cy = Math.min(1, 1 / aspect);
    gl.uniform2f(uniforms.crop, cx, cy);
    gl.uniform2f(uniforms.shift, (1 - cx) * .5, (1 - cy) * .25);
    const spacing = Math.max(1.62, Math.sqrt(w * h / 180000));
    const cols = Math.ceil(w / spacing), rows = Math.ceil(h / spacing);
    count = rows * cols;
    gl.uniform2f(uniforms.dims, cols, rows);
    gl.uniform1f(uniforms.pointSize, spacing * ratio * .78);
    paint(amount);
  }

  function cancel() { cancelAnimationFrame(frame); }
  function transition(to, duration) {
    cancel();
    if (reduced.matches || amount === to) return paint(to);
    const from = amount, start = performance.now();
    function step(now) {
      if (signal.aborted) return;
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      paint(from + (to - from) * t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  async function start() {
    await photo.decode();
    if (signal.aborted) return;
    if (!init()) return dispose();
    dial.addEventListener('pointerdown', cancel, {signal});
    dial.addEventListener('input', () => {
      cancel();
      paint(dial.valueAsNumber / 1000);
    }, {signal});
    slider.querySelectorAll('button').forEach((button, index) => {
      button.addEventListener('click', () => transition(index, 800), {signal});
    });
    slider.hidden = false;
    canvas.hidden = false;
    const intro = animate && !reduced.matches;
    if (intro) amount = .04;
    observer = new ResizeObserver(resize);
    observer.observe(plate);
    resize();
    if (intro) transition(.76, 2700);
  }

  start().catch(dispose);
  return dispose;
}
