import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { GuardState } from './GuardScene'

export function guardModel(el: HTMLCanvasElement, current: () => { moving: boolean; state: GuardState }) {
  const renderer = new T.WebGLRenderer({
    canvas: el,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 40)
  camera.position.set(0, 0.48, 8.6)
  camera.lookAt(0, 0, 0)
  const gold = new T.MeshStandardMaterial({ color: 0xf6aa35, metalness: 0.52, roughness: 0.28 })
  const enamel = new T.MeshStandardMaterial({ color: 0x007555, metalness: 0.26, roughness: 0.26 })
  const ribbon = new T.MeshStandardMaterial({ color: 0xffda75, metalness: 0.28, roughness: 0.31 })
  const box = new T.MeshStandardMaterial({ color: 0xc30b30, roughness: 0.4 })
  const gleam = new T.MeshBasicMaterial({ color: 0xffe499 })
  const shield = new T.Group(),
    gift = new T.Group(),
    orbit = new T.Group()
  scene.add(shield, gift, orbit)
  function put(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(g, m)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  const crest = new T.Shape()
  crest.moveTo(0, 1.54)
  crest.bezierCurveTo(0.5, 1.22, 1.06, 1.18, 1.31, 1.15)
  crest.bezierCurveTo(1.39, -0.21, 1.21, -1.04, 0, -1.61)
  crest.bezierCurveTo(-1.21, -1.04, -1.39, -0.21, -1.31, 1.15)
  crest.bezierCurveTo(-1.06, 1.18, -0.5, 1.22, 0, 1.54)
  const plate = new T.ExtrudeGeometry(crest, {
    depth: 0.16,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 4,
  })
  put(shield, plate, gold)
  put(shield, plate, enamel, 0, 0, 0.16).scale.set(0.9, 0.91, 0.94)
  put(shield, plate, gold, 0, 0, 0.31).scale.set(0.8, 0.81, 0.25)
  put(shield, plate, enamel, 0, 0, 0.35).scale.set(0.78, 0.79, 0.54)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 0.56 - i * 0.34
      put(shield, new T.SphereGeometry(0.045, 8, 6), ribbon, side * (1.16 - 0.36 * (i / 4) ** 2), y, 0.33)
    }
  }
  const gem = new T.OctahedronGeometry(0.105)
  for (let i = 0; i < 3; i++)
    put(shield, gem, gleam, (i - 1) * 0.28, 0.83, 0.52).scale.set(0.68, i === 1 ? 1.38 : 0.72, 1)
  function block(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    put(gift, new RoundedBoxGeometry(w, h, d, 2, 0.041), m, x, y, z)
  }
  block(box, 0, 0, 0, 1.13, 0.9, 0.89)
  block(box, 0, 0.39, 0, 1.23, 0.23, 0.97)
  block(ribbon, 0, 0.02, 0, 0.16, 0.99, 1)
  block(gold, 0, 0.07, 0, 1.16, 0.13, 0.92)
  for (const s of [-1, 1]) {
    const bow = put(gift, new T.TorusGeometry(0.188, 0.048, 9, 28), gold, s * 0.18, 0.61, 0)
    bow.scale.set(1.25, 0.63, 1)
    bow.rotation.z = s * 0.49
  }
  gift.position.set(0, -0.19, 1.03)
  const ring = new T.TorusGeometry(2.06, 0.012, 6, 120)
  for (const s of [-1, 1]) {
    const o = put(orbit, ring, gold)
    o.rotation.set(1.12, 0.17, s * 0.52, 'ZYX')
    const orb = put(o, gem, gleam, 2.06 * s)
    orb.scale.setScalar(0.76)
  }
  for (let i = 0; i < 48; i++) {
    const a = i * 2.4,
      r = 1.7 + (i % 9) * 0.14
    put(orbit, gem, gleam, Math.sin(a) * r, Math.cos(a) * r, Math.sin(2 * a) * 0.63).scale.setScalar(
      0.1 + (i % 5) * 0.04,
    )
  }
  scene.add(new T.HemisphereLight(0xfffaef, 0x8badc1, 1.65))
  for (const [x, y, z, color, intensity] of [
    [4, 6, 4, 0xfff5d6, 3.1],
    [-5, 3, -3, 0x6fffe6, 3.5],
    [-2, -4, 2, 0xffb469, 1.1],
  ]) {
    const sun = new T.DirectionalLight(color, intensity)
    sun.position.set(x, y, z)
    scene.add(sun)
  }
  let raf = 0,
    visible = false,
    time = 0,
    last = 0,
    aim = 0,
    yaw = 0,
    disposed = false
  function wake() {
    if (!disposed && visible && !raf) raf = requestAnimationFrame(draw)
  }
  function draw(now: number) {
    raf = 0
    if (!visible) return
    const { moving, state } = current()
    if (moving && now - last < 30) {
      wake()
      return
    }
    const delta = Math.min(0.05, (now - last) / 1000)
    last = now
    if (moving) time += delta * (state === 'scan' ? 5 : 1)
    yaw += (aim - yaw) * 0.12
    shield.rotation.set(-0.08, 0.22 * Math.sin(time) + yaw, 0.04 * Math.sin(time * 0.7))
    shield.position.y = 0.09 * Math.sin(1.8 * time)
    gift.position.y = shield.position.y - 0.15 + 0.065 * Math.cos(1.8 * time)
    gift.rotation.set(0.18, 0.48 * Math.cos(0.93 * time) + yaw, 0.04)
    enamel.color.set(state === 'alert' ? 0x8f182d : state === 'safe' ? 0x079760 : 0x006e5a)
    orbit.rotation.z = 0.17 * time
    renderer.render(scene, camera)
    if (moving) wake()
  }
  const size = new ResizeObserver(() => {
    if (!el.clientWidth || !el.clientHeight) return
    camera.aspect = el.clientWidth / el.clientHeight
    camera.position.z = 8.25 / Math.min(1, camera.aspect)
    camera.updateProjectionMatrix()
    renderer.setSize(el.clientWidth, el.clientHeight, false)
    wake()
  })
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })
  view.observe(el)
  size.observe(el)
  const pointer = (e: PointerEvent) => {
    aim = e.type === 'pointerleave' ? 0 : (e.offsetX / el.clientWidth - 0.5) * 0.92
  }
  el.addEventListener('pointermove', pointer)
  el.addEventListener('pointerleave', pointer)
  return {
    wake,
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      size.disconnect()
      view.disconnect()
      el.removeEventListener('pointermove', pointer)
      el.removeEventListener('pointerleave', pointer)
      const shapes = new Set<T.BufferGeometry>()
      scene.traverse((o) => {
        if (o instanceof T.Mesh) shapes.add(o.geometry)
      })
      shapes.forEach((g) => g.dispose())
      for (const m of [gold, ribbon, box, enamel, gleam]) m.dispose()
      renderer.dispose()
    },
  }
}
