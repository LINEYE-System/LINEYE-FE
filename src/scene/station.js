// 체결 설비. 움직이지 않는 몸체는 8대를 한 번에 그리고, 상태에 따라 바뀌는 부분만 한 대씩 만든다
import {
  AdditiveBlending,
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  PlaneGeometry,
  RingGeometry,
  Shape,
  SpotLight,
  TubeGeometry,
  Vector2,
  Vector3
} from 'three'
import { assembly, block, drawing, glow, paint } from './kit'

// tokens.css의 --lamp-*와 같은 뜻. 어두운 장면에서 켜진 등으로 보이도록 밝기만 올렸다
const LIGHT = { ok: '#35c47e', info: '#5a9bf5', bad: '#ff4a40', warn: '#ffa928' }
const SIGN = { bad: '#d2332d', warn: '#b26a00' } // 번호판 바탕. 흰 글자가 읽히는 밝기
const WORK = { ok: '#fff3e2', info: '#cfe0ff', bad: LIGHT.bad } // 작업등
const ARC = { done: '#2b62b5', now: '#0f3f8f', rest: '#b4bcc6', bad: '#e0332c' } // 흰 제품 위의 진행 고리
const CELL = { done: '#8ea3bb', now: '#ffffff', rest: '#363d46', bad: LIGHT.bad } // 보 앞면의 진행 눈금

const TOP = 0.86 // 작업대 윗면
const PART_TOP = TOP + 0.2 // 제품 윗면
const PART_Z = 0.12
const SIDE = { L: -0.27, R: 0.27 }
export const BOX = { x: 0.8, y: 2.74, z: 0.6 } // 설비 한 대의 크기. 좌우와 앞뒤는 절반 값

// 단계별 스핀들 높이와 회전 속도(rad/s). 나사는 단계가 나아갈수록 내려간다
const REST = { y: 0.12, spin: 0 }
const POSE = [
  { y: 0.05, spin: 2 },
  { y: 0.025, spin: 14 },
  { y: 0.006, spin: 8 },
  { y: 0, spin: 3 }
]

const LAMPS = ['bad', 'warn', 'ok', 'info'] // 경광등 위에서부터
const LAMP_X = 0.62
const LAMP_Z = -0.36
const lampY = (key) => 2.3625 + (LAMPS.length - 1 - LAMPS.indexOf(key)) * 0.095

const cylinder = (top, bottom, height, sides = 32) => new CylinderGeometry(top, bottom, height, sides)
const flat = (geometry) => geometry.rotateX(-Math.PI / 2)

/** 모서리가 둥근 판. 바닥이 y=0에 놓인다 */
function plate(w, d, r, height, bevel = 0.012) {
  const [x, y] = [w / 2, d / 2]
  const shape = new Shape()
  shape.moveTo(-x + r, -y)
  shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  const options = { depth: height - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 10 }
  return flat(new ExtrudeGeometry(shape, options).translate(0, 0, bevel))
}

export function createStations(places, names, onReady) {
  const material = {
    body: paint('#c9cfd5', 0.42),
    panel: paint('#b3bac2', 0.5),
    dark: paint('#252a30', 0.5, 0.2),
    black: paint('#0b0d10', 0.25),
    steel: paint('#a5aeb8', 0.28, 0.9),
    blue: paint('#2560b8', 0.35),
    housing: paint('#e3e7ea', 0.45),
    tray: paint('#4a525c', 0.6)
  }
  const bodies = body(material).repeat(places)
  const models = moving(material)
  const zone = zoneLight()
  return {
    bodies,
    fixed: [...lampShades().repeat(places), plates(places, names, onReady)],
    stations: places.map((place) => station(place, models, zone))
  }
}

/** 받침대, 기둥, 보 */
function body({ body, panel, dark, black, steel, blue }) {
  const a = assembly()
  a.add(dark, new BoxGeometry(1.36, 0.1, 0.96), [0, 0.05, 0])
  a.add(body, block(1.48, 0.64, 1.08, 0.035, 3), [0, 0.42, 0])
  for (const side of [-1, 1]) {
    a.add(panel, block(0.67, 0.54, 0.03, 0.012), [side * 0.355, 0.42, 0.54])
    a.add(dark, block(0.022, 0.22, 0.03, 0.008), [side * 0.07, 0.46, 0.565])
  }
  for (let i = 0; i < 6; i++) a.add(dark, new BoxGeometry(0.34, 0.014, 0.01), [0.42, 0.24 + i * 0.03, 0.556])
  a.add(dark, new BoxGeometry(1.42, 0.05, 1.04), [0, 0.765, 0])
  a.add(steel, block(1.56, 0.07, 1.16, 0.014), [0, TOP - 0.035, 0])

  for (const x of [-0.65, 0.65]) {
    a.add(body, block(0.2, 1.12, 0.3, 0.03, 3), [x, TOP + 0.55, -0.36])
    a.add(dark, new BoxGeometry(0.07, 0.86, 0.02), [x, TOP + 0.48, -0.205])
    a.add(steel, block(0.26, 0.04, 0.36, 0.01), [x, TOP + 0.02, -0.36])
  }
  a.add(dark, new BoxGeometry(1.12, 0.5, 0.04), [0, TOP + 0.6, -0.46])
  a.add(body, block(1.56, 0.36, 0.44, 0.045, 4), [0, 2, -0.32])
  a.add(black, block(1.42, 0.25, 0.03, 0.012), [0, 2, -0.095])
  a.add(blue, new BoxGeometry(1.562, 0.03, 0.442), [0, 1.85, -0.32])
  a.add(dark, block(1.2, 0.07, 0.24), [0, 2.2, -0.36])

  // 머리가 좌우로 움직이는 축
  a.add(dark, block(1.1, 0.16, 0.06, 0.01), [0, 1.66, -0.24])
  for (const y of [1.61, 1.71]) a.add(steel, cylinder(0.014, 0.014, 1.1, 12), [0, y, -0.2], [0, 0, Math.PI / 2])

  // 나사 공급기
  const bowl = [[0.03, 0], [0.09, 0], [0.13, 0.09], [0.14, 0.09], [0.105, -0.01], [0.09, -0.02], [0, -0.02]]
  a.add(dark, cylinder(0.075, 0.09, 0.12), [-0.58, TOP + 0.06, 0.3])
  a.add(steel, new LatheGeometry(bowl.map(([x, y]) => new Vector2(x, y)), 32), [-0.58, TOP + 0.14, 0.3])

  // 제품 받침이 앞뒤로 다니는 레일
  for (const x of [-0.34, 0.34]) a.add(steel, new BoxGeometry(0.05, 0.02, 1), [x, TOP + 0.01, 0])

  a.add(steel, cylinder(0.016, 0.016, 0.14, 12), [LAMP_X, 2.24, LAMP_Z])
  a.add(dark, cylinder(0.06, 0.06, 0.03), [LAMP_X, 2.3, LAMP_Z])
  a.add(dark, cylinder(0.05, 0.06, 0.03), [LAMP_X, 2.71, LAMP_Z])
  return a
}

/** 꺼진 경광등. 켜진 칸은 설비마다 그 위에 겹쳐 그린다 */
function lampShades() {
  const shade = { bad: '#4a2624', warn: '#4a3a1e', ok: '#1f3d30', info: '#22344d' }
  const a = assembly()
  for (const key of LAMPS) a.add(paint(shade[key], 0.25), cylinder(0.055, 0.055, 0.088), [LAMP_X, lampY(key), LAMP_Z])
  return a
}

function moving({ body, dark, black, steel, blue, housing, tray }) {
  const head = assembly()
  head.add(dark, block(0.3, 0.3, 0.05, 0.015), [0, 1.66, -0.16])
  head.add(body, block(0.17, 0.46, 0.14), [0, 1.62, -0.06])
  head.add(body, block(0.22, 0.29, 0.22, 0.04, 4), [0, 1.565, PART_Z])
  head.add(blue, block(0.224, 0.05, 0.224, 0.02, 3), [0, 1.49, PART_Z])
  head.add(dark, cylinder(0.085, 0.085, 0.14), [0, 1.77, PART_Z])
  for (let i = 0; i < 4; i++) head.add(dark, cylinder(0.096, 0.096, 0.014), [0, 1.73 + i * 0.032, PART_Z])
  head.add(steel, cylinder(0.062, 0.062, 0.08), [0, 1.41, PART_Z])
  head.add(steel, cylinder(0.05, 0.028, 0.1), [0, 1.32, PART_Z])
  const cable = [[0, 1.8, PART_Z], [0.01, 2.06, PART_Z - 0.02], [0.08, 2.27, -0.12], [0.15, 2.18, -0.3], [0.16, 1.9, -0.34]]
  head.add(black, new TubeGeometry(new CatmullRomCurve3(cable.map((p) => new Vector3(...p))), 32, 0.02, 10))

  const bit = assembly()
  bit.add(steel, cylinder(0.017, 0.017, 0.2, 6), [0, 0.13, 0])
  bit.add(blue, block(0.05, 0.04, 0.012, 0.004), [0.02, 0.2, 0]) // 도는 것이 보이도록 한쪽에만 붙인 조각

  const nest = assembly()
  nest.add(dark, block(1.06, 0.05, 0.56, 0.012), [0, TOP + 0.045, 0])
  for (const x of [-0.505, 0.505]) nest.add(steel, block(0.06, 0.1, 0.18, 0.01), [x, TOP + 0.1, 0])

  const part = assembly()
  part.add(tray, plate(0.96, 0.42, 0.09, 0.07), [0, TOP + 0.07, 0])
  part.add(housing, plate(0.94, 0.4, 0.085, 0.07), [0, TOP + 0.13, 0])
  part.add(tray, plate(0.2, 0.24, 0.03, 0.012, 0.004), [0, PART_TOP - 0.008, 0])

  const screw = assembly()
  screw.add(steel, cylinder(0.05, 0.056, 0.022), [0, 0.015, 0])
  screw.add(steel, cylinder(0.068, 0.068, 0.008), [0, 0.004, 0])
  screw.add(black, cylinder(0.022, 0.022, 0.002, 6), [0, 0.0265, 0])

  return {
    head: head.model(),
    bit: bit.model(),
    nest: nest.model(),
    part: part.model(),
    screw: screw.model(),
    // 확인 선: 나사 머리에 긋는 쪽과 제품에 긋는 쪽
    inner: new BoxGeometry(0.036, 0.004, 0.014).translate(0.042, 0.028, 0),
    outer: new BoxGeometry(0.045, 0.003, 0.014).translate(0.098, 0.002, 0),
    arcs: [0, 1, 2, 3].map((i) => flat(new RingGeometry(0.13, 0.165, 20, 1, Math.PI / 2 - (i + 1) * (Math.PI / 2) + 0.09, Math.PI / 2 - 0.18))),
    spot: flat(new RingGeometry(0.185, 0.215, 48)),
    lamp: cylinder(0.057, 0.057, 0.09),
    edge: new BoxGeometry(1.5, 0.018, 0.006),
    sign: new BoxGeometry(0.46, 0.25, 0.01),
    cell: new BoxGeometry(0.17, 0.045, 0.006),
    zone: flat(new PlaneGeometry(2, 2.3))
  }
}

const zoneLight = () =>
  drawing(256, 294, (pen) => {
    const pool = pen.createRadialGradient(128, 147, 40, 128, 147, 170)
    pool.addColorStop(0, 'rgb(255 255 255 / 70%)')
    pool.addColorStop(1, 'rgb(255 255 255 / 12%)')
    pen.fillStyle = pool
    pen.fillRect(8, 8, 240, 278)
    pen.strokeStyle = '#fff'
    pen.lineWidth = 5
    pen.strokeRect(8, 8, 240, 278)
  })

/** 보 앞면의 설비 번호 */
function plates(places, names, onReady) {
  const [w, h] = [256, 96]
  const font = '600 84px "IBM Plex Sans KR", sans-serif'
  let pen
  const write = () => {
    pen.clearRect(0, 0, w, h * names.length)
    Object.assign(pen, { font, fillStyle: '#eef3f8', textBaseline: 'middle' })
    names.forEach((name, i) => pen.fillText(name, 4, h * (i + 0.54)))
  }
  const texture = drawing(w, h * names.length, (context) => {
    pen = context
    write()
  })
  document.fonts.load(font, names.join('')).then(() => {
    write()
    texture.needsUpdate = true
    onReady()
  })
  const letters = glow('#ffffff', { map: texture, transparent: true, depthWrite: false })
  const a = assembly()
  names.forEach((_, i) => {
    const plane = new PlaneGeometry(0.44, 0.165)
    const { uv } = plane.attributes
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / names.length)
    const { x, z } = new Vector3().setFromMatrixPosition(places[i])
    a.add(letters, plane, [x - 0.465, 2, z - 0.074])
  })
  const [mesh] = a.model()()
  mesh.castShadow = mesh.receiveShadow = false
  mesh.renderOrder = 1 // 번호판 바탕보다 나중에
  return mesh
}

/** 상태를 주면(apply) 목표 자세가 바뀌고, 프레임마다(step) 조금씩 따라간다 */
function station(place, model, zoneMap) {
  const group = new Group()
  group.applyMatrix4(place)
  const put = (geometry, material, [x, y, z] = [0, 0, 0], parent = group) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const assemble = (pieces, parent = group) => {
    const holder = new Group()
    holder.add(...pieces())
    parent.add(holder)
    return holder
  }

  const head = assemble(model.head)
  const bit = assemble(model.bit, head)
  bit.position.set(0, PART_TOP + 0.02, PART_Z)
  const shuttle = assemble(model.nest)
  const part = assemble(model.part, shuttle)

  const linePaint = { OK: glow('#2f6fd0'), NOK: glow('#e0332c') }
  const screws = Object.fromEntries(
    Object.entries(SIDE).map(([side, x]) => {
      const seat = new Group()
      seat.position.set(x, PART_TOP, 0)
      part.add(seat)
      return [side, { screw: assemble(model.screw, seat), inner: put(model.inner, linePaint.OK, undefined, seat), outer: put(model.outer, linePaint.OK, undefined, seat) }]
    })
  )

  const ring = new Group()
  ring.position.set(0, PART_TOP + 0.006, PART_Z)
  group.add(ring)
  const arcs = model.arcs.map((geometry) => put(geometry, glow(ARC.rest), undefined, ring))
  const cells = [0, 1, 2, 3].map((i) => put(model.cell, glow(CELL.rest), [-0.11 + i * 0.2, 2.065, -0.078]))

  const spot = put(model.spot, glow(LIGHT.bad, { transparent: true }), [0, PART_TOP + 0.006, PART_Z])
  const sign = put(model.sign, glow(SIGN.bad, { transparent: true }), [-0.48, 2, -0.083])
  const zone = put(model.zone, glow(LIGHT.bad, { map: zoneMap, transparent: true, depthWrite: false, blending: AdditiveBlending }), [0, 0.006, 0.12])
  const lamp = put(model.lamp, glow(LIGHT.ok))
  const edge = put(model.edge, lamp.material, [0, TOP - 0.035, 0.582])

  const work = new SpotLight('#ffffff', 0, 7, 0.44, 0.75, 1.4)
  work.position.set(0, 3.6, 1.9)
  work.target.position.set(0, 0.8, 0.05)
  group.add(work, work.target)

  const goal = { x: 0, z: PART_Z, light: 0, ...REST }
  const now = { ...goal }
  let state = {}

  return {
    group,
    apply(next) {
      state = next
      const { lamp: lit, working, side, step, fault } = next
      const failed = !working && fault?.step >= 0 ? fault.step : -1
      const aim = side ?? fault?.side
      Object.assign(goal, POSE[working ? step : -1] ?? REST, {
        x: next.arriving ? 0 : SIDE[aim] ?? 0,
        z: next.arriving ? -0.95 : PART_Z,
        light: working ? 34 : lit === 'bad' ? 30 : 0
      })

      lamp.visible = edge.visible = Boolean(lit)
      if (lit) {
        lamp.material.color.set(LIGHT[lit])
        lamp.position.set(LAMP_X, lampY(lit), LAMP_Z)
        work.color.set(WORK[lit])
      }

      const reached = working ? step : failed
      const tone = (i) => (i > reached ? 'rest' : i < reached ? 'done' : failed >= 0 ? 'bad' : 'now')
      ring.visible = reached >= 0 && Boolean(aim)
      ring.position.x = SIDE[aim] ?? 0
      arcs.forEach((arc, i) => arc.material.color.set(ARC[tone(i)]))
      cells.forEach((cell, i) => cell.material.color.set(CELL[tone(i)]))

      part.visible = Boolean(next.marks)
      for (const [key, { screw, inner, outer }] of Object.entries(screws)) {
        const result = next.marks?.[key]
        inner.visible = outer.visible = Boolean(result)
        if (result) inner.material = outer.material = linePaint[result]
        inner.rotation.y = result === 'NOK' ? -0.35 : 0.8
        outer.rotation.y = 0.8
        screw.position.y = result ? 0 : 0.05
      }

      zone.visible = sign.visible = Boolean(fault)
      spot.visible = Boolean(fault?.side)
      if (fault) {
        spot.position.x = SIDE[fault.side] ?? 0
        spot.material.color.set(LIGHT[fault.tone])
        zone.material.color.set(LIGHT[fault.tone])
        sign.material.color.set(SIGN[fault.tone])
      }
    },
    /** moved는 자리가 바뀌는 중, live는 제자리에서 돌거나 깜빡이는 중. 하나라도 참이면 다음 프레임도 그린다 */
    step(delta, time, still) {
      const ease = still ? 1 : 1 - Math.exp(-delta * 5)
      let moved = false
      for (const key of Object.keys(goal)) {
        const gap = goal[key] - now[key]
        now[key] += gap * ease
        if (Math.abs(gap) > 0.002) moved = true
      }
      head.position.set(now.x, now.y, 0)
      shuttle.position.z = now.z
      work.intensity = now.light
      if (!still) bit.rotation.y -= now.spin * delta
      const screw = state.working && state.step >= 0 && screws[state.side]?.screw
      if (screw) {
        screw.position.y = Math.min(0.05, now.y)
        screw.rotation.y = bit.rotation.y
      }
      // 아직 아무도 접수하지 않은 이상은 깜빡인다
      const blink = state.flash && !still
      const shine = blink ? 0.62 + 0.38 * Math.cos((time / 1000) * Math.PI * 1.4) : 1
      zone.material.opacity = 0.5 * shine
      sign.material.opacity = shine
      return { moved, live: blink || (!still && now.spin > 0.05) }
    }
  }
}
