/**
 * Liquid chrome lettering. The word is drawn once, turned into a distance field, puffed up
 * into a rounded height map, and lit in a small WebGL2 shader that reflects an imaginary sky.
 */

/** Distance from every pixel to the nearest pixel where `inside` is `target` (Felzenszwalb). */
export function distance(inside: Uint8Array, w: number, h: number, target: 0 | 1) {
  const FAR = 1e10;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = inside[i] === target ? 0 : FAR;
  const n = Math.max(w, h);
  const f = new Float32Array(n);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  const pass = (start: number, step: number, count: number) => {
    for (let q = 0; q < count; q++) f[q] = d[start + q * step];
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < count; q++) {
      let s = 0;
      do {
        const p = v[k];
        s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p));
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < count; q++) {
      while (z[k + 1] < q) k++;
      d[start + q * step] = (q - v[k]) ** 2 + f[v[k]];
    }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

function blur(a: Float32Array, w: number, h: number, r: number) {
  const b = new Float32Array(a.length);
  const run = (src: Float32Array, dst: Float32Array, count: number, step: number, lines: number, jump: number) => {
    for (let l = 0; l < lines; l++) {
      const o = l * jump;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[o + Math.min(count - 1, Math.max(0, i)) * step];
      for (let i = 0; i < count; i++) {
        dst[o + i * step] = sum / (2 * r + 1);
        sum += src[o + Math.min(count - 1, i + r + 1) * step] - src[o + Math.max(0, i - r) * step];
      }
    }
  };
  run(a, b, w, 1, h, w);
  run(b, a, h, w, w, 1);
}

const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D map; uniform vec2 light; uniform vec2 size; uniform float edge;
vec3 sky(vec3 r){
  // The flat tops of the letters look just above the horizon, so they stay bright and steady.
  float y = r.y + .17 + .08*sin(r.x*3.2 + light.x*2.4) + light.y*.22;
  vec3 up = mix(vec3(.96,.94,1.), vec3(.55,.42,.93), smoothstep(.02,.52,y));
  up = mix(up, vec3(1.), smoothstep(.55,.95,y));
  vec3 down = mix(vec3(.10,.05,.22), vec3(.45,.33,.82), smoothstep(.0,.48,-y));
  down = mix(down, vec3(.55,.93,.99), smoothstep(.42,.92,-y));
  return mix(down, up, smoothstep(-.025,.025,y));
}
void main(){
  vec4 t = texture(map, uv);
  float aa = max(fwidth(t.a) * .75, .01); // flat spots change by nothing
  vec3 n = normalize(t.xyz);
  vec3 r = reflect(vec3(0.,0.,-1.), n);
  vec3 c = sky(r);
  vec2 here = (uv - .5) * vec2(size.x/size.y, 1.);
  vec3 l = normalize(vec3(light * vec2(size.x/size.y, 1.) * .5 * vec2(1.,-1.) - here*vec2(1.,1.), .55));
  l.y = -l.y;
  c += pow(max(dot(n, normalize(l + vec3(0.,0.,1.))), 0.), 70.) * .9;
  float face = smoothstep(-aa, aa, t.a);
  float ring = smoothstep(-edge-aa, -edge+aa, t.a);
  float glint = smoothstep(-edge-aa, -edge+aa, t.a) - smoothstep(-edge*.72-aa, -edge*.72+aa, t.a);
  vec3 rim = mix(vec3(.11,.05,.25), vec3(.40,.91,.98), glint);
  o = vec4(mix(rim, c, face), 1.) * ring;
}`;

export type Chrome = { aim: (x: number, y: number) => void; dispose: () => void };

/** Draws `text` over its own element. Returns null when WebGL2 is missing. */
export function createChrome(canvas: HTMLCanvasElement, text: HTMLElement, word: string, still: boolean): Chrome | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const uLight = u("light");
  const uSize = u("size");
  const uEdge = u("edge");

  const now = { x: still ? 0.2 : -0.9, y: still ? 0.1 : 0.5 };
  const want = { x: 0.2, y: 0.1 };
  let frame = 0;
  let last = 0;
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uLight, now.x, now.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (t: number) => {
    const k = 1 - Math.exp(-7 * Math.min(0.1, (t - last) / 1000));
    last = t;
    now.x += (want.x - now.x) * k;
    now.y += (want.y - now.y) * k;
    draw();
    frame = Math.hypot(want.x - now.x, want.y - now.y) > 0.002 ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  let builtFor = 0;
  const build = () => {
    const style = getComputedStyle(text);
    const font = parseFloat(style.fontSize);
    if (font === builtFor) return;
    builtFor = font;
    const pad = font * 0.14;
    const cssW = text.offsetWidth + pad * 2;
    const cssH = text.offsetHeight + pad * 2;
    const k = Math.min(2, 1300 / cssW);
    const w = Math.round(cssW * k);
    const h = Math.round(cssH * k);
    const flat = document.createElement("canvas");
    flat.width = w;
    flat.height = h;
    const ctx = flat.getContext("2d", { willReadFrequently: true })!;
    ctx.scale(k, k);
    ctx.font = `${style.fontWeight} ${font}px ${style.fontFamily}`;
    ctx.letterSpacing = style.letterSpacing;
    ctx.textBaseline = "alphabetic";
    const lines = word.split("\n");
    const line = text.offsetHeight / lines.length;
    const m = ctx.measureText(word);
    // The browser centres the font's own ascent and descent inside the line box.
    const base = pad + (line + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    lines.forEach((l, i) => ctx.fillText(l, pad, base + i * line));
    const px = ctx.getImageData(0, 0, w, h).data;
    const inside = new Uint8Array(w * h);
    for (let i = 0; i < inside.length; i++) inside[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    const inner = distance(inside, w, h, 0);
    const outer = distance(inside, w, h, 1);
    const R = font * k * 0.088;
    const height = new Float32Array(w * h);
    for (let i = 0; i < height.length; i++) height[i] = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, inner[i] / R)) ** 2)) * R;
    const soft = Math.max(1, Math.round(font * k * 0.017));
    blur(height, w, h, soft);
    blur(height, w, h, soft);
    const signed = new Float32Array(w * h);
    for (let i = 0; i < signed.length; i++) signed[i] = inner[i] - outer[i];
    blur(signed, w, h, 1);
    const data = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const dx = height[y * w + Math.min(w - 1, x + 1)] - height[y * w + Math.max(0, x - 1)];
        const dy = height[Math.min(h - 1, y + 1) * w + x] - height[Math.max(0, y - 1) * w + x];
        data.set([-dx / 2, dy / 2, 0.8, signed[i]], i * 4);
      }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${cssW}px`, height: `${cssH}px` });
    gl.uniform2f(uSize, cssW, cssH);
    gl.uniform1f(uEdge, font * k * 0.035);
    draw();
  };
  build();
  const watch = new ResizeObserver(build);
  watch.observe(text);
  if (!still) wake();
  return {
    aim(x, y) {
      want.x = x;
      want.y = y;
      if (still) return;
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      watch.disconnect();
    },
  };
}
