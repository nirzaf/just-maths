import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { BookOpen, Headphones, Play } from 'lucide-react';
import { sectionAt, type LessonViewerData } from '@/lib/iprimary/viewer';
import { LearningButton, LearningCard } from './primitives';
import { useLocalSpeech } from './local-speech';
import { ReadingBlock } from './read-blocks';
import { PlaybackSpeed, WatchPanel } from './watch-panel';
import './viewer.css';

const modes = [
  { id: 'read', title: 'Read', Icon: BookOpen },
  { id: 'watch', title: 'Watch', Icon: Play },
  { id: 'listen', title: 'Listen', Icon: Headphones },
] as const;
type Mode = (typeof modes)[number]['id'];

export function LessonViewer({ data }: { data: LessonViewerData }) {
  const [mode, setMode] = useState<Mode>('read');
  const [visited, setVisited] = useState<ReadonlySet<Mode>>(
    () => new Set(['read']),
  );
  const [notice, setNotice] = useState('');
  const [audioFailed, setAudioFailed] = useState(false);
  const [section, setSection] = useState(0);
  const [audibleSection, setAudibleSection] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const root = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const readButton = useRef<HTMLButtonElement>(null);
  const speech = useLocalSpeech();
  const { stop } = speech;
  const sections = data.narration.sections;
  const recorded = !!data.narration.recordedAudio && !audioFailed;

  function pauseMedia(except?: HTMLMediaElement) {
    root.current
      ?.querySelectorAll<HTMLMediaElement>('audio, video')
      .forEach((entry) => {
        if (entry !== except && !entry.paused) entry.pause();
      });
  }

  function select(next: Mode) {
    if (next === mode) return;
    pauseMedia();
    stop();
    setNotice('');
    setVisited((seen) => new Set([...seen, next]));
    setMode(next);
  }

  useEffect(() => {
    const scope = root.current;
    const pause = () => {
      if (!document.hidden) return;
      scope
        ?.querySelectorAll<HTMLMediaElement>('audio, video')
        .forEach((entry) => entry.pause());
      stop();
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      document.removeEventListener('visibilitychange', pause);
      scope
        ?.querySelectorAll<HTMLMediaElement>('audio, video')
        .forEach((entry) => entry.pause());
    };
  }, [stop]);

  function managePlayback(event: SyntheticEvent<HTMLElement>) {
    const target = event.target;
    if (!(target instanceof HTMLMediaElement)) return;
    if (target.closest('[hidden]') || document.hidden) {
      target.pause();
      return;
    }
    stop();
    pauseMedia(target);
  }

  function hearWord(word: string) {
    pauseMedia();
    setNotice('');
    speech.speak(
      word,
      0.9,
      () => {},
      () => setNotice('The on-device voice could not read this word.'),
    );
  }

  function readSection(index: number) {
    if (index >= sections.length || document.hidden) return;
    const item = sections[index];
    pauseMedia();
    setSection(index);
    setAudibleSection(index);
    speech.speak(
      item.text,
      speed,
      () => readSection(index + 1),
      () => {
        setNotice(
          'The on-device voice could not start. You can still read the narration below.',
        );
      },
    );
  }

  function selectSection(index: number) {
    setSection(index);
    setAudibleSection(index);
    if (recorded && audio.current) {
      audio.current.currentTime = sections[index].startMs / 1000;
    } else if (speech.speaking) {
      readSection(index);
    }
  }

  return (
    <section
      ref={root}
      className="ls-viewer-stack"
      aria-label="Lesson viewer"
      onPlayCapture={managePlayback}
    >
      <div
        role="group"
        aria-label="Learning modes"
        className="ls-viewer-controls"
      >
        {modes.map(({ id, title, Icon }) => (
          <LearningButton
            key={id}
            ref={id === 'read' ? readButton : undefined}
            variant={mode === id ? 'primary' : 'secondary'}
            aria-pressed={mode === id}
            onClick={() => select(id)}
          >
            <Icon size={21} aria-hidden="true" />
            {title}
          </LearningButton>
        ))}
      </div>
      <p className="ls-viewer-status" role="status">
        {notice}
      </p>
      <div hidden={mode !== 'read'} className="ls-viewer-stack">
        <h2>Read the lesson</h2>
        {speech.speaking && (
          <LearningButton variant="secondary" onClick={stop}>
            Stop reading aloud
          </LearningButton>
        )}
        {data.reading.map((block) => (
          <ReadingBlock
            key={block.id}
            block={block}
            hear={hearWord}
            canHear={speech.available}
          />
        ))}
      </div>

      {visited.has('watch') && (
        <div hidden={mode !== 'watch'} className="ls-viewer-stack">
          <h2>Watch the lesson</h2>
          {data.videos.map((block) => (
            <WatchPanel
              key={block.id}
              block={block}
              goToRead={() => {
                select('read');
                readButton.current?.focus();
              }}
            />
          ))}
        </div>
      )}

      {visited.has('listen') && (
        <div hidden={mode !== 'listen'} className="ls-viewer-stack">
          <h2>Listen to the lesson</h2>
          <LearningCard className="ls-viewer-stack">
            {recorded ? (
              <audio
                ref={audio}
                className="ls-media"
                src={data.narration.recordedAudio}
                controls
                preload="metadata"
                aria-label="Recorded narration"
                onRateChange={(event) =>
                  setSpeed(event.currentTarget.playbackRate)
                }
                onLoadedMetadata={(event) => {
                  event.currentTarget.playbackRate = speed;
                }}
                onTimeUpdate={(event) => {
                  const current = sectionAt(
                    sections,
                    event.currentTarget.currentTime,
                  );
                  setAudibleSection(current);
                  if (current !== -1) setSection(current);
                }}
                onError={() => {
                  setAudioFailed(true);
                  setNotice('Recorded narration could not load.');
                }}
              />
            ) : (
              <p>
                {speech.available
                  ? 'Listen with an on-device English voice. It restarts at the current section after a pause.'
                  : 'On-device narration is not available. You can read the same words below.'}
              </p>
            )}
            <div className="ls-viewer-controls">
              {!recorded && speech.available && (
                <LearningButton
                  variant="secondary"
                  onClick={() =>
                    speech.speaking ? stop() : readSection(section)
                  }
                >
                  {speech.speaking ? 'Pause reading' : 'Play reading'}
                </LearningButton>
              )}
              {(recorded || speech.available) && (
                <>
                  <LearningButton
                    variant="secondary"
                    onClick={() => {
                      if (recorded && audio.current) {
                        selectSection(section);
                        void audio.current
                          .play()
                          .catch(() =>
                            setNotice(
                              'Use the audio player to start listening.',
                            ),
                          );
                      } else {
                        readSection(section);
                      }
                    }}
                  >
                    Replay this section
                  </LearningButton>
                  <PlaybackSpeed
                    label="Narration speed"
                    value={speed}
                    onChange={(rate) => {
                      if (audio.current) audio.current.playbackRate = rate;
                      setSpeed(rate);
                    }}
                  />
                </>
              )}
            </div>
            <h3>Narration transcript</h3>
            <ol className="ls-transcript">
              {sections.map((item, index) => (
                <li
                  key={item.id}
                  aria-current={audibleSection === index ? 'true' : undefined}
                >
                  {(recorded || speech.available) && (
                    <LearningButton
                      variant="secondary"
                      aria-pressed={section === index}
                      onClick={() => selectSection(index)}
                    >
                      Section {index + 1}
                    </LearningButton>
                  )}
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          </LearningCard>
        </div>
      )}
    </section>
  );
}
