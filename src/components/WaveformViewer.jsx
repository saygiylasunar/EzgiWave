import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "../styles/components/WaveformViewer.scss";
import WaveSurfer from "wavesurfer.js";

const WaveformViewer = ({ audioUrl }) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState("loading");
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

    let disposed = false;
    const failed = () => { if (!disposed) setStatus("audioError"); };
    waveform.on("ready", () => { if (!disposed) setStatus("ready"); });
    waveform.on("error", failed);
    waveform.load(audioUrl).catch(failed);

    return () => {
      disposed = true;
      waveform.destroy();
    };
  }, [audioUrl]);

  return (
    <div>
      <div className="waveform-stage" aria-busy={status === "loading"}>
        <div className="waveform-container" ref={containerRef} />
        {status !== "ready" && <p className="waveform-status" role="status">{t(`status.${status}`)}</p>}
      </div>
    </div>
  );
};

export default WaveformViewer;
