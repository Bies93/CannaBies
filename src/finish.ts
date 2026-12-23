import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess'
import { Effect } from '@babylonjs/core/Materials/effect'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { light } from './lighting'
import type { Game } from './game'
const head = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 pixel;
`
Effect.ShadersStore.beachBrightPixelShader =
  head +
  `
uniform float night;

// Reconstruct view-space positions from the depth attachment already rendered
// for MSAA. The shorter one-sided derivative at a silhouette belongs to the
// current object. The opposite one can be many metres away.
uniform sampler2D cameraDepth;
uniform vec4 lens;
float viewZ(vec2 uv) {
 float z=texture2D(cameraDepth,uv).r;
 return lens.z/(1.-z+z*lens.w);
}
vec3 viewPosition(vec2 uv){
 float z=viewZ(uv);
 return vec3((uv-.5)*lens.xy,1.)*z;
}
float ambientContact(vec2 uv){
 if(lens.z<=0.)return 1.;
 vec3 p=viewPosition(uv);
 if(p.z>39.||p.z<.48)return 1.;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 a=p-viewPosition(uv-dx),b=viewPosition(uv+dx)-p;
 vec3 c=p-viewPosition(uv-dy),d=viewPosition(uv+dy)-p;
 vec3 N=-normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float radius=.314+smoothstep(2.,21.,p.z)*.537;
 float bias=.008+.0021*p.z;
 float start=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
 vec2 ray=vec2(cos(start),sin(start));
 mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
 float occ=.0;
 for(int k=0;k<18;k++){
   float t=(float(k)+.771)/18.;
   float r=radius*mix(.094,.98,t*t);
   vec2 tap=uv+ray*r/(lens.xy*p.z);
   vec3 delta=viewPosition(tap)-p;
   float l2=dot(delta,delta)+.0001;
   float fade=max(0.,1.-l2/(radius*radius));
   float hemi=max(0.,(dot(N,delta)-bias)*inversesqrt(l2)-.048);
   occ+=fade*fade*hemi;
   ray=spin*ray;
 }
 return 1.-min(.583,occ*.157)*(1.-smoothstep(24.,39.,p.z));
}

void main(){
 vec3 c=texture2D(textureSampler,vUV+pixel).rgb+texture2D(textureSampler,vUV-pixel).rgb;
 c+=texture2D(textureSampler,vUV+vec2(pixel.x,-pixel.y)).rgb+texture2D(textureSampler,vUV-vec2(pixel.x,-pixel.y)).rgb;
 c*=.25;
 float y=max(max(c.r,c.b),c.g)*.62+dot(c,vec3(.2126,.7152,.0722))*.38;
 gl_FragColor=vec4(c*smoothstep(.725-night*.19,1.,y),ambientContact(vUV));
}`
Effect.ShadersStore.beachBlurPixelShader =
  head +
  `
void main(){
 vec3 c=texture2D(textureSampler,vUV).rgb*.172;
 c+=.16*(texture2D(textureSampler,vUV-pixel*1.36).rgb+texture2D(textureSampler,vUV+pixel*1.36).rgb);
 c+=.122*(texture2D(textureSampler,vUV-pixel*3.1).rgb+texture2D(textureSampler,vUV+pixel*3.1).rgb);
 c+=.086*(texture2D(textureSampler,vUV-pixel*5.2).rgb+texture2D(textureSampler,vUV+pixel*5.2).rgb);
 c+=.046*(texture2D(textureSampler,vUV-pixel*7.7).rgb+texture2D(textureSampler,vUV+pixel*7.7).rgb);
 gl_FragColor=vec4(c,1.);
}`
Effect.ShadersStore.beachColorPixelShader =
  head +
  `
uniform sampler2D beauty,contact;
uniform float strength,blood;
uniform vec4 grade;
uniform float time;
void main(){
 vec2 uv=vUV-.5;
 float radial=dot(uv,uv);
 float dash=grade.z,vortex=grade.w;
 vec3 c=texture2D(beauty,vUV).rgb;
 // A restrained mid-frequency boost makes roughness and cloth fibres legible
 // after multisampling and upscaling. Clamp along luminous silhouette edges.
 vec2 texel=pixel*.453;
 vec3 box=texture2D(beauty,vUV+vec2(texel.x,0.)).rgb+texture2D(beauty,vUV-vec2(texel.x,0.)).rgb;
 box+=texture2D(beauty,vUV+vec2(0.,texel.y)).rgb+texture2D(beauty,vUV-vec2(0.,texel.y)).rgb;
 vec3 contrast=c-box*.25;
 // Local sharpening falls off at high-contrast edges to avoid halos.
 float gain=.54/(1.+13.*dot(contrast,contrast));
 c+=clamp(contrast*gain,-.043,.044);
 vec3 bloom=texture2D(textureSampler,vUV).rgb;
 if(dash+vortex>.01){
  vec2 stretch=uv*dash+vec2(-uv.y,uv.x)*vortex*.83;
  c=mix(c,(texture2D(beauty,vUV-stretch*.042).rgb+texture2D(beauty,vUV-stretch*.083).rgb+texture2D(beauty,vUV-stretch*.011).rgb)*.333,clamp(radial*1.55,0.,.61));
  float angle=atan(uv.y,uv.x);
  float ray=max(0.,cos(angle*61.+sin(angle*117.+time*.53)*4.+vortex*time*6.));
  c+=(dash*vec3(1.,.361,.07)+vortex*vec3(.45,1.,.066))*smoothstep(.035,.49,radial)*(.34+.37*pow(ray,8.));
 }
 vec2 stepAO=pixel*.78;
 float shade=texture2D(contact,vUV).a*.39;
 shade+=(texture2D(contact,vUV+stepAO).a+texture2D(contact,vUV-stepAO).a+
         texture2D(contact,vUV+vec2(stepAO.x,-stepAO.y)).a+texture2D(contact,vUV+vec2(-stepAO.x,stepAO.y)).a)*.1525;
 c*=1.-(1.-shade)*strength*vec3(.959,1.,1.04);
 vec3 halos=bloom*vec3(1.0,.925,1.04)*(.086+.315*grade.x-.036*grade.y);
 c+=halos*(1.-c*.89);
 vec3 grad=vec3(.085,.075,.096)*max(0.,.21-dot(c,vec3(.21,.72,.07)));
 c+=grad;
 c=mix(c,c*c*(3.-2.*c),.102);
 c*=mix(vec3(1.019,1.003,.986),vec3(1.,1.,1.),grade.x);
 float luma=dot(c,vec3(.2126,.7152,.0722));
 vec3 tint=mix(vec3(-.013,.003,.022),vec3(.022,.008,-.013),smoothstep(.14,.81,luma));
 c+=tint*(1.-grade.x*.7)*(.34+.66*sin(luma*3.14159));
 c*=1.-smoothstep(.125,.56,radial)*.141;
 if(blood>.001){
   float edge=smoothstep(.04,.43,radial);
   c=mix(c,c*vec3(.55,.12,.19)+vec3(.44,.004,.018),edge*blood*.78);
   c+=vec3(.08,-.03,-.025)*blood;
 }
 gl_FragColor=vec4(c,1.);
}`
export class Finish {
  passes: PostProcess[] = []
  enabled = false
  strength = 1.167
  constructor(private game: Game) {}
  set(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    const g = this.game,
      cam = g.camera
    for (const pass of this.passes) pass.dispose(cam)
    this.passes = []
    if (!enabled) return
    const add = (name: string, size: number) => {
      const p = new PostProcess(
        name,
        name,
        ['pixel', 'night', 'grade', 'time', 'strength', 'lens', 'blood'],
        name === 'beachColor' ? ['beauty', 'contact'] : name === 'beachBright' ? ['cameraDepth'] : [],
        size,
        cam,
        Texture.BILINEAR_SAMPLINGMODE,
      )
      this.passes.push(p)
      return p
    }
    const bright = add('beachBright', 1)
    bright.samples = 4
    const engine = g.scene.getEngine()
    const depth = !!engine.getCaps().depthTextureExtension
    bright.onSizeChanged = () => {
      const target = bright.inputTexture
      if (!depth || target.depthStencilTexture) return
      target.createDepthStencilTexture(0, false, false, bright.samples, 16, 'Kontaktschatten')
      target.resolveMSAADepth = true
    }
    bright.onApply = (e) => {
      const attachment = bright.inputTexture.depthStencilTexture
      const size = 2 * Math.tan(cam.fov * 0.5)
      e.setFloat4(
        'lens',
        size * engine.getAspectRatio(cam),
        size,
        attachment ? cam.minZ : 0,
        cam.minZ / cam.maxZ,
      )
      if (attachment) e._bindTexture('cameraDepth', attachment)
      else e.setTextureFromPostProcess('cameraDepth', bright)
      e.setFloat('night', light.x)
      e.setFloat2('pixel', 1.22 / bright.width, 1.22 / bright.height)
    }
    const x = add('beachBlur', 0.5)
    x.onApply = (e) => e.setFloat2('pixel', 1 / x.width, 0)
    const y = add('beachBlur', 0.38)
    y.onApply = (e) => e.setFloat2('pixel', 0, 1 / y.height)
    const final = add('beachColor', 0.38)
    final.onApply = (e) => {
      const scale = g.motionScale ?? 1
      e.setTextureFromPostProcess('beauty', bright)
      e.setTextureFromPostProcess('contact', x)
      e.setFloat('strength', this.strength)
      e.setFloat2('pixel', 1 / x.width, 1 / x.height)
      e.setFloat4(
        'grade',
        light.x,
        light.y,
        Math.min(1, (g.dash || 0) * 6) * scale,
        Math.min(1, (g.vortex || 0) * 2.6) * scale,
      )
      e.setFloat('time', g.clock)
      e.setFloat('blood', g.havoc.flash * scale)
    }
  }
}
