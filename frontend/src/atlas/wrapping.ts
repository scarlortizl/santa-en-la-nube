// Papel de regalo equirectangular. La cinta envuelve el planeta y gira con él.
export function wrapping() {
  const paper = document.createElement('canvas')
  const w = (paper.width = 3072),
    h = (paper.height = w / 2)
  const ctx = paper.getContext('2d')!
  const red = '#b90e30',
    ivory = '#fff1ce',
    gold = '#f4bc50'
  ctx.fillStyle = red
  ctx.fillRect(0, 0, w, h)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  function stamp(text: string, x: number, y: number, width: number, height: number) {
    ctx.save()
    const info = ctx.measureText(text)
    ctx.translate(x, y)
    ctx.scale(width / info.width, height / (info.actualBoundingBoxAscent + info.actualBoundingBoxDescent))
    ctx.fillText(text, 0, (info.actualBoundingBoxAscent - info.actualBoundingBoxDescent) * 0.5)
    ctx.restore()
  }
  function snowflake(x: number, y: number, r: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.strokeStyle = gold
    ctx.lineWidth = r * 0.115
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let j = 0; j < 6; j++) {
      ctx.moveTo(0, 0)
      ctx.lineTo(0, r)
      ctx.moveTo(-0.24 * r, 0.82 * r)
      ctx.lineTo(0, 0.58 * r)
      ctx.lineTo(0.24 * r, 0.82 * r)
      ctx.rotate(Math.PI / 3)
    }
    ctx.stroke()
    ctx.restore()
  }
  const band = h / 6
  for (let row = 0; row < 6; row++) {
    const y = row * band
    ctx.fillStyle = gold
    ctx.fillRect(0, y, w, 58)
    ctx.fillStyle = '#08352b'
    ctx.fillRect(0, y + 4, w, 50)
    ctx.fillStyle = ivory
    ctx.font = '700 44px DM, sans-serif'
    for (let i = 0; i < 8; i++) {
      stamp('POLO NORTE', i * 384 + 166, y + 29, 280, 31)
      snowflake(i * 384 + 356, y + 29, 17)
    }
    ctx.font = '200px "Archivo Black", sans-serif'
    for (let j = -1; j <= 4; j++) {
      const x = j * 768 + (row % 2) * 384
      stamp('SANTA', x + 324, y + 157, 625, 170)
      snowflake(x + 707, y + 156, 55)
    }
  }
  return paper
}
