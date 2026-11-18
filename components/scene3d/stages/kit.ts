/**
 * What every system stage shares: loading a Cycles-baked set (GLB + AVIF atlas), drawing it unlit through the shared
 * bakedMaterial, a cube reflection probe of that baked set for the live parts, and the scroll camera (keys of
 * position / aim / horizontal field of view, eased, with a slow drift and pointer parallax).
 */
import {
  CubeCamera,
  HalfFloatType,
  type Material,
  MathUtils,
  type Mesh,
  NoColorSpace,
  type Object3D,
  type PerspectiveCamera,
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  type Texture,
  TextureLoader,
  Vector3,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
} from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

import { bakedMaterial } from "../baked"
import type { Quality } from "../data"

export const ease = (x: number) => x * x * (3 - 2 * x)

/**
 * A stage's exposure (a factor on the shared mount's, which is Sky of Anu's 2^(0.55 + 0.3)) that matches the view
 * exposure `ev` its Blender poster was rendered with. The live film (bloom, its contrast curve) reads ~0.4 EV
 * brighter than Blender's AgX look at the same exposure, measured on the Workshops and office posters.
 */
export const stageExposure = (ev: number) => 2 ** (ev - 0.85 - 0.4)
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

const loader = new TextureLoader()

/** a texture: sRGB colour or raw data, tiling or clamped; `uv` = read through glTF UVs (no flip) */
export async function loadTexture(url: string, renderer: WebGLRenderer, opts: { srgb?: boolean; repeat?: boolean; uv?: boolean } = {}) {
  const t = await loader.loadAsync(url)
  t.colorSpace = opts.srgb === false ? NoColorSpace : SRGBColorSpace
  if (opts.repeat) t.wrapS = t.wrapT = RepeatWrapping
  if (opts.uv) t.flipY = false
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  t.needsUpdate = true
  return t
}

/** a baked set: its geometry and its atlas at the tier's size (`<name>.glb`, `<atlas>-<q>.avif`) */
export async function loadBakedSet(base: string, name: string, renderer: WebGLRenderer, q: Quality, atlas = name) {
  const [gltf, bake] = await Promise.all([new GLTFLoader().loadAsync(`${base}${name}.glb`), loadTexture(`${base}${atlas}-${q}.avif`, renderer, { uv: true })])
  return { gltf, bake }
}

export type BakedSet = Awaited<ReturnType<typeof loadBakedSet>>

/**
 * The set's meshes, moved into `into`: each glTF material name picks its material from `special` (glows, glass,
 * screens…); everything else is the bake, unlit. Returns the meshes by material name and what to dispose.
 */
export function placeBakedSet(set: BakedSet, scale: number, into: Object3D, special: Record<string, Material> = {}) {
  set.gltf.scene.updateMatrixWorld(true)
  const baked = bakedMaterial(set.bake, scale)
  const byName: Record<string, Mesh[]> = {}
  const meshes: Mesh[] = []
  set.gltf.scene.traverse((o) => {
    const mesh = o as Mesh
    if (mesh.isMesh) meshes.push(mesh)
  })
  for (const mesh of meshes) {
    const name = (mesh.material as Material).name
    ;(mesh.material as Material).dispose()
    mesh.material = special[name] ?? baked
    ;(byName[name] ??= []).push(mesh)
    into.attach(mesh)
  }
  return {
    byName,
    meshes,
    dispose() {
      baked.dispose()
      set.bake.dispose()
      for (const m of meshes) m.geometry.dispose()
    },
  }
}

/** a cube reflection probe of a (baked) scene at `at`, prefiltered for PBR reflections */
export function reflectionProbe(renderer: WebGLRenderer, scene: Scene, at: Vector3, size = 512, far = 80) {
  const cubeRT = new WebGLCubeRenderTarget(size, { type: HalfFloatType })
  const cubeCam = new CubeCamera(0.05, far, cubeRT)
  cubeCam.position.copy(at)
  cubeCam.update(renderer, scene)
  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromCubemap(cubeRT.texture)
  pmrem.dispose()
  cubeRT.dispose()
  return env
}

/** move every child of `from` into `to`, keeping world transforms (a probe is captured in its own scene first) */
export function moveAll(from: Object3D, to: Object3D) {
  for (const o of from.children.slice()) to.attach(o)
}

export type CameraKey = { at: number; pos: number[]; target: number[]; hfov: number }

/**
 * The scroll camera: keys in three.js metres (x mirrored for RTL), eased between keys; a slow drift and the pointer
 * turn it a little about its aim. `hfov` is horizontal, so the frame holds its width on any aspect.
 */
export function scrollCamera(camera: PerspectiveCamera, keys: CameraKey[], rtl: boolean, sway = { drift: 0.035, pointer: 0.045, lift: 0.1 }) {
  const k = keys.map((c) => ({
    at: c.at,
    pos: new Vector3(rtl ? -c.pos[0] : c.pos[0], c.pos[1], c.pos[2]),
    target: new Vector3(rtl ? -c.target[0] : c.target[0], c.target[1], c.target[2]),
    hfov: c.hfov,
  }))
  const pos = new Vector3()
  const aim = new Vector3()
  const up = new Vector3(0, 1, 0)
  let aspect = 16 / 10
  return {
    resize(width: number, height: number) {
      aspect = width / Math.max(1, height)
      camera.aspect = aspect
    },
    update(progress: number, time: number, pointer: { x: number; y: number }) {
      let i = 0
      while (i < k.length - 2 && progress > k[i + 1].at) i++
      const k0 = k[i]
      const k1 = k[i + 1]
      const u = ease(clamp01((progress - k0.at) / (k1.at - k0.at)))
      pos.copy(k0.pos).lerp(k1.pos, u)
      aim.copy(k0.target).lerp(k1.target, u)
      const yaw = Math.sin(time * 0.05) * sway.drift + pointer.x * sway.pointer
      pos.sub(aim).applyAxisAngle(up, yaw).add(aim)
      pos.y += -pointer.y * sway.lift
      camera.position.copy(pos)
      camera.lookAt(aim)
      const hfov = MathUtils.lerp(k0.hfov, k1.hfov, u)
      camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(hfov / 2)) / aspect))
      camera.updateProjectionMatrix()
    },
    pxPerMetre(height: number) {
      return height / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)))
    },
  }
}

export function disposeTextures(list: (Texture | undefined)[]) {
  for (const t of list) t?.dispose()
}
