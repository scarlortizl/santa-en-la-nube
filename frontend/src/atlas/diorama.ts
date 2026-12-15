import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { setting } from './cityProfiles'
import { skyline } from './skyline'
import { ease } from './geo'

type Node = T.Object3D
const tau = Math.PI * 2
const gold = 0xffb633,
  cream = 0xffeed5,
  red = 0xd61932,
  leather = 0x30192b,
  green = 0x006959
const step = (x: number, start: number, span: number) => ease((x - start) / span)
export function diorama(el: HTMLCanvasElement, city: string, stop: string) {
  const renderer = new T.WebGLRenderer({
    canvas: el,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(1.65, window.devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.1, 64)
  const materials = new Map<number, T.Material>()
  const ball = new T.SphereGeometry(1, 20, 15)
  const ring = new T.TorusGeometry(1, 0.078, 8, 32)
  const shapes = new Set<T.BufferGeometry>([ball, ring])
  const mats = new Set<T.Material>()
  const textures: T.Texture[] = []
  const art = setting(city, stop)
  let seed = (art.seed % 2147483646) + 1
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
  const firstBackdrop = scene.children.length
  const village = group(scene)
  const panorama = skyline(scene, village, art, { group, mesh, box, orb, tube, halo, batch, random })
  textures.push(panorama.bg)
  function pine(x: number, z: number, height: number, festive = false) {
    const tree = group(village, x, 0, z)
    tree.scale.setScalar(height / 4.3)
    mesh(tree, new T.CylinderGeometry(0.17, 0.25, 0.9, 10), 0x703737, 0, 0.42, 0)
    for (let i = 0; i < 5; i++) {
      const y = 1.18 + i * 0.61,
        r = 1.24 - i * 0.201
      mesh(tree, new T.ConeGeometry(r, 1.75, 16), i % 2 ? green : 0x00544a, 0, y, 0)
      if (!art.tropical) mesh(tree, new T.ConeGeometry(r * 0.94, 1.25, 16), 0xe6f7ff, 0, y + 0.028, 0)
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
  pine(-3.65, -0.96, art.tropical ? 2.85 : 3.62, true)
  if (!art.tropical) for (const x of [-6.1, 5.3, 6.15]) pine(x, -1.51, 2.3 + random() * 2)
  for (const x of [-4.9, 4.62]) {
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
  const scenery = scene.children.slice(firstBackdrop)
  const fog = scene.fog
  // Trineo lacado y patines de latón.
  const sled = group(scene, -2.45, 0, 1.15)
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
  batch(sled)
  batch(village)
  shadow(scene, -2.6, 0.008, 0.55, 4.4, 3.7)
  const homeShade = shadow(scene, 2.46, 0.01, -0.57, 5, 2.7)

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
  const parcel = present(
    scene,
    [0xdf132f, 0x087f62, 0xb63e82, 0x1e63a7][art.variant % 4],
    0.32,
    1.35,
    1.12,
    1.02,
  )
  batch(parcel)
  const trail = Array.from({ length: 14 }, (_, i) =>
    mesh(scene, ball, i % 2 ? -0xffcb43 : -0xffffbc, 0, 0, 0),
  )
  const shade = shadow(scene, 0, 0.025, 0.86, 2.7, 1.44)
  const parcelShade = shadow(scene, 1.86, 0.229, 0.265, 1.53, 0.85)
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
    color: art.tropical ? 0xffdc6e : 0xfffaf1,
    size: art.tropical ? 0.06 : 0.086,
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
  function draw(t: number, yaw: number, real: boolean) {
    for (const object of scenery) object.visible = !real
    homeShade.visible = !real
    scene.background = real ? null : panorama.bg
    scene.fog = real ? null : fog
    if (!real) panorama.draw(t)
    const landing = 1 - step(t, 0, 1.42)
    sled.position.set(
      -2.45 - 2.69 * landing,
      landing * (1.14 + Math.sin(landing * 2.6)),
      1.15 - 2.35 * landing,
    )
    sled.rotation.z = -0.18 * Math.sin(landing * Math.PI)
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
    arms[0].rotation.z = -0.34 - wave * (2.05 + 0.26 * Math.sin(t * (art.water ? 9 : 6)))
    arms[0].rotation.x = -0.28 + 0.24 * stride
    arms[1].rotation.x = -1.32 + 0.96 * step(t, 4.52, 0.67) - 0.34 * throwing
    arms[1].rotation.z = 0.29 + 0.53 * bow
    const from = arms[1].localToWorld(new T.Vector3(0, -0.77, 0.29))
    parcel.position.lerpVectors(from, new T.Vector3(1.88, 0.536, 0.265), toss)
    const arc = art.water ? 1.58 : art.terrain === 'sierra' ? 0.85 : 1.12
    parcel.position.y += arc * throwing
    parcel.position.z += 0.39 * throwing * (art.water ? 1 : -1)
    trail.forEach((o, i) => {
      const u = Math.max(0, toss - (i + 1) * 0.02),
        f = Math.sin(u * Math.PI)
      o.position.lerpVectors(from, new T.Vector3(1.88, 0.536, 0.265), u)
      o.position.y += arc * f + 0.058 * Math.sin(i * 1.4 + t * 7)
      o.position.z += 0.39 * f * (art.water ? 1 : -1)
      o.scale.setScalar((1 - i / 14) * 0.069 * throwing)
    })
    parcel.rotation.y = -0.4 + toss * ((art.variant % 2 ? tau : -tau) + 0.13)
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
    const intro = 1 - step(t, 0.31, 1.82),
      end = step(t, 3.25, 1.77)
    const aspectScale = Math.max(1, 0.98 / Math.max(0.35, aspect))
    const lagoon = art.water,
      drift = ((art.variant % 7) - 3) * 0.019
    const dist = (9.1 + 1.46 * end + 3.97 * intro) * aspectScale * (real ? 1.17 : 1)
    const angle = yaw + (lagoon ? 0.43 : -0.29) * intro + (drift - 0.01) * end + 0.04 * Math.sin(t * 0.8)
    const x = -0.29 + end * 0.53 - 0.32 * intro + (real && aspect > 1.12 ? 1.17 : 0)
    camera.position.set(
      x + Math.sin(angle) * dist,
      2.16 + intro * (lagoon ? 0.93 : 1.86) + end * 0.21,
      Math.cos(angle) * dist + 0.67,
    )
    camera.lookAt(x, (real ? 2.78 : 2.14) + 0.16 * end + 0.38 * intro, 0.4)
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
