// 공장 바닥과 뒷벽, 조명. 설비 상태와 상관없이 한 번만 만든다
import {
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene
} from 'three'
import { assembly, block, drawing, glow, paint } from './kit'

export const DARK = '#14171b'
export const haze = () => new Fog(DARK, 16, 36)

/** 긴 천장등이 걸린 어두운 방. 금속과 바닥에 비치는 빛은 여기서 온다 */
export function studio(renderer) {
  const room = new Scene()
  const walls = new Mesh(new BoxGeometry(40, 14, 40), new MeshBasicMaterial({ color: '#0d1014', side: BackSide }))
  walls.position.y = 5
  room.add(walls)
  const strip = new BoxGeometry(0.7, 0.1, 26)
  const light = new MeshBasicMaterial({ color: new Color('#dfe9f5').multiplyScalar(9) })
  for (const x of [-12, -6, 0, 6, 12]) {
    const lamp = new Mesh(strip, light)
    lamp.position.set(x, 9, -4)
    room.add(lamp)
  }
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(room, 0.02)
  pmrem.dispose()
  for (const part of [walls.geometry, walls.material, strip, light]) part.dispose()
  return target
}

const TILE = 1024
function concrete() {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const texture = drawing(TILE, TILE, (pen) => {
    pen.fillStyle = '#7d7d7d'
    pen.fillRect(0, 0, TILE, TILE)
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [random() * TILE, random() * TILE, 40 + random() * 150]
      const tone = random() > 0.5 ? 255 : 0
      const cloud = pen.createRadialGradient(x, y, 0, x, y, r)
      cloud.addColorStop(0, `rgb(${tone} ${tone} ${tone} / 4%)`)
      cloud.addColorStop(1, `rgb(${tone} ${tone} ${tone} / 0%)`)
      pen.fillStyle = cloud
      // 가장자리에서 이어지도록 반대편에도 그린다
      for (const dx of [-TILE, 0, TILE]) {
        for (const dy of [-TILE, 0, TILE]) {
          pen.setTransform(1, 0, 0, 1, dx, dy)
          pen.fillRect(x - r, y - r, r * 2, r * 2)
        }
      }
    }
    pen.setTransform(1, 0, 0, 1, 0, 0)
    for (let i = 0; i < 9000; i++) {
      pen.fillStyle = random() > 0.5 ? 'rgb(255 255 255 / 7%)' : 'rgb(0 0 0 / 9%)'
      pen.fillRect(random() * TILE, random() * TILE, 1.5, 1.5)
    }
    pen.fillStyle = 'rgb(0 0 0 / 55%)' // 줄눈
    pen.fillRect(0, 0, TILE, 3)
    pen.fillRect(0, 0, 3, TILE)
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(12, 10)
  return texture
}

/** 기둥이 늘어선 깊은 건물. 먼 창은 안개에 묻히지 않고 거리만큼만 어둡게 칠한다 */
function building() {
  const steel = paint('#39414a', 0.6, 0.2)
  const pane = glow('#4d6785', { fog: false })
  const a = assembly()
  a.add(paint('#20252b', 0.8), new BoxGeometry(60, 12, 0.3), [0, 6, -27])
  for (let x = -26.07; x < 27; x += 1.14 + (Math.round((x + 26.07) / 1.5) % 2 ? 0.72 : 0)) {
    for (let k = 0; k < 4; k++) a.add(pane, new PlaneGeometry(1.06, 1.3), [x, 3.6 + k * 1.4, -26.8])
  }
  for (let z = -5.6; z > -26; z -= 5.6) {
    for (const x of [-14.6, -7.3, 7.3, 14.6]) {
      for (const dz of [-0.2, 0.2]) a.add(steel, block(0.46, 9, 0.07, 0.01, 1), [x, 4.5, z + dz])
      a.add(steel, new BoxGeometry(0.07, 9, 0.36), [x, 4.5, z])
      a.add(steel, block(0.8, 0.06, 0.8, 0.01, 1), [x, 0.03, z])
    }
    a.add(steel, new BoxGeometry(34, 0.5, 0.2), [0, 7.4, z])
  }
  return a.repeat([new Matrix4()])
}

function ceilingLamps() {
  const a = assembly()
  const lamp = glow('#c9d8ea', { fog: false })
  for (const x of [-9, -3, 3, 9]) {
    for (let z = -4; z > -26; z -= 4.4) a.add(lamp, new BoxGeometry(0.3, 0.06, 2.4), [x, 7, z])
  }
  return a.repeat([new Matrix4()])
}

export function createHall() {
  const group = new Group()
  const reflected = building()

  const map = concrete()
  const grain = map.clone() // 같은 그림을 색이 아니라 거칠기 값으로 읽는다
  grain.colorSpace = NoColorSpace
  const floor = new Mesh(
    new PlaneGeometry(48, 40),
    // 살짝 비치게 두어 바닥 아래에 뒤집어 그린 설비가 반사처럼 보인다
    new MeshStandardMaterial({ color: '#474e57', map, roughness: 0.85, roughnessMap: grain, metalness: 0.1, transparent: true, opacity: 0.88 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  group.add(floor)

  // 통로 선
  const lane = new MeshStandardMaterial({ color: '#aeb7c1', roughness: 0.7, transparent: true, opacity: 0.5 })
  for (const [w, d, x, z] of [[11.4, 0.08, 0, 1.7], [0.08, 28, -5.7, -12.3], [0.08, 28, 5.7, -12.3], [11.4, 0.08, 0, -5.2]]) {
    const mark = new Mesh(new PlaneGeometry(w, d), lane)
    mark.rotation.x = -Math.PI / 2
    mark.position.set(x, 0.003, z)
    mark.receiveShadow = true
    group.add(mark)
  }

  group.add(...reflected, ...ceilingLamps())

  const key = new DirectionalLight('#fff6ea', 1.5)
  key.position.set(-7, 11, 6)
  key.target.position.set(0, 0, -1.6)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.radius = 4
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 2, far: 24 })
  const rim = new DirectionalLight('#b9d0ef', 1.1)
  rim.position.set(-1, 7, -9)
  group.add(key, key.target, rim, new HemisphereLight('#9db4cf', '#1a1d21', 0.35))
  return { group, reflected }
}
