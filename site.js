// Thankfull. Everything here is a bonus: the pages read fine without it.
const quiet = matchMedia('(prefers-reduced-motion: reduce)')

/* The app's repeatable random source (Seed in Sketch.swift) */
const M = (1n << 64n) - 1n
const seed = v => { let s = (BigInt(v) * 0x9E3779B97F4A7C15n + 0xD1B54A32D192ED03n) & M; return () => { s = (s * 6364136223846793005n + 1442695040888963407n) & M; return Number(s >> 33n) / 2 ** 30 - 1 } }

/* ---- Pen borders: SketchBox from the app ---- */
const NS = 'http://www.w3.org/2000/svg'
function outline(w, h, radius, weight, n) {
  const next = seed(n), r = Math.min(radius, w / 2, h / 2), a = w - 2 * r, b = h - 2 * r, arc = Math.PI / 2 * r, total = 2 * (a + b) + 4 * arc
  const at = d => {
    let s = d % total; const sides = [a, b, a, b], starts = [[r, 0], [w, r], [w - r, h], [0, h - r]]
    for (let i = 0; i < 4; i++) {
      const c = [1, 0, -1, 0][i], q = [0, 1, 0, -1][i], [x, y] = starts[i], side = sides[i]
      if (s <= side) return [x + c * s, y + q * s]
      s -= side
      if (s <= arc) { const t = r ? s / r : 0, f = side + r * Math.sin(t), g = r * (1 - Math.cos(t)); return [x + c * f - q * g, y + q * f + c * g] }
      s -= arc
    }
    return [r, 0]
  }
  const count = Math.max(12, Math.floor(total / 18)), wander = Math.min(1.5, .5 + total / 900), begin = total * (.06 + .03 * next()), over = Math.min(14, total * .04), pts = []
  for (let i = 0; i <= count; i++) {
    const t = i / count, [x, y] = at(begin + t * (total + over)), lift = i ? i === count ? .4 : 1 : .55, drift = Math.max(0, t - .9) * 22
    pts.push([x + next() * wander + drift * .4, y + next() * wander + drift, weight * lift * (1 + .28 * next())])
  }
  const curve = p => p.map((q, i) => { if (!i) return 'M' + q.map(v => v.toFixed(1)).join(' '); const o = p[i - 1], u = p[i - 2] || o, v = p[i + 1] || q
    return 'C' + [o[0] + (q[0] - u[0]) / 6, o[1] + (q[1] - u[1]) / 6, q[0] - (v[0] - o[0]) / 6, q[1] - (v[1] - o[1]) / 6, q[0], q[1]].map(v => v.toFixed(1)).join(' ') }).join('')
  const off = k => pts.map((p, i) => { const o = pts[i - 1] || p, v = pts[i + 1] || p, l = Math.hypot(v[0] - o[0], v[1] - o[1]) || 1; return [p[0] - (v[1] - o[1]) / l * p[2] / 2 * k, p[1] + (v[0] - o[0]) / l * p[2] / 2 * k] })
  return { ink: curve(off(1)) + curve(off(-1).reverse()).replace('M', 'L') + 'Z', inside: curve(pts.map(p => [p[0], p[1]])) }
}
document.querySelectorAll('.sketch, .frame').forEach((el, i) => {
  const svg = document.createElementNS(NS, 'svg'), fill = document.createElementNS(NS, 'path'), ink = document.createElementNS(NS, 'path')
  svg.setAttribute('class', 'pen'); svg.setAttribute('aria-hidden', 'true')
  fill.setAttribute('fill', el.dataset.fill || 'none'); ink.setAttribute('fill', '#0E3F44')
  svg.append(fill, ink); el.append(svg)
  const draw = () => {
    const w = el.offsetWidth, h = el.offsetHeight
    if (!w || !h) return
    const o = outline(w, h, +el.dataset.r || 24, +el.dataset.w || 2.4, 7 * (i + 1))
    svg.setAttribute('viewBox', `-10 -10 ${w + 20} ${h + 20}`)
    fill.setAttribute('d', o.inside); ink.setAttribute('d', o.ink)
  }
  new ResizeObserver(draw).observe(el); draw(); el.classList.add('drawn')
})

/* ---- The diary: change the leather ---- */
const book = document.querySelector('.book')
document.querySelectorAll('.leathers input').forEach(input => input.addEventListener('change', async () => {
  let img = book.querySelector(`img[data-leather=${input.value}]`)
  if (!img) {
    img = new Image(); img.alt = ''; img.dataset.leather = input.value; img.src = `img/page-${input.value}.avif`
    book.querySelector('img').after(img); await img.decode().catch(() => {}); img.offsetWidth
  }
  if (!input.checked) return
  book.querySelectorAll('img[data-leather]').forEach(i => i.classList.toggle('on', i === img))
}))

/* ---- The board: move things with a mouse, a pencil or the arrow keys ---- */
const board = document.querySelector('.board')
if (board) {
  let z = 20
  const wide = matchMedia('(min-width: 821px)')
  board.querySelectorAll('.pin').forEach(pin => {
    let x = 0, y = 0, from
    const place = () => {
      const l = pin.offsetLeft, t = pin.offsetTop
      x = Math.min(board.clientWidth - pin.offsetWidth - l, Math.max(-l, x)); y = Math.min(board.clientHeight - pin.offsetHeight - t, Math.max(-t, y))
      pin.style.translate = `${x}px ${y}px`
    }
    pin.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button) return
      from = [e.clientX - x, e.clientY - y]; pin.setPointerCapture(e.pointerId); pin.style.zIndex = ++z
    })
    pin.addEventListener('pointermove', e => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; place() } })
    for (const end of ['pointerup', 'pointercancel']) pin.addEventListener(end, () => { from = null })
    pin.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
      if (d) { e.preventDefault(); x += d[0]; y += d[1]; pin.style.zIndex = ++z; place() }
    })
    wide.addEventListener('change', () => { x = y = 0; pin.style.translate = '' })
  })
}

/* ---- The crayon mountains: the splash shader, for the browser ---- */
const hero = document.querySelector('.hero')
if (hero) waves(hero)
async function waves(hero) {
  const canvas = hero.querySelector('canvas'), button = hero.querySelector('.still-btn')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl || quiet.matches) return
  const R = [[492, 62, 16, 12, 9, 17, 0x3CCBDA, 0x78E1E9, 0x9BEBEF, 11], [540, 74, -22, 15, 7.5, 17, 0x14A3B8, 0x42C0CF, 0x5FD3DC, 23],
             [604, 66, 30, 16, 8.2, 17, 0x12838F, 0x2EA1AB, 0x3DB9C2, 37], [678, 54, -38, 14, 6.8, 18, 0x115F68, 0x207C86, 0x2C97A0, 53]]
  const next = seed(77), table = Float32Array.from({ length: 1024 }, next)
  const noise = (x, s) => { const l = Math.floor(x), f = x - l, i = l + s * 131, a = table[i & 1023], b = table[(i + 1) & 1023]; return a + (b - a) * f * f * (3 - 2 * f) }
  const crest = ([top, height, speed, heave, beat, , , , , s], x, t) => {
    const u = x + speed * t, bent = u + 34 * Math.sin(u / 97 + s + t * .22)
    const swell = .62 * Math.sin(bent / 74 + s) + .34 * Math.sin(bent / 41 - t * .5 + s * 2) + .3 * Math.sin((x - speed * .6 * t) / 118 + s * 3)
    return top + heave * Math.sin(t / beat * 2 * Math.PI + s) - height * swell + 5 * noise(u / 17, s) + 1.6 * noise(u / 4.5, s + 1)
  }
  const FS = `#version 300 es
precision highp float; precision highp int;
uniform float px, H; uniform vec4 wax[4], under[4], light[4], place[4]; uniform int own[4];
uniform highp sampler2D lines, table; uniform sampler2D tooth; out vec4 o;
float n(float x, int s){ float l = floor(x), f = x - l; int i = int(l) + s * 131;
  return mix(texelFetch(table, ivec2(i & 1023, 0), 0).r, texelFetch(table, ivec2((i + 1) & 1023, 0), 0).r, f * f * (3. - 2. * f)); }
vec4 over(vec4 t, vec4 b){ return t + b * (1. - t.a); }
float inside(float d){ return clamp(d / px + .5, 0., 1.); }
float rows(float y, float line, float top, float u, int pass, float thick, int count, int seed){
  const float gap = 11.; float bend = line - top, g = (y - line) / gap;
  for (int i = 0; i < 3; i++) g = (y - top - bend * pow(.95, max(0., g)) - float(pass) * gap * .5) / gap;
  int m = int(floor(g + .5)); float w = 0.;
  for (int r = max(0, m - 1); r <= min(count - 1, m + 1); r++) {
    int k = seed * 31 + r * 7 + pass * 211;
    float c = top + bend * pow(.95, float(r)) + (float(r) + float(pass) * .5) * gap + 3.6 * n(u / 38., k) + .7 * n(u / 6., k + 4);
    float p = thick + 1.9 * n(u / 31., k + 1) + .8 * n(u / 5., k + 2) - max(0., n(u / 52., k + 3) - .5) * 20.;
    w = max(w, p > 0. ? inside(p - abs(y - c)) : 0.);
  }
  return w; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, H - gl_FragCoord.y) * px; vec4 sea = vec4(0.);
  float col = (p.x + 12.) / 3.; int c0 = int(col);
  vec4 crest = mix(texelFetch(lines, ivec2(c0, 0), 0), texelFetch(lines, ivec2(c0 + 1, 0), 0), fract(col));
  for (int i = 3; i >= 0; i--) {
    if (sea.a >= .995) break;
    float line = crest[i]; if (p.y < line - 13.) continue;
    float u = p.x + place[i].y; int s = own[i], count = int(place[i].w); vec2 g = vec2(u, p.y - place[i].z);
    float ground = texture(tooth, g / 128.).r * inside(p.y - line - 5.);
    float a = rows(p.y, line, place[i].x, u, 0, 4.7, count, s) * texture(tooth, g / 128.).g;
    float b = rows(p.y, line, place[i].x, u, 1, 2.2, count, s) * texture(tooth, (g - vec2(90., 60.)) / 158.7).g * .75;
    float e = 1.8 + 1.7 * n(u / 40., s + 5) + .6 * n(u / 5., s + 6);
    float foam = (e > 0. ? inside(e - abs(p.y - line + 1.)) : 0.) * texture(tooth, (g - vec2(40., 0.)) / 102.4).g;
    vec4 c = under[i] * ground; c = over(wax[i] * a, c); c = over(wax[i] * b, c); c = over(light[i] * foam, c); sea = over(sea, c);
  }
  o = sea; }`
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()
  gl.attachShader(prog, make(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1,0,1);}'))
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn('waves:', gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const grain = new Image(); grain.src = 'img/grain.png'
  try { await grain.decode() } catch { return }
  const tex = (unit, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(gl.getUniformLocation(prog, name), unit)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, name === 'tooth' ? gl.LINEAR : gl.NEAREST) }
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  tex(0, 'tooth'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, grain)
  tex(1, 'table'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 1024, 1, 0, gl.RED, gl.FLOAT, table)
  tex(2, 'lines')
  const u = n => gl.getUniformLocation(prog, n), rgb = i => R.flatMap(r => [r[i] >> 16 & 255, r[i] >> 8 & 255, r[i] & 255, 255].map(v => v / 255))
  gl.uniform4fv(u('wax'), rgb(6)); gl.uniform4fv(u('under'), rgb(7)); gl.uniform4fv(u('light'), rgb(8)); gl.uniform1iv(u('own'), R.map(r => r[9]))
  const uPx = u('px'), uH = u('H'), uPlace = u('place')
  let units = 0, t = 32, last = 0, frame = 0, seen = true, stopped = false
  const size = () => {
    const k = Math.min(devicePixelRatio, 2) * Math.min(1, 1500 / (hero.clientWidth * Math.min(devicePixelRatio, 2)))   // never more than 1500 across: crayon hides the rest
    canvas.width = Math.round(hero.clientWidth * k); canvas.height = Math.round(hero.clientHeight * k)
    units = 812 * canvas.width / canvas.height; gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(uPx, 812 / canvas.height); gl.uniform1f(uH, canvas.height)
  }
  const draw = () => {
    const count = Math.ceil((units + 24) / 3) + 2, line = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) for (let r = 0; r < 4; r++) line[i * 4 + r] = crest(R[r], i * 3 - 12, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, count, 1, 0, gl.RGBA, gl.FLOAT, line)
    gl.uniform4fv(uPlace, R.flatMap(r => [r[0], r[2] * t, r[3] * Math.sin(t / r[4] * 2 * Math.PI + r[9]), r[5]]))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = now => {
    frame = requestAnimationFrame(tick)
    if (now - last < 30) return   // about 30 a second is plenty for something this slow
    t += Math.min(.1, (now - last) / 1000) * .8; last = now; draw()
  }
  const run = () => { cancelAnimationFrame(frame); if (seen && !stopped && !quiet.matches && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick) } }
  size(); draw(); hero.classList.add('live')
  new ResizeObserver(() => { size(); draw() }).observe(hero)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(hero)
  document.addEventListener('visibilitychange', run); quiet.addEventListener('change', run)
  button.hidden = false
  button.addEventListener('click', () => { stopped = !stopped; button.textContent = stopped ? 'Move the waves' : 'Hold the waves still'; run() })
  canvas.addEventListener('webglcontextlost', () => { hero.classList.remove('live'); canvas.hidden = button.hidden = true; cancelAnimationFrame(frame) })
}
