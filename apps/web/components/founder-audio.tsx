'use client';

import type { Locale } from '@luminol/localization';
import { useState } from 'react';
import styles from './founder-audio.module.css';

export function FounderAudio({
  locale,
  narration,
  recording,
}: {
  locale: Locale;
  narration: { file: string; transcript: string };
  recording: { file: string; transcript: string } | null;
}) {
  const [unavailable, setUnavailable] = useState(false);
  const labels = {
    en: [
      'Listen to the biography',
      'English · Synthetic narration',
      'Audio is unavailable. You can still read the transcript.',
      'Welcome from the founder',
      'Transcript',
    ],
    fr: [
      'Écouter la biographie',
      'Français · Narration de synthèse',
      'Audio indisponible. Vous pouvez lire la transcription.',
      'Message de la fondatrice',
      'Transcription',
    ],
    ar: [
      'استمع إلى السيرة',
      'العربية · سرد صوتي اصطناعي بصوت جزائري',
      'الصوت غير متاح. يمكنك قراءة النص المكتوب.',
      'كلمة المؤسّسة',
      'النص المكتوب',
    ],
  }[locale];
  const audio = recording ?? narration;
  const title = recording ? labels[3] : labels[0];
  return (
    <div data-founder-voice className={styles.player}>
      <div className={styles.heading}>
        <span className={styles.icon} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M3 9v6m4-10v14m5-16v22m5-20v14m4-10v6" />
          </svg>
        </span>
        <div>
          <strong>{title}</strong>
          {!recording && <small>{labels[1]}</small>}
        </div>
      </div>
      <audio
        key={audio.file}
        controls
        preload="none"
        aria-label={title}
        onError={() => setUnavailable(true)}
      >
        {!recording && (
          <source
            src={narration.file.replace(/\.mp3$/, '.ogg')}
            type="audio/ogg; codecs=opus"
          />
        )}
        <source
          src={audio.file}
          type="audio/mpeg"
          onError={() => setUnavailable(true)}
        />
      </audio>
      {unavailable && <p role="status">{labels[2]}</p>}
      <details className={styles.transcript}>
        <summary>{labels[4]}</summary>
        <p>{audio.transcript}</p>
      </details>
    </div>
  );
}
