import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const ramp = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
const tau = Math.PI * 2
export type Exchange = 'coal' | 'missing' | 'other'

// Cinemática de evidencia. Solo recibe el tipo del incidente y el tiempo de reproducción.
export function switchModel(canvas: HTMLCanvasElement, kind: Exchange) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(1.7, window.devicePixelRatio))
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 60)
  const metal = (color: number, metalness = 0.2, roughness = 0.31) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const gold = metal(0xffc14c, 0.53, 0.23),
    ruby = metal(0xc90b27),
    edge = metal(0xdb2036),
    jade = metal(0x004238),
    dark = metal(0x14242c)
  const sparkle = new T.MeshBasicMaterial({ color: 0xffef99 })
  const mint = new T.MeshBasicMaterial({ color: 0x86ffc4 })
  const group = (parent: T.Object3D) => {
    const obj = new T.Group()
    parent.add(obj)
    return obj
  }
  const add = (parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const obj = new T.Mesh(g, m)
    parent.add(obj)
    obj.position.set(x, y, z)
    return obj
  }
  const box = (parent: T.Object3D, m: T.Material, w: number, h: number, d: number, y: number) =>
    add(parent, new RoundedBoxGeometry(w, h, d, 3, 0.047), m, 0, y)
  const base = group(scene),
    present = group(scene),
    lid = group(present),
    pile = group(scene)
  const disk = (radius: number, height: number, y: number, mat: T.Material) =>
    add(base, new T.CylinderGeometry(radius, radius, height, 96), mat, 0, y)
  disk(1.63, 0.23, -0.18, jade)
  disk(1.65, 0.06, -0.05, gold)
  disk(1.55, 0.06, 0.005, dark)
  disk(1.36, 0.017, 0.042, gold)
  disk(1.33, 0.024, 0.042, jade)
  const studs = new T.OctahedronGeometry(0.047)
  for (let j = 0; j < 36; j++) {
    let a = (j * tau) / 36
    add(base, studs, sparkle, 1.62 * Math.cos(a), -0.18, 1.62 * Math.sin(a))
  }
  box(present, ruby, 1.49, 1.19, 1.32, 0.615)
  box(present, gold, 0.23, 1.225, 1.35, 0.613)
  box(present, gold, 1.52, 1.22, 0.225, 0.61)
  box(lid, edge, 1.62, 0.298, 1.45, 0)
  box(lid, gold, 0.24, 0.32, 1.468, 0)
  box(lid, gold, 1.64, 0.32, 0.24, 0)
  for (const s of [-1, 1]) {
    const bow = add(lid, new T.TorusGeometry(0.266, 0.068, 12, 48), gold, s * 0.265, 0.34)
    bow.scale.set(1.2, 0.67, 1)
    bow.rotation.z = s * 0.49
    const tail = add(lid, new RoundedBoxGeometry(0.19, 0.078, 0.68, 3, 0.032), gold, 0.32 * s, 0.21, 0.22)
    tail.rotation.y = 0.82 * s
  }
  add(lid, new T.SphereGeometry(0.143, 20, 14), gold, 0, 0.266)
  const rockMat = new T.MeshStandardMaterial({
    color: 0x232235,
    metalness: 0.25,
    roughness: 0.68,
    flatShading: true,
  })
  const ember = new T.MeshBasicMaterial({ color: 0xff6823 })
  // Las piezas caen en distintos instantes, rebotan y forman el montón.
  const stones = [
    [-0.47, 0.43, 0.28, 0.49],
    [0.48, 0.45, 0.21, 0.51],
    [-0.13, 0.51, -0.49, 0.55],
    [0.09, 1, 0.08, 0.53],
    [-0.84, 0.23, -0.21, 0.24],
    [0.15, 0.22, 0.84, 0.27],
    [0.83, 0.21, -0.49, 0.21],
    [-0.64, 0.18, 0.74, 0.19],
    [0.41, 0.21, -0.8, 0.18],
  ].map(([x, y, z, r], i) => {
    const geometry = new T.IcosahedronGeometry(r, 1),
      pos = geometry.attributes.position
    for (let j = 0; j < pos.count; j++) {
      let u = pos.getX(j),
        v = pos.getY(j),
        w = pos.getZ(j)
      const f = 0.93 + 0.18 * Math.sin(u * 16 + v * 9 + w * 7 + i)
      pos.setXYZ(j, u * f * 1.08, v * f, w * f)
    }
    geometry.computeVertexNormals()
    const rock = add(pile, geometry, rockMat)
    return { rock, x, y, z }
  })
  const loops = [0, 1, 2].map((i) => {
    const hoop = add(scene, new T.TorusGeometry(1.62 + i * 0.27, 0.012, 6, 100), i === 0 ? sparkle : mint)
    return hoop
  })
  const bits = Array.from({ length: 84 }, (_, i) =>
    add(scene, studs, i % 4 === 0 ? mint : i % 3 === 0 ? ember : sparkle),
  )
  const sun = new T.DirectionalLight(0xffedcb, 3.65)
  sun.position.set(3, 5, 4)
  const rim = new T.DirectionalLight(0x90ffd3, 4.6)
  rim.position.set(-4, 3, -4)
  const flash = new T.PointLight(0xa1ff71, 0, 6)
  flash.position.set(0, 1.86, 1.75)
  const fire = new T.PointLight(0xff5214, 0, 2.6)
  fire.position.set(0, 0.46, 0.92)
  scene.add(sun, rim, new T.HemisphereLight(0xfcf8ff, 0xbb7790, 1.6), flash, fire)
  const resize = () => {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function draw(t: number) {
    const theft = kind === 'missing'
    const inView = ramp(t, 0, 0.63),
      open = ramp(t, 1.21, 2.21),
      lift = ramp(t, 1.68, 2.71)
    const energy = Math.sin(Math.PI * ramp(t, 1.12, 3.37))
    const pulse = 1 + 0.05 * Math.sin(t * 8) * energy
    base.rotation.y = t * 0.3
    present.position.set(
      theft ? 1.1 * lift : 0,
      0.06 + Math.sin(t * 2.25) * 0.049 + (theft ? 2.7 : 1.31) * lift,
      0,
    )
    present.rotation.set(-0.24 * lift, 0.42 + 0.27 * Math.sin(2.1 * t) + lift * tau, lift * 0.43)
    present.scale.setScalar(Math.max(0.001, pulse * (1 - lift) * (0.45 + 0.55 * inView)))
    present.visible = lift < 1
    lid.position.set(theft ? 0 : -open * 0.65, 1.21 + (theft ? 0 : 1.22 * open), 0)
    lid.rotation.z = theft ? 0 : open * 0.61
    flash.intensity = energy * 10
    fire.intensity = kind === 'coal' ? ramp(t, 2.42, 3.31) * (1.2 + 0.22 * Math.cos(8 * t)) : 0
    pile.visible = kind === 'coal' && t > 2.05
    if (pile.visible)
      stones.forEach(({ rock, x, y, z }, i) => {
        const a = T.MathUtils.clamp((t - 2.05 - 0.074 * i) / 0.72, 0, 1),
          bounce = Math.max(0, t - 2.77 - 0.074 * i)
        rock.visible = a > 0
        rock.position.set(
          x * (1.77 - 0.77 * a),
          y + (1 - a * a) * (2.54 - y) + 0.28 * Math.abs(Math.sin(bounce * 15)) * Math.exp(-5 * bounce),
          z * a,
        )
        rock.rotation.set(i * 3 + 4 * (1 - a), i + 3 * a, i * 0.34)
        rock.scale.setScalar(ramp(a, 0, 0.39))
      })
    loops.forEach((o, i) => {
      o.position.y = 0.08 + energy * (0.82 + i * 0.28)
      o.rotation.set(
        Math.PI * 0.5 + 0.24 * energy * Math.cos(t * 4 + i),
        energy * 0.49 * Math.sin(t * 3 + i),
        0,
      )
      o.scale.setScalar(energy)
      o.visible = energy > 0.025
    })
    bits.forEach((o, i) => {
      const q = (i * 0.618 + t * 0.32) % 1,
        ang = i * 2.4 + t * (1.25 + 3 * energy),
        r = 0.91 + q * (0.54 + energy * 1.49)
      o.position.set(Math.cos(ang) * r, 0.06 + q * (1.12 + 2.45 * energy), Math.sin(ang) * r)
      const size = Math.sin(q * Math.PI) * (0.41 + 0.72 * energy)
      o.scale.set(size, size * (i % 3 ? 1.5 : 2.97), size)
      o.rotation.y = ang
    })
    const d = (8.45 + 0.68 * (1 - inView) + 0.62 * energy) * Math.max(1, 0.9 / camera.aspect)
    const angle = 0.28 * Math.sin(t * 0.85) - 0.24
    camera.position.set(d * Math.sin(angle), 3.41 + energy, d * Math.cos(angle))
    camera.lookAt(0, 1.05 + 0.41 * energy, 0)
    renderer.render(scene, camera)
  }
  return {
    draw,
    dispose() {
      observer.disconnect()
      const resources = new Set<T.Material | T.BufferGeometry>([
        gold,
        ruby,
        edge,
        jade,
        dark,
        sparkle,
        mint,
        rockMat,
        ember,
      ])
      scene.traverse((n) => {
        if (n instanceof T.Mesh) {
          resources.add(n.geometry)
          resources.add(n.material)
        }
      })
      resources.forEach((v) => v.dispose())
      renderer.dispose()
    },
  }
}
