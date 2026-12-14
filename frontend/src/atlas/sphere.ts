import { rad, unproject, type View } from './geo'
import surfaceURL from './earth.webp'
import bordersURL from './nations.webp'

type Size = { w: number; h: number; r: number }
type Sphere = {
  draw: (v: View, size: Size, focus: number) => void
  pick: (x: number, y: number, v: View) => number
  dispose: () => void
}

async function load(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function raster(source: HTMLImageElement, width: number) {
  const map = document.createElement('canvas')
  map.width = width
  map.height = width / 2
  const ctx = map.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, width, width / 2)
  return ctx
}

// Intersección de los rayos de la cámara con una esfera de radio unitario.
// El mismo cambio de base se usa al proyectar los paquetes y al pulsar un país.
const vertex = `#version 300 es
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.0-1.0,0,1);
}`
const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas, borders;
uniform vec2 eye, resolution;
uniform float radius, focus, zoom;
out vec4 pixel;
void main(){
 vec2 screen=(gl_FragCoord.xy-resolution*.5)/radius;
 float d=length(screen);
 if(d>1.0){
   float halo=exp(-17.0*(d-1.0))*.56+exp(-115.0*(d-1.0))*.41;
   pixel=vec4(.19,.86,.92,halo*clamp(.70+screen.y*.29,.32,1.));
   return;
 }
 vec3 n=vec3(screen,sqrt(max(0.,1.-d*d)));
 float lat=asin(clamp(n.y*cos(eye.y)+n.z*sin(eye.y),-1.,1.));
 float lon=atan(n.x,n.z*cos(eye.y)-n.y*sin(eye.y))+eye.x;
 vec2 uv=vec2(lon/6.2831853+.5,.5-lat/3.14159265);
 vec3 base=texture(atlas,uv).rgb;
 float country=texture(borders,uv).r*255.;
 float land=step(.5,country);
 float picked=1.-step(.45,abs(country-focus));
 float glow=smoothstep(.39,.82,base.r)*smoothstep(.02,.27,base.r-base.b);
 float rim=pow(1.-n.z,2.35);
 float light=dot(n,normalize(vec3(-.62,.64,.56)));
 float day=smoothstep(-.55,.81,light);
 vec3 shade=mix(vec3(.18,.33,.50),vec3(1.16,1.16,1.1),day);
 vec3 color=base*shade;
 color+=vec3(.015,.15,.2)*pow(max(0.,light),4.)*(1.-land);
 color+=vec3(.06,.14,.17)*n.z*n.z*.53;
 color+=vec3(1.,.61,.20)*glow*(1.2-day*.58);
 if(focus>0.){
   color=mix(color,color*vec3(.73,.88,.90),land);
   color+=picked*vec3(.21,.22,.06);
 }
 vec2 lines=abs(fract(vec2(lon,lat)*3.8197186+.5)-.5);
 float grid=1.-smoothstep(.002,.008,min(lines.x,lines.y));
 color+=vec3(.24,.68,.74)*grid*.092*(1.-smoothstep(1.1,3.,zoom))*(1.-land);
 color+=rim*vec3(.25,.81,1.)+vec3(.35,.86,1.)*pow(1.-n.z,7.);
 color+=vec3(.53,.36,.11)*pow(max(0.,dot(n,normalize(vec3(-.43,.9,.05)))),22.);
 pixel=vec4(color,1);
}`

function shader(gl: WebGL2RenderingContext, kind: number, source: string) {
  const node = gl.createShader(kind)!
  gl.shaderSource(node, source)
  gl.compileShader(node)
  if (!gl.getShaderParameter(node, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(node) ?? 'Error de sombreado')
  return node
}

function hardware(canvas: HTMLCanvasElement, earth: HTMLImageElement, ids: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  const program = gl.createProgram()!
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = shader(gl, kind, src)
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Error al crear el planeta')
  gl.useProgram(program)
  const uniforms = (name: string) => gl.getUniformLocation(program, name)
  const [resolution, eye, radius, focus, zoom] = ['resolution', 'eye', 'radius', 'focus', 'zoom'].map(
    uniforms,
  )
  const textures = [earth, ids].map((img, i) => {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, i ? gl.NEAREST : gl.LINEAR)
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    const source = img.width > max ? raster(img, max).canvas : img
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    if (!i) gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(uniforms(i ? 'borders' : 'atlas'), i)
    return tex
  })
  return {
    draw(v: View, { w, h, r }: Size, id: number) {
      const scale = Math.min(devicePixelRatio, 1.7)
      const W = Math.round(w * scale),
        H = Math.round(h * scale)
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      gl.viewport(0, 0, W, H)
      gl.uniform2f(resolution, W, H)
      gl.uniform2f(eye, v.lon * rad, v.lat * rad)
      gl.uniform1f(radius, r * scale)
      gl.uniform1f(focus, id || -1)
      gl.uniform1f(zoom, v.zoom)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteProgram(program)
    },
  }
}

// En equipos sin WebGL, el mismo globo se calcula a resolución reducida.
function software(canvas: HTMLCanvasElement, earth: HTMLImageElement, borders: CanvasRenderingContext2D) {
  const ctx = canvas.getContext('2d')!
  const data = raster(earth, 2048).getImageData(0, 0, 2048, 1024).data
  const ids = borders.getImageData(0, 0, 3072, 1536).data
  return {
    draw(v: View, { w, h, r }: Size, id: number) {
      const scale = Math.min(1, 480 / Math.max(w, h))
      const W = Math.round(w * scale),
        H = Math.round(h * scale)
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      const pixels = ctx.createImageData(W, H),
        out = pixels.data
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const x = (i - W / 2) / (r * scale),
            y = (j - H / 2) / (r * scale)
          const p = unproject(x, y, v)
          if (!p) continue
          const u = (p.lon + 180) / 360,
            q = (90 - p.lat) / 180
          const source = 4 * (Math.floor(q * 1024) * 2048 + Math.floor(u * 2048))
          const highlight = id && ids[4 * (Math.floor(q * 1536) * 3072 + Math.floor(u * 3072))] === id ? 1 : 0
          const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
          const k = (j * W + i) * 4,
            shade = 0.6 + 0.46 * z - 0.36 * x - 0.24 * y,
            rim = (1 - z) ** 2.2
          out[k] = data[source] * shade + 65 * rim + highlight * 44
          out[k + 1] = data[source + 1] * shade + 186 * rim + highlight * 40
          out[k + 2] = data[source + 2] * shade + 216 * rim
          out[k + 3] = 255
        }
      ctx.putImageData(pixels, 0, 0)
    },
    dispose() {},
  }
}

// El puntero sobre el acceso anticipa la decodificación. Si no se llega
// a abrir el mapa se liberan las dos imágenes al cabo de unos segundos.
function textures() {
  return Promise.all([load(surfaceURL), load(bordersURL)])
}
let pending: ReturnType<typeof textures> | undefined
export function preparePlanet() {
  if (pending) return
  const p = textures()
  pending = p
  const clear = () => {
    if (pending === p) pending = undefined
  }
  p.then(() => window.setTimeout(clear, 12000), clear)
}

export async function createSphere(canvas: HTMLCanvasElement, backup: HTMLCanvasElement): Promise<Sphere> {
  const images = pending ?? textures()
  pending = undefined
  const [earth, ids] = await images
  const map = raster(ids, ids.width)
  let renderer
  try {
    renderer = hardware(canvas, earth, ids)
  } catch {
    renderer = undefined
  }
  canvas.hidden = !renderer
  canvas.dataset.renderer = renderer ? 'webgl' : 'software'
  if (!renderer) renderer = software(backup, earth, map)
  return {
    ...renderer,
    pick(x, y, v) {
      const p = unproject(x, y, v)
      if (!p) return 0
      return map.getImageData(
        Math.floor((p.lon / 360 + 0.5) * ids.width),
        Math.floor((0.5 - p.lat / 180) * ids.height),
        1,
        1,
      ).data[0]
    },
  }
}
