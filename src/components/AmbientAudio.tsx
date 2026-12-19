import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

function AmbientAudio({ night, phoneRinging, cameraInterference }: { night: boolean; phoneRinging: boolean; cameraInterference: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<{ context: AudioContext; master: GainNode; rain: GainNode; drone: GainNode } | null>(null);
  const ringTimer = useRef<number | null>(null);
  const staticTimer = useRef<number | null>(null);

  useEffect(() => {
    const current = audio.current;
    if (!current) return;
    current.rain.gain.setTargetAtTime(night ? 0.105 : 0.07, current.context.currentTime, 1.8);
    current.drone.gain.setTargetAtTime(night ? 0.032 : 0.012, current.context.currentTime, 2.4);
  }, [night]);

  useEffect(() => {
    if (!enabled || !phoneRinging || !audio.current) {
      if (ringTimer.current !== null) window.clearInterval(ringTimer.current);
      ringTimer.current = null;
      return;
    }
    const ring = () => {
      const context = audio.current?.context;
      const master = audio.current?.master;
      if (!context || !master || context.state !== 'running') return;
      [0, 0.42].forEach(offset => {
        const start = context.currentTime + offset;
        const oscillator = context.createOscillator();
        const tone = context.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(440, start);
        oscillator.frequency.setValueAtTime(480, start + 0.015);
        tone.gain.setValueAtTime(0.0001, start);
        tone.gain.linearRampToValueAtTime(0.045, start + 0.025);
        tone.gain.setValueAtTime(0.045, start + 0.23);
        tone.gain.exponentialRampToValueAtTime(0.0001, start + 0.31);
        oscillator.connect(tone);
        tone.connect(master);
        oscillator.start(start);
        oscillator.stop(start + 0.33);
      });
    };
    ring();
    ringTimer.current = window.setInterval(ring, 3600);
    return () => {
      if (ringTimer.current !== null) window.clearInterval(ringTimer.current);
      ringTimer.current = null;
    };
  }, [enabled, phoneRinging]);

  useEffect(() => {
    if (!enabled || !cameraInterference || !audio.current) {
      if (staticTimer.current !== null) window.clearInterval(staticTimer.current);
      staticTimer.current = null;
      return;
    }
    const burst = () => {
      const context = audio.current?.context;
      const master = audio.current?.master;
      if (!context || !master || context.state !== 'running') return;
      const duration = 0.22;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.8;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 720;
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 4200;
      const envelope = context.createGain();
      const start = context.currentTime;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(0.055, start + 0.018);
      envelope.gain.setValueAtTime(0.035, start + 0.11);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(envelope);
      envelope.connect(master);
      source.start(start);
      source.stop(start + duration);
    };
    burst();
    staticTimer.current = window.setInterval(burst, 2600);
    return () => {
      if (staticTimer.current !== null) window.clearInterval(staticTimer.current);
      staticTimer.current = null;
    };
  }, [enabled, cameraInterference]);
  const toggle = () => {
    if (enabled) {
      void audio.current?.context.suspend();
      setEnabled(false);
      return;
    }
    if (!audio.current) {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 0.72;
      master.connect(context.destination);

      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.55;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const rainFilter = context.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1050;
      rainFilter.Q.value = 0.35;
      const rain = context.createGain();
      rain.gain.value = night ? 0.105 : 0.07;
      noise.connect(rainFilter);
      rainFilter.connect(rain);
      rain.connect(master);
      noise.start();

      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = 53;
      const droneFilter = context.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 115;
      const drone = context.createGain();
      drone.gain.value = night ? 0.032 : 0.012;
      oscillator.connect(droneFilter);
      droneFilter.connect(drone);
      drone.connect(master);
      oscillator.start();
      audio.current = { context, master, rain, drone };
    }
    void audio.current.context.resume();
    setEnabled(true);
  };

  return <button className={enabled ? 'sound-toggle enabled' : 'sound-toggle'} onClick={toggle} aria-pressed={enabled} aria-label={enabled ? 'Выключить атмосферный звук' : 'Включить атмосферный звук'} title={enabled ? 'Атмосферный звук включён' : 'Включить атмосферный звук'}>
    {enabled ? <Volume2 size={15}/> : <VolumeX size={15}/>}<span>{enabled ? 'ЗВУК ВКЛ' : 'ЗВУК ВЫКЛ'}</span>
  </button>;
}

export default AmbientAudio;
