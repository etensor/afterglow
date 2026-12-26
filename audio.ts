import { spawn } from 'node:child_process'

const rate = 24000
const samples = rate / 25
const gain = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate)
const bassCutoff = gain(180)
const midCutoff = gain(2200)
const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0')

// One 40 ms frame of mono s16le. Keep the oscillator phase continuous
// across changes in loudness instead of multiplying elapsed time by volume.
export function analyzer() {
  let low = 0
  let mid = 0
  let phase = 0
  const levels = [0, 0, 0]
  return (pcm: Buffer) => {
    const power = [0, 0, 0]
    for (let i = 0; i < samples; ++i) {
      const sample = pcm.readInt16LE(i * 2) / 32768
      low += bassCutoff * (sample - low)
      mid += midCutoff * (sample - mid)
      power[0] += low * low
      power[1] += (mid - low) ** 2
      power[2] += (sample - mid) ** 2
    }
    for (let i = 0; i < levels.length; ++i) {
      const target = Math.tanh(Math.sqrt(power[i] / samples) * (i === 2 ? 16 : 8))
      levels[i] += (target - levels[i]) * (target > levels[i] ? .78 : .17)
    }
    phase = (phase + .024 * levels[0] + .008 * levels[1]) % 1
    return '\x1b]4;254;#' + hex(phase) + '00ad;255;#' + levels.map(hex).join('') + '\x1b\\'
  }
}

function listen() {
  const parent = process.ppid
  if (!process.stdout.isTTY || parent <= 1) throw new Error('Start with afterglow launch shell --audio')
  const monitor = spawn('parec', [
    '--device=@DEFAULT_MONITOR@', '--raw', '--channels=1', '--format=s16le',
    '--rate=' + rate, '--latency-msec=40', '--client-name=Afterglow',
  ], { stdio: ['ignore', 'pipe', 'inherit'] })
  const analyze = analyzer()
  let pending = Buffer.alloc(0)
  monitor.stdout.on('data', chunk => {
    pending = Buffer.concat([pending, chunk])
    while (pending.length >= samples * 2) {
      process.stdout.write(analyze(pending.subarray(0, samples * 2)))
      pending = pending.subarray(samples * 2)
    }
  })
  const timer = setInterval(() => {
    if (process.ppid !== parent) monitor.kill()
  }, 500)
  monitor.on('error', error => console.error('Afterglow audio · ' + error.message))
  monitor.on('close', () => {
    clearInterval(timer)
    if (process.ppid === parent) process.stdout.write('\x1b]104;254;255\x1b\\')
  })
  for (const signal of ['SIGTERM', 'SIGHUP', 'SIGINT'] as const) {
    process.on(signal, () => monitor.kill())
  }
}

if (import.meta.main) listen()
