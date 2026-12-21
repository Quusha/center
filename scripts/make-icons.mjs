// Рисует значки PWA без внешних инструментов: синий знак, белая стрелка, красная черта.
// Запуск: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'

const BLUE = [11, 78, 162, 255]
const WHITE = [255, 255, 255, 255]
const RED = [229, 55, 31, 255]

function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  }
  return ~c >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const p = pixel(x / size, y / size)
      raw.set(p, y * (size * 4 + 1) + 1 + x * 4)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

// Рисунок в единичном квадрате, s = масштаб содержимого (для maskable меньше)
const draw = (s) => (u, v) => {
  const x = (u - 0.5) / s + 0.5
  const y = (v - 0.5) / s + 0.5
  // стрелка вверх: треугольник и стойка
  const tri = y > 0.2 && y < 0.5 && Math.abs(x - 0.5) < (y - 0.2) * 0.9
  const stem = y >= 0.5 && y < 0.72 && Math.abs(x - 0.5) < 0.08
  const bar = y > 0.78 && y < 0.84 && x > 0.28 && x < 0.72
  if (tri || stem) return WHITE
  if (bar) return RED
  return BLUE
}

mkdirSync('public', { recursive: true })
writeFileSync('public/icon-192.png', png(192, draw(1)))
writeFileSync('public/icon-512.png', png(512, draw(1)))
writeFileSync('public/icon-512-maskable.png', png(512, draw(0.75)))
writeFileSync('public/apple-touch-icon.png', png(180, draw(0.85)))
writeFileSync(
  'public/icon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#0b4ea2"/><path d="M50 20 77 50H59v22H41V50H23Z" fill="#fff"/><rect x="28" y="78" width="44" height="6" fill="#e5371f"/></svg>\n`,
)
console.log('Значки готовы')
