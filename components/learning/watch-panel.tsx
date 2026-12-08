import { useEffect, useId, useRef, useState } from 'react';
import { rewindTen, sectionAt, type VideoBlock } from '@/lib/iprimary/viewer';
import {
  LearningButton,
  LearningCard,
  LearningCallout,
  LearningState,
} from './primitives';

export function PlaybackSpeed({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (speed: number) => void;
}) {
  return (
    <label className="ls-speed">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      >
        <option value={0.75}>0.75×</option>
        <option value={1}>1×</option>
        <option value={1.25}>1.25×</option>
        <option value={1.5}>1.5×</option>
      </select>
    </label>
  );
}

function timeLabel(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function WatchPanel({
  block,
  goToRead,
  resumeAt,
  onPosition,
}: {
  block: VideoBlock;
  goToRead: () => void;
  resumeAt: number;
  onPosition: (seconds: number, exact?: boolean) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const heading = useId();
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [controlNotice, setControlNotice] = useState('');
  const [captions, setCaptions] = useState(false);
  const [captionFailed, setCaptionFailed] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const active = sectionAt(block.transcript, time);

  useEffect(() => {
    const tracks = video.current?.textTracks;
    if (!tracks) return;
    const refresh = () => setCaptions(tracks[0]?.mode === 'showing');
    tracks.addEventListener('change', refresh);
    return () => tracks.removeEventListener('change', refresh);
  }, []);

  function seek(seconds: number) {
    if (ready && video.current) video.current.currentTime = seconds;
  }

  return (
    <LearningCard className="ls-viewer-stack">
      <h3 id={heading}>{block.title}</h3>
      {block.source.kind === 'placeholder' && (
        <LearningCallout title="Placeholder video">
          {block.source.label}
        </LearningCallout>
      )}
      {block.source.src && (
        <>
          <video
            ref={video}
            className="ls-media"
            aria-labelledby={heading}
            src={block.source.src}
            poster={block.poster}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(event) => {
              const media = event.currentTarget;
              if (resumeAt > 0 && resumeAt < media.duration)
                media.currentTime = resumeAt;
              setReady(true);
            }}
            onPlay={() => setPlaying(true)}
            onPause={(event) => {
              setPlaying(false);
              onPosition(event.currentTarget.currentTime, true);
            }}
            onEnded={() => setPlaying(false)}
            onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
            onRateChange={(event) => setSpeed(event.currentTarget.playbackRate)}
            onTimeUpdate={(event) => {
              setTime(event.currentTarget.currentTime);
              onPosition(event.currentTarget.currentTime);
            }}
            onSeeked={(event) =>
              onPosition(event.currentTarget.currentTime, true)
            }
            onError={() => setMediaFailed(true)}
            hidden={mediaFailed}
          >
            <track
              kind="captions"
              label="English"
              srcLang="en-GB"
              src={block.captionTrack}
              onError={() => setCaptionFailed(true)}
            />
          </video>
          {!mediaFailed && (
            <div className="ls-viewer-controls">
              <LearningButton
                disabled={!ready}
                onClick={() => {
                  const media = video.current;
                  if (!media) return;
                  setControlNotice('');
                  if (!media.paused) media.pause();
                  else
                    void media
                      .play()
                      .catch(() =>
                        setControlNotice(
                          'Use the video player to start watching.',
                        ),
                      );
                }}
              >
                {playing ? 'Pause video' : 'Play video'}
              </LearningButton>
              <LearningButton
                variant="secondary"
                disabled={!ready}
                onClick={() => seek(rewindTen(video.current?.currentTime ?? 0))}
              >
                Back 10 seconds
              </LearningButton>
              <LearningButton
                variant="secondary"
                disabled={!ready || captionFailed}
                aria-pressed={captions}
                onClick={() => {
                  const track = video.current?.textTracks[0];
                  if (!track) return;
                  track.mode =
                    track.mode === 'showing' ? 'disabled' : 'showing';
                  setCaptions(track.mode === 'showing');
                }}
              >
                Captions
              </LearningButton>
              <LearningButton
                variant="secondary"
                aria-pressed={muted}
                onClick={() => {
                  if (video.current) video.current.muted = !video.current.muted;
                }}
              >
                Mute video
              </LearningButton>
              <LearningButton
                variant="secondary"
                onClick={() => {
                  const media = video.current;
                  if (!media) return;
                  setControlNotice('');
                  if (document.fullscreenElement) {
                    void document
                      .exitFullscreen()
                      .catch(() =>
                        setControlNotice('Could not exit full screen.'),
                      );
                    return;
                  }
                  if (document.fullscreenEnabled && media.requestFullscreen) {
                    void media
                      .requestFullscreen()
                      .catch(() =>
                        setControlNotice(
                          'Full screen is not available. Try the video player controls.',
                        ),
                      );
                    return;
                  }
                  if (
                    'webkitEnterFullscreen' in media &&
                    typeof media.webkitEnterFullscreen === 'function'
                  ) {
                    try {
                      media.webkitEnterFullscreen();
                      return;
                    } catch {
                      /* Fall back to the notice below. */
                    }
                  }
                  setControlNotice(
                    'Full screen is not available. Try the video player controls.',
                  );
                }}
              >
                Full screen
              </LearningButton>
              <PlaybackSpeed
                label="Video speed"
                value={speed}
                onChange={(rate) => {
                  if (video.current) video.current.playbackRate = rate;
                  setSpeed(rate);
                }}
              />
            </div>
          )}
          <p className="ls-viewer-status" role="status">
            {controlNotice}
          </p>
          {captionFailed && (
            <p role="status">
              Captions could not load. The transcript below is still available.
            </p>
          )}
        </>
      )}
      {(mediaFailed || !block.source.src) && (
        <LearningState
          state={mediaFailed ? 'offline' : 'empty'}
          title={
            mediaFailed ? 'Video could not load' : 'This video is not ready yet'
          }
        >
          The transcript is available below.{' '}
          <LearningButton variant="secondary" onClick={goToRead}>
            Switch to read
          </LearningButton>
        </LearningState>
      )}
      <details>
        <summary>Video transcript</summary>
        <ol className="ls-transcript">
          {block.transcript.map((cue, index) => (
            <li
              key={cue.startMs}
              aria-current={active === index ? 'true' : undefined}
            >
              {ready && !mediaFailed ? (
                <LearningButton
                  variant="secondary"
                  onClick={() => seek(cue.startMs / 1000)}
                  aria-label={`Jump to ${timeLabel(cue.startMs)}`}
                >
                  {timeLabel(cue.startMs)}
                </LearningButton>
              ) : (
                <span>{timeLabel(cue.startMs)}</span>
              )}
              <span>{cue.text}</span>
            </li>
          ))}
        </ol>
      </details>
    </LearningCard>
  );
}
