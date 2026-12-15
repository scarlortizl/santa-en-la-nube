import * as T from 'three'
import type { setting } from './cityProfiles'
type Parent = T.Object3D
type Tools = {
  group: (p: Parent, x?: number, y?: number, z?: number) => T.Group
  mesh: (p: Parent, g: T.BufferGeometry, c: number, x: number, y: number, z: number) => T.Mesh
  box: (
    p: Parent,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r?: number,
  ) => T.Mesh
  orb: (p: Parent, c: number, x: number, y: number, z: number, w: number, h?: number, d?: number) => T.Mesh
  tube: (p: Parent, c: number, r: number, points: number[][]) => T.Mesh
  halo: (p: Parent, x: number, y: number, z: number, d: number, c?: number) => T.Sprite
  batch: (p: T.Group) => void
  random: () => number
}
const tau = Math.PI * 2,
  amber = -0xffcc66,
  ivory = 0xffe5bd
export function skyline(scene: T.Scene, model: T.Group, art: ReturnType<typeof setting>, tools: Tools) {
  const { group, mesh, box, orb, tube, halo, batch, random } = tools
  const { terrain, landmark, wall, trim, water, tropical, seed, variant } = art
  const high = terrain === 'sierra',
    hills = high || terrain === 'valle'
  const sky = document.createElement('canvas')
  sky.width = 128
  sky.height = 512
  const c = sky.getContext('2d')!,
    gradient = c.createLinearGradient(0, 0, 0, 460)
  const twilight = high
    ? ['#081332', '#443573', '#df807e']
    : tropical
      ? ['#021c3c', '#146586', '#ffa080']
      : ['#071531', '#284579', '#e6a17a']
  gradient.addColorStop(0, twilight[0])
  gradient.addColorStop(0.27, twilight[1])
  gradient.addColorStop(0.59, twilight[2])
  gradient.addColorStop(1, '#1e3652')
  c.fillStyle = gradient
  c.fillRect(0, 0, 128, 512)
  const bg = new T.CanvasTexture(sky)
  bg.colorSpace = T.SRGBColorSpace
  scene.background = bg
  scene.fog = new T.Fog(0x556299, 12, 51)
  function cylinder(
    p: Parent,
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    n = 16,
  ) {
    return mesh(p, new T.CylinderGeometry(top, r, h, n), color, x, y, z)
  }
  function beam(
    p: Parent,
    col: number,
    x: number,
    y: number,
    xx: number,
    yy: number,
    z: number,
    width: number,
  ) {
    box(p, col, (x + xx) / 2, (y + yy) / 2, z, width, Math.hypot(xx - x, yy - y), width).rotation.z =
      -Math.atan2(xx - x, yy - y)
  }
  const lowPoly = new T.SphereGeometry(1, 12, 8)
  function hill(x: number, z: number, r: number, h: number, color: number) {
    mesh(model, lowPoly, color, x, -0.3, z).scale.set(r, h, r * 0.44)
  }
  // Cordillera, cerros y ventanas en capas para conservar paralaje al girar.
  for (let i = -6; i <= 6; i++) {
    const x = i * 5.6,
      h = (high ? 7.4 : hills ? 5.2 : 2) + random() * (high ? 4 : 2.3)
    const snowLine = high && i % 2 === 0
    if (high) {
      cylinder(model, 0x364573, x, h * 0.5, -24, 7, h, 0.24, 8)
      if (snowLine) cylinder(model, 0xf9e5ce, x, h * 0.901, -24, 1.59, h * 0.205, 0.2, 8)
    } else hill(x, -24, 6, h, 0x2c5064)
    if (hills) hill(x + 1, -18, 5.8, h * 0.68, 0x17405c)
  }
  for (let i = 0; i < 105; i++) {
    const light = mesh(model, lowPoly, -0xfff2c3, random() * 52 - 26, 3 + random() * 11, -25)
    light.scale.setScalar(0.012 + random() * 0.028)
  }
  orb(model, -0xffedbc, -1.7, 7.45, -19, 0.67)
  halo(model, -1.7, 7.45, -18, 4.7, 0xffddb1)
  const homes = [0xef825c, 0xf2b43d, 0x3ac5c4, 0x2f67a3, 0xd65872, 0xffdda4]
  for (let i = -17; i <= 17; i++) {
    const x = i * 1.24,
      h = 1 + random() * (terrain === 'plaza' || landmark === 'torres' ? 5.9 : 3.6)
    const z = -15 + random() * 2
    const col = i % 2 ? 0x173854 : 0x1d4a67
    box(model, col, x, h / 2, z, 1.12, h, 1.1)
    for (let j = 0; j < 3; j++)
      for (let k = 0.4; k < h - 0.16; k += 0.44)
        if (random() > 0.49)
          box(model, random() > 0.3 ? amber : -0xa4e8ef, x - 0.31 + 0.31 * j, k, z + 0.57, 0.15, 0.18, 0.04)
    if (terrain === 'plaza') cylinder(model, trim, x, h + 0.32, z, 0.83, 0.7, 0.1, 4).rotation.y = Math.PI / 4
  }
  if (water) {
    box(model, 0x086981, 0, -0.093, -8, 52, 0.135, 10)
    for (let i = 0; i < 190; i++) {
      const col = [-0xffbb64, -0x39d4cd, -0xff8c82, -0x96eff9][i % 4]
      box(model, col, random() * 25 - 12.5, -0.017, -3.6 - random() * 8, 0.09 + random() * 0.7, 0.008, 0.022)
    }
  }
  const marker = group(model, -4.12, 0, -9.2)
  if (landmark === 'malecón' || landmark === 'faro' || landmark === 'puerto') {
    const peak = landmark === 'malecón' ? 3.05 : 1.6
    hill(-4.7, -10, 4.8, peak + 0.6, 0x105d52)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 10 - j; i++) {
        const x = (i - 4.5 + j * 0.5) * 0.75
        const y = 0.34 + j * (peak / 5)
        const z = 2.3 - j * 0.39
        box(marker, homes[(i * 3 + j + seed) % 6], x, y, z, 0.71, 0.66, 0.76)
        box(marker, 0x863448, x, y + 0.34, z, 0.76, 0.065, 0.8)
        for (const s of [-1, 1]) box(marker, amber, x + s * 0.16, y + 0.06, z + 0.39, 0.115, 0.177, 0.033)
      }
    for (let i = 0; i < 5; i++)
      cylinder(
        marker,
        i % 2 ? 0x185dbb : ivory,
        0,
        peak + 0.23 + 0.46 * i,
        0,
        0.49 - 0.035 * i,
        0.47,
        0.46 - 0.035 * i,
      )
    cylinder(marker, 0x173b62, 0, peak + 2.3, 0, 0.53, 0.14)
    cylinder(marker, amber, 0, peak + 2.63, 0, 0.28, 0.55)
    cylinder(marker, 0x1b3051, 0, peak + 3, 0, 0.45, 0.33, 0)
    halo(marker, 0, peak + 2.64, 0.37, 2.35)
  }
  if (
    landmark === 'agujas' ||
    landmark === 'catedral' ||
    landmark === 'cúpulas' ||
    landmark === 'campanario'
  ) {
    const blue = landmark === 'cúpulas',
      gothic = landmark === 'agujas'
    const stone = gothic ? 0xa9a3b5 : 0xe3b378
    box(marker, stone, 0, 1.6, 0, 3.25, 3.2, 1.88)
    for (const s of [-1, 1]) {
      const height = landmark === 'campanario' && s === 1 ? 2.8 : 4.06
      const x = s * 1.29
      box(marker, stone, x, height / 2, 0.56, 0.91, height, 1.3)
      for (let j = 0; j < 4; j++) {
        box(marker, ivory, x, 0.86 + j * 0.94, 0.56, 1.02, 0.093, 1.43)
        for (const side of [-1, 1])
          box(marker, amber, x + 0.17 * side, 0.49 + j * 0.92, 1.23, 0.135, 0.5, 0.04)
      }
      if (blue) orb(marker, trim, x, height, 0.55, 0.62, 0.86, 0.62)
      else cylinder(marker, trim, x, height + (gothic ? 1 : 0.49), 0.55, 0.7, gothic ? 2.1 : 1, 0.03, 8)
      cylinder(marker, amber, x, height + (gothic ? 2.1 : 1.06), 0.55, 0.031, 0.46)
    }
    for (let i = -2; i <= 2; i++) box(marker, amber, 0.29 * i, 1.2, 1, 0.14, 1.34, 0.04)
    orb(marker, amber, 0, 2.54, 1, 0.38, 0.38, 0.063)
    if (blue) orb(marker, trim, 0, 3.46, 0, 1.05, 1.42, 1.06)
    else cylinder(marker, trim, 0, 3.7, 0.05, 1.46, 1.12, 0, 4).rotation.y = Math.PI / 4
  }
  if (landmark === 'hierro') {
    for (const side of [-1, 1]) {
      const p = (t: number) => side * (0.064 + 1.82 * (1 - t) ** 2.8)
      for (let i = 0; i < 17; i++) {
        const a = i / 17,
          b = (i + 1) / 17
        beam(marker, 0xc78739, p(a), 6.4 * a, p(b), 6.4 * b, 0, 0.14)
        beam(marker, amber, p(a), 6.4 * a, -p(b), 6.4 * b, 0.07, 0.032)
      }
      for (const y of [1.63, 2.92, 5.82])
        box(marker, amber, 0, y, 0, Math.abs(p(y / 6.4)) * 2 + 0.49, 0.13, 0.38)
    }
    halo(marker, 0, 6.4, 0, 1.7)
  }
  if (landmark === 'obelisco' || landmark === 'torres') {
    const twin = landmark === 'torres'
    for (const x of twin ? [-0.75, 0.75] : [0]) {
      cylinder(
        marker,
        twin ? 0x216587 : ivory,
        x,
        2.71,
        0,
        twin ? 0.86 : 0.54,
        5.42,
        twin ? 0.79 : 0.32,
        4,
      ).rotation.y = Math.PI / 4
      cylinder(marker, amber, x, 5.68, 0, twin ? 0.76 : 0.33, 0.54, twin ? 0.72 : 0, 4).rotation.y =
        Math.PI / 4
      if (twin) for (let i = 0; i < 13; i++) box(marker, amber, x, 0.4 + i * 0.39, 0.61, 0.84, 0.047, 0.04)
    }
  }
  if (landmark === 'puente' || landmark === 'viaducto' || landmark === 'muelle') {
    box(marker, ivory, 2, 1.32, 0, 19, 0.23, 1)
    for (let j = -2; j <= 2; j++) {
      const x = j * 3.6
      box(marker, 0x774951, x, 0.64, 0, 0.37, 1.37, 0.85)
      if (landmark === 'muelle') continue
      box(marker, ivory, x, 2.95, 0, 0.18, 3.56, 0.37)
      for (let i = -4; i <= 4; i++) beam(marker, amber, x, 4.63, x + i * 0.433, 1.43, 0.22, 0.026)
    }
  }
  if (landmark === 'cerro' || landmark === 'volcán') {
    if (landmark === 'cerro') {
      hill(-4.4, -10, 3.5, 5.8, 0x194955)
      box(marker, ivory, 0, 5.76, 0, 0.19, 1.28, 0.19)
      box(marker, ivory, 0, 6.07, 0, 1.22, 0.12, 0.12)
    } else {
      cylinder(marker, 0x834451, 0, 3, 0, 4.3, 6, 0.63, 12)
      cylinder(marker, 0xffefec, 0, 5.3, 0, 1.53, 1.42, 0.63, 12)
    }
  }
  if (landmark === 'arco') {
    box(marker, ivory, 0, 3.71, 0, 5, 0.97, 1.08)
    for (let i = -1; i <= 1; i++) {
      mesh(marker, new T.TorusGeometry(0.71, 0.17, 6, 20, Math.PI), ivory, i * 1.48, 2.7, 0)
      box(marker, ivory, i * 1.48 - 0.74, 1.44, 0, 0.36, 2.89, 1.04)
    }
    box(marker, ivory, 2.22, 1.46, 0, 0.36, 2.92, 1.04)
  }
  // La maqueta del malecón cambia con la parada, sin representar viviendas reales.
  if (landmark === 'malecón') {
    const stop = group(model, -1.8, 0, -4.8)
    if (art.place === 'Torre Morisca') {
      box(stop, ivory, 0, 1.74, 0, 0.89, 3.5, 1)
      for (const y of [1.45, 2.61, 3.53]) box(stop, trim, 0, y, 0, 1.13, 0.14, 1.2)
      cylinder(stop, trim, 0, 3.96, 0, 0.72, 0.94, 0.06, 8)
      orb(stop, amber, 0, 3.07, 0.52, 0.34, 0.34, 0.05)
      beam(stop, trim, 0, 3.07, 0, 3.32, 0.61, 0.046)
      beam(stop, trim, 0, 3.07, 0.19, 3.03, 0.61, 0.043)
    } else if (art.place === 'Parque Centenario') {
      cylinder(stop, ivory, 0, 1.57, 0, 0.27, 3.14, 0.22, 12)
      box(stop, trim, 0, 0.32, 0, 0.92, 0.63, 0.92)
      orb(stop, amber, 0, 3.19, 0, 0.26)
    }
  }
  const wheelX = landmark === 'malecón' ? -8.6 : -5.1
  const wheel = group(scene, wheelX, 3.25, -12)
  if (landmark === 'malecón' || landmark === 'muelle') {
    for (const s of [-1, 1]) beam(model, ivory, wheelX, 3.25, wheelX + s * 1.23, 0, -12, 0.16)
    for (const r of [2.27, 2.39]) mesh(wheel, new T.TorusGeometry(r, 0.046, 6, 72), amber, 0, 0, 0)
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24,
        x = 2.33 * Math.cos(a),
        y = 2.33 * Math.sin(a)
      beam(wheel, -0xffe8bc, 0, 0, x, y, 0, 0.018)
      box(wheel, i % 2 ? -0xef5b50 : -0x5affde, x, y, 0.024, 0.2, 0.22, 0.17)
    }
    batch(wheel)
  }
  // Plaza en primer plano y portales con tejas o toldos según la ciudad.
  const paving = tropical ? 0x95715e : high ? 0x89767d : 0x897579
  box(model, paving, 0, -0.24, 3, 46, 0.46, 12.3)
  for (let i = -5; i <= 5; i++) {
    box(model, 0x695362, i * 1.07, 0, 0, 0.018, 0.006, 11)
    box(model, 0x695362, 0, 0, i * 0.88, 15, 0.006, 0.014)
  }
  for (let i = 0; i < 4; i++) box(model, 0xc79166, 0, 0.032, -2.84 + i * 0.13, 18, 0.064, 0.106)
  for (let i = -13; i <= 13; i++) {
    const x = i * 0.49
    box(model, 0x875334, x, 0.39, -2.56, 0.071, 0.77, 0.071)
    if (i % 3 === 0) box(model, amber, x, 0.8, -2.56, 0.09, 0.09, 0.09)
  }
  box(model, 0xbe835a, 0, 0.71, -2.56, 14, 0.085, 0.095)
  const door = group(model, 2.65, 0, -1.62)
  box(door, wall, 0, 1.56, 0, 3.1, 3.13, 2.51)
  box(door, trim, 0, 3.17, 0, 3.41, 0.22, 2.74)
  box(door, ivory, 0, 3.32, 0, 3.56, 0.12, 2.89)
  if (hills || terrain === 'plaza') {
    cylinder(door, trim, 0, 3.79, 0, 2.38, 0.87, 0.62, 4).rotation.y = Math.PI / 4
    box(door, trim, 1, 4, 0, 0.43, 1.07, 0.52)
    box(door, ivory, 1, 4.55, 0, 0.55, 0.13, 0.61)
  } else {
    for (let i = 0; i < 11; i++)
      box(door, i % 2 ? ivory : trim, i * 0.29 - 1.45, 2.65, 1.55, 0.29, 0.11, 0.94).rotation.x = 0.35
    for (let i = 0; i < 13; i++) box(door, trim, i * 0.25 - 1.48, 3.65, 1.24, 0.052, 0.63, 0.075)
    box(door, trim, 0, 3.96, 1.24, 3.05, 0.074, 0.084)
  }
  for (const x of [-0.69, 0.71]) {
    const entry = x < 0
    box(door, ivory, x, entry ? 1.14 : 1.5, 1.27, 1.19, entry ? 2.32 : 1.32, 0.19)
    box(door, entry ? 0x11524b : amber, x, entry ? 1.07 : 1.49, 1.39, 1, entry ? 2.14 : 1.09, 0.11)
    if (entry) {
      box(door, 0x093832, x, 0.58, 1.46, 0.78, 0.85, 0.06)
      orb(door, 0xf7ae45, x + 0.31, 1.02, 1.51, 0.061)
      mesh(door, new T.TorusGeometry(0.286, 0.084, 8, 32), 0x18804a, x, 1.56, 1.5)
      for (let i = 0; i < 9; i++)
        orb(
          door,
          i % 2 ? amber : 0xe6312f,
          x + 0.26 * Math.cos(i * 0.7),
          1.56 + 0.26 * Math.sin(i * 0.7),
          1.576,
          0.049,
        )
      box(door, ivory, x, 0.115, 1.78, 1.54, 0.22, 1.13, 0.04)
    } else {
      box(door, trim, x, 1.5, 1.48, 0.072, 1.15, 0.06)
      box(door, trim, x, 1.5, 1.48, 1.12, 0.07, 0.06)
      box(door, trim, x, 0.83, 1.46, 1.34, 0.16, 0.31)
    }
  }
  for (let i = 0; i < 19; i++) {
    const x = i * 0.18 - 1.62,
      y = 3.15 - 0.23 * Math.cos(x * 1.9)
    orb(door, [amber, -0xff7260, -0x9cffd2][i % 3], x, y, 1.51, 0.056)
    if (i % 4 === 0) halo(door, x, y, 1.59, 0.42)
  }
  if (tropical || terrain === 'bahía') {
    for (const x of [-4.45, 5.15]) {
      const top = x - 0.26
      tube(model, 0x874539, 0.139, [
        [x, 0, -1.9],
        [x + 0.11, 1.9, -1.9],
        [top, 4.85, -1.9],
      ])
      for (let i = 0; i < 11; i++) {
        const frond = group(model, top, 4.85, -1.9)
        frond.rotation.y = i * 2.4
        for (let j = 0; j < 4; j++) {
          const a = 0.64 - j * 0.4 - (i % 3) * 0.32
          const leaf = mesh(
            frond,
            lowPoly,
            i % 2 ? 0x076749 : 0x168157,
            0.21 + j * 0.41,
            0.15 + j * 0.16 - 0.11 * j * j + (i % 3) * 0.26,
            0,
          )
          leaf.scale.set(0.39, 0.057, 0.18)
          leaf.rotation.z = a
        }
      }
      for (let j = 0; j < 25; j++)
        orb(
          model,
          j % 3 ? amber : -0xff7f49,
          x + 0.18 * Math.cos(j * 1.5),
          j * 0.148,
          0.19 * Math.sin(j * 1.5) - 1.9,
          0.039,
        )
    }
  }
  // Macetas, contraventanas y adornos en relieve en el umbral.
  for (const side of [-1, 1]) {
    box(door, trim, 0.71 + side * 0.635, 1.5, 1.44, 0.147, 1.2, 0.105)
    for (let j = 0; j < 7; j++)
      box(door, wall, 0.71 + side * 0.635, 1.07 + j * 0.144, 1.5, 0.14, 0.042, 0.036)
  }
  box(door, 0x8d4036, 0.71, 0.7, 1.61, 1.08, 0.28, 0.24)
  for (let i = 0; i < 8; i++) {
    const x = 0.22 + i * 0.14
    orb(door, 0x095543, x, 0.88, 1.65, 0.13, 0.14, 0.13)
    orb(door, i % 2 ? 0xf24840 : ivory, x, 0.97 + Math.sin(i) * 0.05, 1.71, 0.076)
  }
  for (const x of [-1.49, 1.49]) box(door, ivory, x, 1.45, 1.29, 0.125, 2.91, 0.16)
  if (landmark === 'hierro') {
    box(door, trim, 0.71, 1.97, 1.78, 1.23, 0.09, 0.69)
    for (let i = 0; i < 9; i++)
      box(door, i % 2 ? 0xac1337 : ivory, 0.16 + i * 0.14, 2.13, 1.81, 0.14, 0.09, 0.65).rotation.x = 0.3
  }
  const boat = group(scene, 0, 0, -6)
  if (water) {
    box(boat, ivory, 0, 0.124, 0, 1.3, 0.22, 0.36)
    box(boat, trim, 0, 0.276, 0, 1.11, 0.13, 0.38)
    box(boat, ivory, 0, 0.87, 0, 0.026, 1.49, 0.026)
    const sail = new T.Shape()
    sail.moveTo(-0.6, 0.39)
    sail.lineTo(-0.04, 0.4)
    sail.lineTo(-0.04, 1.54)
    sail.closePath()
    mesh(boat, new T.ShapeGeometry(sail), ivory, 0, 0, 0)
    halo(boat, 0, 1.58, 0, 0.45)
  }
  const cable = group(scene)
  if (terrain === 'valle' || terrain === 'sierra') {
    beam(model, 0x282640, -12, 6.45, 10, 3.15, -7.7, 0.026)
    box(cable, trim, 0, -0.52, 0, 0.8, 0.62, 0.55, 0.09)
    box(cable, amber, 0, -0.47, 0.285, 0.66, 0.24, 0.03)
    box(cable, 0x233546, 0, -0.136, 0, 0.037, 0.27, 0.034)
  }
  const direction = variant % 2 ? 1 : -1
  return {
    bg,
    draw(t: number) {
      wheel.rotation.z = 0.095 * t
      boat.position.x = -4.7 + direction * 2.45 * Math.sin(0.35 * t)
      boat.rotation.z = 0.064 * Math.cos(t * 2)
      const x = 5.2 * Math.sin(0.27 * t + (seed % 6))
      cable.position.set(x, 4.65 - 0.15 * x, -7.7)
    },
  }
}
