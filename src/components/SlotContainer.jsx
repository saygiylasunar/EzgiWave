import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import WaveformViewer from "./WaveformViewer";
import "../styles/components/SlotContainer.scss";

const audioExtension = /\.(aac|aif|aiff|alac|flac|m4a|mp3|ogg|opus|wav|wave|weba|wma)$/i;
const hasFiles = (event) => event.dataTransfer.types.includes("Files");

const formatSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const SlotContainer = () => {
  const { t, i18n } = useTranslation();
  const [pauseSignal, setPauseSignal] = useState(0);
  const [renaming, setRenaming] = useState(null);
  const [compact, setCompact] = useState(false);
  const [slots, setSlots] = useState([]);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [rejectedCount, setRejectedCount] = useState(0);
  const fileInputRef = useRef(null);
  const dragDepthRef = useRef(0);
  const nextIdRef = useRef(0);
  const objectUrlsRef = useRef(new Set());

  useEffect(() => {
    const preventOutsideDrop = (event) => {
      if (hasFiles(event) && !event.defaultPrevented) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "none";
      }
    };
    window.addEventListener("dragover", preventOutsideDrop);
    window.addEventListener("drop", preventOutsideDrop);
    return () => {
      window.removeEventListener("dragover", preventOutsideDrop);
      window.removeEventListener("drop", preventOutsideDrop);
    };
  }, []);

  useEffect(() => {
    const objectUrls = objectUrlsRef.current;
    return () => {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.clear();
    };
  }, []);

  const importFiles = (files) => {
    const batch = [];
    let rejected = 0;
    for (const file of files) {
      if (file.size === 0 || (!file.type.startsWith("audio/") && !audioExtension.test(file.name))) {
        rejected += 1;
        continue;
      }
      const audioUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(audioUrl);
      batch.push({
        id: String(++nextIdRef.current),
        file,
        audioUrl,
        fileName: file.name,
        volume: 100,
        mute: false,
        solo: false,
      });
    }
    setRejectedCount(rejected);
    if (batch.length) setSlots((previous) => [...previous, ...batch]);
  };

  const addSlot = () => fileInputRef.current?.click();

  const handleDragEnter = (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDraggingFiles(true);
  };

  const handleDragLeave = () => {
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDraggingFiles(false);
  };

  const handleDrop = (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setDraggingFiles(false);
    importFiles(event.dataTransfer.files);
  };

  const removeSlot = (id) => {
    const slot = slots.find((item) => item.id === id);
    if (slot) {
      URL.revokeObjectURL(slot.audioUrl);
      objectUrlsRef.current.delete(slot.audioUrl);
    }
    setSlots((previous) => previous.filter((item) => item.id !== id));
  };

  const moveSlot = (id, delta) => {
    setSlots((previous) => {
      const index = previous.findIndex((slot) => slot.id === id);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateSlot = (id, changes) => {
    setSlots((previous) =>
      previous.map((slot) => (slot.id === id ? { ...slot, ...changes } : slot))
    );
  };

  const hasSolo = slots.some((slot) => slot.solo);

  return (
    <div className="slot-container-wrapper">
      <main className={`studio-shell${compact ? " compact-rack" : ""}`}>
        <header className="studio-topbar">
          <div className="studio-brand">
            <span className="brand-mark" aria-hidden="true">
              <i /><i /><i /><i /><i />
            </span>
            <div className="brand-lockup">
              <span className="brand-title">EZGI<span>WAVE</span><b>.</b></span>
              <span className="brand-subtitle">{t("workspace.subtitle")}</span>
            </div>
          </div>
          <label className="studio-language">
            <span className="visually-hidden">{t("workspace.language")}</span>
            <select value={i18n.language} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
              <option value="en">EN</option>
              <option value="tr">TR</option>
            </select>
          </label>
          <span className="session-badge"><i aria-hidden="true" /> {t("workspace.localSession")} <span>· ALPHA</span></span>
        </header>

        <section className="studio-hero" aria-label={t("workspace.overview")}>
          <div className="hero-copy">
            <span className="eyebrow">{t("workspace.eyebrow")} <span aria-hidden="true">/</span> 001</span>
            <h1>{t("workspace.heroFirst")}<br /><em>{t("workspace.heroSecond")}</em></h1>
            <p>{t("workspace.heroBody")}</p>
          </div>
          <div className="session-card">
            <div className="session-card-top"><span>{t("workspace.sessionOverview")}</span><span className="card-cross" aria-hidden="true">✳</span></div>
            <div className="session-count">{String(slots.length).padStart(2, "0")}</div>
            <span className="session-count-label">{t("workspace.loaded", { count: slots.length })}</span>
            <div className="decorative-wave" aria-hidden="true">
              {[14, 25, 19, 37, 49, 28, 17, 40, 27, 49, 22, 33, 17, 45, 29, 19, 38, 25, 15].map((height, index) => (
                <i key={index} style={{ height }} />
              ))}
            </div>
          </div>
        </section>

        <section
          className={`track-panel${draggingFiles ? " is-file-drop-target" : ""}`}
          aria-label={t("workspace.rack")}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={(event) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }}
          onDrop={handleDrop}
        >
          <input
            hidden
            ref={fileInputRef}
            type="file"
            accept="audio/*,.aac,.aiff,.flac,.m4a,.mp3,.ogg,.opus,.wav,.weba"
            multiple
            onChange={(event) => {
              importFiles(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
            }}
          />
          <div className="panel-heading">
            <div>
              <span className="eyebrow">{t("workspace.channelStrip")}</span>
              <h2>{t("workspace.rack")}</h2>
            </div>
            <div className="rack-tools">
              {slots.length > 0 && (
                <button type="button" className="control-btn" aria-pressed={compact}
                  onClick={() => setCompact((value) => !value)}>{t("controls.compact")}</button>
              )}
              {slots.length > 0 && (
                <button type="button" className="control-btn" onClick={() => setPauseSignal((value) => value + 1)}>
                  {t("controls.pauseAll")}
                </button>
              )}
              <span className="track-total"><span className="track-total-dot" /> {String(slots.length).padStart(2, "0")} {t("workspace.audioFiles")}</span>
            </div>
          </div>

          <div className="track-import-status" role="status">
            {rejectedCount > 0
              ? t("controls.filesSkipped", { count: rejectedCount })
              : draggingFiles ? t("controls.dropHint") : null}
          </div>

          {slots.length === 0 ? (
            <div className="empty-state">
              <div className="empty-art" aria-hidden="true"><span className="empty-art-line" /><span className="empty-art-pulse" /></div>
              <h3>{t("workspace.emptyTitle")}</h3>
              <p>{t("workspace.emptyBody")}</p>
              <button className="add-slot-button" type="button" onClick={addSlot}>
                <span className="button-plus" aria-hidden="true">＋</span> {t("controls.importAudio")} <span aria-hidden="true">↗</span>
              </button>
              <span className="empty-note">{t("workspace.localNote")}</span>
            </div>
          ) : (
            <>
              <div className="track-list">
                {slots.map((slot, index) => (
                  <article className="slot" key={slot.id}>
                    <div className="slot-header">
                      <div className="track-identity">
                        <span className="track-number">{String(index + 1).padStart(2, "0")}</span>
                        <div className="track-details">
                          {renaming === slot.id ? (
                            <form className="track-rename" onSubmit={(event) => {
                              event.preventDefault();
                              const title = new FormData(event.currentTarget).get("title").trim();
                              updateSlot(slot.id, { title });
                              setRenaming(null);
                            }}>
                              <input autoFocus name="title" maxLength="120" aria-label={t("controls.trackName")}
                                defaultValue={slot.title || slot.fileName}
                                onKeyDown={(event) => { if (event.key === "Escape") setRenaming(null); }} />
                              <button type="submit" className="control-btn">{t("controls.save")}</button>
                              <button type="button" className="control-btn" onClick={() => setRenaming(null)}>
                                {t("modals.cancel")}
                              </button>
                            </form>
                          ) : (
                            <button type="button" className="slot-filename track-name-button"
                              title={t("controls.renameHint", { file: slot.fileName })}
                              onClick={() => setRenaming(slot.id)}>{slot.title || slot.fileName}</button>
                          )}
                          <span className="track-file-info">{t("workspace.localAudio")} <span aria-hidden="true">·</span> {formatSize(slot.file.size)}</span>
                        </div>
                      </div>
                      <div className="track-actions">
                        {slots.length > 1 && [-1, 1].map((delta) => (
                          <button type="button" className="control-btn" key={delta}
                            aria-label={t(delta < 0 ? "controls.moveUp" : "controls.moveDown")}
                            disabled={index + delta < 0 || index + delta >= slots.length}
                            onClick={() => moveSlot(slot.id, delta)}>{delta < 0 ? "↑" : "↓"}</button>
                        ))}
                      <button
                        type="button"
                        className="remove-slot-button"
                        aria-label={`${t("controls.removeTrack")}: ${slot.fileName}`}
                        title={t("controls.removeTrack")}
                        onClick={() => removeSlot(slot.id)}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                      </div>
                    </div>

                    <div className="slot-body">
                      <div className="slot-waveform">
                        <div className="waveform-caption"><span>{t("workspace.waveform")}</span><span>{t("workspace.preview")}</span></div>
                        <WaveformViewer
                          audioUrl={slot.audioUrl}
                          pauseSignal={pauseSignal}
                          gain={slot.mute || (hasSolo && !slot.solo) ? 0 : slot.volume / 100}
                        />
                        <div className="waveform-bottom"><span>{t("workspace.signal")}</span><span>{t("workspace.localFile")}</span></div>
                      </div>

                      <div className="slot-control-blocks">
                        <div className="control-group">
                          <label htmlFor={`volume-${slot.id}`}>{t("workspace.level")} <output>{slot.volume}%</output></label>
                          <input
                            id={`volume-${slot.id}`}
                            type="range"
                            min="0"
                            max="100"
                            value={slot.volume}
                            onChange={(event) => updateSlot(slot.id, { volume: Number(event.target.value) })}
                            style={{ "--range-fill": `${slot.volume}%` }}
                          />
                        </div>
                        <div className="toggle-group">
                          <button
                            type="button"
                            className={`control-btn ${slot.solo ? "active" : ""}`}
                            aria-pressed={slot.solo}
                            onClick={() => updateSlot(slot.id, { solo: !slot.solo })}
                          >{t("controls.solo")}</button>
                          <button
                            type="button"
                            className={`control-btn ${slot.mute ? "active" : ""}`}
                            aria-pressed={slot.mute}
                            onClick={() => updateSlot(slot.id, { mute: !slot.mute })}
                          >{t("controls.mute")}</button>
                          {(slot.mute || (hasSolo && !slot.solo)) && (
                            <span className="track-analysis-label">{t("status.silent")}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <div className="panel-actions">
                <button type="button" className="add-slot-button" onClick={addSlot}>
                  <span className="button-plus" aria-hidden="true">＋</span> {t("controls.importAudio")} <span aria-hidden="true">↗</span>
                </button>
                <span>{t("workspace.dropNote")}</span>
              </div>
            </>
          )}
        </section>

        <footer className="studio-footer">
          <span>EZGIWAVE <span aria-hidden="true">/</span> {t("workspace.footerApp")}</span>
          <span>{t("workspace.footerNote")}</span>
        </footer>
      </main>
    </div>
  );
};

export default SlotContainer;
