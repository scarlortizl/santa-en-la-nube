import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ease } from './geo'

type Node = T.Object3D
const tau = Math.PI * 2
const gold = 0xffb633,
  cream = 0xffeed5,
  red = 0xd61932,
  leather = 0x30192b,
  green = 0x006959
const step = (x: number, start: number, span: number) => ease((x - start) / span)
export function diorama(el: HTMLCanvasElement, city: string) {
  const renderer = new T.WebGLRenderer({
    canvas: el,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(1.65, window.devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.1, 64)
  scene.background = new T.Color('#06213a')
  scene.fog = new T.FogExp2('#0e3652', 0.032)
  const materials = new Map<number, T.Material>()
  const ball = new T.SphereGeometry(1, 20, 15)
  const ring = new T.TorusGeometry(1, 0.078, 8, 32)
  const shapes = new Set<T.BufferGeometry>([ball, ring])
  const mats = new Set<T.Material>()
  const textures: T.Texture[] = []
  let seed = 38 + city.charCodeAt(0)
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function place<O extends Node>(parent: Node, obj: O, x: number, y: number, z: number) {
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function group(parent: Node, x = 0, y = 0, z = 0) {
    return place(parent, new T.Group(), x, y, z)
  }
  function mesh(parent: Node, g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    shapes.add(g)
    if (!materials.has(c)) {
      const mat =
        c < 0
          ? new T.MeshBasicMaterial({ color: -c })
          : new T.MeshStandardMaterial({
              color: c,
              roughness: c === gold ? 0.32 : 0.68,
              metalness: c === gold ? 0.28 : 0,
            })
      materials.set(c, mat)
      mats.add(mat)
    }
    return place(parent, new T.Mesh(g, materials.get(c)!), x, y, z)
  }
  function orb(parent: Node, c: number, x: number, y: number, z: number, r: number, h = r, d = r) {
    const o = mesh(parent, ball, c, x, y, z)
    o.scale.set(r, h, d)
    return o
  }
  function box(
    parent: Node,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    return mesh(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function tube(parent: Node, c: number, r: number, points: number[][]) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    return mesh(parent, new T.TubeGeometry(curve, Math.max(10, points.length * 2), r, 8, false), c, 0, 0, 0)
  }
  function hoop(parent: Node, c: number, x: number, y: number, z: number, r: number) {
    const o = mesh(parent, ring, c, x, y, z)
    o.scale.setScalar(r)
    return o
  }
  // Agrupa objetos fijos del mismo material para reducir las llamadas a la GPU.
  function batch(parent: T.Group) {
    parent.updateWorldMatrix(true, true)
    const inverse = parent.matrixWorld.clone().invert()
    const buckets = new Map<T.Material, T.BufferGeometry[]>()
    const old: T.Mesh[] = []
    parent.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
      if (!buckets.has(o.material)) buckets.set(o.material, [])
      buckets.get(o.material)!.push(g)
      old.push(o)
    })
    for (const m of old) m.removeFromParent()
    for (const [material, geos] of buckets) {
      const g = mergeGeometries(geos)
      geos.forEach((part) => part.dispose())
      shapes.add(g)
      parent.add(new T.Mesh(g, material))
    }
  }
  function glowTexture() {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!,
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.28, '#ffffff85')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    const t = new T.CanvasTexture(c)
    textures.push(t)
    return t
  }
  const glow = glowTexture()
  function halo(parent: Node, x: number, y: number, z: number, d: number, c = 0xffb439) {
    const m = new T.SpriteMaterial({
      map: glow,
      color: c,
      transparent: true,
      opacity: 0.65,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    mats.add(m)
    const s = place(parent, new T.Sprite(m), x, y, z)
    s.scale.setScalar(d)
    return s
  }
  function shadow(parent: Node, x: number, y: number, z: number, w: number, d: number) {
    const m = new T.MeshBasicMaterial({
      map: glow,
      color: 0x09213a,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    })
    const g = new T.PlaneGeometry(w, d)
    shapes.add(g)
    mats.add(m)
    const s = place(parent, new T.Mesh(g, m), x, y, z)
    s.rotation.x = -Math.PI / 2
    return s
  }
  function star(parent: Node, x: number, y: number, z: number, r: number) {
    const s = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        k = i % 2 ? r * 0.47 : r
      if (i === 0) s.moveTo(0, r)
      else s.lineTo(k * Math.sin(a), k * Math.cos(a))
    }
    s.closePath()
    const o = mesh(
      parent,
      new T.ExtrudeGeometry(s, {
        depth: r * 0.22,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      }),
      -0xffdc62,
      x,
      y,
      z,
    )
    halo(parent, x, y, z + 0.08, r * 5)
    return o
  }
  function present(parent: Node, c: number, x: number, y: number, z: number, size: number) {
    const gift = group(parent, x, y, z)
    box(gift, c, 0, 0, 0, 0.7, 0.59, 0.65, 0.045)
    box(gift, c, 0, 0.226, 0, 0.75, 0.17, 0.7, 0.036)
    box(gift, gold, 0, 0, 0, 0.114, 0.642, 0.71, 0.016)
    box(gift, gold, 0, 0, 0, 0.765, 0.642, 0.107, 0.012)
    for (const s of [-1, 1]) {
      tube(gift, gold, 0.038, [
        [0, 0.36, 0],
        [s * 0.18, 0.53, 0],
        [s * 0.27, 0.4, 0],
        [0, 0.35, 0],
      ])
    }
    orb(gift, gold, 0, 0.35, 0, 0.085)
    gift.scale.setScalar(size)
    return gift
  }
  const light = place(scene, new T.DirectionalLight(0xffeed3, 2.05), 4, 8, 5)
  scene.add(light.target)
  scene.add(new T.HemisphereLight(0xfff3ed, 0xc09bb0, 1.42))
  place(scene, new T.DirectionalLight(0x6dbdfa, 2.15), -5, 6, -5)
  place(scene, new T.PointLight(0xffae58, 11, 6), 1.3, 1.85, 0.1)
  const village = group(scene)
  box(village, 0xb6deef, 0, -0.23, 0, 90, 0.45, 64)
  // Barrio de juguete, ventanas, nieve, guirnaldas y faroles.
  for (let i = -13; i <= 13; i++) {
    const x = i * 1.4,
      h = 2 + random() * 6,
      z = -7 - random() * 10
    box(village, [0x103858, 0x123956, 0x174665][(i * i) % 3], x, h / 2, z, 1.32, h, 1.62)
    box(village, 0x78afbf, x, h, z, 1.4, 0.12, 1.74)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < h - 0.57; k += 0.49)
        if (random() > 0.55)
          box(
            village,
            random() > 0.5 ? -0xffcf74 : -0xf39448,
            x - 0.37 + j * 0.37,
            0.26 + k,
            z + 0.82,
            0.16,
            0.23,
            0.03,
          )
  }
  function house(x: number, z: number, wall: number, trim: number, scale: number) {
    const cabin = group(village, x, 0, z)
    cabin.scale.setScalar(scale)
    box(cabin, wall, 0, 1.58, 0, 3.35, 3.22, 3.1)
    box(cabin, trim, 0, 3.18, 0, 2.35, 2.35, 3.1).rotation.z = Math.PI / 4
    for (const sign of [-1, 1]) {
      const x = sign * 0.98
      box(cabin, trim, x, 4.03, 0, 2.92, 0.21, 3.82, 0.045).rotation.z = -sign * 0.79
      box(cabin, 0xe2f4ff, x, 4.17, 0, 2.97, 0.22, 3.93, 0.08).rotation.z = -sign * 0.79
      for (let i = 0; i < 12; i++) {
        const bulb = i % 3 === 0 ? -0xff6645 : i % 3 === 1 ? -0xffe291 : -0x49edc3
        orb(cabin, bulb, sign * i * 0.17, 4.83 - i * 0.17, 1.966, 0.058)
      }
    }
    box(cabin, trim, 1.14, 4.21, -0.52, 0.47, 1.62, 0.61)
    box(cabin, cream, 1.14, 5.03, -0.52, 0.58, 0.17, 0.73, 0.04)
    for (let i = 0; i < 20; i++) {
      box(cabin, trim, 0, 0.11 + i * 0.158, 1.56, 3.35, 0.016, 0.015)
    }
    box(cabin, cream, -0.55, 1.1, 1.62, 1.25, 2.28, 0.2, 0.09)
    box(cabin, green, -0.55, 1.04, 1.75, 1.054, 2.14, 0.16, 0.05)
    box(cabin, 0x015245, -0.55, 0.52, 1.85, 0.78, 0.66, 0.065, 0.025)
    orb(cabin, gold, -0.16, 1, 1.89, 0.075)
    for (let i = 0; i < 20; i++)
      orb(
        cabin,
        i % 2 ? 0x26844b : 0x0b5739,
        -0.55 + 0.28 * Math.cos((i * tau) / 20),
        1.51 + 0.28 * Math.sin((i * tau) / 20),
        1.89,
        0.087,
      )
    for (const s of [-1, 1]) orb(cabin, red, -0.55 + s * 0.1, 1.23, 2, 0.14, 0.092, 0.07)
    box(cabin, 0x46627e, -0.55, 0.083, 1.98, 1.76, 0.19, 0.78, 0.05)
    box(cabin, cream, -0.55, 0.18, 1.98, 1.77, 0.105, 0.8, 0.04)
    for (const [x, y, w, h] of [
      [0.79, 1.52, 0.89, 1.04],
      [0, 3.61, 0.84, 0.82],
    ]) {
      box(cabin, cream, x, y, 1.61, w + 0.2, h + 0.2, 0.17, 0.045)
      box(cabin, -0xffbf65, x, y, 1.71, w, h, 0.1)
      box(cabin, trim, x, y, 1.8, w, 0.057, 0.12)
      box(cabin, trim, x, y, 1.8, 0.051, h, 0.12)
      box(cabin, cream, x, y - h * 0.5 - 0.1, 1.77, w + 0.3, 0.12, 0.24, 0.035)
    }
    for (const dx of [-1.59, 1.59]) box(cabin, trim, dx, 1.58, 1.59, 0.17, 3.18, 0.18)
    return cabin
  }
  house(2.49, -2.62, 0x98603a, 0x84352a, 1.1)
  house(-3.55, -5.5, 0x264561, 0x73293a, 1.3)
  for (const x of [-6.4, 6.5]) house(x, -3.1, 0xad5845, 0x62293b, 1.2)
  function pine(x: number, z: number, height: number, festive = false) {
    const tree = group(village, x, 0, z)
    tree.scale.setScalar(height / 4.3)
    mesh(tree, new T.CylinderGeometry(0.17, 0.25, 0.9, 10), 0x703737, 0, 0.42, 0)
    for (let i = 0; i < 5; i++) {
      const y = 1.18 + i * 0.61,
        r = 1.24 - i * 0.201
      mesh(tree, new T.ConeGeometry(r, 1.75, 16), i % 2 ? green : 0x00544a, 0, y, 0)
      mesh(tree, new T.ConeGeometry(r * 0.94, 1.25, 16), 0xe6f7ff, 0, y + 0.028, 0)
      if (festive)
        for (let j = 0; j < 15 - i * 2; j++) {
          const a = (j * tau) / (15 - i * 2) + i * 0.5
          orb(
            tree,
            [-0xffc456, red, gold, -0xffefaf][j % 4],
            r * 0.975 * Math.cos(a),
            y - 0.71 + 0.04 * Math.sin(a * 3),
            r * 0.975 * Math.sin(a),
            0.083,
          )
        }
    }
    if (festive) star(tree, 0, 4.47, 0, 0.32)
  }
  pine(-2.56, -0.87, 4.14, true)
  for (const x of [-6, -4.5, -1.7, 0.49, 4.8, 5.8]) pine(x, -5 + random() * 2.4, 3 + random() * 3.2)
  for (let i = 0; i < 12; i++)
    orb(village, 0xc4dfef, -5 + i * 0.91, 0.1, -2.27, 0.83, 0.24 + random() * 0.25, 0.78)
  for (const x of [-3.6, 3.7]) {
    const z = 0.26
    mesh(village, new T.CylinderGeometry(0.054, 0.091, 2.28, 9), leather, x, 1.14, z)
    box(village, gold, x, 2.22, z, 0.44, 0.1, 0.44)
    box(village, -0xffda83, x, 2.46, z, 0.295, 0.44, 0.295)
    mesh(village, new T.ConeGeometry(0.41, 0.4, 4), leather, x, 2.88, z).rotation.y = Math.PI / 4
    halo(village, x, 2.48, z + 0.1, 1.4)
  }
  for (let i = 0; i < 3; i++)
    present(village, [red, 0x12988c, 0x983970][i], -2.85 + i * 0.56, 0.22, 0.09 + i * 0.25, 0.65).rotation.y =
      i * 0.35
  // Trineo lacado y patines de latón.
  const sled = group(village, -2.45, 0, 1.15)
  sled.rotation.y = 0.62
  for (const z of [-0.39, 0.39]) {
    tube(sled, gold, 0.045, [
      [-1, 0.12, z],
      [0.92, 0.12, z],
      [1.15, 0.27, z],
      [1.04, 0.43, z],
      [0.96, 0.37, z],
    ])
    for (const x of [-0.61, 0.58]) box(sled, gold, x, 0.31, z, 0.07, 0.37, 0.07)
    box(sled, 0x98132a, -0.07, 0.58, z, 1.69, 0.36, 0.1, 0.05)
    box(sled, gold, -0.07, 0.76, z, 1.71, 0.072, 0.114, 0.03)
  }
  box(sled, red, 0, 0.52, 0, 1.7, 0.25, 0.85, 0.08)
  box(sled, red, -0.78, 0.81, 0, 0.16, 0.74, 0.94, 0.06).rotation.z = 0.25
  present(sled, green, -0.41, 1, 0, 0.85)
  present(sled, 0xcc2032, 0.26, 0.92, 0, 0.71)
  batch(village)
  shadow(scene, -2.6, 0.008, 0.55, 4.4, 3.7)
  shadow(scene, 2.46, 0.01, -0.57, 5, 2.7)

  const actor = group(scene, -0.39, 0, 0.79)
  const boots = [-1, 1].map((s) => {
    const leg = group(actor, s * 0.267, 0.5, 0)
    orb(leg, red, 0, -0.03, 0, 0.24, 0.36, 0.255)
    orb(leg, leather, 0, -0.27, 0.033, 0.234, 0.25, 0.26)
    orb(leg, leather, 0, -0.353, 0.178, 0.245, 0.158, 0.318)
    orb(leg, 0x171d2b, 0, -0.43, 0.134, 0.253, 0.076, 0.379)
    return leg
  })
  const chest = group(actor, 0, 1.12, 0)
  const suit = group(chest)
  orb(suit, red, 0, 0.05, 0, 0.71, 0.819, 0.634)
  orb(suit, cream, 0, -0.451, 0, 0.664, 0.15, 0.572)
  orb(suit, red, 0, -0.27, 0, 0.685, 0.217, 0.59)
  box(suit, cream, 0, 0.23, 0.595, 0.16, 0.59, 0.086, 0.033)
  orb(suit, leather, 0, -0.104, 0, 0.726, 0.18, 0.633)
  box(suit, gold, 0, -0.104, 0.635, 0.32, 0.238, 0.081, 0.035)
  box(suit, leather, 0, -0.104, 0.687, 0.202, 0.132, 0.028, 0.011)
  for (const y of [0.113, 0.313]) orb(suit, gold, 0, y, 0.667, 0.052)
  orb(suit, cream, 0, 0.64, 0, 0.657, 0.185, 0.51)
  batch(suit)
  const arms = [-1, 1].map((s) => {
    const arm = group(chest, s * 0.5, 0.39, 0.04)
    orb(arm, red, 0, -0.239, 0, 0.208, 0.419, 0.222)
    orb(arm, cream, 0, -0.561, 0, 0.224, 0.134, 0.235)
    orb(arm, green, 0, -0.747, 0, 0.199, 0.225, 0.2)
    orb(arm, green, -s * 0.157, -0.706, 0.072, 0.098, 0.133, 0.102)
    return arm
  })
  const head = group(chest, 0, 1.056, 0.049)
  const face = group(head)
  orb(face, 0xffab76, 0, 0.04, 0, 0.678, 0.628, 0.601)
  for (const sign of [-1, 1]) {
    orb(face, 0xfa9b6d, sign * 0.637, 0, 0.034, 0.14, 0.185, 0.124)
    orb(face, 0xf37460, sign * 0.372, -0.068, 0.433, 0.206, 0.133, 0.116)
    orb(face, cream, sign * 0.524, -0.16, 0.33, 0.141, 0.314, 0.16).rotation.z = sign * -0.21
    tube(face, cream, 0.049, [
      [sign * 0.124, 0.25, 0.546],
      [sign * 0.226, 0.31, 0.526],
      [sign * 0.345, 0.285, 0.461],
    ])
    hoop(face, 0x6e3524, sign * 0.24, 0.018, 0.603, 0.174).rotation.y = sign * 0.17
    orb(face, -0xfde9b4, sign * 0.24 - 0.073, 0.146, 0.638, 0.029, 0.012, 0.01)
  }
  tube(face, gold, 0.013, [
    [-0.086, 0.029, 0.626],
    [0, 0.07, 0.66],
    [0.086, 0.029, 0.626],
  ])
  const eyes = [-1, 1].map((s) => {
    const eye = group(head, s * 0.232, 0.089, 0.566)
    orb(eye, 0x2a1824, 0, 0, 0, 0.046, 0.068, 0.046)
    orb(eye, -0xffffff, -0.012, 0.023, 0.04, 0.014)
    return eye
  })
  // Barba esculpida, bigote y boca independiente para las tres sílabas.
  orb(face, cream, 0, -0.46, 0.299, 0.581, 0.482, 0.311)
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 12
    orb(
      face,
      i % 2 ? 0xffead2 : cream,
      0.483 * Math.cos(a),
      -0.288 - 0.506 * Math.sin(a),
      0.36 + 0.13 * Math.sin(a),
      0.157,
      0.204,
      0.174,
    )
  }
  for (const sign of [-1, 1]) {
    orb(face, 0xfff7e6, sign * 0.176, -0.202, 0.635, 0.232, 0.119, 0.125).rotation.z = -sign * 0.21
    orb(face, 0xfff7e6, sign * 0.348, -0.209, 0.57, 0.12, 0.075, 0.088).rotation.z = sign * 0.19
  }
  orb(face, 0xfb7750, 0, -0.085, 0.643, 0.151, 0.125, 0.141)
  orb(face, 0xffbf94, -0.052, -0.044, 0.762, 0.043, 0.022, 0.015)
  const mouth = group(head, 0, -0.345, 0.62)
  orb(mouth, 0x67212b, 0, 0, 0, 0.134, 0.111, 0.055)
  orb(mouth, 0xf4685a, 0, -0.055, 0.028, 0.092, 0.042, 0.031)
  const cap = group(face, 0, 0.425, 0)
  cap.rotation.z = -0.137
  orb(cap, red, 0, 0.22, 0, 0.691, 0.552, 0.605)
  orb(cap, red, -0.303, 0.563, -0.004, 0.556, 0.268, 0.348).rotation.z = -0.43
  orb(cap, red, -0.709, 0.411, 0, 0.22, 0.374, 0.214).rotation.z = 0.46
  orb(cap, cream, 0, 0.009, 0, 0.737, 0.174, 0.662)
  for (let i = 0; i < 20; i++)
    orb(
      cap,
      cream,
      Math.cos((i * tau) / 20) * 0.612,
      0,
      Math.sin((i * tau) / 20) * 0.535,
      0.132,
      0.154,
      0.135,
    )
  const puff = orb(head, cream, -0.817, 0.621, 0.065, 0.218)
  batch(face)
  const parcel = present(scene, 0xdf132f, 0.32, 1.35, 1.12, 1.02)
  batch(parcel)
  const shade = shadow(scene, 0, 0.025, 0.86, 2.7, 1.44)
  const parcelShade = shadow(scene, 1.86, 0.249, -0.14, 1.53, 0.85)
  const spark = halo(scene, 1.87, 0.65, 0.35, 1.96)
  const bursts = Array.from({ length: 38 }, (_, i) =>
    mesh(scene, ball, i % 2 ? -0xffda63 : -0xfffac4, 0, 0, 0),
  )
  const flurries = new Float32Array(230 * 3)
  for (let i = 0; i < flurries.length; i += 3) {
    flurries[i] = 19 * random() - 9.5
    flurries[i + 1] = 10 * random()
    flurries[i + 2] = 12 * random() - 9
  }
  const flakes = new T.BufferGeometry()
  flakes.setAttribute('position', new T.BufferAttribute(flurries, 3))
  const snow = new T.PointsMaterial({
    color: 0xfffaf1,
    size: 0.086,
    map: glow,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  })
  mats.add(snow)
  shapes.add(flakes)
  scene.add(new T.Points(flakes, snow))
  let aspect = 1
  function resize() {
    const w = Math.max(1, el.clientWidth),
      h = Math.max(1, el.clientHeight)
    aspect = w / h
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }
  function draw(t: number, yaw: number) {
    const walk = step(t, 0, 1.44),
      toss = step(t, 3.43, 1.24),
      throwing = Math.sin(Math.PI * toss)
    const laugh = [1.8, 2.21, 2.64].reduce((amp, beat) => amp + Math.exp(-Math.pow((t - beat) / 0.092, 2)), 0)
    const wave = step(t, 1, 0.45) * (1 - step(t, 3.06, 0.44)) + step(t, 5.13, 0.52)
    const bow = step(t, 3.04, 0.48) * (1 - step(t, 4.52, 0.61))
    const stride = Math.sin(walk * 5 * Math.PI) * (1 - step(t, 1, 0.43))
    actor.position.set(-1.79 + walk * 1.47, 0.065 * Math.abs(stride), 1.91 - walk * 1.18)
    actor.rotation.y = 0.7 * (1 - walk) + 0.1 + 0.59 * bow
    shade.position.x = actor.position.x
    shade.position.z = actor.position.z
    boots[0].rotation.x = 0.57 * stride
    boots[1].rotation.x = -0.57 * stride
    chest.rotation.x = 0.135 * bow - 0.077 * laugh
    chest.position.y = 1.12 + 0.014 * Math.sin(t * 3) + 0.041 * laugh
    head.rotation.y = -0.18 * (1 - walk) + 0.17 * bow - 0.11
    head.rotation.x = -0.187 * laugh + 0.21 * bow + 0.015 * Math.cos(t * 4)
    head.rotation.z = 0.056 * Math.sin(t * 2)
    puff.position.y = 0.621 + 0.04 * Math.cos(t * 4) + 0.055 * laugh
    const blink = Math.pow(Math.max(0, Math.cos(t * 4.1)), 56)
    eyes.forEach((e) => (e.scale.y = 1 - 0.8 * blink - 0.16 * laugh))
    mouth.scale.y = 0.36 + 0.84 * laugh
    arms[0].rotation.z = -0.34 - wave * (2.05 + 0.26 * Math.sin(t * 9))
    arms[0].rotation.x = -0.28 + 0.24 * stride
    arms[1].rotation.x = -1.32 + 0.96 * step(t, 4.52, 0.67) - 0.34 * throwing
    arms[1].rotation.z = 0.29 + 0.53 * bow
    const from = arms[1].localToWorld(new T.Vector3(0, -0.77, 0.29))
    parcel.position.lerpVectors(from, new T.Vector3(1.88, 0.56, -0.19), toss)
    parcel.position.y += 1.05 * throwing
    parcel.rotation.y = -0.4 + toss * (tau + 0.13)
    parcel.rotation.z = throwing * 0.29
    parcelShade.visible = toss > 0.8
    const pop = step(t, 4.47, 1.7),
      flash = Math.sin(pop * Math.PI)
    spark.material.opacity = 0.78 * flash + 0.19
    bursts.forEach((b, i) => {
      const a = i * 2.4,
        d = pop * (0.76 + (1.12 * (i % 5)) / 5)
      b.position.set(1.88 + Math.cos(a) * d, 0.62 + Math.sin(a) * d + 0.9 * flash, Math.sin(a * 2) * d)
      b.scale.setScalar(0.052 * flash)
    })
    for (let i = 1; i < flurries.length; i += 3)
      flurries[i] = (i * 3.193 + 100 - t * (0.3 + (i % 5) * 0.065)) % 10
    flakes.attributes.position.needsUpdate = true
    const intro = 1 - step(t, 0, 1.52),
      end = step(t, 3.25, 1.77)
    const dist = Math.max(6.92, 6.98 / Math.max(0.32, aspect)) + 0.85 * end + 1.16 * intro
    const angle = yaw - 0.23 * intro + 0.094 * end
    const x = -0.32 + end * 0.66 - 0.38 * intro
    camera.position.set(
      x + Math.sin(angle) * dist,
      2.35 + intro * 2.3 + end * 0.29,
      Math.cos(angle) * dist + 0.67,
    )
    camera.lookAt(x, 1.84 + 0.07 * end, 0.4)
    renderer.render(scene, camera)
  }
  return {
    draw,
    resize,
    dispose() {
      shapes.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      textures.forEach((x) => x.dispose())
      renderer.dispose()
    },
  }
}
