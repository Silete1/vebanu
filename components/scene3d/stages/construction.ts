/**
 * ANU Construction, the system's own scene: a residential concrete frame at blue hour — eight storeys, the lower five
 * finished with four flats each on the street front, the upper floors bare, the deck in formwork with its starter
 * bars, a tower crane slowly slewing with a rebar bundle, floodlight masts over wet ground. On scroll the flats sell
 * floor by floor: each lights up with a Signal-blue outline, and a thin blue line traces the rising cash across the
 * sky. Hover a flat for its number, size and state; click for the real system further down the page. (Demo data.)
 *
 * Like the other stages: the site and the crane are baked in Blender Cycles (anu-3d-lab/web/build_construction.py,
 * glossy seen from the hero camera so the wet ground carries the lights) and drawn unlit; the flats' glass, the
 * outlines, the curve and the aviation lights are live. Every number comes from public/3d/construction/construction.json
 * (anu-3d-lab/web/construction.py).
 */
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Path,
  Vector3,
  type WebGLRenderer,
} from "three"

import type { Quality } from "../data"
import { type CameraKey, clamp01, loadBakedSet, loadTexture, placeBakedSet, scrollCamera, stageExposure } from "./kit"
import type { Stage, StageOptions } from "./stage"

const BASE = "/3d/construction/"
const SIGNAL_LIN = new Color(0.0194, 0.1248, 0.8308)
const FLOOD = new Color(1.0, 0.86, 0.68)

type Unit = { id: string; floor: number; area: number; centre: number[] }
type Data = {
  camera: CameraKey[]
  link: string
  exposure: number
  units: Unit[]
  window: { w: number; h: number }
  cash: number[]
  crane: { base: number[]; mast: number; jib: number; slew: [number, number] }
  site: { scale: number }
  crane_bake: { scale: number }
  sky: { scale: number }
}

export async function loadConstruction(renderer: WebGLRenderer, signal: AbortSignal, q: Quality) {
  const [data, site, crane, sky] = await Promise.all([
    fetch(BASE + "construction.json", { signal }).then((r) => r.json() as Promise<Data>),
    loadBakedSet(BASE, "site", renderer, q),
    loadBakedSet(BASE, "crane", renderer, q),
    loadTexture(BASE + "sky.avif", renderer, { uv: true }),
  ])
  return { data, site, crane, sky }
}

type Loaded = Awaited<ReturnType<typeof loadConstruction>>

/** a flat's glass: dark, reflecting the blue-hour sky; once sold, a lived-in warm room behind it (ceiling light,
 * a curtain on one side), brighter while hovered */
function glassMaterial(seed: number) {
  return new ShaderMaterial({
    uniforms: { uSold: { value: 0 }, uHover: { value: 0 }, uSeed: { value: seed } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uSold, uHover, uSeed;
      varying vec2 vUv;
      void main() {
        // the sky in the glass: deep blue, lighter towards the horizon it faces, a soft streak of reflection
        vec3 sky = mix(vec3(0.010, 0.022, 0.060), vec3(0.004, 0.010, 0.032), vUv.y);
        sky += vec3(0.010, 0.016, 0.03) * smoothstep(0.35, 0.0, abs(vUv.x - 0.3 - 0.4 * fract(uSeed * 7.13)));
        // a room: warm ceiling light falling off down the back wall, a curtain on one side, a lamp pool
        float side = fract(uSeed * 3.71) > 0.5 ? vUv.x : 1.0 - vUv.x;
        vec3 room = vec3(1.0, 0.66, 0.36) * (0.55 + 0.75 * vUv.y);
        room *= mix(0.35 + 0.08 * sin(side * 140.0), 1.0, smoothstep(0.14, 0.2, side));
        room += vec3(1.0, 0.8, 0.55) * 0.9 * exp(-pow((vUv.x - 0.25 - 0.5 * fract(uSeed * 5.3)) * 4.0, 2.0) - pow((vUv.y - 0.95) * 6.0, 2.0));
        room *= 0.9 + 0.25 * fract(uSeed * 11.7);
        vec3 c = mix(sky, room * (1.6 + 0.9 * uHover), uSold) + sky * 0.35 * uSold;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
}

/** a thin rectangular frame (outline) of w × h, `t` wide, in its own XY plane */
function frameGeometry(w: number, h: number, t: number) {
  const s = new Shape()
  s.moveTo(-w / 2 - t, -h / 2 - t).lineTo(w / 2 + t, -h / 2 - t).lineTo(w / 2 + t, h / 2 + t).lineTo(-w / 2 - t, h / 2 + t).closePath()
  const hole = new Path()
  hole.moveTo(-w / 2, -h / 2).lineTo(-w / 2, h / 2).lineTo(w / 2, h / 2).lineTo(w / 2, -h / 2).closePath()
  s.holes.push(hole)
  return new ShapeGeometry(s)
}

export function createConstruction(loaded: Loaded, renderer: WebGLRenderer, opts: StageOptions): Stage {
  const { data } = loaded
  const scene = new Scene()
  const owned: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(x: T) => (owned.push(x), x)
  const ar = opts.locale === "ar"

  const world = new Group()
  if (opts.rtl) world.scale.x = -1 // mirrored for Arabic, as the RTL poster: the curve rises right to left
  scene.add(world)

  // ------------------------------------------------------------ the baked site and crane; sky, lamps, lit windows
  const aviation = own(new MeshBasicMaterial({ color: new Color(1, 0.05, 0.02).multiplyScalar(30) }))
  const special: Record<string, Material> = {
    sky: own(new MeshBasicMaterial({ map: loaded.sky, color: new Color().setScalar(data.sky.scale), depthWrite: false })),
    lamps: own(new MeshBasicMaterial({ color: FLOOD.clone().multiplyScalar(40) })),
    lit: own(new MeshBasicMaterial({ color: new Color(1.0, 0.72, 0.45).multiplyScalar(4) })),
    aviation,
  }
  const units = data.units.map((u, i) => own(glassMaterial(i * 0.618 + 0.17)))
  special.unit = units[0] // each flat gets its own below
  const site = own(placeBakedSet(loaded.site, data.site.scale, world, special))
  const crane = own(placeBakedSet(loaded.crane, data.crane_bake.scale, world, { aviation }))
  for (const m of site.byName.sky ?? []) m.renderOrder = -1
  const top = crane.meshes.filter((m) => m.name === "Top" || m.name === "Aviation")

  // the flats: each glass gets its own material, a Signal-blue outline that lights as it sells
  const glassByName = new Map((site.byName.unit ?? []).map((m) => [m.name, m]))
  const ring = own(frameGeometry(data.window.w - 0.12, data.window.h - 0.12, 0.09))
  const flats = data.units.map((u, i) => {
    const glass = glassByName.get(`Unit${u.id}`)
    if (glass) {
      glass.material = units[i]
      glass.userData.unit = i
    }
    const outline = new Mesh(
      ring,
      own(new MeshBasicMaterial({ color: SIGNAL_LIN.clone().multiplyScalar(7), transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }))
    )
    outline.position.set(u.centre[0], u.centre[1], u.centre[2] + 0.06)
    world.add(outline)
    return { u, glass, outline, mat: units[i], sold: 0, hover: 0 }
  })

  // ------------------------------------------------------------ the cash curve across the sky (behind the frame)
  const total = data.cash[data.cash.length - 1]
  const pts = data.cash.map((c, i) => new Vector3(-21 + (i / (data.cash.length - 1)) * 46, 31 + 15 * (c / total), -48))
  pts.unshift(new Vector3(-24, 31, -48))
  const segs: Vector3[] = []
  for (let i = 0; i < pts.length - 1; i++)
    for (let s = 0; s < 8; s++) {
      // a smooth curve through the sales (Catmull-Rom)
      const p0 = pts[Math.max(0, i - 1)]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[Math.min(pts.length - 1, i + 2)]
      const t = s / 8
      const t2 = t * t
      const t3 = t2 * t
      segs.push(
        new Vector3()
          .addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t)
          .addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1)
          .addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t)
          .addScaledVector(p3, 0.5 * t3 - 0.5 * t2)
      )
    }
  segs.push(pts[pts.length - 1].clone())
  const pos: number[] = []
  const along: number[] = []
  const across: number[] = []
  const idx: number[] = []
  segs.forEach((p, i) => {
    const q = segs[Math.min(segs.length - 1, i + 1)]
    const r = segs[Math.max(0, i - 1)]
    const d = new Vector3().subVectors(q, r).normalize()
    const n = new Vector3(-d.y, d.x, 0)
    for (const side of [-1, 1]) {
      pos.push(p.x + n.x * side * 0.11, p.y + n.y * side * 0.11, p.z)
      along.push(i / (segs.length - 1))
      across.push(side)
    }
    if (i < segs.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  })
  const curveGeo = own(new BufferGeometry())
  curveGeo.setAttribute("position", new Float32BufferAttribute(pos, 3))
  curveGeo.setAttribute("aAlong", new Float32BufferAttribute(along, 1))
  curveGeo.setAttribute("aAcross", new Float32BufferAttribute(across, 1))
  curveGeo.setIndex(idx)
  const curveMat = own(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uDraw: { value: 0 }, uColor: { value: SIGNAL_LIN.clone().multiplyScalar(5) } },
      vertexShader: /* glsl */ `
        attribute float aAlong, aAcross;
        varying float vAlong, vAcross;
        void main() { vAlong = aAlong; vAcross = aAcross; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uDraw;
        uniform vec3 uColor;
        varying float vAlong, vAcross;
        void main() {
          if (vAlong > uDraw) discard;
          float edge = 1.0 - abs(vAcross);
          float head = 1.0 + 2.5 * smoothstep(uDraw - 0.03, uDraw, vAlong);
          gl_FragColor = vec4(uColor * (0.35 + 0.65 * edge) * head, 1.0);
        }`,
    })
  )
  const curve = new Mesh(curveGeo, curveMat)
  curve.frustumCulled = false
  world.add(curve)
  // a dot on the curve at each sale
  const dotGeo = own(new BufferGeometry())
  dotGeo.setAttribute("position", new Float32BufferAttribute(pts.slice(1).flatMap((p) => [p.x, p.y, p.z]), 3))
  dotGeo.setAttribute("aIndex", new Float32BufferAttribute(pts.slice(1).map((_, i) => i), 1))
  const dotMat = own(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uSold: { value: 0 }, uPx: { value: 1 }, uColor: { value: SIGNAL_LIN.clone().multiplyScalar(6) } },
      vertexShader: /* glsl */ `
        attribute float aIndex;
        uniform float uSold, uPx;
        varying float vOn;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vOn = clamp(uSold - aIndex, 0.0, 1.0);
          gl_PointSize = clamp(uPx * 0.55 / -mv.z, 3.0, 9.0) * vOn;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vOn;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0 || vOn <= 0.0) discard;
          gl_FragColor = vec4(mix(vec3(1.0), uColor, smoothstep(0.0, 0.6, r)) * smoothstep(1.0, 0.7, r), 1.0);
        }`,
    })
  )
  const dots = new Points(dotGeo, dotMat)
  dots.frustumCulled = false
  world.add(dots)

  // ------------------------------------------------------------ camera
  const camera = new PerspectiveCamera(50, 16 / 10, 0.3, 2000)
  const rig = scrollCamera(camera, data.camera, opts.rtl, { drift: 0.02, pointer: 0.025, lift: 0.4 })
  const slewAxis = new Vector3(0, 1, 0)
  let hovered: (typeof flats)[number] | undefined

  const label = (f: (typeof flats)[number]) => {
    const sold = f.sold > 0.5
    return ar
      ? `الوحدة ${f.u.id} · ${f.u.area} م² · ${sold ? "مُباعة" : "متاحة"}`
      : `Unit ${f.u.id} · ${f.u.area} m² · ${sold ? "sold" : "available"}`
  }
  const anchor = new Vector3()

  return {
    scene,
    camera,
    exposure: stageExposure(data.exposure),
    targets: flats.flatMap((f) => (f.glass ? [f.glass] : [])),
    resize: rig.resize,
    describe(o: Object3D) {
      const i = o.userData.unit as number | undefined
      hovered = i === undefined ? undefined : flats[i]
      if (!hovered) return undefined
      hovered.glass!.getWorldPosition(anchor)
      anchor.y += data.window.h * 0.5
      return { label: label(hovered), anchor, href: data.link }
    },
    update(progress, time, dt, pointer, pxPerMetre) {
      if (!pointer.inside) hovered = undefined
      rig.update(progress, time, pointer)
      // the flats sell floor by floor between 8 % and 88 % of the story
      const soldNow = clamp01((progress - 0.08) / 0.8) * flats.length
      flats.forEach((f, i) => {
        const target = soldNow > i + 0.5 ? 1 : 0
        f.sold += (target - f.sold) * Math.min(1, dt * 3)
        f.hover += ((hovered === f ? 1 : 0) - f.hover) * Math.min(1, dt * 8)
        f.mat.uniforms.uSold.value = f.sold
        f.mat.uniforms.uHover.value = f.hover
        ;(f.outline.material as MeshBasicMaterial).opacity = Math.min(1, f.sold * (0.85 + 0.15 * Math.sin(time * 2 + i)) + f.hover * 0.6)
      })
      curveMat.uniforms.uDraw.value = Math.min(1, soldNow / flats.length)
      dotMat.uniforms.uSold.value = soldNow
      dotMat.uniforms.uPx.value = pxPerMetre
      // the crane slews slowly back and forth (from the poster's angle), its aviation lights blink
      const [a0, a1] = data.crane.slew
      const deg = a0 + (a1 - a0) * (0.5 - 0.5 * Math.cos(time * 0.07))
      for (const m of top) m.setRotationFromAxisAngle(slewAxis, (deg * Math.PI) / 180)
      aviation.color.setRGB(1, 0.05, 0.02).multiplyScalar(Math.sin(time * Math.PI) > 0.2 ? 30 : 0.5)
    },
    pxPerMetre: rig.pxPerMetre,
    dispose() {
      for (const o of owned) o.dispose()
      loaded.sky.dispose()
    },
  }
}
