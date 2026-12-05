import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Camera, Check, Download,
  ImagePlus, Plus, Settings, Trash2, Upload, X
} from "lucide-react";

const defaultLetters = Array.from({ length: 20 }, (_, i) => ({
  id: `wish-${i + 1}`,
  name: `Family Member ${i + 1}`,
  relation: "",
  heading: "A little wish for you",
  message: "",
  memory: "",
  signoff: "",
  photo: "",
  active: i === 0
}));

const seed = {
  recipient: "Margi",
  subtitle: "A little collection of love, memories & wishes",
  introMessage: "Today, we celebrate the joy you bring into our lives. Every photo holds a memory, and every note carries a little piece of our family. Here is a collection of love, laughter and wishes, made especially for you.",
  finalMessage: "You make ordinary moments brighter and every family gathering more special. We are so grateful for you, Margi. May this year bring you endless happiness, laughter and everything you dream of. Happy Birthday, with all our love!",
  letters: []
};

function loadInitial() {
  if (import.meta.env.PROD) return { ...seed, letters: [] };
  try {
    const saved = localStorage.getItem("margi-pastel-site");
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...seed, ...parsed, letters: Array.isArray(parsed.letters) ? parsed.letters : defaultLetters };
    }
  } catch {}
  return { ...seed, letters: defaultLetters };
}

function App() {
  const isPublicMode = import.meta.env.PROD;
  const [data, setData] = useState(loadInitial);
  const [contentReady, setContentReady] = useState(!import.meta.env.PROD);
  const [screen, setScreen] = useState("intro");
  const [current, setCurrent] = useState(0);
  const [editing, setEditing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [musicUrl, setMusicUrl] = useState("");
  const [musicOn, setMusicOn] = useState(false);
  const [notice, setNotice] = useState("");
  const audioRef = useRef(null);
  const fileRefs = useRef({});
  const musicInput = useRef(null);

  const activeLetters = useMemo(() => data.letters.filter(x => x.active), [data.letters]);
  const letter = activeLetters[current];

  useEffect(() => {
    // Production always uses published content. In development, preserve the owner's local draft.
    const hasLocalDraft = Boolean(localStorage.getItem("margi-pastel-site"));
    if (isPublicMode || !hasLocalDraft) {
      fetch(`${import.meta.env.BASE_URL}content.json`)
        .then(response => response.ok ? response.json() : Promise.reject())
        .then(published => {
          if (published && Array.isArray(published.letters)) {
            setData({ ...seed, ...published, letters: published.letters.slice(0, 20) });
          }
        })
        .catch(() => {
          if (isPublicMode) setNotice("The published birthday content could not be loaded.");
        })
        .finally(() => setContentReady(true));
    } else {
      setContentReady(true);
    }

    if (isPublicMode && audioRef.current) {
      audioRef.current.src = `${import.meta.env.BASE_URL}piano.mp3`;
    }
  }, [isPublicMode]);

  useEffect(() => {
    // Keep drafts on the owner's development browser only. Avoid crashing when
    // the browser's localStorage quota is reached by large photo data URLs.
    if (!isPublicMode) {
      try {
        localStorage.setItem("margi-pastel-site", JSON.stringify(data));
      } catch (error) {
        console.warn("Draft could not be saved to localStorage:", error);
        setNotice("Photo added, but browser draft storage is full. Export your content now; publish via public/content.json.");
      }
    }
  }, [data, isPublicMode]);

  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(""), 2600);
      return () => clearTimeout(t);
    }
  }, [notice]);

  const updateData = (patch) => setData(prev => ({ ...prev, ...patch }));
  const updateLetter = (id, patch) => setData(prev => ({
    ...prev, letters: prev.letters.map(item => item.id === id ? { ...item, ...patch } : item)
  }));

  const start = () => {
    if (!activeLetters.length) {
      setNotice(isPublicMode ? "The birthday wishes have not been published yet." : "Add at least one wish before opening the surprise.");
      if (!isPublicMode) setEditing(true);
      return;
    }
    setCurrent(0);
    setScreen("wishes");
  };

  const next = () => {
    // Always insert a special pause immediately before the final active wish,
    // regardless of whether there are 2, 17, or 20 wishes.
    if (activeLetters.length > 1 && current === activeLetters.length - 2) {
      setScreen("last-wish-intro");
    } else if (current < activeLetters.length - 1) setCurrent(v => v + 1);
    else setScreen("final");
  };

  const revealLastWish = () => {
    setCurrent(activeLetters.length - 1);
    setScreen("wishes");
  };

  const previous = () => {
    if (current > 0) setCurrent(v => v - 1);
    else setScreen("intro");
  };

  const addLetter = () => {
    if (data.letters.length >= 20) {
      setNotice("You already have all 20 wish slots.");
      return;
    }
    const nextNo = data.letters.length + 1;
    setData(prev => ({ ...prev, letters: [...prev.letters, {
      id: `wish-${Date.now()}`, name: `Family Member ${nextNo}`, relation: "",
      heading: "A little wish for you", message: "", memory: "", signoff: "", photo: "", active: true
    }]}));
    setNotice("A new wish page has been added.");
  };

  const moveLetter = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= data.letters.length) return;
    setData(prev => {
      const letters = [...prev.letters];
      [letters[index], letters[target]] = [letters[target], letters[index]];
      return { ...prev, letters };
    });
    setNotice(`Wish moved to position ${target + 1}.`);
  };

  const removeLetter = (id) => {
    const remaining = data.letters.filter(x => x.id !== id);
    setData(prev => ({ ...prev, letters: remaining }));
    setCurrent(0);
    setNotice("Wish page removed.");
  };

  const toggleLetter = (id) => {
    const item = data.letters.find(x => x.id === id);
    if (!item) return;
    if (item.active && activeLetters.length <= 1) {
      setNotice("Keep at least one wish page active.");
      return;
    }
    updateLetter(id, { active: !item.active });
  };

  const handlePhoto = (id, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Please choose an image file.");
      return;
    }

    // Resize/compress before storing: raw phone photos can be 8–20 MB and
    // large base64 strings can exhaust memory or localStorage and blank the UI.
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.76);
        updateLetter(id, { photo: compressed });
        setNotice("Photo resized and added. Export content after editing to keep your changes.");
      } catch (error) {
        console.error("Photo processing failed:", error);
        setNotice("This photo could not be processed. Try a JPG or smaller image.");
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setNotice("Could not open this image. Try a JPG or PNG photo.");
    };
    image.src = objectUrl;
  };

  const handleMusic = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setMusicUrl(url);
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play().then(() => setMusicOn(true)).catch(() => setNotice("Tap the music button once more to play."));
    }
  };

  const exportContent = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "content.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Your website content has been exported.");
  };

  const importContent = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!Array.isArray(imported.letters)) throw new Error("Invalid file");
        setData({ ...seed, ...imported, letters: imported.letters.slice(0, 20) });
        setNotice("Content imported successfully.");
      } catch {
        setNotice("That file doesn't look like a valid website content file.");
      }
    };
    reader.readAsText(file);
  };

  const playMusic = async () => {
    if (!audioRef.current) return;
    if (musicOn) {
      audioRef.current.pause();
      setMusicOn(false);
    } else {
      try {
        await audioRef.current.play();
        setMusicOn(true);
      } catch {
        setNotice(isPublicMode ? "The birthday music is not available yet." : "Upload your piano music first in Settings.");
        if (!isPublicMode) setSettingsOpen(true);
      }
    }
  };

  const progress = activeLetters.length ? Math.round(((current + 1) / activeLetters.length) * 100) : 0;

  return (
    <main className="site-shell">
      {!contentReady && isPublicMode ? (
        <section className="intro-screen"><h1>Preparing<br /><em>Margi's Surprise</em></h1></section>
      ) : <>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setScreen("intro"); }}>
          <span>A celebration for {data.recipient || "Margi"}</span>
        </a>
        <div className="top-actions">
          {!isPublicMode && <button className="icon-button" onClick={() => setSettingsOpen(true)} title="Settings"><Settings size={17} /></button>}
        </div>
      </header>

      <AnimatePresence mode="wait">
        {screen === "intro" && (
          <motion.section key="intro" className="intro-screen" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .65 }}>
            <div className="intro-sparkle sparkle-a">✳</div><div className="intro-sparkle sparkle-b">✧</div>
            <h1>Happy Birthday,<br /><em>{data.recipient || "Margi"}</em></h1>
            <p className="intro-copy">{data.introMessage}</p>
            <button className="primary-button" onClick={start}>Open Your Surprise <ArrowRight size={17} /></button>
          </motion.section>
        )}

        {screen === "wishes" && letter && (
          <motion.section key={letter.id} className="wish-screen" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: .55 }}>
            <div className="wish-topline">
              <button className="back-link" onClick={previous}><ArrowLeft size={15} /> Back</button>
              <span className="counter">WISH {String(current + 1).padStart(2, "0")} <i>/</i> {String(activeLetters.length).padStart(2, "0")}</span>
            </div>
            <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>
            <div className="letter-layout">
              <div className="letter-photo-column">
                <div className="letter-photo">
                  {letter.photo ? <img src={letter.photo} alt={letter.name} /> : <div className="photo-placeholder"><Camera size={31} /><span>A memory goes here</span></div>}
                  <span className="photo-tape" />
                </div>
                <p className="photo-caption">{letter.memory || "A little memory to keep forever"}</p>
              </div>
              <article className="letter-card">
                <div className="card-flower">✿</div>
                <p className="eyebrow">A NOTE FROM SOMEONE WHO LOVES YOU</p>
                <h2>{letter.heading || "A little wish for you"}</h2>
                <div className="letter-rule"><span>✦</span></div>
                <p className="letter-message">{letter.message || "Your birthday wish will appear here. Add your own words in Edit Wishes."}</p>
                <div className="letter-signoff">
                  <span>With all my love,</span>
                  <strong>{letter.signoff || letter.name}</strong>
                  {letter.relation && <small>{letter.relation}</small>}
                </div>
              </article>
            </div>
            <div className="wish-bottom">
              {!isPublicMode && <button className="text-button" onClick={() => setEditing(true)}>Edit wishes</button>}
              <button className="primary-button next-button" onClick={next}>
                {current === activeLetters.length - 1 ? "See Our Final Surprise" : "Unwrap Another Wish"} <ArrowRight size={17} />
              </button>
            </div>
          </motion.section>
        )}

        {screen === "last-wish-intro" && (
          <motion.section key="last-wish-intro" className="final-screen last-wish-intro" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .7 }}>
            <p className="eyebrow">JUST BEFORE THE LAST NOTE</p>
            <div className="final-flower" aria-hidden="true">✧</div>
            <h1>One Last Wish,<br /><em>Made Just for You</em></h1>
            <p className="final-message">Every message before this was a little piece of our love. But there’s one more— the final wish, carrying a little extra warmth from all of us. Take a breath, and open it when you’re ready.</p>
            <button className="primary-button" onClick={revealLastWish}>Open Your Special Wish <ArrowRight size={17} /></button>
          </motion.section>
        )}

        {screen === "final" && (
          <motion.section key="final" className="final-screen" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .65 }}>
            <h1>A Day As<br /><em>Lovely As You</em></h1>
            <p className="final-message">{data.finalMessage}</p>
            <div className="mini-collage">
              {activeLetters.filter(x => x.photo).slice(0, 5).map(x => <img key={x.id} src={x.photo} alt="" />)}
              {activeLetters.filter(x => x.photo).length === 0 && <span>Our favourite memories, all in one place</span>}
            </div>
            <p className="final-sign">Happy Birthday, {data.recipient || "Margi"}</p>
            <button className="secondary-button" onClick={() => { setCurrent(0); setScreen("wishes"); }}><ArrowLeft size={16} /> Read the wishes again</button>
          </motion.section>
        )}
      </AnimatePresence>

      {!isPublicMode && <footer className="footer"><span>Preview mode · {data.recipient || "Margi"}</span></footer>}

      {notice && <div className="toast"><Check size={15} /> {notice}</div>}

      {!isPublicMode && <AnimatePresence>
        {editing && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.aside className="editor-panel" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 250 }}>
              <div className="panel-head">
                <div><p className="eyebrow">YOUR LITTLE CONTROL ROOM</p><h2>Edit birthday wishes</h2></div>
                <button className="icon-button" onClick={() => setEditing(false)}><X size={18} /></button>
              </div>
              <p className="panel-note">Edit each person's page. Turn off or remove any page you don't need. Only active pages appear in the surprise.</p>
              <div className="editor-list">
                {data.letters.map((item, idx) => (
                  <div className={`editor-card ${!item.active ? "is-disabled" : ""}`} key={item.id}>
                    <div className="editor-card-top">
                      <span className="slot-number">{String(idx + 1).padStart(2, "0")}</span>
                      <strong>{item.name || `Wish ${idx + 1}`}</strong>
                      <div className="reorder-controls">
                        <button className="move-button" disabled={idx === 0} onClick={() => moveLetter(idx, -1)} title="Move wish up"><ArrowUp size={15} /></button>
                        <button className="move-button" disabled={idx === data.letters.length - 1} onClick={() => moveLetter(idx, 1)} title="Move wish down"><ArrowDown size={15} /></button>
                      </div>
                      <label className="toggle"><input type="checkbox" checked={item.active} onChange={() => toggleLetter(item.id)} /><span /></label>
                      <button className="remove-button" onClick={() => removeLetter(item.id)} title="Remove this page"><Trash2 size={15} /></button>
                    </div>
                    <div className="editor-fields">
                      <label>Person's name<input value={item.name} onChange={e => updateLetter(item.id, { name: e.target.value })} placeholder="e.g. Mom" /></label>
                      <label>Relationship / small label<input value={item.relation} onChange={e => updateLetter(item.id, { relation: e.target.value })} placeholder="e.g. Your sister" /></label>
                      <label>Letter title<input value={item.heading} onChange={e => updateLetter(item.id, { heading: e.target.value })} placeholder="A little wish for you" /></label>
                      <label>Your birthday message<textarea rows="4" value={item.message} onChange={e => updateLetter(item.id, { message: e.target.value })} placeholder="Write a heartfelt birthday message..." /></label>
                      <label>Memory caption<input value={item.memory} onChange={e => updateLetter(item.id, { memory: e.target.value })} placeholder="A favourite memory together..." /></label>
                      <label>Sign-off<input value={item.signoff} onChange={e => updateLetter(item.id, { signoff: e.target.value })} placeholder="Who is this wish from?" /></label>
                      <div className="photo-upload-row">
                        <button className="upload-button" onClick={() => fileRefs.current[item.id]?.click()}><ImagePlus size={15} /> {item.photo ? "Change photo" : "Add a photo"}</button>
                        {item.photo && <button className="remove-photo" onClick={() => updateLetter(item.id, { photo: "" })}>Remove photo</button>}
                        <input ref={el => fileRefs.current[item.id] = el} type="file" accept="image/*" hidden onChange={e => handlePhoto(item.id, e.target.files?.[0])} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {data.letters.length < 20 && <button className="add-button" onClick={addLetter}><Plus size={16} /> Add another wish page</button>}
              <div className="panel-actions">
                <button className="secondary-button" onClick={exportContent}><Download size={15} /> Export content</button>
                <button className="primary-button" onClick={() => setEditing(false)}>Save changes <Check size={16} /></button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>}

      {!isPublicMode && <AnimatePresence>
        {settingsOpen && (
          <motion.div className="overlay settings-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="settings-modal" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 18 }}>
              <div className="panel-head">
                <div><p className="eyebrow">PERSONALISE THE SURPRISE</p><h2>Website settings</h2></div>
                <button className="icon-button" onClick={() => setSettingsOpen(false)}><X size={18} /></button>
              </div>
              <div className="settings-fields">
                <label>Birthday person's name<input value={data.recipient} onChange={e => updateData({ recipient: e.target.value })} /></label>
                <label>Subtitle<input value={data.subtitle} onChange={e => updateData({ subtitle: e.target.value })} /></label>
                <label>Opening message<textarea rows="2" value={data.introMessage} onChange={e => updateData({ introMessage: e.target.value })} /></label>
                <label>Final family message<textarea rows="3" value={data.finalMessage} onChange={e => updateData({ finalMessage: e.target.value })} /></label>
                <div className="import-export">
                  <button className="secondary-button" onClick={exportContent}><Download size={15} /> Export website content</button>
                  <label className="secondary-button import-label"><Upload size={15} /> Import content<input type="file" accept="application/json,.json" hidden onChange={e => importContent(e.target.files?.[0])} /></label>
                </div>
              </div>
              <p className="settings-tip">Changes are saved in this browser. To publish your final edits for Margi, export the content and follow the README instructions.</p>
              <button className="primary-button full-button" onClick={() => setSettingsOpen(false)}>Done <Check size={16} /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>}
      <audio ref={audioRef} loop />
      </>}
    </main>
  );
}

export default App;