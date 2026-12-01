// Web Audio API Synthesizer (Zero External Audio Files)
let audioCtx = null;
let audioEnabled = true;

export function setAudioEnabled(enabled) {
  audioEnabled = Boolean(enabled);
}

export function playSound(type = 'click') {
  if (!audioEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'sticky' || type === 'pop' || type === 'seal') {
      // Crisp mechanical detent latch
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      // Precision rotary micro-switch tick
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.018);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
      osc.start(now);
      osc.stop(now + 0.028);
    }
  } catch {
    // AudioContext blocked or unsupported
  }
}


