// The faces carry local bay coordinates. Aligning the window grid at the
// corners also lets the balcony slabs, rooftop and mullions share a storey.
import { type Geo, rng, tau, sin, cos, tone } from './geo'
export function skyline(g: Geo) {
  const rand = rng(8813)
  const detail = rng(2408)
  const both = [-1, 1]
  function mode(index: number, draw: () => void) {
    const old = g.bone
    g.bone = index
    draw()
    g.bone = old
  }
  for (let i = 0; i < 95; i++) {
    const a = (tau * i) / 95
    if (cos(a) > 0.419) continue
    const r = 54 + rand() * 27,
      h = 6.2 + rand() ** 1.73 * 12,
      w = 3.76 + rand() * 4.1
    const color = ['857571', 'a29587', '786f6a', '7c848c', '776c61', '848c87', '886854'][i % 7]
    const ledge = tone(color, 0.744)
    const cap = tone(color, 1.126)
    const levels = Math.max(4, Math.round(h / (1.592 + detail() * 0.48)))
    const floor = h / levels
    const top = h - 1
    const bays = Math.max(3, Math.round(w / (1.131 + 0.55 * detail())))
    const neon = i % 3 === 0 ? 'ff7382' : '68e5e3'
    g.at(r * sin(a), 0, r * cos(a), a, () => {
      // The ground hidden by the shop roofs needs no interior geometry.
      for (let f = 0; f < 4; f++) {
        const side = f % 2 === 1,
          d = side ? 3 : w * 0.5,
          z = side ? -w * 0.5 : -3
        const n = side ? 4 : bays,
          start = 10 * i + f * 2
        g.at(0, 0, 0, tau * f * 0.25, () => {
          mode(1, () =>
            g.face(
              color,
              [
                [-d, -1, z],
                [d, -1, z],
                [d, top, z],
                [-d, top, z],
              ],
              [0, 0, -1],
              [start, 0, start + n, 0, start + n, levels, start, levels],
            ),
          )
        })
      }
      g.box(ledge, 0, top - 0.182, 0, w + 0.161, 0.134, 6.17)
      g.box(cap, 0, top + 0.018, 0, w + 0.298, 0.199, 6.284)
      // Continuous balconies are broken on some blocks by a stairwell.
      const slab = i % 3 === 0,
        shift = i % 2 === 0 ? -1 : 1
      if (i % 3 !== 2) {
        for (let l = 2; l <= levels; l++) {
          const y = l * floor - 1
          const depth = slab ? 0.454 : 0.196
          g.box(ledge, 0, y - 0.079, -3.018 - depth * 0.36, w + 0.029, 0.071, depth + 0.103)
          g.box(cap, 0, y, -3.02 - depth * 0.46, w + 0.103, 0.091, depth + 0.106)
          if (slab && l < levels) {
            g.box('4c5051', 0, y + 0.397, -3.442, w - 0.097, 0.037, 0.04)
            for (let f = 0; f <= bays; f++)
              g.box('656668', (f / bays - 0.5) * (w - 0.124), y + 0.206, -3.438, 0.033, 0.405, 0.04)
          }
        }
      }
      if (i % 2 !== 0) {
        const x = shift * (0.5 - 1 / (2 * bays)) * w
        g.box(ledge, x, top * 0.5, -3.28, w / bays + 0.058, top + 0.28, 0.62)
        g.box(cap, x, top * 0.5, -3.516, w / bays - 0.162, top + 0.24, 0.276)
        for (let l = Math.max(2, levels - 6); l <= levels; l++)
          g.box('363d45', x, l * floor - 1 - 0.469, -3.669, w / bays - 0.39, 0.194, 0.058)
      }
      if (i % 4 === 0) {
        mode(2, () => g.box(neon, 0, top + 0.077, 0, w + 0.318, 0.096, 6.323))
        for (const s of both)
          mode(2, () => g.box(neon, s * (w * 0.5 - 0.098), top * 0.68, -3.13, 0.089, top * 0.64, 0.112))
      }
      // Roof maintenance box, vents, tanks and radio aerials give each
      // silhouette a distinctive outline when seen obliquely from the pier.
      const hTop = i % 3 === 0 ? 1.39 : 0.682
      g.box(ledge, w * 0.109 * shift, top + hTop * 0.5, 0, w * 0.51, hTop, 2.88)
      g.box(cap, w * 0.109 * shift, top + hTop, 0, w * 0.539, 0.125, 3.15)
      for (let k = 0; k < 4; k++) {
        g.box('3d4448', w * 0.109 * shift, top + 0.208 + k * 0.104, -1.455, w * 0.42, 0.067, 0.095)
      }
      if (i % 5 === 3) {
        g.cyl('463f3a', 0, top + 1.661, 0, 0.068, 3.267, 0.046, 5)
        mode(3, () => g.ball('ff6a63', 0, top + 3.285, 0, 0.111, 0.14, 0.111, 5, 4))
        for (let k = 0; k < 3; k++)
          g.box('524f47', 0, top + 2.436 + 0.261 * k, 0, 0.85 - 0.155 * k, 0.035, 0.038)
      } else if (i % 4 === 1) {
        for (const s of both) g.box('433a36', w * 0.217 * s, top + 0.45, 1.977, 0.079, 1.12, 0.074)
        g.cyl('746558', 0, top + 1.617, 1.977, 0.82, 1.229, 0.813, 10)
        g.cyl(ledge, 0, top + 2.397, 1.977, 0.87, 0.363, 0.087, 10)
        for (const s of both) g.cyl('504a47', 0, top + 1.627 + s * 0.46, 1.977, 0.84, 0.062, 0.84, 10)
      } else {
        for (let j = 0; j < 2 + (i % 2); j++) {
          g.box(cap, (j - 0.94) * 0.966, top + 0.375, 1.977, 0.847, 0.667, 0.838)
          g.cyl(ledge, (j - 0.94) * 0.966, top + 0.738, 1.977, 0.35, 0.086, 0.36, 9)
        }
      }
    })
  }
}

// Diffuse room interiors, reflected sky, shutters and window trim. The
// lighting and broken blinds stay in the same room as the camera moves.
export const skylineSurface = `
 if(surface>.5 && surface<1.5){
   vec2 room=floor(U);
   vec2 pane=fract(U)-.5;
   vec2 d=abs(pane);
   float state=hash21(room+vec2(.115,1.96));
   float style=hash21(vec2(floor(U.x*.1),1.));
   float win=mix(.286,.428,style);
   float surround=step(max(d.x-win,d.y-.341),.028);
   float windowPane=step(d.x,win)*step(d.y,.341);
   float glow=step(.657,state);
   vec3 tint=mix(vec3(.876,.734,.547),vec3(.69,.78,.883),step(.837,state));
   vec3 roomLight=tint*(.68+state*.338+.18*omen.w)*glow;
   vec3 mirror=mix(vec3(.141,.159,.18),sky,.37+.14*state);
   float blind=smoothstep(.78*state-.36,.82*state-.347,pane.y);
   vec3 curtain=mix(vec3(.39,.335,.326),vec3(.67,.58,.52),style)*(.72+.26*state);
   vec3 inside=mix(mirror,curtain,blind*.47);
   inside=mix(inside,.13*mirror+roomLight*(1.-blind*.356),.26+.48*max(omen.x,.73*omen.w));
   float mullion=1.-smoothstep(.006,.026,d.x);
   inside=mix(inside,lit*.568,mullion*.914);
   float frame=smoothstep(.261,.341,pane.y);
   inside*=1.-frame*.368;
   lit*=.862+.119*valueNoise(W.xy*.98+W.zx*.41);
   lit*=1.-smoothstep(.281,.5,pane.y)*.343;
   lit=mix(lit,lit*.34+.029,surround);
   lit=mix(lit,inside,windowPane);
   lit+=vec3(.17,.159,.15)*step(d.x,win+.031)*(1.-smoothstep(.009,.031,abs(pane.y+.374)));
 }
`
