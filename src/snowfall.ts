import { Geo, ShaderMaterial, rng, type Scene, type P } from './geo'

// The flurry wraps in world space around the viewer. Direction changes and
// camera zoom leave individual flakes where they are. One transparent draw.
const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 color;
uniform mat4 viewProjection;
uniform vec3 viewer;
uniform float time,aspect;
varying vec2 q;
varying vec3 light;
void main(){
 float seed=color.a;
 float pace=.56+.62*color.g;
 float t=time;
 vec3 p=position;
 float span=color.b>.5?40.:15.;
 p.y-=pace*t;
 p.x+=.56*t+.5*sin(.91*t+seed)+.26*sin(t*1.72+seed*3.)+.9*sin(.38*t+.13*position.z);
 p.z+=.14*t+.37*cos(t+seed);
 vec3 extent=vec3(span,14.,span);
 vec3 relative=mod(p-viewer+.5*extent,extent)-.5*extent;
 p=viewer+relative;
 float d=length(relative);
 float alpha=smoothstep(.33,1.63,d)*(1.-smoothstep(.38*span,.5*span,d));
 alpha*=smoothstep(.0,.32,p.y)*(1.-smoothstep(5.4,6.99,abs(relative.y)));
 float radius=(.011+color.r*color.r*.031)*(.52+.48*smoothstep(.72,4.2,d));
 float blur=1.-smoothstep(.42,2.4,d);
 vec2 corner=uv*vec2(1.,1.+.21*color.g);
 vec4 clip=viewProjection*vec4(p,1.);
 // Keep the near field light in the line of sight. Scale in viewport
 // pixels so widescreen displays do not stretch flakes into horizontal ovals.
 vec2 focus=clip.xy*vec2(aspect,1.)/max(.05,clip.w);
 alpha*=1.-.52*(1.-smoothstep(.02,.19,dot(focus,focus)))*(1.-smoothstep(2.,6.,d));
 float sunset=clamp(.38+dot(relative,vec3(-.69,.13,.42))/max(.1,d),0.,1.);
 clip.xy+=vec2((corner.x-.175*corner.y)/aspect,corner.y)*max(.00263*d,radius)*(1.+blur*.93);
 gl_Position=clip;
 q=uv;
 light=vec3(alpha*(.665+.194*cos(t*2.7+seed))*(1.-blur*.69),blur,sunset);
}`
const fragmentSource = `
precision highp float;
varying vec2 q;
varying vec3 light;
void main(){
 float r=dot(q,q);
 float a=1.-smoothstep(.115-light.y*.15,.96,r);
 gl_FragColor=vec4(mix(vec3(.794,.873,1.),vec3(1.,.954,.863),light.z),light.x*a);
}`
export function snowfall(scene: Scene) {
  const mat = new ShaderMaterial(
    'Schneegestöber',
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ['position', 'uv', 'color'],
      uniforms: ['viewProjection', 'viewer', 'time', 'aspect'],
      needAlphaBlending: true,
    },
  )
  mat.backFaceCulling = false
  mat.disableDepthWrite = true
  const g = new Geo(),
    random = rng(241224)
  for (let i = 0; i < 9800; i++) {
    const j = i * 4,
      offset: P = [random() * 40, random() * 14, random() * 40]
    const scale = random(),
      speed = random(),
      seed = 91 * random()
    for (let k = 0; k < 4; k++) {
      g.pos.push(...offset)
      g.uv.push(k === 0 || k === 3 ? -1 : 1, k < 2 ? -1 : 1)
      g.col.push(scale, speed, i % 5 ? 1 : 0, seed)
    }
    g.idx.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const mesh = g.mesh(scene, 'Schneefall', mat)
  mesh.alwaysSelectAsActiveMesh = true
  mesh.alphaIndex = 7
  mesh.isPickable = false
  mat.isReady(mesh)
  return {
    mesh,
    draw(t: number, quality: number) {
      const cam = scene.activeCamera
      if (!cam) return
      mat.setVector3('viewer', cam.position)
      mat.setFloat('time', t)
      mat.setFloat('aspect', scene.getEngine().getAspectRatio(cam))
      mesh.subMeshes[0].indexCount = [0, 3200, 6200, 9800][quality] * 6
    },
  }
}
