/**
 * The office, a stage for ANU's software systems: an operations office at night in Baghdad, sixteen floors up — a
 * walnut desk against floor-to-ceiling glass over the soft-focus city, a 27" monitor, a laptop, a phone on a stand,
 * a warm arm lamp, a Signal-blue line along the foot of the glass, and the system's own props on the desk. The screens
 * play the system for real: the monitor its recording (English) or its Arabic screens one after another (/ar), the
 * laptop and the phone its stills. On scroll the camera dollies to the monitor; hover it for the step on screen,
 * click it for the real system further down the page.
 *
 * Like the Workshops shop: the room and the desk are baked in Blender Cycles (anu-3d-lab/web/build_office.py, one
 * desk bake per system so its props cast their shadows) and drawn unlit; the glass reflects a probe of that baked
 * room. Every number comes from public/3d/office/office.json (anu-3d-lab/web/office.py).
 */
import {
  AdditiveBlending,
  Box3,
  Color,
  Group,
  type Material,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector3,
  VideoTexture,
  type WebGLRenderer,
} from "three"

import type { Quality } from "../data"
import { type CameraKey, loadBakedSet, loadTexture, moveAll, placeBakedSet, reflectionProbe, scrollCamera, stageExposure } from "./kit"
import type { Stage, StageOptions } from "./stage"

const BASE = "/3d/office/"
const SIGNAL_LIN = new Color(0.0194, 0.1248, 0.8308)
const WARM = new Color(1.0, 0.7, 0.4)
/** each AR screen holds this long, then cross-fades to the next */
const STILL_SECONDS = 4.5
const FADE_SECONDS = 0.8

type Data = {
  camera: CameraKey[]
  link: string
  exposure: number
  room: { scale: number }
  city: { scale: number; strength: number }
  screens: { monitor: number; laptop: number; phone: number }
  systems: Record<string, { steps: { at: number; en: string }[]; ar: string[]; desk: { scale: number } }>
}

export async function loadOffice(renderer: WebGLRenderer, signal: AbortSignal, q: Quality, system: string, locale: "en" | "ar") {
  const data = await fetch(BASE + "office.json", { signal }).then((r) => r.json() as Promise<Data>)
  const sys = data.systems[system]
  if (!sys) throw new Error(`office: no system ${system}`)
  const dir = `${BASE}${system}/`
  const tex = (url: string) => loadTexture(url, renderer, { uv: true })
  const [room, desk, city, laptop, phone, first, ...ar] = await Promise.all([
    loadBakedSet(BASE, "room", renderer, q),
    loadBakedSet(dir, "desk", renderer, q),
    tex(`${BASE}city.avif`),
    tex(`${dir}laptop-${locale}.webp`),
    tex(`${dir}phone-${locale}.webp`),
    // the monitor: the recording's first frame until it plays (EN), or the first Arabic screen
    tex(locale === "ar" ? `${dir}screen-ar-0.webp` : `${dir}screen-en.webp`),
    ...(locale === "ar" ? sys.ar.slice(1).map((_, k) => tex(`${dir}screen-ar-${k + 1}.webp`)) : []),
  ])
  return { data, sys, dir, room, desk, city, laptop, phone, screens: [first, ...ar] }
}

type Loaded = Awaited<ReturnType<typeof loadOffice>>

/** a screen: one image (or two, cross-fading), as light; mirrored back when the room is mirrored (RTL) */
function screenMaterial(map: Texture, gain: number, flip: boolean) {
  return new ShaderMaterial({
    uniforms: { uA: { value: map }, uB: { value: map }, uMix: { value: 0 }, uGain: { value: gain }, uFlip: { value: flip ? 1 : 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uA, uB;
      uniform float uMix, uGain, uFlip;
      varying vec2 vUv;
      void main() {
        vec2 uv = vec2(mix(vUv.x, 1.0 - vUv.x, uFlip), vUv.y);
        vec3 c = mix(texture2D(uA, uv).rgb, texture2D(uB, uv).rgb, uMix);
        gl_FragColor = vec4(c * uGain, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

export function createOffice(loaded: Loaded, renderer: WebGLRenderer, opts: StageOptions): Stage {
  const { data, sys } = loaded
  const scene = new Scene()
  const owned: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(x: T) => (owned.push(x), x)
  const ar = opts.locale === "ar"

  // ------------------------------------------------------------ the baked room and desk, the city, the screens
  const room = new Group()
  if (opts.rtl) room.scale.x = -1 // the whole office mirrored for Arabic, as the RTL poster
  const city = own(new MeshBasicMaterial({ map: loaded.city, color: new Color().setScalar(data.city.scale * data.city.strength) }))
  const monitor = own(screenMaterial(loaded.screens[0], data.screens.monitor, opts.rtl))
  const special: Record<string, Material> = {
    city,
    blue: own(new MeshBasicMaterial({ color: SIGNAL_LIN.clone().multiplyScalar(9) })),
    bulb: own(new MeshBasicMaterial({ color: WARM.clone().multiplyScalar(40) })),
    ScreenMonitor: monitor,
    ScreenLaptop: own(screenMaterial(loaded.laptop, data.screens.laptop, opts.rtl)),
    ScreenPhone: own(screenMaterial(loaded.phone, data.screens.phone, opts.rtl)),
  }
  const probeScene = new Scene()
  probeScene.add(room)
  const roomSet = own(placeBakedSet(loaded.room, data.room.scale, room, special))
  own(placeBakedSet(loaded.desk, sys.desk.scale, room, special))
  room.updateMatrixWorld(true)

  // the glass: only its reflection, added over the city (Fresnel-weighted, from a probe of the baked room)
  const glassMeshes = roomSet.byName.glass ?? []
  for (const g of glassMeshes) g.visible = false
  const env = own(reflectionProbe(renderer, probeScene, new Vector3(opts.rtl ? -0.2 : 0.2, 1.2, -0.4), 512, 80))
  const glass = own(
    new MeshStandardMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, envMap: env.texture, envMapIntensity: 1, transparent: true, blending: AdditiveBlending, depthWrite: false })
  )
  for (const g of glassMeshes) {
    g.material = glass
    g.visible = true
  }
  moveAll(probeScene, scene)

  const screen = (roomSet.byName.ScreenMonitor ?? [])[0] as Mesh
  const anchor = new Box3().setFromObject(screen).getCenter(new Vector3())

  // ------------------------------------------------------------ what the monitor plays
  let video: HTMLVideoElement | undefined
  let videoTex: VideoTexture | undefined
  if (!ar) {
    // lazy: the recording is fetched only now (the stage is on its way in), muted, looped, inline
    video = document.createElement("video")
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", crossOrigin: "anonymous" })
    video.setAttribute("muted", "")
    video.src = `${loaded.dir}screen-en.mp4`
    const v = video
    v.addEventListener(
      "playing",
      () => {
        videoTex = new VideoTexture(v)
        videoTex.colorSpace = SRGBColorSpace
        videoTex.flipY = false
        monitor.uniforms.uA.value = monitor.uniforms.uB.value = videoTex
      },
      { once: true }
    )
    v.play().catch(() => {})
  }
  let clock = 0
  const stepNow = (time: number) => {
    if (ar) {
      const k = Math.floor(time / STILL_SECONDS) % sys.ar.length
      return sys.ar[k]
    }
    const t = video?.currentTime ?? 0
    let label = sys.steps[0].en
    for (const s of sys.steps) if (t >= s.at) label = s.en
    return label
  }

  // ------------------------------------------------------------ camera
  const camera = new PerspectiveCamera(50, 16 / 10, 0.03, 200)
  const rig = scrollCamera(camera, data.camera, opts.rtl, { drift: 0.02, pointer: 0.03, lift: 0.05 })

  return {
    scene,
    camera,
    exposure: stageExposure(data.exposure),
    targets: [screen],
    resize: rig.resize,
    describe(o: Object3D) {
      if (o !== screen) return undefined
      return { label: stepNow(clock), anchor, href: data.link }
    },
    update(progress, time, _dt, pointer) {
      clock = time
      rig.update(progress, time, pointer)
      if (ar && loaded.screens.length > 1) {
        // the Arabic screens, one after another, cross-fading
        const n = loaded.screens.length
        const k = Math.floor(time / STILL_SECONDS)
        const f = (time % STILL_SECONDS) - (STILL_SECONDS - FADE_SECONDS)
        monitor.uniforms.uA.value = loaded.screens[k % n]
        monitor.uniforms.uB.value = loaded.screens[(k + 1) % n]
        monitor.uniforms.uMix.value = Math.max(0, f / FADE_SECONDS)
      }
    },
    pxPerMetre: rig.pxPerMetre,
    dispose() {
      if (video) {
        video.pause()
        video.removeAttribute("src")
        video.load()
      }
      videoTex?.dispose()
      for (const o of owned) o.dispose()
      for (const t of [loaded.city, loaded.laptop, loaded.phone, ...loaded.screens]) t.dispose()
    },
  }
}
