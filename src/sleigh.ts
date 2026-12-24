import type { Game } from './game'
import { ShaderMaterial, sin, cos, type Scene, type P } from './geo'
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
  g.ball(red, -0.24, 1.012, 0, 0.441, 0.601, 0.483)
  g.ball('b7704a', -0.18, 1.715, 0, 0.294, 0.31, 0.268)
  g.ball(snow, 0.012, 1.54, 0, 0.226, 0.319, 0.281)
  g.rod(red, [-0.155, 1.87, 0], [-0.572, 2.278, 0], 0.318, 0.086)
  g.ball(snow, -0.58, 2.235, 0, 0.138, 0.138, 0.138)
  g.cyl(snow, -0.169, 1.89, 0, 0.32, 0.115, 0.319, 10)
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
 uniform float time;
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
  tint=part>8.5?vec3(2.,.13,.04):color.rgb*(.46+.64*max(0.,dot(normal,vec3(-.6,.6,.51))))+vec3(.081,.065,.142);
  gl_Position=worldViewProjection*vec4(p,1.);
 }`,
      fragmentSource: `precision highp float;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
    },
    { attributes: ['position', 'normal', 'color'], uniforms: ['time', 'worldViewProjection'] },
  )
  mat.backFaceCulling = false
  const mesh = g.mesh(scene, 'Schlitten über dem Pier', mat)
  mat.isReady(mesh)
  mesh.setEnabled(false)
  return {
    mesh,
    draw(game: Game) {
      const t = game.clock,
        phase = (t + 8) % 55
      const x = (phase - 15) * 4.97
      mesh.setEnabled(phase < 30)
      if (phase >= 30) return
      const y = 15.11 + sin(t * 0.72) * 0.434
      mesh.position.set(x, y, 33.19)
      mesh.rotation.z = 0.049 * cos(t * 0.72)
      mat.setFloat('time', t)
      game.fx.quad(
        x + 7.46,
        y + 1.983 + mesh.rotation.z * 7.46,
        33.041,
        [0.47, 0, 0],
        [0, 0.47, 0],
        [1, 0.082, 0.029],
        0.93,
        5,
      )
      const color: P = [1, 0.72, 0.249]
      for (let i = 0; i < 37; i++) {
        const u = (i / 37 + t * 0.68) % 1
        const w = 0.074 + 0.125 * u
        game.fx.quad(
          x - 1.9 - u * 5.7,
          y - 0.36 + sin(i * 4.74 + t) * u * 0.6 - u * u * 0.58,
          33.19,
          [w, 0, 0],
          [0, w, 0],
          color,
          0.94 * (1 - u),
          5,
        )
      }
    },
  }
}
