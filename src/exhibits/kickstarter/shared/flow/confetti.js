export function addConfetti(flow) {
  const { $, scale } = flow.stage

  let frameId = 0

  let canvas

  function stopConfetti() {
    cancelAnimationFrame(frameId)
    canvas?.remove()
  }

  function confetti() {
    const stage = $('.stage'),
      w = stage.clientWidth,
      h = stage.clientHeight,
      size = Math.min(2, devicePixelRatio * scale())
    canvas = stage.appendChild(document.createElement('canvas'))
    canvas.width = w * size
    canvas.height = h * size
    const pen = canvas.getContext('2d'),
      colors = ['#1f1a8c', '#2bc684', '#f4785f', '#f7cd45', '#ffd0dc']
    const bits = Array.from({ length: Math.round(Math.min(170, 60 + w / 14)) }, (_, n) => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.8,
      fall: 130 + Math.random() * 120,
      sway: 14 + Math.random() * 26,
      turn: Math.random() * 7,
      spin: 2 + Math.random() * 4,
      wide: 5 + Math.random() * 4,
      color: colors[n % 5],
    }))
    let begun
    const frame = time => {
      const t = (time - (begun ??= time)) / 1000
      pen.setTransform(size, 0, 0, size, 0, 0)
      pen.clearRect(0, 0, w, h)
      let left = 0
      for (const b of bits) {
        const y = b.y + b.fall * t
        if (y > h + 10) continue
        left++
        pen.save()
        pen.translate(b.x + Math.sin(t * 1.7 + b.turn) * b.sway, y)
        pen.rotate(b.turn + t * b.spin * 0.5)
        pen.scale(1, Math.cos(t * b.spin + b.turn))
        pen.fillStyle = b.color
        pen.fillRect(-b.wide / 2, -3, b.wide, 6)
        pen.restore()
      }
      if (left && canvas.isConnected) frameId = requestAnimationFrame(frame)
      else canvas.remove()
    }
    frameId = requestAnimationFrame(frame)
  }

  Object.assign(flow, { stopConfetti, confetti })
}
