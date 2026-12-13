// The instrument keeps north fixed. Only the blue needle turns with the view.
// World positions and discovered ink come from the same chart as the M screen.
import './compass.css'

const SIZE = 192, C = SIZE / 2, TAU = Math.PI * 2
const ink = '#2e2230', gold = '#ffdf98', light = '#fff7cf'

function sheet(name, width = SIZE) {
  const canvas = document.createElement('canvas')
  canvas.className = name
  canvas.width = canvas.height = width * 2
  const g = canvas.getContext('2d')
  g.scale(2, 2)
  g.lineJoin = g.lineCap = 'round'
  return g
}
function circle(g, x, y, r, color, edge, width = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (color) { g.fillStyle = color; g.fill() }
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke() }
}
function shape(g, points, color, edge, width = 1) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.closePath()
  if (color) { g.fillStyle = color; g.fill() }
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke() }
}

// A single reusable engraved ring. Uneven cuts and opposing highlights on
// the lips keep the brass visible against both the dawn sky and dark water.
function instrument() {
  const g = sheet('pilot-rim')
  g.translate(C, C)
  // Translucent flecks, paper fibres and tide stains. No redraw or random
  // number consumption in the simulation, even after a restored session.
  let seed = 2387
  const dye = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  for (let i = 0; i < 1100; i++) {
    const a = dye() * TAU, d = Math.sqrt(dye()) * 82
    const x = Math.cos(a) * d, y = Math.sin(a) * d
    g.fillStyle = i % 3 === 0 ? '#77442420' : '#fff6b623'
    g.beginPath()
    g.ellipse(x, y, .25 + dye() * (i % 8 ? 1.7 : 7), .4 + dye() * (i % 8 ? .6 : 2), -.34 + dye() * .4, 0, TAU)
    g.fill()
  }
  const bevel = g.createLinearGradient(-65, -67, 69, 69)
  const gleam = ['#80452b',light,'#bf8550','#7a4733',gold,'#a55c30',light]
  gleam.forEach((c, i) => bevel.addColorStop(i / 6, c))
  const inset = g.createRadialGradient(0, 0, 64, 0, 0, 86)
  inset.addColorStop(0, '#371c1e00')
  inset.addColorStop(.68, '#371c1e27')
  inset.addColorStop(1, '#30192ac2')
  circle(g, 0, 0, 92, inset, ink, 8)
  circle(g, 0, 0, 93, null, bevel, 4.2)
  circle(g, 0, 0, 88.6, null, '#24222f', 5.1)
  circle(g, 0, 0, 85.6, null, bevel, 2.6)
  circle(g, 0, 0, 83.6, null, '#552f26', .85)
  for (let i = 0; i < 72; i++) {
    g.save()
    g.rotate(i * TAU / 72)
    if (i % 9 === 0 && i) {
      const r = i % 18 ? 76 : 69, l = i % 18 ? 4 : 6
      shape(g, [-l,-88, 0,-94, l,-88, 0,-r], light, ink, 1.7)
      shape(g, [0,-92, l-1,-88, 0,-r-1], '#bd7038')
    } else {
      g.strokeStyle = i % 3 ? '#f5ca858c' : light
      g.lineWidth = i % 3 ? 1 : 2.2
      g.beginPath()
      g.moveTo(.23 * Math.sin(7 * i), -90)
      g.lineTo(0, i % 3 ? -88.7 : -86.7)
      g.stroke()
    }
    g.restore()
  }
  shape(g, [-18,-90, -10,-94, 0,-95, 10,-94, 18,-90, 14,-71, 0,-64, -14,-71], '#6c3026', ink, 2.7)
  shape(g, [-17,-90, 0,-94, 17,-90, 13,-72, 0,-66, -13,-72], '#6e2922', bevel, 1.9)
  g.fillStyle = light
  g.font = 'bold 24px Georgia, serif'
  g.textAlign = 'center'
  g.fillText('N', 0, -72)
  return g.canvas
}

function needle() {
  const g = sheet('pilot-needle', 50)
  g.translate(25, 25)
  const kite = [0,-21, 13,12, 0,7, -13,12]
  shape(g, kite, null, '#191926', 8.2)
  shape(g, kite, '#163771', light, 3.3)
  shape(g, [0,-17, 0,5, -10,9], '#52dfec')
  circle(g, 0, 1, 3, gold, '#142445', 1.7)
  return g.canvas
}

function mark(g, m, x, y) {
  g.save()
  g.translate(x, y)
  if (m.kind === 'port') {
    circle(g, 0, 0, 9.4, '#113541', light, 2.3)
    g.strokeStyle = light
    g.lineWidth = 2.3
    g.beginPath()
    g.moveTo(0,-5); g.lineTo(0,4)
    g.moveTo(-2.5,-2); g.lineTo(2.5,-2)
    g.moveTo(-4,1); g.quadraticCurveTo(0,7,4,1)
    g.stroke()
  } else {
    const color = m.accent || '#bb7037'
    if (m.kind === 'island') circle(g, 0, 0, 7, color, ink, 2.5)
    else shape(g, [0,-9, 7,0, 0,9, -7,0], color, ink, 2.5)
    circle(g, 0, 0, 3.2, m.solved ? light : ink, light, 1.9)
  }
  g.restore()
}

// A carmine pennant on the paper, an outward point on the rim beyond it.
// Direction is preserved even when the bearing runs under the N badge.
function bearing(g, x, y) {
  const d = Math.hypot(x, y)
  const angle = Math.atan2(x, -y)
  const r = Math.min(d, y < 0 && Math.abs(x) < .36 * d ? 51 : 71)
  const red = '#dc3120'
  g.save()
  g.rotate(angle)
  if (r > 31) {
    g.setLineDash([3, 6.5])
    g.beginPath(); g.moveTo(0,-18); g.lineTo(0,8-r)
    g.strokeStyle = light; g.lineWidth = 5; g.stroke()
    g.strokeStyle = '#a0261e'; g.lineWidth = 2.9; g.stroke()
    g.setLineDash([])
  }
  if (r < 16) circle(g, 0, 0, 18, null, red, 3)
  else {
    g.translate(0, -r)
    const flag = r < d ? [0,-11, 12,9, 0,5, -12,9] : [0,-11, 10,0, 0,11, -10,0]
    shape(g, flag, null, ink, 5.6)
    shape(g, flag, red, light, 2.6)
    if (r === d) circle(g, 0, 0, 3, light)
  }
  g.restore()
}

export function createCompass({open, chart}) {
  const body = document.body
  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'pilot-map'
  button.setAttribute('aria-keyshortcuts', 'M')
  button.setAttribute('aria-label', 'Open map. North up, arrow shows your heading.')
  button.title = 'Open map (M)'
  button.addEventListener('mousedown', e => e.preventDefault())
  button.addEventListener('click', () => open())
  const face = document.createElement('span')
  face.id = 'atlas-compass'
  face.setAttribute('aria-hidden', 'true')
  const paper = sheet('pilot-paper')
  const rim = instrument(), arrow = needle()
  face.append(paper.canvas, arrow)
  button.append(face)
  body.append(button)

  // Keep the real touch target, including its pointer capture cleanup and
  // native map action. When the chart yields to a story its old icon returns.
  let touch = null
  function surface() {
    if (body.classList.contains('shore-fingers')) {
      if (!touch) {
        touch = document.querySelector('#shore-touch [data-act=map]')
        if (touch) {
          touch.setAttribute('aria-keyshortcuts', 'M')
          touch.addEventListener('click', e => {
            if (!e.detail || e.pointerType === 'mouse') open()
          })
        }
      }
      if (touch && face.parentElement !== touch) touch.append(face)
    } else if (face.parentElement !== button) button.append(face)
  }
  surface()
  new MutationObserver(surface).observe(body, {attributeFilter:['class']})
  // Space is also jump, so intercept only while the instrument has focus.
  addEventListener('keydown', e => {
    if ((e.target === button || e.target === touch) && (e.code === 'Space' || e.key === 'Enter')) {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) open()
    }
  }, true)

  let visible = false, lastYaw, lastX, lastZ, revision, pinX, pinZ, scale, next = 0
  new ResizeObserver(([entry]) => {
    visible = entry.contentRect.width > 0
    if (visible) next = 0
  }).observe(face)
  function reset() {
    lastYaw = lastX = lastZ = revision = pinX = pinZ = scale = undefined
    next = 0
    paper.clearRect(0, 0, SIZE, SIZE)
  }
  function update(x, z, yaw) {
    if (!visible) return
    if (lastYaw === undefined || Math.abs(yaw - lastYaw) > .002) {
      arrow.style.transform = 'rotate(' + (Math.PI - yaw) + 'rad)'
      lastYaw = yaw
    }
    const now = performance.now()
    if (now < next) return
    next = now + 66
    const pin = chart.pin
    const zoom = body.classList.contains('crossing') ? .94 : 1.49
    if (chart.revision === revision && pin?.x === pinX && pin?.z === pinZ && zoom === scale &&
        (x - lastX) ** 2 + (z - lastZ) ** 2 < .1) return
    lastX = x; lastZ = z; revision = chart.revision; scale = zoom
    pinX = pin?.x; pinZ = pin?.z
    paper.save()
    paper.clearRect(0, 0, SIZE, SIZE)
    chart.draw(paper, {x, z, scale, w:SIZE, h:SIZE, mini:true})
    paper.restore()
    paper.save()
    paper.translate(C, C)
    for (const m of chart.marks()) {
      const dx = (m.x - x) * scale, dy = (m.z - z) * scale, r = dx * dx + dy * dy
      if (r > 17 * 17 && r < 76 * 76) mark(paper, m, dx, dy)
    }
    // Stamp the cached brass before the bearing. Otherwise a waypoint
    // exactly on a brass wind point can disappear behind the engraving.
    paper.drawImage(rim, -C, -C, SIZE, SIZE)
    if (pin) bearing(paper, (pin.x - x) * scale, (pin.z - z) * scale)
    paper.restore()
  }
  return {update, reset}
}
