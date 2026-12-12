let context: AudioContext | null = null
let musicTimer: number | null = null
let musicStep = 0
let muted = false
export const isMuted = () => muted
export const setMuted = (value: boolean) => { muted = value; if (muted) stopMusic() }
const getContext = () => {
    if (!context) {
        const AudioContextClass = window.AudioContext || (window as typeof window & {
            webkitAudioContext?: typeof AudioContext
        }).webkitAudioContext
        if (!AudioContextClass) return null
        context = new AudioContextClass()
    }
    if (context.state === 'suspended') void context.resume()
    return context
}
const tone = (frequency: number, duration: number, volume = 0.04, type: OscillatorType = 'sine') => {
    if (muted) return
    const audio = getContext();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration)
}
export const playDropSound = () => tone(110, 0.08, 0.14, 'square')
export const playMoveSound = (direction: 'left' | 'right') => tone(direction === 'left' ? 180 : 220, 0.045, 0.11, 'square')
export const playRotateSound = () => tone(520, 0.09, 0.13, 'triangle')
export const playClearSound = (lines: number) => [392, 523, lines === 4 ? 784 : 659].forEach((note, index) => window.setTimeout(() => tone(note, 0.18, 0.16, 'triangle'), index * 70))
export const startMusic = () => {
    if (muted || musicTimer !== null) return;
    const melody = [261, 329, 392, 329, 293, 349, 440, 349];
    musicTimer = window.setInterval(() => {
        tone(melody[musicStep % melody.length], 0.22, 0.05);
        musicStep += 1
    }, 320)
}
export const stopMusic = () => {
    if (musicTimer !== null) window.clearInterval(musicTimer);
    musicTimer = null
}
