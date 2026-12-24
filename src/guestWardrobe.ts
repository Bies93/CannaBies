import { rng, tone } from './geo'
import { material as M } from './guestForm'

type Top = 'camp' | 'crew' | 'tank' | 'jacket' | 'flannel' | 'tech' | 'vest'
type Lower = 'hike' | 'running' | 'denim' | 'jeans' | 'utility' | 'chino' | 'tights'
type Head = 'cap' | 'visor' | 'straw' | 'beanie' | 'none'
type Look = [Top, string, Lower, string, Head, string, string?]

// Sun-bleached travel gear and local streetwear. The first silhouettes are
// intentionally different in cut, headgear, bag shape and leg coverage.
const designs: Look[] = [
  ['crew', 'ac5139', 'hike', '3b4644', 'cap', '303233', '66392d'],
  ['tank', '363d42', 'running', '596347', 'none', '36302c', '6d6440'],
  ['camp', '43708d', 'hike', 'a28252', 'cap', 'd8c8a9', '344459'],
  ['camp', 'a64d37', 'denim', '634a3c', 'straw', 'bf9d6d', '763527'],
  ['flannel', '9e5541', 'utility', '4d5148', 'cap', '595b60', '3e3933'],
  ['tech', '66504b', 'running', '28343e', 'none', '6e3235'],
  ['crew', 'bd8738', 'denim', '475567', 'cap', 'bb8942', '2c333b'],
  ['jacket', 'ba9047', 'jeans', '324155', 'none', '543a28', '795332'],
  ['vest', '333236', 'hike', '646043', 'cap', '26272a'],
  ['tank', '77382f', 'tights', '47464d', 'none', '533536'],
  ['tech', '274e5f', 'utility', '474747', 'none', '5f4344', '514636'],
  ['jacket', '39454a', 'chino', '6d6255', 'beanie', '444243', '23313b'],
  ['camp', '808d72', 'running', '4b4240', 'cap', 'bdb29a', '865a42'],
  ['crew', '3e755e', 'hike', '8e795a', 'straw', 'b69768', '937551'],
  ['vest', '584042', 'utility', '505456', 'visor', '363438', '514542'],
  ['flannel', '505e69', 'jeans', '3c4956', 'none', '433130'],
  ['tech', 'a5a18e', 'tights', '2c3742', 'visor', 'd0c7b1', '676853'],
  ['camp', 'b0823d', 'chino', 'a18e6d', 'straw', 'ad885b', '4a3934'],
  ['crew', 'a54c3a', 'running', '4e4642', 'straw', 'd4ac76', '763628'],
  ['vest', '413e39', 'jeans', '42505d', 'none', '262326', '78553c'],
  ['jacket', '344044', 'chino', '81745c', 'cap', '984e3e', '3b3936'],
  ['tech', 'b59d7c', 'running', '4e4b54', 'visor', 'bba078', '5e3d34'],
  ['vest', '38665d', 'hike', '606143', 'cap', '563e35', '354554'],
  ['tank', '9d5a40', 'tights', '31313c', 'none', '332b31', '6b4136'],
  ['flannel', '3b4e56', 'jeans', '393940', 'none', '654d38'],
  ['crew', 'ac986c', 'denim', '757578', 'beanie', '593f40', '655242'],
  ['camp', '9e603f', 'hike', '685744', 'cap', 'ddcdaa', '463e38'],
  ['vest', 'b2893c', 'running', '253039', 'visor', 'a98853', '6d5747'],
  ['jacket', '936349', 'utility', '403f36', 'none', '5b4554', '353228'],
  ['flannel', '793f39', 'running', '383c41', 'cap', '7f4e3a'],
  ['crew', '9b865e', 'tights', '4d4350', 'none', '623447'],
  ['crew', 'bd8738', 'denim', '475567', 'cap', 'c59858', '302d32'],
  ['tank', '3e4b37', 'running', '383f41', 'cap', '233237', '89553b'],
  ['flannel', '89463f', 'utility', '424338', 'beanie', '403c36', '443c33'],
  ['tech', 'b3843f', 'tights', '434956', 'visor', 'd8c49c'],
  ['vest', '343637', 'hike', '616148', 'cap', '292629'],
  ['tank', '734237', 'running', '353e48', 'none', '78433d'],
  ['jacket', '9b6b32', 'utility', '4f4940', 'beanie', '6c5447', '45352f'],
  ['camp', 'bf6142', 'hike', '504d3c', 'straw', 'd5a974', '7a3d2c'],
  ['crew', 'e5dec7', 'jeans', '40505b', 'none', '4e3023'],
  ['tank', '94382d', 'running', '354048', 'visor', '723d33', '373032'],
  ['tech', '894a36', 'denim', '75715b', 'cap', '983f3c'],
  ['vest', '2a3036', 'utility', '344449', 'cap', '2c3539', 'a78455'],
  ['flannel', '9f683d', 'chino', '585047', 'none', '483e34', '985e37'],
  ['jacket', '596958', 'tights', '312c33', 'beanie', 'b77946'],
  ['camp', '41677a', 'running', '916a43', 'straw', 'c09961', '553428'],
]
const tones = [
  'ac7554',
  'cb936d',
  '80533c',
  'd7a07c',
  '9e684c',
  'b57d5f',
  '754836',
  'c48765',
  'd9ae8e',
  '8f5942',
  'b08a6d',
  'd19a76',
]
const hair = [
  '30241f',
  '201d1c',
  '342823',
  '653f2d',
  '392c25',
  '38231c',
  '473834',
  '845838',
  'b58858',
  '282523',
  '51483c',
]
// Fitted hair in the same order as the six meshes emitted by heads.py.
const bareHeads: Record<number, number> = {
  1: 0,
  5: 1,
  7: 0,
  9: 2,
  10: 1,
  15: 3,
  19: 5,
  23: 0,
  24: 4,
  28: 2,
  30: 0,
  36: 1,
  39: 3,
  43: 4,
}
const sole = ['25282c', '3c3530', '363d42', '423f39', '3e3a34', '333132', '513c2b']
export function clothes(i: number) {
  const female = (i + Math.floor(i / 10)) % 2 === 1,
    rare = i % 10 === 7
  const rand = rng(75483 + i * 52439)
  const role = [5, 18, 26, 38, 53, 60, 74].includes(i)
    ? 'rescue'
    : [3, 16, 22, 32, 49, 59, 68].includes(i)
      ? 'photo'
      : [11, 20, 35, 47, 62, 69, 76].includes(i)
        ? 'dock'
        : 'guest'
  const uniform: Look | undefined =
    role === 'rescue'
      ? ['tank', i % 2 ? 'd39c2d' : 'c64226', 'running', 'a22c1e', 'visor', 'b93625']
      : role === 'photo'
        ? [
            'camp',
            i % 2 ? '306572' : 'ae6d3c',
            'hike',
            i % 3 ? '9d815c' : '404643',
            i % 2 ? 'straw' : 'cap',
            i % 2 ? 'cba779' : '37474b',
          ]
        : role === 'dock'
          ? ['jacket', i % 2 ? '3b4751' : '434846', 'utility', '34414d', 'beanie', i % 2 ? 'ab5428' : '4d565d']
          : undefined
  const [cut, baseTop, lower, baseBottom, hat, baseHat, bag] = uniform ?? designs[i % designs.length]
  // Returning silhouettes get another colourway in the outlying districts.
  const quay = !uniform && i >= designs.length
  const top = quay
    ? ['62746a', 'b9ab89', '244355', 'a45543', '855054', '246156', 'c18346', '545864', '393036'][i % 9]
    : baseTop
  const bottom = quay ? ['384646', '8a7057', '475868', '3f3334', '505645'][i % 5] : baseBottom
  const cloth = quay ? ['ddd0ad', '89452d', '473954', '3d4d52'][i % 4] : baseHat
  const skin = tones[(7 * i + 3) % tones.length]
  const older = i % 13 === 4 || i % 17 === 7
  const locks = older ? ['888079', '655e58', 'aba091'][i % 3] : hair[(i * 5 + 2) % hair.length]
  const build = rand()
  const width = (female ? 0.942 : 1) * (0.917 + build * 0.195)
  const shoulders = (female ? 0.128 : 0.139) * (0.957 + 0.081 * build + 0.03 * rand())
  const deep = 0.913 + 0.124 * build + rand() * 0.082
  const stud = rare || i % 8 === 0
  return {
    i,
    role,
    cut,
    lower,
    hat,
    female,
    rare,
    stud,
    width,
    deep,
    shoulders,
    skin,
    locks,
    light: tone(skin, 1.08),
    beard: !female && (i % 4 === 0 || i % 9 === 4),
    shades: rare || i === 2 || i % 6 === 0 || i % 7 === 4,
    haircut: bareHeads[i % designs.length] ?? 3,
    braid: female && i % 3 === 0,
    top,
    bottom,
    cloth,
    bag,
    shoe: sole[(i * 5 + 1) % sole.length],
    fabric:
      cut === 'flannel'
        ? M.check
        : cut === 'camp'
          ? M.print
          : cut === 'jacket'
            ? M.canvas
            : cut === 'tech'
              ? M.knit
              : M.jersey,
    short: lower === 'running' || lower === 'hike' || lower === 'denim',
    loose: lower === 'utility' || lower === 'hike',
    linen:
      lower === 'chino' || lower === 'utility' || lower === 'hike'
        ? M.canvas
        : lower === 'tights'
          ? M.knit
          : M.denim,
    tank: cut === 'tank' || cut === 'vest',
    sleeve: cut === 'jacket' || cut === 'flannel',
    socks: i % 3 === 2 || i % 11 === 5 ? 'd0c9b9' : '323336',
  }
}
export type Outfit = ReturnType<typeof clothes>
