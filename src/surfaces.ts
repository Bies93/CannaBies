import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'

// Share the photographed material library between the plaza, woodwork and glass.
// The portable build supplies identical data URLs. Both builds use mipmapped textures.
const library = new WeakMap<Scene, Map<string, Texture>>()
const decoded = new Map<string, ImageBitmap>()
const source = (file: string) =>
  (window as Window & { CB_MAPS?: Record<string, string> }).CB_MAPS?.[file] ?? './textures/' + file
// Decode on the browser's image workers while fonts, guest models and WebGL
// initialise. Babylon keeps each bitmap available to restore a lost context.
// If a format or API fails, surfaceTexture uses the standard image loader.
export async function prepareSurfaces() {
  if (typeof createImageBitmap !== 'function') return
  const files = [
    'dusk.webp',
    'grey.webp',
    'moon.webp',
    'district.webp',
    'grain.jpg',
    'stone.webp',
    'stone-n.jpg',
    'faces.webp',
  ]
  await Promise.all(
    files.map(async (name) => {
      try {
        const response = await fetch(source(name))
        if (!response.ok) return
        const bitmap = await createImageBitmap(await response.blob(), {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        })
        decoded.set(name, bitmap)
      } catch {}
    }),
  )
}
export function surfaceTexture(scene: Scene, file: string) {
  let assets = library.get(scene)
  if (!assets) {
    assets = new Map()
    library.set(scene, assets)
  }
  let tex = assets.get(file)
  if (!tex) {
    const img = decoded.get(file)
    tex = new Texture(source(file), scene, {
      noMipmap: false,
      invertY: false,
      samplingMode: Texture.TRILINEAR_SAMPLINGMODE,
      buffer: img,
    })
    decoded.delete(file)
    tex.name = file
    tex.anisotropicFilteringLevel = file.startsWith('stone') ? 8 : 4
    assets.set(file, tex)
  }
  return tex
}
export const skyNames = ['dusk', 'grey', 'moon']
export function bindSky(m: ShaderMaterial, scene: Scene) {
  for (const name of skyNames) {
    const tex = surfaceTexture(scene, name + '.webp')
    tex.wrapV = Texture.CLAMP_ADDRESSMODE
    tex.anisotropicFilteringLevel = 2
    m.setTexture(name, tex)
  }
}
export function bindDistrict(m: ShaderMaterial, scene: Scene, mode: string) {
  if (mode === 'TOWN') bindSky(m, scene)
  if (mode !== 'TOWN' && mode !== 'FLOOR') return
  m.setTexture('district', surfaceTexture(scene, 'district.webp'))
  m.setTexture('grain', surfaceTexture(scene, 'grain.jpg'))
  if (mode === 'FLOOR') {
    m.setTexture('stone', surfaceTexture(scene, 'stone.webp'))
    m.setTexture('stoneNormal', surfaceTexture(scene, 'stone-n.jpg'))
  }
}

// A fixed equator, with the sun behind the palms to the west. Fold the upper
// half of the source Equirectangular image over the hemisphere at the waterline.
export const airGLSL = `
uniform sampler2D dusk,grey,moon;
vec3 atmosphere(vec3 r,float night,float overcast){
 float z=clamp(r.y,0.,.99999);
 float elevation=asin(z)*.63661977;
 float azimuth=atan(r.x,r.z)*.15915494;
 if(night>.5){
   vec3 cloud=texture2D(moon,vec2(azimuth+.507,1.-elevation)).rgb;
   float luma=dot(cloud,vec3(.27,.58,.15));
   vec3 moonlight=vec3(.105,.157,.266)*luma*cloud;
   moonlight+=vec3(.066,.095,.165)*(max(.0,.82-z));
   moonlight+=vec3(.224,.144,.13)*exp(-z*10.);
   moonlight+=smoothstep(.802,1.,luma)*vec3(.043,.079,.123);
   return moonlight;
 }
 if(overcast>.5){
  vec3 c=texture2D(grey,vec2(azimuth+.477,1.-pow(elevation,.57))).rgb;
  c=(c-.72)*1.419+.757;
  c+=vec3(.033,.011,.036);
  vec3 shade=mix(vec3(.77,.759,.771),vec3(.47,.523,.64),smoothstep(.0,.78,z));
  c=mix(c*vec3(1.,.997,1.016),shade,.257);
  return mix(vec3(.803,.789,.806),c,smoothstep(.01,.17,z));
 }
 float v=1.-pow(elevation,.538);
 vec3 c=texture2D(dusk,vec2(azimuth+.807,v)).rgb;
 vec3 sky=mix(vec3(.946,.692,.665),vec3(.321,.506,.819),smoothstep(.03,.286,z));
 sky=mix(sky,vec3(.084,.258,.551),smoothstep(.38,1.,z));
 float cumulus=smoothstep(-.198,-.036,c.r-c.b);
 vec3 cloud=mix(vec3(1.,.715,.527),vec3(1.,.93,.86),smoothstep(.08,.75,z));
 cloud=cloud*(c*1.04)+vec3(.114,.042,.032);
 vec3 seaAir=mix(c*vec3(.81,.858,.965),sky,.65);
 c=mix(seaAir,cloud,.94*cumulus);
 c+=vec3(.094,.052,.04)*pow(max(0.,dot(vec3(-.844,.131,.513),r)),8.);
 c+=vec3(-.01,.003,.075)*(1.-smoothstep(.08,.51,z));
 return mix(vec3(.995,.717,.648),c,smoothstep(0.,.092,z));
}
`
