'use client';

import type { Locale } from '@luminol/localization';
import { useCallback, useId, useRef, useState } from 'react';
import type { CSSProperties, SyntheticEvent } from 'react';
import { useMotionAllowed } from '../lib/calm-mode';
import styles from './founder-audio.module.css';

const copy = {
  en: {
    biography: 'Listen to the biography',
    disclosure: 'Synthesized voice',
    unavailable: 'Audio is unavailable. You can still read the transcript.',
    greeting: 'Welcome from the founder',
    transcript: 'Transcript',
    play: 'Play audio',
    pause: 'Pause audio',
    seek: 'Playback position',
    of: 'of',
  },
  fr: {
    biography: 'Écouter la biographie',
    disclosure: 'Voix de synthèse',
    unavailable: 'Audio indisponible. Vous pouvez lire la transcription.',
    greeting: 'Message de la fondatrice',
    transcript: 'Transcription',
    play: 'Lire l’audio',
    pause: 'Mettre en pause',
    seek: 'Position de lecture',
    of: 'sur',
  },
  ar: {
    biography: 'استمع إلى السيرة',
    disclosure: 'صوت اصطناعي',
    unavailable: 'الصوت غير متاح. يمكنك قراءة النص المكتوب.',
    greeting: 'كلمة المؤسّسة',
    transcript: 'النص المكتوب',
    play: 'تشغيل الصوت',
    pause: 'إيقاف مؤقت',
    seek: 'موضع التشغيل',
    of: 'من',
  },
} satisfies Record<Locale, Record<string, string>>;

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '–:––';
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const waveform = [8, 15, 24, 13, 30, 21, 37, 17, 26, 34, 18, 30, 11, 24, 16, 8];

type Story = { file: string; transcript: string };

export function FounderAudio({
  locale,
  narration,
  recording,
}: {
  locale: Locale;
  narration: Story;
  recording: Story | null;
}) {
  const audio = recording ?? narration;
  return (
    <BiographyPlayer
      key={`${locale}:${audio.file}`}
      locale={locale}
      story={audio}
      isRecording={Boolean(recording)}
    />
  );
}

function BiographyPlayer({
  locale,
  story,
  isRecording,
}: {
  locale: Locale;
  story: Story;
  isRecording: boolean;
}) {
  const labels = copy[locale];
  const title = isRecording ? labels.greeting : labels.biography;
  const audioRef = useRef<HTMLAudioElement>(null);
  const motionAllowed = useMotionAllowed();
  const titleId = useId();
  const disclosureId = useId();
  const [enhanced, setEnhanced] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const setAudio = useCallback((element: HTMLAudioElement | null) => {
    audioRef.current = element;
    if (element) setEnhanced(true);
  }, []);
  const updateMedia = (event: SyntheticEvent<HTMLAudioElement>) => {
    const audio = event.currentTarget;
    setPosition(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    setDuration(
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : 0,
    );
    setPlaying(!audio.paused && !audio.ended);
  };
  const markUnavailable = () => {
    setUnavailable(true);
    setPlaying(false);
  };
  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        markUnavailable();
      }
    }
  };
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;
  const currentTime = formatTime(position);
  const totalTime = duration > 0 ? formatTime(duration) : '–:––';
  return (
    <div
      data-founder-voice
      data-enhanced={enhanced || undefined}
      data-playing={playing || undefined}
      data-unavailable={unavailable || undefined}
      data-motion-allowed={motionAllowed || undefined}
      className={styles.player}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={!isRecording ? disclosureId : undefined}
    >
      <div className={styles.heading}>
        <span className={styles.icon} aria-hidden="true">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          >
            <path d="M16 3 29 16 16 29 3 16Z" opacity=".55" />
            <path
              d="M6 16h3m14 0h3M11 13v6m4-10v14m4-11v8m4-6v4"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <strong id={titleId}>{title}</strong>
      </div>
      <audio
        ref={setAudio}
        className={styles.native}
        controls
        preload="none"
        aria-label={title}
        aria-describedby={!isRecording ? disclosureId : undefined}
        onLoadedMetadata={updateMedia}
        onDurationChange={updateMedia}
        onTimeUpdate={updateMedia}
        onPlay={updateMedia}
        onPause={updateMedia}
        onEnded={updateMedia}
        onError={markUnavailable}
      >
        {!isRecording && (
          <source
            src={story.file.replace(/\.mp3$/, '.ogg')}
            type="audio/ogg; codecs=opus"
          />
        )}
        <source src={story.file} type="audio/mpeg" onError={markUnavailable} />
      </audio>
      {enhanced && !unavailable && (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.play}
            onClick={() => void togglePlayback()}
            aria-label={playing ? labels.pause : labels.play}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {playing ? (
                <path d="M7 5h4v14H7zm6 0h4v14h-4z" />
              ) : (
                <path d="m9 5 11 7-11 7z" />
              )}
            </svg>
          </button>
          <div className={styles.timeline}>
            <div className={styles.waveform} aria-hidden="true" dir="ltr">
              {waveform.map((height, index) => (
                <span
                  key={index}
                  data-elapsed={
                    (progress > 0 &&
                      (index + 1) / waveform.length <= progress) ||
                    undefined
                  }
                  style={
                    {
                      '--bar-height': `${height}px`,
                      '--bar-delay': `${(index % 5) * 70}ms`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            <input
              className={styles.seek}
              dir="ltr"
              type="range"
              min={0}
              max={Math.ceil(duration) || 1}
              step="1"
              value={
                position >= duration
                  ? Math.ceil(duration)
                  : Math.floor(position)
              }
              disabled={duration === 0}
              aria-label={labels.seek}
              aria-valuetext={`${currentTime} ${labels.of} ${totalTime}`}
              style={{ '--progress': `${progress * 100}%` } as CSSProperties}
              onChange={(event) => {
                if (!audioRef.current || !duration) return;
                const next = Math.min(
                  duration,
                  Number(event.currentTarget.value),
                );
                audioRef.current.currentTime = next;
                setPosition(next);
              }}
            />
            <div className={styles.times} aria-hidden="true" dir="ltr">
              <span>{currentTime}</span>
              <span>{totalTime}</span>
            </div>
          </div>
        </div>
      )}
      {unavailable && (
        <p className={styles.error} role="status">
          {labels.unavailable}
        </p>
      )}
      <div className={styles.footer}>
        <details className={styles.transcript}>
          <summary>{labels.transcript}</summary>
          <p>{story.transcript}</p>
        </details>
        {!isRecording && (
          <small className={styles.disclosure} id={disclosureId}>
            {labels.disclosure}
          </small>
        )}
      </div>
    </div>
  );
}
