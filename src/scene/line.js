// 체결 라인 3D. 네 대씩 두 줄로 선 설비를 한 화면에 담고, 고른 설비로 다가간다
import { Group, Matrix4, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { DARK, createHall, haze, studio } from './hall'
import { BOX, createStations } from './station'

// 뒷줄이 멀어서 작아 보이는 만큼 간격을 넓혀, 화면에서는 두 줄의 칸이 맞는다
const ROWS = [
  { z: -3.3, pitch: 2.62 },
  { z: 0, pitch: 2.12 }
]
const LENS = 24
const LOOK = new Vector3(0, 1.33, -1.35)
const FROM = new Vector3(0, Math.sin(0.56), Math.cos(0.56)) // LOOK에서 카메라 쪽 방향. 32도 내려다본다
const HALF = { width: 4.9, height: 2.33 } // LOOK에서 잰, 설비가 차지하는 크기의 절반
const CLOSE = { from: new Vector3(0.35, 2.05, 2.42), to: new Vector3(0, 1.36, 0), lens: 43 }
const ENTRY = { from: new Vector3(-6.4, 1.7, 5.6), to: new Vector3(0.6, 1.2, -1.6), lens: 34, shift: 0 }
const FRAME = 30 // 카메라가 멈춰 있을 때 프레임 사이 간격(ms)
const SLOW = { gap: 80, count: 12 } // 프레임 간격이 이보다 긴 일이 이만큼 쌓이면 부담을 줄인다

const glide = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
const copy = ({ from, to, lens, shift }) => ({ from: from.clone(), to: to.clone(), lens, shift })

let entered = false // 바닥에서 올라오는 첫 등장은 페이지를 연 뒤 한 번만 보여 준다

/** calm이면 움직임 없이 바뀐 결과만 그린다. onSettle은 카메라가 자리를 잡을 때마다 부른다 */
export function createLine(canvas, { names, calm, onSettle }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setClearColor(DARK)

  const camera = new PerspectiveCamera(LENS, 1, 0.3, 60)
  const size = { width: 1, height: 1, label: 0, card: 0 }
  let view = null // 지금 카메라가 보는 곳
  let travel = null // 옮겨 가는 중이면 { start, end, time, at }
  let focused = null
  let frame = 0
  let visible = true
  let last = 0
  let still = calm
  let slow = 0

  const places = names.map((_, i) => {
    const { z, pitch } = ROWS[i >> 2]
    return new Matrix4().makeTranslation(((i & 3) - 1.5) * pitch, 0, z)
  })
  const scene = new Scene()
  scene.fog = haze()
  const environment = studio(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.55
  const hall = createHall()
  const { bodies, fixed, stations } = createStations(places, names, request)
  // 바닥에 비친 모습. 건물과 설비를 뒤집어 바닥 아래에 한 번 더 그린다
  const mirror = new Group()
  mirror.scale.y = -1
  mirror.add(...[...hall.reflected, ...bodies].map((mesh) => Object.assign(mesh.clone(), { castShadow: false, receiveShadow: false })))
  scene.add(hall.group, mirror, ...bodies, ...fixed, ...stations.map((s) => s.group))

  function overview() {
    const { width, height, label } = size
    const reach = Math.max(HALF.width / width, HALF.height / (height - label * 2)) * height
    const distance = reach / Math.tan((LENS * Math.PI) / 360)
    return { from: FROM.clone().multiplyScalar(distance).add(LOOK), to: LOOK.clone(), lens: LENS, shift: 0 }
  }
  function target() {
    if (focused === null) return overview()
    const at = new Vector3().setFromMatrixPosition(places[focused])
    return { from: CLOSE.from.clone().add(at), to: CLOSE.to.clone().add(at), lens: CLOSE.lens, shift: size.card / 2 }
  }
  function aim({ from, to, lens, shift }) {
    const { width, height } = size
    camera.fov = lens
    camera.aspect = width / height
    camera.position.copy(from)
    camera.lookAt(to)
    camera.setViewOffset(width, height, shift, 0, width, height)
    camera.updateMatrixWorld()
  }
  function settle() {
    view = target()
    travel = null
    aim(view)
    onSettle?.()
  }
  function move(time) {
    const { start, end } = travel
    const t = still ? 1 : (time - (travel.at ??= time)) / travel.time
    if (t >= 1) return settle()
    const k = glide(t)
    view.from.lerpVectors(start.from, end.from, k)
    view.to.lerpVectors(start.to, end.to, k)
    view.lens = start.lens + (end.lens - start.lens) * k
    view.shift = start.shift + (end.shift - start.shift) * k
    aim(view)
  }

  /** 그래픽 성능이 낮으면 해상도를 먼저 낮추고, 그래도 느리면 움직임을 멈춘다. 상태는 계속 갱신된다 */
  function lighten(gap) {
    slow = Math.max(0, slow + (gap > SLOW.gap ? 1 : -1))
    if (slow < SLOW.count) return
    slow = 0
    if (renderer.getPixelRatio() > 1) renderer.setPixelRatio(1)
    else still = true
  }

  let running = false // 바로 앞 프레임에 이어서 그리는 중인지
  function draw(time) {
    frame = 0
    const gap = time - last
    if (!travel && gap < FRAME) return request()
    if (running) lighten(gap)
    last = time
    if (travel) move(time)
    const delta = Math.min(0.05, gap / 1000)
    let busy = Boolean(travel)
    for (const station of stations) {
      const change = station.step(delta, time, still)
      if (change.moved) renderer.shadowMap.needsUpdate = true
      busy ||= change.moved || change.live
    }
    renderer.render(scene, camera)
    running = busy
    if (busy) request()
  }
  function request() {
    if (!frame && view && visible && !document.hidden) frame = requestAnimationFrame(draw)
  }
  // 보이지 않는 동안에는 그리지 않는다. 옮겨 가던 카메라는 바로 도착한 것으로 친다
  function onVisibility() {
    running = false
    if (travel && (!visible || document.hidden)) settle()
    request()
  }
  const onScreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    onVisibility()
  })
  onScreen.observe(canvas)
  document.addEventListener('visibilitychange', onVisibility)

  /** 전체 보기에서 설비가 차지하는 자리(px). 이름표와 누르는 영역을 여기에 맞춘다 */
  function boxes() {
    aim(overview())
    const point = new Vector3()
    return places.map((place) => {
      const xs = []
      const ys = []
      for (const x of [-BOX.x, BOX.x]) {
        for (const y of [0, BOX.y]) {
          for (const z of [-BOX.z, BOX.z]) {
            point.set(x, y, z).applyMatrix4(place).project(camera)
            xs.push(((point.x + 1) / 2) * size.width)
            ys.push(((1 - point.y) / 2) * size.height)
          }
        }
      }
      const [left, top] = [Math.min(...xs), Math.min(...ys)]
      return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }
    })
  }

  return {
    update(states) {
      states.forEach((state, i) => stations[i].apply(state))
      renderer.shadowMap.needsUpdate = true
      request()
    },
    /** label은 위아래에 비워 둘 이름표 높이, card는 가까이 볼 때 오른쪽에 뜨는 설명 칸의 폭 */
    resize(width, height, { label, card }) {
      Object.assign(size, { width, height, label, card })
      renderer.setSize(width, height, false)
      const layout = boxes()
      if (!view && !entered && !still) {
        view = copy(ENTRY)
        travel = { start: copy(ENTRY), end: target(), time: 1800 }
      } else if (travel) travel.end = target()
      else settle()
      entered = true
      request()
      return layout
    },
    /** 번호를 주면 그 설비로 다가가고 null이면 전체 보기로 돌아간다 */
    focus(index) {
      focused = index
      travel = { start: copy(view), end: target(), time: 900 }
      request()
    },
    dispose() {
      view = null // 글꼴처럼 늦게 도착한 것이 다시 그리게 하지 않는다
      cancelAnimationFrame(frame)
      onScreen.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      scene.traverse(({ geometry, material }) => {
        geometry?.dispose()
        material?.map?.dispose()
        material?.roughnessMap?.dispose()
        material?.dispose()
      })
      environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // 화면을 오갈 때 WebGL 자리가 쌓이지 않게 바로 돌려준다
    }
  }
}
