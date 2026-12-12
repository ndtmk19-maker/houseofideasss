import { Box3, type Group } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// The club's 3D logo, converted from the attached `club_logo_3d.blend` (Blender 5) to a GLB by a small SDNA reader:
// five meshes (the brain's core and branches in MAT_Logo_GoldBrain, the shield and its base in MAT_Logo_PurpleShield),
// Blender's Z-up turned to three's Y-up. Loaded once and shared by the solid logo and the point sampler.

let pending: Promise<{ root: Group; height: number; mid: number }> | null = null

export function loadLogoModel() {
  if (!pending) {
    pending = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/hoi-logo.glb`).then((g) => {
      const box = new Box3().setFromObject(g.scene)
      return { root: g.scene, height: box.max.y - box.min.y || 1, mid: (box.max.y + box.min.y) / 2 }
    })
    pending.catch(() => (pending = null))
  }
  return pending
}
