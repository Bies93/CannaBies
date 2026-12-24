import type { Game } from './game'
import { sleighAt } from './santaFlight'
import { ShaderMaterial, clamp, sin, cos, type Scene, type P } from './geo'
import { Model } from './cityModel'

// A single, distant sleigh crossing the bay. Each pair of hooves uses a
// separate phase and bends at the knee while the reins ride the same swell.
export function sleigh(scene: Scene) {
  const g = new Model()
  const red = 'a91929',
    gold = 'f9b451',
    coat = '6b3924',
    iron = '231826',
    snow = 'fff4d9'
  g.box(red, -0.35, 0.31, 0, 2.38, 0.54, 1.08)
  g.ball(red, -1.47, 0.66, 0, 0.24, 0.71, 0.58)
  g.ball(red, 0.846, 0.57, 0, 0.16, 0.41, 0.573)
  for (const s of [-1, 1]) {
    const z = s * 0.56
    g.path(
      gold,
      [
        [-1.89, -0.39, z],
        [0.93, -0.39, z],
        [1.29, -0.32, z],
        [1.44, -0.16, z],
        [1.44, 0.05, z],
        [1.32, 0.128, z],
        [1.197, 0.038, z],
      ],
      0.049,
      6,
    )
    for (const x of [-1.12, 0.62]) g.rod(gold, [x, -0.4, z], [x + 0.123, 0.08, z], 0.05, 0.05, 6)
    g.path(
      gold,
      [
        [-1.62, 1.23, z],
        [-0.91, 0.54, z],
        [0.36, 0.54, z],
        [0.98, 0.85, z],
      ],
      0.068,
    )
    g.rod(red, [-1.51, 0.49, z], [-1.51, 0.968, z], 0.44, 0.174, 7)
    g.rod(red, [-0.28, 1.311, z * 0.57], [0.36, 1.077, z * 0.75], 0.14, 0.11, 7)
    g.ball(snow, 0.3, 1.1, z * 0.73, 0.135, 0.134, 0.144)
    g.path(
      '4c2c1f',
      [
        [0.36, 1.064, z * 0.75],
        [1.89, 0.814, z * 0.77],
        [3.56, 1.26, z * 0.49],
        [4.677, 1.21, z * 0.57],
        [6.603, 1.632, z * 0.49],
      ],
      0.027,
      4,
    )
  }
  g.ball('965232', -1.125, 1.067, 0, 0.569, 0.672, 0.5)
  g.rod('97502a', [-1.13, 1.58, 0], [-1.33, 1.818, 0], 0.089, 0.21)
  for (const s of [-1, 1]) {
    const z = s * 0.558
    g.box(gold, -0.336, 0.103, z, 2.4, 0.052, 0.04)
    for (let i = 0; i < 5; i++) {
      const x = -1.05 + i * 0.399
      g.rod(gold, [x, 0.187, z], [x, 0.32, z], 0.005, 0.099, 5)
      g.rod(gold, [x, 0.32, z], [x, 0.449, z], 0.099, 0.005, 5)
    }
    g.ball(gold, -1.121, 1.601, s * 0.137, 0.089, 0.092, 0.078)
  }
  g.paint(10, () => {
    g.ball(red, -0.24, 1.012, 0, 0.441, 0.601, 0.483)
    g.ball('b7704a', -0.18, 1.715, 0, 0.294, 0.31, 0.268)
    g.ball(snow, 0.012, 1.54, 0, 0.226, 0.319, 0.281)
    for (const s of [-1, 1]) {
      g.ball(iron, -0.025, 1.781, s * 0.204, 0.045, 0.045, 0.028)
      g.ball(snow, -0.246, 1.348, s * 0.363, 0.209, 0.081, 0.093)
      g.ball(iron, -0.245, 0.967, s * 0.439, 0.381, 0.093, 0.069)
      g.box(gold, -0.053, 0.967, s * 0.494, 0.113, 0.127, 0.056)
    }
    g.ball('ff9979', 0.103, 1.733, 0, 0.129, 0.087, 0.134)
  })
  g.paint(11, () => {
    g.rod(red, [-0.155, 1.87, 0], [-0.572, 2.278, 0], 0.318, 0.086)
    g.ball(snow, -0.58, 2.235, 0, 0.138, 0.138, 0.138)
    g.cyl(snow, -0.169, 1.89, 0, 0.32, 0.115, 0.319, 10)
  })
  for (let i = 0; i < 2; i++) {
    const x = 3.12 + i * 3.06,
      h = 0.884 + i * 0.372
    g.at(x, h, 0, 0, () => {
      g.ball(coat, 0, 0, 0, 0.869, 0.323, 0.318)
      g.rod(coat, [0.49, 0.044, 0], [0.861, 0.72, 0], 0.257, 0.144)
      g.rod(snow, [0.595, 0.11, -0.11], [0.84, 0.63, -0.07], 0.141, 0.089)
      g.ball(coat, 0.971, 0.735, 0, 0.319, 0.188, 0.18)
      g.rod(coat, [-0.59, 0.138, 0], [-0.988, 0.241, 0], 0.139, 0.053)
      g.cyl(red, 0.777, 0.53, 0, 0.223, 0.118, 0.218, 9)
      g.paint(i ? 9 : 0, () => g.ball(i ? 'ff2b0a' : iron, 1.279, 0.711, 0, 0.091, 0.083, 0.086))
      for (const side of [-1, 1]) {
        const z = 0.146 * side
        g.path(
          '4f3424',
          [
            [0.87, 0.815, z],
            [0.684, 1.13, z * 1.76],
            [0.29, 1.261, z * 2.41],
            [0.168, 1.407, z * 2.471],
          ],
          0.03,
          5,
        )
        for (let j = 0; j < 3; j++)
          g.rod(
            '4f3424',
            [0.37 + j * 0.148, 1.239 - j * 0.052, z * 2.11],
            [0.43 + j * 0.194, 1.495 - j * 0.038, z * 2.19],
            0.027,
            0.011,
            4,
          )
        for (const end of [-1, 1]) {
          const pivot = 0.52 * end,
            knee = 0.652 * end
          g.paint((side < 0 ? 1 : 3) + (end + 1) / 2 + 4 * i, () => {
            g.rod(coat, [pivot, 0, z], [knee, -0.396, z], 0.128, 0.074, 6)
            g.rod(coat, [knee, -0.396, z], [knee + end * 0.333, -0.72, z], 0.075, 0.046, 5)
            g.ball(iron, knee + end * 0.367, -0.761, z, 0.094, 0.084, 0.063, 5, 4)
          })
        }
      }
    })
  }
  const mat = new ShaderMaterial(
    'Abendflug',
    scene,
    {
      vertexSource: `
 precision highp float;
 attribute vec3 position,normal;
 attribute vec4 color;
 uniform float time,shock;
 uniform mat4 worldViewProjection;
 varying vec3 tint;
 void main(){
  vec3 p=position;
  float part=color.a;
  if(part>.5&&part<8.5){
    float i=step(4.5,part);
    float dir=mod(part,2.)>.5?-1.:1.;
    vec2 joint=vec2(3.12+i*3.06+.52*dir,.884+i*.372);
    float stride=sin(time*6.9+i*1.22+step(0.,p.z)*1.78);
    vec2 d=p.xy-joint;
    float a=dir*(.178+.57*stride);
    d.x+=.12*min(0.,d.y+.4)*(.51+stride);
    p.xy=joint+mat2(cos(a),sin(a),-sin(a),cos(a))*d;
  }
  p.y+=smoothstep(1.6,2.,p.x)*.124*sin(time*6.9+.392*p.x);
  if(part>9.5){
    float hat=step(10.5,part);
    float a=shock*(.45+.49*hat);
    p.xy=vec2(-.24,.864)+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-vec2(-.24,.864));
    p.y+=max(0.,shock)*(.23+.81*hat);
  }
  tint=part>8.5&&part<9.5?vec3(2.,.13,.04):color.rgb*(.59+.64*max(0.,dot(normal,vec3(-.6,.6,.51))))+vec3(.081,.065,.142);
  gl_Position=worldViewProjection*vec4(p,1.);
 }`,
      fragmentSource: `precision highp float;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
    },
    { attributes: ['position', 'normal', 'color'], uniforms: ['time', 'shock', 'worldViewProjection'] },
  )
  mat.backFaceCulling = false
  const mesh = g.mesh(scene, 'Schlitten vor der Küste', mat)
  mat.isReady(mesh)
  mesh.setEnabled(false)
  let last = -1,
    hitAt = -100
  const burst = { x: 0, y: 0, z: 0 }
  const colors: P[] = [
    [1, 0.78, 0.26],
    [1, 0.145, 0.05],
    [0.16, 1, 0.65],
    [1, 0.94, 0.79],
  ]
  function available(pass: number) {
    return pass !== last
  }
  return {
    mesh,
    available,
    reset() {
      last = -1
      hitAt = -100
      mesh.setEnabled(false)
    },
    hit(game: Game, t: number, x: number, y: number, z: number) {
      const a = sleighAt(t)
      if (!available(a.pass) || Math.abs(a.x) > 31.6) return 0
      // The hit volume covers the driver, sack and seat, excluding the deer.
      if (((x - a.x + 0.24 * a.dir) / 1.71) ** 2 + ((y - a.y - 0.98) / 1.59) ** 2 + ((z - a.z) / 1.17) ** 2 > 1)
        return 0
      hitAt = t
      last = a.pass
      burst.x = x
      burst.y = y
      burst.z = z
      game.points += 1000
      game.special.recharge()
      game.props.shower(a.x, a.y, a.z, a.dir)
      game.sound.play('impact', 0.75, 0.91)
      game.sound.play('combo', 1, 1.23)
      game.say('Schlitten getroffen!  +1.000 · Spezialangriffe bereit', 2.45, true)
      return a.dir
    },
    draw(game: Game) {
      const t = game.clock,
        { x, y, z, dir, pass, scale } = sleighAt(t)
      const age = t - hitAt
      const on = Math.abs(x) < 44.6
      mesh.setEnabled(on)
      if (!on) return
      mesh.scaling.setAll(scale)
      const wobble = last === pass && age < 3 ? Math.exp(-1.57 * age) : 0
      const shock = sin(age * 9.6) * wobble
      const dip = age < 2.8 ? sin((Math.PI * age) / 2.8) ** 2 : 0
      mesh.position.set(x, y - 1.42 * dip + 0.47 * shock, z - 0.68 * dip)
      mesh.rotation.set(
        0.59 * sin(age * 12) * wobble,
        dir > 0 ? 0 : Math.PI,
        0.049 * cos(t * 0.72) + 0.368 * shock + 0.093 * sin(age * 4.44) * dip,
      )
      mat.setFloat('time', t)
      mat.setFloat('shock', shock)
      const roll = mesh.rotation.z
      game.fx.quad(
        x + dir * scale * (7.46 * cos(roll) - 1.98 * sin(roll)),
        mesh.position.y + scale * (1.98 * cos(roll) + 7.46 * sin(roll) + 0.124 * sin(t * 6.9 + 2.92)),
        mesh.position.z - 0.142 + dir * 1.98 * sin(mesh.rotation.x),
        [0.49, 0, 0],
        [0, 0.49, 0],
        [1, 0.082, 0.029],
        0.93 * scale,
        5,
      )
      for (let i = 0; i < 37; i++) {
        const u = (i / 37 + t * 0.68) % 1
        const w = 0.074 + 0.125 * u
        game.fx.quad(
          x - dir * scale * (1.9 + u * 5.7),
          mesh.position.y - 0.36 - sin(roll) * 1.9 + sin(i * 4.74 + t) * u * 0.6 - u * u * 0.58,
          mesh.position.z,
          [w, 0, 0],
          [0, w, 0],
          colors[0],
          0.94 * (1 - u) * scale,
          5,
        )
      }
      if (age >= 2.45) return
      // Expanding halos and a fan of tumbling foil at the point of contact.
      const yaw = game.camera.rotation.y,
        c = cos(yaw),
        s = sin(yaw)
      // Three stars orbit the driver's hat as he regains his balance.
      const orbit = clamp((age - 0.13) * 5) * clamp((2.45 - age) * 2.1)
      for (let j = 0; j < 3; j++) {
        const a = t * 5.7 + j * 2.0944
        const r = (0.36 + 0.08 * cos(a)) * orbit
        const size = 0.49 * sin(2 * a)
        const u = r * cos(size),
          v = r * sin(size)
        game.fx.quad(
          x - 0.23 * dir + 1.23 * sin(a),
          mesh.position.y + 2.99 + 0.255 * sin(a * 2.0),
          mesh.position.z + 0.92 * cos(a),
          [u * c, v, -u * s],
          [-v * c, u, v * s],
          colors[0],
          0.99,
          38,
        )
      }
      if (age >= 1.79) return
      if (age < 0.64) {
        for (let i = 0; i < 2; i++) {
          const r = 0.51 + (1 - Math.exp(-4.4 * age)) * (i ? 3.9 : 2.86)
          game.fx.quad(
            burst.x,
            burst.y,
            burst.z,
            [r * c, 0, -r * s],
            [0, r, 0],
            colors[i * 2],
            1 - age / 0.64,
            8,
            1,
          )
        }
      }
      for (let j = 0; j < 68; j++) {
        const a = j * 2.39996,
          u = age * (3.25 + 1.84 * sin(j * 6.721)),
          v = j * 7.124 + age * (7 + (j % 5))
        const r = 0.143 + 0.071 * cos(v),
          k = clamp(1.79 - age)
        const h = burst.y + age * (2.5 + 4.3 * sin(j * 1.73)) - 5.81 * age * age
        if (h < 0.08) continue
        game.fx.quad(
          burst.x + u * cos(a),
          h,
          burst.z + u * sin(a),
          [r * c * cos(v), r * sin(v), -r * s * cos(v)],
          [-r * c * sin(v) * 0.72, r * cos(v) * 0.72, r * s * sin(v) * 0.72],
          colors[j % 4],
          k,
          j % 3 ? 30 : 5,
        )
      }
    },
  }
}
