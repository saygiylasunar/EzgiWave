import { useEffect, useRef } from "react";
import WaveSurfer from "wavesurfer.js";

const WaveformViewer = ({ audioUrl }) => {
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

    waveform.load(audioUrl).catch(() => {
      // An unsupported audio file should not cause an unhandled rejection.
    });

    return () => waveform.destroy();
  }, [audioUrl]);

  return <div className="waveform-container" ref={containerRef} />;
};

export default WaveformViewer;
