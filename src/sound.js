// Web Audio is only initialized inside a visitor gesture. Each note decays
// on its own, with a quiet upper partial to give it a music-box timbre.
let audio
const tunes = {
  on: [659, 988],
  pop: [523, 784],
  print: [880, 659],
  cake: [523.25, 659.25, 784, 1046.5, 1318.5, 1568, 2093],
  gift: [392, 587.33, 784, 880, 1174.66, 1568],
}

export function chime(action) {
  if (!window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
    const short = action === 'pop' || action === 'print'
    const decay = short ? 0.35 : 1.65
    tunes[action].forEach((pitch, i) => {
      const start = audio.currentTime + i * (short ? 0.055 : 0.123)
      for (const partial of [1, 2.004]) {
        const note = audio.createOscillator()
        const volume = audio.createGain()
        note.frequency.value = pitch * partial
        volume.gain.setValueAtTime(0, start)
        volume.gain.linearRampToValueAtTime(0.085 / partial ** 2, start + 0.008)
        volume.gain.exponentialRampToValueAtTime(0.0001, start + decay / partial)
        note.connect(volume).connect(audio.destination)
        note.start(start)
        note.stop(start + decay)
      }
    })
  } catch {
    // The story can continue if the browser has disabled audio.
  }
}
