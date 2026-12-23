// 장면을 짓는 데 함께 쓰는 재질과 조립 도구
import { CanvasTexture, Euler, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SRGBColorSpace, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const paint = (color, roughness = 0.5, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness })
/** 스스로 빛나는 표시등. 조명과 노출에 상관없이 지정한 색 그대로 보인다 */
export const glow = (color, options) => new MeshBasicMaterial({ color, toneMapped: false, ...options })
export const block = (w, h, d, radius = 0.02, segments = 2) => new RoundedBoxGeometry(w, h, d, segments, radius)

export function drawing(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  draw(canvas.getContext('2d'))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const matrix = new Matrix4()
const turn = new Quaternion()
const angle = new Euler()
const at = new Vector3()
const one = new Vector3(1, 1, 1)

/** 같은 재질의 부품을 한 덩어리로 합쳐 그리는 횟수를 줄인다 */
export function assembly() {
  const parts = new Map()
  return {
    add(material, geometry, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
      const piece = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      piece.applyMatrix4(matrix.compose(at.set(x, y, z), turn.setFromEuler(angle.set(rx, ry, rz)), one))
      parts.set(material, [...(parts.get(material) ?? []), piece])
    },
    /** 여러 곳에서 새 메시로 꺼내 쓰는 모형 */
    model() {
      const pieces = [...parts].map(([material, list]) => ({ material, geometry: mergeGeometries(list) }))
      return () => pieces.map(({ geometry, material }) => solid(new Mesh(geometry, material)))
    },
    /** 자리(places)마다 하나씩, 한 번에 그리는 메시 */
    repeat(places) {
      return [...parts].map(([material, list]) => {
        const mesh = new InstancedMesh(mergeGeometries(list), material, places.length)
        places.forEach((place, i) => mesh.setMatrixAt(i, place))
        return solid(mesh)
      })
    }
  }
}

const solid = (mesh) => Object.assign(mesh, { castShadow: true, receiveShadow: true })
