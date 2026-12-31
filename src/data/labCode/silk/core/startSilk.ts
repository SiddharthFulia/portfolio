// Silk without a framework: a cloth of points and threads that hangs from the top edge until stop() is called.
const STEP = 1 / 120 // seconds between two moves
const REACH = 130    // px around the pointer that give way
const HEM = 48       // px left free below, for the hem to swing in

const VERTEX = `
  attribute vec3 point, normal;
  uniform vec2 size;
  uniform float fold;
  varying vec3 facing;
  varying float open;
  void main() {
    // What comes closer gets larger. The eye is level with the top edge, so that edge stays straight.
    float far = 1.0 - point.z / 1400.0;
    gl_Position = vec4(point.x / size.x * 2.0 - 1.0, far - point.y / size.y * 2.0, -point.z / 1400.0, far);
    facing = normal;
    open = smoothstep(-0.3, 0.15, point.z / fold); // little light gets down into a fold
  }`

const FRAGMENT = `
  precision mediump float;
  uniform vec3 color, left, right;
  varying vec3 facing;
  varying float open;
  // Silk shines where its threads lie across the light, whatever way they are turned otherwise. That
  // makes a bright line down every fold and not a round spot, and it is what the eye reads as silk.
  float gleam(vec3 thread, float side) {
    float along = dot(thread, normalize(vec3(side, 0.0, 1.0)));
    float across = 1.0 - along * along;
    return pow(across, 30.0) * 0.5 + pow(across, 5.0) * 0.3;
  }
  void main() {
    vec3 n = normalize(facing);
    vec3 thread = normalize(vec3(n.z, 0.0, -n.x));
    float day = max(0.0, dot(n, normalize(vec3(-0.5, -0.3, 0.8)))) * (0.35 + 0.65 * open);
    gl_FragColor = vec4((color * 1.4 + left * gleam(thread, -0.7) + right * gleam(thread, 0.8)) * day, 1.0);
  }`

type Options = { color?: string; shine?: string[]; fold?: number; wind?: number }

export function startSilk(canvas: HTMLCanvasElement, { color = '#2b2536', shine = ['#ffe6c4', '#c04bff'], fold = 110, wind = 1 }: Options = {}) {
  const gl = canvas.getContext('webgl')!
  if (!gl) return { stop() {} }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  const hand = { x: 0, y: 0, toX: 0, toY: 0, on: false }
  let cols = 0 // times three, because x, y and z of a point stand side by side in every list
  let home: Float32Array, now: Float32Array, old: Float32Array
  let across: Float32Array, down: Float32Array, corners: Float32Array
  let [width, height, time, due, before, frame] = [0, 0, 0, 0, 0, 0]

  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader) // goes when the program goes
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0])
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1])
  for (const [i, name] of ['point', 'normal'].entries()) {
    const at = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, i * 12)
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  for (const [name, hex] of [['color', color], ['left', shine[0]], ['right', shine[1]]]) {
    gl.uniform3fv(uniform(name), hex.match(/\w\w/g)!.map((two) => parseInt(two, 16) / 255))
  }
  gl.uniform1f(uniform('fold'), fold)

  function hang() {
    const wide = width * 1.2 // so that no side edge ever shows
    const long = Math.max(height - HEM, 28)
    const cell = Math.max(14, Math.sqrt((wide * long) / 6000)) // a large cloth gets no more work, only larger cells
    const [c, r] = [Math.ceil(wide / cell) + 1, Math.ceil(long / cell) + 1]
    cols = c * 3
    home = new Float32Array(c * r * 3)
    const order: number[] = []
    for (let i = 0; i < c * r; i++) {
      const v = Math.floor(i / c) / (r - 1) // 0 at the top, 1 at the hem
      const x = ((i % c) / (c - 1)) * wide - width * 0.1
      // Folds of uneven width that lean a little and get deeper towards the hem.
      const a = (x / fold) * 2 * Math.PI + 1.3 * Math.sin((x / fold) * 2 + 1) + 2 * v * Math.sin(x / fold + 2)
      const z = fold * (0.09 + 0.07 * v) * (Math.sin(a + 0.5 * Math.sin(a)) + 0.6 * Math.sin(a * 0.37 - 2 * v))
      home.set([x, v * long, z], i * 3)
      if (i % c && i > c) order.push(i - c - 1, i - 1, i - c, i - c, i - 1, i)
    }
    // How long the threads are: to the left neighbour and to the one above.
    const between = (p: number, q: number) => Math.hypot(home[p] - home[q], home[p + 1] - home[q + 1], home[p + 2] - home[q + 2])
    across = home.map((_, i) => between(i, i - 3))
    down = home.map((_, i) => between(i, i - cols))
    now = home.slice()
    old = home.slice()
    corners = new Float32Array(home.length * 2)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW)
  }

  function tie(p: number, q: number, long: number) {
    const x = now[q] - now[p]
    const y = now[q + 1] - now[p + 1]
    const z = now[q + 2] - now[p + 2]
    const far = Math.sqrt(x * x + y * y + z * z)
    if (far <= long) return // a thread can pull, it can't push
    const sewn = p < cols // the top row doesn't move, so the other end takes all of it
    const pull = ((far - long) / far) * (sewn ? 1 : 0.5)
    now[q] -= x * pull; now[q + 1] -= y * pull; now[q + 2] -= z * pull
    if (!sewn) { now[p] += x * pull; now[p + 1] += y * pull; now[p + 2] += z * pull }
  }

  function move() {
    time += STEP
    const dx = (hand.toX - hand.x) * 0.2
    const dy = (hand.toY - hand.y) * 0.2
    hand.x += dx
    hand.y += dy
    for (let i = cols; i < now.length; i += 3) {
      const x = now[i]
      const y = now[i + 1]
      const z = now[i + 2]
      const air = wind * (i / now.length) * (190 * Math.sin(x * 0.005 - time * 1.4) + 120 * Math.sin(x * 0.012 + time * 2.1))
      // Speed is what lies between the last two places. Nothing else has to be kept.
      now[i] += (x - old[i]) * 0.985 + (home[i] - x) * 20 * STEP ** 2
      now[i + 1] += (y - old[i + 1]) * 0.985 + 1800 * STEP ** 2
      now[i + 2] += (z - old[i + 2]) * 0.985 + ((home[i + 2] - z) * 14 + air) * STEP ** 2
      old[i] = x; old[i + 1] = y; old[i + 2] = z

      const near = hand.on ? 1 - ((x - hand.x) ** 2 + (y - hand.y) ** 2) / REACH ** 2 : 0
      if (near <= 0) continue
      // It slips through the hand: the further from its place, the less of it is taken along. The last
      // place moves too, or every touch would add speed and throw the cloth into the air.
      const grip = near * near * 0.5 * Math.max(0, 1 - Math.abs(x - home[i]) / 50)
      const dent = (z - home[i + 2] + REACH * 0.12) * near * near * 0.03 // the folds stay, only deeper
      now[i] += dx * grip; now[i + 1] += dy * grip * 0.5; now[i + 2] -= dent
      old[i] += dx * grip * 0.8; old[i + 1] += dy * grip * 0.4; old[i + 2] -= dent * 0.8
    }
    for (let round = 0; round < 3; round++) {
      for (let i = cols; i < now.length; i += 3) {
        if (i % cols) tie(i - 3, i, across[i])
        tie(i - cols, i, down[i])
      }
    }
    // Three rounds are too few for the weight of a long cloth. It would stretch without this.
    for (let i = 1; i < now.length; i += 3) now[i] = Math.min(now[i], home[i] * 1.01)
  }

  function draw() {
    for (let i = 0; i < now.length; i += 3) {
      // Which way a point faces: square to the line between its neighbours, both ways.
      const [l, r] = [i % cols ? i - 3 : i, (i + 3) % cols ? i + 3 : i]
      const [u, d] = [i < cols ? i : i - cols, i + cols < now.length ? i + cols : i]
      const [ax, ay, az] = [now[r] - now[l], now[r + 1] - now[l + 1], now[r + 2] - now[l + 2]]
      const [bx, by, bz] = [now[d] - now[u], now[d + 1] - now[u + 1], now[d + 2] - now[u + 2]]
      corners.set([now[i], now[i + 1], now[i + 2], ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], i * 2)
    }
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.DYNAMIC_DRAW)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, (cols / 3 - 1) * (now.length / cols - 1) * 6, gl.UNSIGNED_SHORT, 0)
  }

  function run(at: number) {
    due = Math.min(due + (at - before) / 1000, 0.05)
    before = at
    for (; due >= STEP; due -= STEP) move()
    draw()
    frame = requestAnimationFrame(run)
  }

  function follow(event: PointerEvent) {
    hand.toX = event.offsetX
    hand.toY = event.offsetY
    if (!hand.on) Object.assign(hand, { x: hand.toX, y: hand.toY, on: true })
  }
  const { signal } = ended // one signal takes all listeners away again
  canvas.addEventListener('pointerdown', follow, { signal })
  canvas.addEventListener('pointermove', follow, { signal })
  for (const name of ['pointerleave', 'pointercancel']) canvas.addEventListener(name, () => { hand.on = false }, { signal })

  // Runs once at the start as well, so the cloth is cut to the right size.
  const watcher = new ResizeObserver(() => {
    if (!canvas.clientWidth) return // not on the page right now
    const first = !width
    const dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uniform('size'), width, height)
    hang()
    if (calm) return draw()
    // It starts gathered up under the edge, and its own weight lets it down.
    if (first) for (let i = 1; i < now.length; i += 3) now[i] = old[i] = home[i] * 0.05
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(run)
  })
  watcher.observe(canvas)

  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      ended.abort()
      // The canvas keeps its WebGL for the next start. Only what was made here goes.
      gl.deleteProgram(program)
      buffers.forEach((buffer) => gl.deleteBuffer(buffer))
    },
  }
}
