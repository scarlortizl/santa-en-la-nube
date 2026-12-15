import { wrapping } from './wrapping'
import { rad, unproject, type View } from './geo'
import surfaceURL from './earth.webp'
import bordersURL from './nations.webp'

type Size = { w: number; h: number; r: number }
type Sphere = {
  draw: (v: View, size: Size, focus: number, wrap: number) => void
  pick: (x: number, y: number, v: View) => number
  dispose: () => void
}

async function load(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function raster(source: HTMLImageElement | HTMLCanvasElement, width: number) {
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
uniform sampler2D atlas, borders, ribbon;
uniform vec2 eye, resolution;
uniform float radius, focus, zoom, wrapped;
out vec4 pixel;
void main(){
 vec2 screen=(gl_FragCoord.xy-resolution*.5)/radius;
 float d=length(screen);
 if(d>1.0){
   float halo=exp(-20.0*(d-1.0))*.26+exp(-130.0*(d-1.0))*.61;
   vec3 hue=mix(vec3(.2,.89,.85),vec3(1.,.77,.38),smoothstep(-.7,.7,screen.y));
   float alpha=halo*clamp(.78+screen.y*.32,.39,1.);
   pixel=vec4(hue*alpha,alpha);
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
 float rim=1.-n.z;
 float light=dot(n,normalize(vec3(-.58,.61,.54)));
 float day=smoothstep(-.60,.88,light);
 float detail=smoothstep(1.14,2.05,zoom);
 vec3 shade=mix(vec3(.39,.36,.51),vec3(1.06,1.04,.99),day);
 float terrain=clamp(dot(base,vec3(.49,1.2,.27)),0.,1.);
 vec3 forest=mix(vec3(.013,.21,.19),vec3(.27,.69,.46),terrain);
 float ice=smoothstep(.65,.85,base.b)*smoothstep(.4,.68,base.r);
 forest=mix(forest,vec3(.92,.99,.95),ice);
 // La costa iluminada y su sombra siguen la geografía al arrastrar la esfera.
 vec2 stepUV=vec2(.0012,.0022);
 float roll=texture(borders,uv-stepUV).r;
 float coast=texture(borders,uv+stepUV).r;
 float edge=land*(1.-step(.001,min(roll,coast)));
 float drop=(1.-land)*step(.001,roll);
 vec3 gold=vec3(1.,.8,.39);
 float inland=land*step(.001,roll)*step(.005,abs(roll-country/255.));
 forest+=vec3(.36,.26,.07)*inland;
 // Las poblaciones costeras se iluminan en el lado nocturno.
 float lights=smoothstep(.31,.65,base.r)*smoothstep(.02,.24,base.r-base.b);
 forest+=gold*(lights*.48);
 // Luz rasante sobre el relieve. Las muestras se mueven con el terreno.
 vec3 ridge = texture(atlas,uv+vec2(.0007,-.0011)).rgb - texture(atlas,uv-vec2(.0007,-.0011)).rgb;
 forest *= 1. + clamp(dot(ridge,vec3(.36,1.12,.29)),-.21,.21);
 // Meridianos grabados en el esmalte, con antialiasing cerca de los polos.
 vec2 grid=uv*vec2(24.,12.);
 vec2 lines=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.0001));
 float hair=1.-smoothstep(.0,.85,min(lines.x,lines.y));
 vec3 sea=mix(vec3(.012,.05,.136),vec3(.01,.25,.33),.18+.82*day);
 sea+=base.b*vec3(.018,.16,.22)+hair*vec3(.123,.118,.083)*n.z;
 float waterLight=pow(max(0.,dot(n,normalize(vec3(-.43,.4,.8)))),16.);
 sea+=vec3(.08,.24,.24)*waterLight*(1.-detail);
 sea+=vec3(.039,.19,.15)*step(.001,texture(borders,uv+stepUV*2.8).r)*(1.-drop);
 sea+=gold*.12*smoothstep(.93,1.,cos(lon*24.)*cos(lat*24.))*n.z;
 if(wrapped>0.){
   vec2 wrapUV=vec2(uv.x, uv.y+.057*sin(lon+.64)*cos(lat));
   vec3 paper=texture(ribbon,wrapUV).rgb;
   // El barrido de luz levanta el papel desde el Polo Norte.
   float seam=uv.y+.038*sin(4.*lon+2.*lat)+.014*cos(9.*lon);
   float front=1.25*(1.-wrapped)-.12;
   float paperMask=smoothstep(front-.066,front+.066,seam);
   sea=mix(sea,paper,paperMask);
   sea+=gold*pow(1.-abs(paperMask*2.-1.),2.)*.84;
 }
 vec3 bauble=mix(sea*(1.-.55*drop),forest,land);
 bauble=mix(bauble,gold,edge*.98);
 vec3 detailMap=base*vec3(.9,1.14,1.)+vec3(.01,.11,.11);
 vec3 color=mix(bauble,detailMap,detail)*shade;
 color+=vec3(1.,.66,.22)*glow*(1.24-day*.51)*land;
 if(focus>0.){
   color*=mix(1.,.65,land);
   color+=picked*vec3(.39,.33,.07);
 }
 float glint=pow(max(0.,dot(n,normalize(vec3(-.44,.68,.63)))),48.);
 float fresnel=pow(rim,2.5);
 vec3 sky=mix(vec3(.05,.72,.98),vec3(1.,.76,.32),smoothstep(-.46,.64,n.y-.34*n.x));
 color+=vec3(.97,.95,.83)*glint*.19*(1.-detail);
 color+=sky*fresnel*.79+vec3(1.,.94,.67)*pow(rim,9.);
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
    premultipliedAlpha: true,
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
  const [resolution, eye, radius, focus, zoom, wrapped] = [
    'resolution',
    'eye',
    'radius',
    'focus',
    'zoom',
    'wrapped',
  ].map(uniforms)
  const textures = [earth, ids, wrapping()].map((img, i) => {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 1 ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, i === 1 ? gl.NEAREST : gl.LINEAR)
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    const source = img.width > max ? raster(img, max).canvas : img
    if (i === 2) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    if (i !== 1) gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(uniforms(['atlas', 'borders', 'ribbon'][i]), i)
    return tex
  })
  return {
    draw(v: View, { w, h, r }: Size, id: number, wrap: number) {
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
      gl.uniform1f(wrapped, wrap)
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
  const print = raster(wrapping(), 1536).getImageData(0, 0, 1536, 768).data
  const data = raster(earth, 2048).getImageData(0, 0, 2048, 1024).data
  const ids = borders.getImageData(0, 0, 3072, 1536).data
  return {
    draw(v: View, { w, h, r }: Size, id: number, wrap: number) {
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
          const land = ids[4 * (Math.min(1535, Math.floor(q * 1536)) * 3072 + (Math.floor(u * 3072) % 3072))]
          const highlight = id && land === id ? 1 : 0
          const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
          const k = (j * W + i) * 4,
            shade = 0.6 + 0.46 * z - 0.36 * x - 0.24 * y,
            rim = (1 - z) ** 2.2
          const stripe = q + 0.062 * Math.sin(p.lon * rad + 0.64) * Math.cos(p.lat * rad)
          const pattern = 4 * (Math.min(767, Math.floor(stripe * 768)) * 1536 + (Math.floor(u * 1536) % 1536))
          const ink = !land && wrap > 0 && q > 1.25 * (1 - wrap) - 0.12
          const c = ink ? print : data,
            at = ink ? pattern : source
          out[k] = c[at] * shade + 215 * rim + highlight * 70
          out[k + 1] = (c[at + 1] + (land ? 24 : 0)) * shade + 167 * rim + highlight * 56
          out[k + 2] = c[at + 2] * shade + 105 * rim
          out[k + 3] = 255
        }
      ctx.putImageData(pixels, 0, 0)
    },
    dispose() {},
  }
}

// Un único soporte para la presentación y para el mapa. Las texturas, la
// compilación de WebGL y su primer dibujo se adelantan a la pantalla de acceso.
async function buildPlanet() {
  const surface = document.createElement('div')
  surface.className = 'planetSurface'
  surface.setAttribute('aria-hidden', 'true')
  const canvas = document.createElement('canvas'),
    backup = document.createElement('canvas'),
    overlay = document.createElement('canvas')
  surface.append(canvas, backup, overlay)
  const sphere = await createSphere(canvas, backup)
  backup.hidden = !canvas.hidden
  const hardware = !canvas.hidden
  if (hardware) sphere.draw({ lat: 0, lon: 0, zoom: 1 }, { w: 64, h: 64, r: 30 }, 0, 1)
  return { surface, overlay, sphere, hardware }
}
let pending: ReturnType<typeof buildPlanet> | undefined
export function preparePlanet() {
  if (pending) return
  const p = buildPlanet()
  pending = p
  p.then(
    ({ sphere }) => {
      window.setTimeout(() => {
        if (pending !== p) return
        pending = undefined
        sphere.dispose()
      }, 45000)
    },
    () => {
      if (pending === p) pending = undefined
    },
  )
}
export function takePlanet() {
  const p = pending ?? buildPlanet()
  pending = undefined
  return p
}
async function createSphere(canvas: HTMLCanvasElement, backup: HTMLCanvasElement): Promise<Sphere> {
  const [earth, ids] = await Promise.all([load(surfaceURL), load(bordersURL)])
  await Promise.all([document.fonts.load('200px "Archivo Black"'), document.fonts.load('100px Anton')]).catch(
    () => {},
  )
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
