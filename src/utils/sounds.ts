
let audioContext: AudioContext | null = null;
let soundEnabled = true;

export function getSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  try {
    if (!audioContext) {
      audioContext = new AudioContext();
    }

    if (audioContext.state === 'suspended') {
      void audioContext.resume();
    }

    return audioContext;
  } catch {
    return null;
  }
}

function playTone(
  frequency: number,
  startTime: number,
  duration: number,
  volume = 0.08,
  type: OscillatorType = 'sine',
  endFrequency?: number
) {
  if (!soundEnabled) return;

  const context = getContext();
  if (!context) return;

  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);

  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      endFrequency,
      startTime + duration
    );
  }

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    startTime + duration
  );

  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

export function playCountryClick() {
  const context = getContext();
  if (!context || !soundEnabled) return;

  const now = context.currentTime;

  playTone(650, now, 0.07, 0.045, 'sine', 420);
}

export function playCorrectSound() {
  const context = getContext();
  if (!context || !soundEnabled) return;

  const now = context.currentTime;

  playTone(660, now, 0.16, 0.07, 'sine');
  playTone(880, now + 0.13, 0.22, 0.075, 'sine');
}

export function playWrongSound() {
  const context = getContext();
  if (!context || !soundEnabled) return;

  const now = context.currentTime;

  playTone(260, now, 0.24, 0.055, 'triangle', 180);
}
