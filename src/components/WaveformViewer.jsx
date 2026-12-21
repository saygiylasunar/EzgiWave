import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "../styles/components/WaveformViewer.scss";
import WaveSurfer from "wavesurfer.js";

const clock = (seconds) => {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

const WaveformViewer = ({ audioUrl, gain, pauseSignal }) => {
  const { t } = useTranslation();
  const [loop, setLoop] = useState(false);
  const [rate, setRate] = useState(1);
  const [status, setStatus] = useState("loading");
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const player = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!audioUrl || !containerRef.current) return;

    const waveform = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#426a6e",
      progressColor: "#91edcc",
      cursorColor: "#b6ffe4",
      barWidth: 2,
      barRadius: 3,
      barGap: 2,
      height: 84,
      normalize: true,
    });

    player.current = waveform;
    waveform.on("play", () => setPlaying(true));
    waveform.on("pause", () => setPlaying(false));
    waveform.on("finish", () => setPlaying(false));
    let disposed = false;
    const failed = () => { if (!disposed) setStatus("audioError"); };
    waveform.on("ready", (seconds) => {
      if (!disposed) {
        setDuration(Number.isFinite(seconds) ? seconds : 0);
        setStatus("ready");
      }
    });
    waveform.on("timeupdate", setPosition);
    waveform.on("error", failed);
    waveform.load(audioUrl).catch(failed);

    return () => {
      disposed = true;
      player.current = null;
      waveform.destroy();
    };
  }, [audioUrl]);

  useEffect(() => {
    player.current?.setVolume(gain);
  }, [audioUrl, gain]);

  useEffect(() => {
    if (pauseSignal) player.current?.pause();
  }, [pauseSignal]);

  const toggleLoop = () => {
    const media = player.current?.getMediaElement();
    if (media) {
      media.loop = !loop;
      setLoop(media.loop);
    }
  };

  const changeRate = (event) => {
    const next = Number(event.target.value);
    player.current?.setPlaybackRate(next, true);
    setRate(next);
  };

  const togglePlayback = async () => {
    setPlaybackError(false);
    try {
      await player.current?.playPause();
    } catch {
      setPlaybackError(true);
    }
  };

  return (
    <div>
      <div className="waveform-stage" aria-busy={status === "loading"}>
        <div className="waveform-container" ref={containerRef} />
        {status !== "ready" && <p className="waveform-status" role="status">{t(`status.${status}`)}</p>}
      </div>
      {status === "ready" && (
        <div className="waveform-transport">
          <button type="button" className="control-btn" onClick={togglePlayback}>
            {t(playing ? "controls.pause" : "controls.play")}
          </button>
          {duration > 0 && (
            <>
              <input
                type="range" className="waveform-seek" aria-label={t("track.seek")}
                aria-valuetext={`${clock(position)} / ${clock(duration)}`}
                min="0" max={duration} step="any" value={Math.min(position, duration)}
                onChange={(event) => player.current?.setTime(Number(event.target.value))}
              />
              <span className="waveform-clock">{clock(position)} / {clock(duration)}</span>
            </>
          )}
          <label className="waveform-rate">
            <span className="visually-hidden">{t("controls.playbackRate")}</span>
            <select value={rate} onChange={changeRate}>
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => (
                <option value={value} key={value}>{value}×</option>
              ))}
            </select>
          </label>
          <button type="button" className={`control-btn${loop ? " active" : ""}`}
            onClick={toggleLoop} aria-pressed={loop}>{t("controls.loop")}</button>
          {playbackError && <span role="status">{t("status.playbackError")}</span>}
        </div>
      )}
    </div>
  );
};

export default WaveformViewer;
