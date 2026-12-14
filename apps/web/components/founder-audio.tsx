'use client';
import type { Locale } from '@luminol/localization';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
const subscribe = () => () => {};
export function FounderAudio({
  locale,
  text,
  recording,
}: {
  locale: Locale;
  text: string;
  recording: { file: string; transcript: string } | null;
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
    () => false,
  );
  const [state, setState] = useState<'idle' | 'reading' | 'error'>('idle');
  const voice = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(
    () => () => {
      if (voice.current) {
        voice.current = null;
        window.speechSynthesis.cancel();
      }
    },
    [],
  );
  const labels = {
    en: [
      'Listen to the biography · device voice',
      'Stop playback',
      'Audio unavailable on this device',
      'Welcome from the founder',
      'Transcript',
    ],
    fr: [
      'Écouter la biographie · voix de synthèse',
      'Arrêter la lecture',
      'Audio indisponible sur cet appareil',
      'Message de la fondatrice',
      'Transcription',
    ],
    ar: [
      'استمع إلى السيرة بصوت آلي',
      'إيقاف القراءة',
      'الصوت غير متاح على هذا الجهاز',
      'كلمة المؤسّسة',
      'النص المكتوب',
    ],
  }[locale];
  if (recording)
    return (
      <div data-founder-voice>
        <p>{labels[3]}</p>
        <audio
          controls
          preload="none"
          aria-label={labels[3]}
          src={recording.file}
        />
        <details>
          <summary>{labels[4]}</summary>
          <p>{recording.transcript}</p>
        </details>
      </div>
    );
  if (!ready) return null;
  function play() {
    if (voice.current) {
      voice.current = null;
      window.speechSynthesis.cancel();
      setState('idle');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-DZ' }[locale];
    voice.current = utterance;
    const finish = (error: boolean) => {
      if (voice.current === utterance) {
        voice.current = null;
        setState(error ? 'error' : 'idle');
      }
    };
    utterance.onend = () => finish(false);
    utterance.onerror = () => finish(true);
    setState('reading');
    window.speechSynthesis.speak(utterance);
  }
  return (
    <div data-founder-voice>
      <button type="button" onClick={play}>
        {state === 'reading' ? '■ ' + labels[1] : '▷ ' + labels[0]}
      </button>
      {state === 'error' && <p role="status">{labels[2]}</p>}
    </div>
  );
}
