import type { Game } from './game'
import type { Cast, Fire, Saws, Spin, Tip } from './special'
import { sin, cos, clamp, pi, tau, add, sub, mul, cross, unit, type P } from './geo'
import { amber, jade, surf } from './spellArt'
import { nova } from './eventLight'

// These strips share the particle batch. fx.z is distance along a strip,
// U.y runs across it. Each blade, jet and hem has one continuous UV domain.
export const specialSurfaces = `
 if(fx.x>36.5){
   float radius=length(U);
   float rim=smoothstep(.57,.936,radius);
   float glint=1.-smoothstep(.05,.178,length(U+vec2(.36,-.47)));
   vec3 tint=.5+.5*cos(vec3(.1,2.1,4.2)+U.y*3.+fx.z+fx.y*4.);
   c=mix(c,vec3(.69,.86,.92)+.28*tint,rim)+glint;
   a=(.081+.62*rim+.86*glint)*(1.-smoothstep(.83,1.,radius));
 }else if(fx.x>35.5){
   float v=abs(U.y);
   float stripe=1.-smoothstep(.028,.047,abs(abs(U.y-.03)-.72));
   float pile=hash(floor(vec2(fx.z*1960.,U.y*66.)));
   float light=.76+.22*cos(fx.z*26.-fx.y*9.+U.y*1.6)+.17*pile;
   c=mix(c,vec3(.94,.987,1.),stripe)*light+.34*vec3(.39,.75,.98)*smoothstep(.76,1.,v);
   a=(1.-smoothstep(.918,1.,v))*smoothstep(0.,.09,fx.z)*(1.-smoothstep(.85,1.,fx.z));
 }else if(fx.x>34.5){
   float x=fx.z,y=U.y;
   float serration=fract(x*9.+abs(y)*.78);
   float edge=abs(y)+.29*serration*smoothstep(.29,.83,abs(y));
   float vein=abs(fract(x*9.-abs(y)*.91)-.5);
   float ridge=exp(-abs(y)*18.)+.31*exp(-vein*19.);
   float polish=pow(max(0.,cos(x*7.+fx.y*15.+y)),16.);
   c=mix(vec3(.015,.095,.044),c,.23+.43*x+.15*sign(y));
   c+=vec3(.89,1.,.32)*(.74*ridge+.49*polish+1.01*smoothstep(.79,.99,edge));
   a=1.-smoothstep(.96,1.04,edge);
 }else if(fx.x>33.5){
   vec2 st=vec2(12.*fx.z-8.3*fx.y,U.y*2.);
   float noise=.53*vapor(st)+.29*vapor(st*2.7)+.18*vapor(st*6.8);
   float y=abs(U.y+.29*(noise-.52));
   float core=exp(-y*y*32.);
   float fuel=noise-.67*y;
   c=mix(vec3(.53,.043,.014),c,smoothstep(.01,.32,fuel));
   c+=vec3(1.,.81,.32)*core+vec3(.32,.33,.14)*smoothstep(.42,.52,fuel);
   a=smoothstep(-.074,.34,fuel+.12*core)*(1.-smoothstep(.64,.99,y));
 }else`
const gold: P = [1, 0.72, 0.126],
  foam: P = [0.69, 0.955, 1],
  indigo: P = [0.238, 0.316, 0.848]
const pt = (p: Tip): P => [p.x, p.y, p.z]
function glow(g: Game, at: P, r: number, hue: P, alpha: number, style = 5, seed = 0) {
  const a = g.camera.rotation.y
  g.fx.quad(...at, [r * cos(a), 0, -r * sin(a)], [0, r, 0], hue, alpha, style, g.clock, seed)
}
function jet(g: Game, s: Fire) {
  const t = s.age,
    start = pt(s.from),
    end = pt(s.end)
  const side: P = [cos(s.yaw), 0, -sin(s.yaw)]
  const forward: P = [sin(s.yaw), 0, cos(s.yaw)]
  const charge = clamp(t * 6) * clamp((s.endAt + 0.2 - t) * 5)
  const base = add(start, mul(forward, 0.48))
  const delta = sub(end, base)
  const span = Math.hypot(...delta)
  const d = unit(delta)
  const up = unit(cross(d, side))
  const n = g.world.detail === 1 ? 10 : 21
  if (t < 0.27) {
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4 + 5.9 * t
      const r = 0.084 + 0.82 * (1 - clamp(t * 4.8))
      const q = add(base, [side[0] * cos(angle) * r, r * sin(angle), side[2] * cos(angle) * r])
      glow(g, q, 0.097, gold, charge)
    }
  }
  glow(g, base, 0.38 + 0.13 * sin(t * 16), amber, charge * 0.73)
  if (span < 0.17 || t < 0.18 || delta[0] * forward[0] + delta[2] * forward[2] < 0) return
  const w = s.width * charge
  // A hot core inside two counter-wound streams of incandescent ash.
  const eye = g.camera.position
  const facing = unit(cross(d, [eye.x - base[0], eye.y - base[1], eye.z - base[2]]))
  g.fx.strip(base, end, mul(facing, 0.13 * w), mul(facing, 0.87 * w), 0, 1, [1, 0.339, 0.022], 0.94, 34, t)
  for (const sign of [-1, 1]) {
    let last = base,
      lastSpan = mul(up, 0.05)
    for (let i = 1; i <= n; i++) {
      const f = i / n,
        a = f * span * 2.1 - t * 15.3 + sign * 0.91
      const center = add(base, mul(delta, f))
      const wave = add(mul(side, cos(a)), mul(up, sin(a)))
      const tip = add(center, mul(wave, w * (0.087 + 0.51 * f) * sign))
      const ribbon = mul(facing, w * (0.11 + 0.22 * f))
      g.fx.strip(last, tip, lastSpan, ribbon, (i - 1) / n, f, sign > 0 ? gold : amber, 0.88, 22, t)
      last = tip
      lastSpan = ribbon
      if (i % 3 === 0) glow(g, tip, w * (0.314 + 0.41 * f), amber, 0.57, 17, i + sign)
    }
  }
  for (let i = 0; i < 3; i++) {
    const u = (t * 2 + i / 3) % 1,
      at = add(base, mul(delta, u))
    const r = (0.14 + 0.59 * u) * w
    g.fx.quad(...at, mul(side, r), mul(up, r), gold, 0.68 * sin(pi * u), 8, 3.8)
  }
  glow(g, end, 0.93 * w, amber, 0.93)
  glow(g, end, 0.66 * w, gold, 0.82, 17)
  if (nova.w < 0.49 * charge) nova.set(...end, 0.49 * charge)
}
function saws(g: Game, s: Saws) {
  const t = s.age,
    az = s.yaw
  const sides: P = [cos(az), 0, -sin(az)]
  const amount = g.world.detail === 1 ? 4 : 8
  for (const b of s.blades) {
    if (b.gone) continue
    const age = t - 0.18
    let center = pt(b.at)
    if (age < 0)
      center = add(
        center,
        add(mul(sides, b.side * (0.73 - (0.45 * t) / 0.18)), [0.43 * sin(az), -0.16, 0.43 * cos(az)]),
      )
    const r =
      0.92 *
      (age < 0 ? 0.29 * clamp(t * 9) : clamp((age + 0.03) * 8)) *
      (b.home ? clamp((0.64 - age + b.turn) * 8) : 1)
    const pitch = 0.31 + 0.23 * sin(t * 7 + b.side)
    const tangent: P = [sin(az) * cos(pitch), sin(pitch), cos(az) * cos(pitch)]
    const ray = (a: number) => add(mul(sides, cos(a)), mul(tangent, sin(a)))
    // The two wheels counter-rotate. Each serrated sickle is a curved,
    // pitched surface; its projected width changes as the wheel banks.
    for (let j = 0; j < 7; j++) {
      const a = b.side * ((j * tau) / 7 + t * 14.2)
      let last = add(center, mul(ray(a), r * 0.13)),
        lastWidth = mul(ray(a + pi * 0.5), 0.087 * r)
      for (let i = 1; i <= amount; i++) {
        const f = i / amount,
          theta = a - b.side * (0.26 * f + 0.65 * f * f)
        const end = add(center, mul(ray(theta), r * (0.13 + 0.87 * f)))
        end[1] += b.side * 0.113 * r * sin(pi * f)
        const width = mul(ray(theta + pi * 0.5), r * (0.008 + 0.187 * sin(pi * (0.19 + 0.81 * f))))
        g.fx.strip(last, end, lastWidth, width, (i - 1) / amount, f, jade, 1, 35, t + a * 0.03)
        last = end
        lastWidth = width
      }
      glow(g, last, 0.141 * r, gold, 0.86)
    }
    g.fx.quad(...center, mul(sides, r * 1.07), mul(tangent, r * 1.07), jade, 0.77, 8, 2.7)
    g.fx.quad(...center, mul(sides, r * 0.33), mul(tangent, r * 0.33), gold, 0.96, 13, t)
    glow(g, center, r * 0.33, jade, 0.94)
    g.fx.quad(center[0], 0.025, center[2], [r, 0, 0], [0, 0, r], jade, 0.24, 5)
    for (let i = 1; i < b.history.length; i++) {
      const u = i / b.history.length
      const w = mul(sides, r * (0.09 + 0.4 * u))
      g.fx.strip(
        pt(b.history[i - 1]),
        pt(b.history[i]),
        w,
        w,
        (i - 1) / 8,
        i / 8,
        b.home ? gold : jade,
        u * 0.49,
        22,
        t,
      )
    }
  }
}
function spin(g: Game, s: Spin) {
  const p = g.player,
    t = s.age
  const gain = clamp(t / 0.28) * clamp((s.releaseAt + 0.34 - t) / 0.35)
  const r = (1.87 + 0.34 * cos(t * 4.4) + clamp((t - s.releaseAt) * 3) * 1.95) * gain
  const steps = g.world.detail === 1 ? 26 : 51
  const yaw = g.camera.rotation.y
  // Rippling terry towels climb the vortex, leaving the central sightline clear.
  for (const sign of [-1, 1]) {
    let last: P = [0, 0, 0],
      width: P = [0, 0, 0]
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        angle = t * 10.8 - u * 6.94 + (sign * pi) / 2
      const radius = r * (0.66 + 0.54 * u + 0.061 * sin(13 * u + 5 * t))
      const y = p.y + 0.21 + gain * (1.72 * u + 0.152 * sin(3 * angle - 8 * t))
      const end: P = [p.x + sin(angle) * radius, y, p.z + cos(angle) * radius]
      const w = 0.184 * gain,
        tilt = 0.68 * sin(2 * angle + 3 * t)
      const edge: P = [sin(angle) * w * tilt, w, cos(angle) * w * tilt]
      const fade = Math.abs(cos(angle - yaw))
      const nearEye = g.first && cos(angle - yaw) > 0.6
      const opacity = nearEye ? 0.154 : 0.85 - 0.35 * fade
      if (i) g.fx.strip(last, end, width, edge, (i - 1) / steps, u, indigo, opacity, 36, t)
      if (i % 4 === 0) glow(g, end, 0.215 * gain, surf, 0.43)
      last = end
      width = edge
    }
  }
  const radius = s.reach * gain
  g.fx.quad(p.x, p.y + 0.027, p.z, [radius, 0, 0], [0, 0, radius], surf, 0.56, 8, 4.9)
  for (let i = 0; i < steps; i++) {
    const a = t * (5.71 + (i % 4)) + i * 2.399
    const u = (0.924 * t + 0.683 * i) % 1
    const dist = r * (0.64 + 0.88 * u)
    const y = p.y + u * 2.75
    const at: P = [p.x + sin(a) * dist, y, p.z + cos(a) * dist]
    glow(g, at, (0.055 + (0.123 * (i % 6)) / 5) * gain, foam, sin(pi * u), 37, i)
    if (i % 3 === 0) {
      const x = sin(a) * r * 1.12,
        z = cos(a) * r * 1.12
      g.fx.quad(
        p.x + x,
        p.y + 0.067,
        p.z + z,
        [z * 0.26, 0, -x * 0.26],
        [x * 0.084, 0.058, z * 0.084],
        foam,
        0.76 * gain,
        4,
        t,
        i,
      )
    }
  }
}
export function drawSpecial(g: Game, s: Cast) {
  if (s.kind === 'joint') jet(g, s)
  else if (s.kind === 'leaf') saws(g, s)
  else spin(g, s)
}
