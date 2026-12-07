/* riffraff — super quick tab scratchpad
   model: song > track > part > block ; block = notes you clicked on the neck */
"use strict";

/* ---------- config ---------- */
const INSTRUMENTS = {                                       // tunings are low -> high
  guitar6: {
    label: "6-string guitar",
    default: ["E","A","D","G","B","E"],
    presets: {
      "Standard E": ["E","A","D","G","B","E"],
      "Drop D":     ["D","A","D","G","B","E"],
      "Eb standard":["D#","G#","C#","F#","A#","D#"],
      "D standard": ["D","G","C","F","A","D"],
      "Drop C":     ["C","G","C","F","A","D"],
      "Drop B":     ["B","F#","B","E","G#","C#"],
    },
  },
  guitar7: {
    label: "7-string guitar",
    default: ["B","E","A","D","G","B","E"],
    presets: {
      "Standard B": ["B","E","A","D","G","B","E"],
      "Drop A":     ["A","E","A","D","G","B","E"],
      "A standard": ["A","D","G","C","F","A","D"],
    },
  },
  guitar8: {
    label: "8-string guitar",
    default: ["F#","B","E","A","D","G","B","E"],
    presets: {
      "Standard F#": ["F#","B","E","A","D","G","B","E"],
      "Drop E":      ["E","B","E","A","D","G","B","E"],
      "E std (8)":   ["E","A","D","G","C","F","A","D"],
    },
  },
  bass4: {
    label: "4-string bass",
    default: ["E","A","D","G"],
    presets: {
      "Standard E": ["E","A","D","G"],
      "Drop D":     ["D","A","D","G"],
    },
  },
  bass5: {
    label: "5-string bass",
    default: ["B","E","A","D","G"],
    presets: {
      "Standard B": ["B","E","A","D","G"],
      "Drop A":     ["A","E","A","D","G"],
      "E std (5)":  ["E","A","D","G","C"],
    },
  },
};
// a control is a switch or knob with named positions; positions[0] is the "unset" value
const DEFAULT_CONTROLS = [
  { kind: "switch", name: "pickup", positions: ["—","bridge","neck","both"] },
  { kind: "knob",   name: "knob 1", positions: ["—","↑","↓"] },
  { kind: "knob",   name: "knob 2", positions: ["—","↑","↓"] },
];
function allInstruments(){
  const m = { ...INSTRUMENTS };
  [...(DB.instruments || []), ...((ui.shared && ui.shared.insts) || [])].forEach(i => { if (!m[i.id]) m[i.id] = i; });
  return m;
}
function INST(key){ return allInstruments()[key] || INSTRUMENTS.guitar6; }
function instControls(key){ const d = INST(key); return (d.controls && d.controls.length) ? d.controls : DEFAULT_CONTROLS; }

// effects picker, grounded in the studio-brain rig.
// Headrush rigs mirror devices/headrush-flex-prime.md in studio-brain (68 presets).
// `prefix` is prepended to the value that lands in the part's effects field.
const EFFECTS = [
  { group: "Pedals & outboard", items: [
    "DigiTech XP-100 (Whammy/Wah)",
    "Korn pedal (dist/fuzz)",
    "Chase Bliss Mood MkII",
    "Chase Bliss Ottobit Jr",
    "Line 6 DL4 MkII",
    "Zoom MS-70CDR",
    "DOD Death Metal",
  ]},
  { group: "Headrush rigs — @ (custom)", prefix: "HR ", items: [
    "BAS HG v1","BAS v1","BAS v2","BAS v3",
    "CLN Haunted Reverb (equation)",
    "DRN E-Bow PC5 (black hole)","DRN EBOW FX v2","DRN Swell Grains PC6 (departing saturn)","DRN Tape Chello PC3 (before the noise)",
    "DRT KP PC8","DRT-CLN PC1 (v3)",
    "FX Broken Radio (Black Hole)","FX Synth Seq PC7 (Saturn)","FX Tape Splice PC4 (Saturn)",
    "MEL Cathedral bells (black hole)","MEL Postrev PC2",
    "RTM KP v1","RTM KP v2","RTM KP v3","RTM KP v4","RTM KP v6",
    "RTM v3","RTM v4","RTM v5","RTM v6","RTM v7",
    "RTM-L Mesa v3","RTM-L Mesa v4","RTM-L Mesa v5",
    "RTM-L v3","RTM-L v4",
    "RTM-R v2",
    "Drumbrute",
  ]},
  { group: "Headrush [LAB] presets", prefix: "HR LAB ", items: [
    "80s synth","Acoustic","Amb Dark Drone","Ambient delay seq","Ambient Wall","BAS Darkglasses",
    "Bubbly bath","Delay-lay-lay","DRN Down-Ambient Swells","DRN Super Saw","Fairy Dust","FX Drift",
    "FX Electrogoat Bleech","FX Electrolamb Bleech","FX Electrosheep Bleech","FX Hail Nightmare","FX Red Alert",
    "FX Security Breach","Guitars In Disguise","Md2","MEL Stutter","Organ Synth","phased delay","Prime Synth",
    "Pure Ambient","SNTH Hologram","SNTH Industrial","SNTH Landing","SNTH Lasers","SNTH Rhythm",
    "Spaghetti Western","SYNTH Soviet","Synthy thunder","Tap dance","Warm Distant Echoes",
  ]},
  { group: "Zoom ZDL customs", items: [
    "ZDL: Microloom","ZDL: Flower","ZDL: Shatter","ZDL: Arrakis","ZDL: Corrupt",
    "ZDL: Klang","ZDL: GenLoss","ZDL: Scorch","ZDL: Howl",
  ]},
];

const MAX_FRET = 24;
const KEY = "riffraff.v1";

/* ---------- state ---------- */
let DB = load() || { songs: [], activeSongId: null, theme: "mono", instruments: [] };
let ui = {
  trackId: null,
  partId: null,
  picker: { mode: "chord", notes: [], activeNote: null, controls: {} },   // controls: {controlName: positionValue}
  showTheory: true,
  voice: { supported: false, listening: false, transcript: "", last: "", help: false },
  tabSel: new Set(), tabSelPart: null, tabAnchor: null,   // technique selection on the rendered tab
  xlate: { open: false, inst: null, preset: null },        // instrument/tuning translator chooser
  instMgr: { open: false, draft: null, editId: null },     // custom-instrument manager
  shared: null,                                            // {song, insts} opened from a share link (read-only view)
  defOpen: null, secSel: null, printFor: null,                             // structure view: expanded part card, highlighted section
};

const app = document.getElementById("app");
const fileInput = document.getElementById("file");

/* ---------- helpers ---------- */
let _seq = 0;
function uid(){ _seq++; return "i" + Date.now().toString(36) + _seq.toString(36) + Math.floor(Math.random()*1e6).toString(36); }
function load(){ try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; } }
function persist(){ try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){} }
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c])); }
function slug(s){ return (String(s||"song").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")) || "song"; }

function currentSong(){ return DB.songs.find(s => s.id === DB.activeSongId); }
function currentTrack(){ const s = currentSong(); return s ? s.tracks.find(t => t.id === ui.trackId) : null; }
function currentPart(){ const t = currentTrack(); return t ? t.parts.find(p => p.id === ui.partId) : null; }
function findPart(id){ const t = currentTrack(); return t ? t.parts.find(p => p.id === id) : null; }

function newPart(name){ return { id: uid(), name: name || "Part", effects: "", blocks: [] }; }
function newTrack(inst, name){
  return { id: uid(), name: name || INST(inst).label, instrument: inst,
           tuning: [...INST(inst).default], parts: [ newPart("Part 1") ] };
}
function newSong(){ const t = newTrack("guitar8","Gtr 1"); return { id: uid(), name:"", artist:"", bpm:"", sig:"4/4", structure:[], band:[], defs:[], tracks:[t] }; }

function ensureValid(){
  if (!DB.songs.length) DB.songs = [ newSong() ];
  if (!DB.songs.some(s => s.id === DB.activeSongId)) DB.activeSongId = DB.songs[0].id;
  DB.songs.forEach(migrateSong);
  const s = currentSong();
  if (!s.tracks.some(t => t.id === ui.trackId)) ui.trackId = s.tracks[0] ? s.tracks[0].id : null;
  const t = currentTrack();
  ui.partId = t && t.parts.some(p => p.id === ui.partId) ? ui.partId : (t && t.parts[0] ? t.parts[0].id : null);
}

/* ---------- tab rendering (shared by screen + .txt export) ---------- */
function cellText(n){
  const f = String(n.fret);
  if (n.tech === "bend") return f + "b";
  if (n.tech === "harm") return "<" + f + ">";
  return f;                       // plain or palm-muted (PM shown on its own line)
}
function buildEvents(part){
  const events = [];
  part.blocks.forEach((b, bi) => {
    const evs = b.mode === "chord" ? [b.notes] : b.notes.map(n => [n]);
    evs.forEach((notes, ei) => events.push({ notes, block: b, bi, start: ei === 0 }));
  });
  return events;
}
function pickupText(p){
  if (!p) return "";
  const a = [];
  if (p.sw) a.push(p.sw);
  if (p.k1 === "up") a.push("k1↑"); else if (p.k1 === "down") a.push("k1↓");
  if (p.k2 === "up") a.push("k2↑"); else if (p.k2 === "down") a.push("k2↓");
  return a.join(" ");
}
function controlSummary(block, inst){
  if (block.controls){
    const ctrls = instControls(inst), bits = [];
    ctrls.forEach(c => { const v = block.controls[c.name]; if (v && v !== c.positions[0]) bits.push(c.name.replace(/\s+/g,"") + "=" + v); });
    return bits.join(" ");
  }
  return block.pickup ? pickupText(block.pickup) : "";          // old blocks saved before custom controls
}
function legendForPart(part, inst){
  const out = [];
  part.blocks.forEach((b, i) => { const pu = controlSummary(b, inst); if (pu) out.push((i+1) + ") " + pu); });
  return out;   // only blocks with control settings — no "N) seq" noise
}
function tabTextForPart(track, part){
  const tuning = track.tuning, n = tuning.length;
  const events = buildEvents(part);
  let width = 1;
  events.forEach(ev => {
    ev.cells = {};
    ev.notes.forEach(nt => { const c = cellText(nt); ev.cells[nt.string] = c; if (c.length > width) width = c.length; });
  });
  const labelW = Math.max(1, ...tuning.map(s => s.length));
  const out = [];

  // palm-mute line (only if needed)
  if (events.some(ev => ev.notes.some(nt => nt.tech === "pm"))){
    let line = " ".repeat(labelW + 1);
    events.forEach(ev => {
      const has = ev.notes.some(nt => nt.tech === "pm");
      line += " " + (has ? "PM".padEnd(width," ") : " ".repeat(width));
    });
    out.push(line.replace(/\s+$/,""));
  }

  // staff (high string on top)
  for (let si = n - 1; si >= 0; si--){
    let row = tuning[si].padStart(labelW," ") + "|";
    events.forEach(ev => {
      const c = ev.cells[si];
      row += "-" + (c ? c.padEnd(width,"-") : "-".repeat(width));
    });
    row += "-|";
    out.push(row);
  }

  // block-number ruler
  if (part.blocks.length){
    let line = " ".repeat(labelW + 1);
    events.forEach(ev => { line += " " + (ev.start ? String(ev.bi+1).padEnd(width," ") : " ".repeat(width)); });
    out.push(line.replace(/\s+$/,""));
  }
  return out.join("\n");
}
// on-screen tab as HTML: each fret number is a span (hover shows the note, click selects for technique)
function tabHtmlForPart(track, part){
  const tuning = track.tuning, n = tuning.length;
  const events = buildEvents(part);
  let width = 1;
  events.forEach(ev => {
    ev.cells = {}; ev.noteOf = {};
    ev.notes.forEach(nt => { const c = cellText(nt); ev.cells[nt.string] = c; ev.noteOf[nt.string] = nt; if (c.length > width) width = c.length; });
  });
  const labelW = Math.max(1, ...tuning.map(s => s.length));
  const out = [];
  if (events.some(ev => ev.notes.some(nt => nt.tech === "pm"))){
    let line = " ".repeat(labelW + 1);
    events.forEach(ev => { const has = ev.notes.some(nt => nt.tech === "pm"); line += " " + (has ? "PM".padEnd(width," ") : " ".repeat(width)); });
    out.push(esc(line.replace(/\s+$/,"")));
  }
  for (let si = n - 1; si >= 0; si--){
    let row = esc(tuning[si].padStart(labelW," ")) + "|";
    events.forEach(ev => {
      const c = ev.cells[si];
      if (c){
        const note = ev.noteOf[si], ni = ev.block.notes.indexOf(note), key = ev.block.id + ":" + ni;
        const seld = ui.tabSel.has(key);
        let style = "";
        if (colorsOn()){
          const sp = noteToPc(tuning[si]), pc = sp == null ? null : (sp + note.fret) % 12;
          if (pc != null) style = seld ? ` style="background:${pcColor(pc)};color:#111"` : ` style="color:${pcText(pc)}"`;
        }
        row += "-" + `<span class="tn${seld?" tsel":""}"${style} data-action="tnote" data-part="${part.id}" data-b="${ev.block.id}" data-n="${ni}" title="${esc(noteNameAt(track, note))}">${esc(c)}</span>` + "-".repeat(width - c.length);
      } else {
        row += "-" + "-".repeat(width);
      }
    });
    row += "-|";
    out.push(row);
  }
  if (part.blocks.length){
    let line = " ".repeat(labelW + 1);
    events.forEach(ev => { line += " " + (ev.start ? String(ev.bi + 1).padEnd(width," ") : " ".repeat(width)); });
    out.push(esc(line.replace(/\s+$/,"")));
  }
  return out.join("\n");
}
function flatKeys(part){ const ks = []; part.blocks.forEach(b => b.notes.forEach((_, ni) => ks.push(b.id + ":" + ni))); return ks; }
function selectedPcs(track, part){
  const s = new Set();
  ui.tabSel.forEach(k => {
    const [bid, ni] = k.split(":"); const b = part.blocks.find(x => x.id === bid);
    if (b && b.notes[+ni]){ const n = b.notes[+ni], sp = noteToPc(track.tuning[n.string]); if (sp != null) s.add((sp + n.fret) % 12); }
  });
  return s;
}
function renderPiano(pcs){                                          // keyboard highlighting the selected pitch classes
  const WKW = 26, whites = [0,2,4,5,7,9,11], blacks = [[1,0],[3,1],[6,3],[8,4],[10,5]];
  const wk = whites.map(pc => {
    const on = pcs.has(pc), col = colorsOn();
    return `<div class="wk${on?" on":""}"${on&&col?` style="background:${pcColor(pc)}"`:""}>${on?PC_NAMES[pc]:""}</div>`;
  }).join("");
  const bk = blacks.map(([pc, after]) => {
    const on = pcs.has(pc), left = (after + 1) * WKW - 8, col = colorsOn();
    return `<div class="bk${on?" on":""}" style="left:${left}px${on&&col?`;background:${pcColor(pc)};color:#111`:""}">${on?PC_NAMES[pc]:""}</div>`;
  }).join("");
  return `<div class="piano no-print"><div class="whites">${wk}</div>${bk}</div>`;
}

function songText(song){
  const L = [];
  const title = (song.name || "Untitled") + (song.artist ? " — " + song.artist : "");
  L.push(title);
  L.push("=".repeat(title.length));
  if (ui.showTheory){ const st = songTheory(song); if (st) L.push(st); }
  if ((song.structure || []).length){ L.push(""); L.push("STRUCTURE"); L.push(...chartLines(song)); }
  song.tracks.forEach(t => {
    L.push("");
    L.push("Track: " + (t.name || "untitled") + "  (" + INST(t.instrument).label + "; tuning " + t.tuning.join(" ") + ")");
    t.parts.forEach(p => {
      L.push("");
      L.push("[" + (p.name || "Part") + "]" + (p.effects ? "   FX: " + p.effects : ""));
      L.push(tabTextForPart(t, p));
      const lg = legendForPart(p, t.instrument);
      if (lg.length) L.push(lg.join("   "));
      if (ui.showTheory){ const th = partTheory(t, p); if (th) L.push(th); }
    });
  });
  L.push(""); L.push("— made with riffraff");
  return L.join("\n");
}

/* ---------- music theory (chord + key insight) ---------- */
const PC_BY_NAME = { C:0,"C#":1,"DB":1,"D":2,"D#":3,"EB":3,"E":4,"FB":4,"E#":5,"F":5,"F#":6,"GB":6,"G":7,"G#":8,"AB":8,"A":9,"A#":10,"BB":10,"B":11,"CB":11,"B#":0 };
const PC_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
function pcColor(pc){ return pc == null ? "#bbb" : `hsl(${pc*30} 68% 60%)`; }   // same note → same hue
function pcText(pc){ return pc == null ? "inherit" : `hsl(${pc*30} 72% 36%)`; }     // same hue, dark enough for text on light surfaces
function colorsOn(){ return DB.theme === "rich" && DB.colors !== false; }        // pitch-class colors (wood theme, toggleable)
function noteToPc(label){
  const m = String(label==null?"":label).toUpperCase().replace(/♯/g,"#").replace(/♭/g,"B").match(/([A-G])(#|B)?/);
  if (!m) return null;
  const key = m[1] + (m[2] || "");
  return key in PC_BY_NAME ? PC_BY_NAME[key] : null;
}
// quality label + intervals from root (full triads/7ths first so they win over no-5 voicings)
const CHORDS = [
  ["5",[0,7]],["",[0,4,7]],["m",[0,3,7]],["dim",[0,3,6]],["aug",[0,4,8]],
  ["sus2",[0,2,7]],["sus4",[0,5,7]],["6",[0,4,7,9]],["m6",[0,3,7,9]],
  ["7",[0,4,7,10]],["maj7",[0,4,7,11]],["m7",[0,3,7,10]],["m7b5",[0,3,6,10]],
  ["dim7",[0,3,6,9]],["add9",[0,2,4,7]],["madd9",[0,2,3,7]],
  ["7",[0,4,10]],["m7",[0,3,10]],
  ["9",[0,2,4,7,10]],["m9",[0,2,3,7,10]],["maj9",[0,2,4,7,11]],
];
function identifyChord(pcs, bass){
  const uniq = [...new Set(pcs)];
  if (!uniq.length) return "";
  if (uniq.length === 1) return PC_NAMES[uniq[0]];
  let best = null;
  for (const root of uniq){
    const rel = new Set(uniq.map(p => ((p - root) % 12 + 12) % 12));
    CHORDS.forEach(([q, iv], idx) => {
      if (rel.size === iv.length && iv.every(i => rel.has(i))){
        const score = (root === bass ? 0 : 100) + idx;
        if (!best || score < best.score) best = { root, q, score };
      }
    });
  }
  if (!best) return uniq.slice().sort((a,b)=>a-b).map(p=>PC_NAMES[p]).join(" ");
  let name = PC_NAMES[best.root] + best.q;
  if (bass != null && bass !== best.root) name += "/" + PC_NAMES[bass];
  return name;
}
// like identifyChord but returns null unless it's a genuine multi-note chord (no single notes / loose note-lists)
function identifyChordStrict(pcs, bass){
  const uniq = [...new Set(pcs)];
  if (uniq.length < 2) return null;
  let best = null;
  for (const root of uniq){
    const rel = new Set(uniq.map(p => ((p-root)%12+12)%12));
    CHORDS.forEach(([q, iv], idx) => {
      if (rel.size === iv.length && iv.every(i => rel.has(i))){
        const score = (root === bass ? 0 : 100) + idx;
        if (!best || score < best.score) best = { root, q, score };
      }
    });
  }
  if (!best) return null;
  let name = PC_NAMES[best.root] + best.q;
  if (bass != null && bass !== best.root) name += "/" + PC_NAMES[bass];
  return name;
}
function noteNameAt(track, note){
  const sp = noteToPc(track.tuning[note.string]);
  return sp == null ? "?" : PC_NAMES[(sp + note.fret) % 12];
}
function blockChordName(track, block){ const d = blockPitchData(track, block); return d ? identifyChordStrict(d.pcs, d.bass) : null; }
function blockPitchData(track, block){
  const pcs = []; let bass = null, bassStr = Infinity;
  for (const nt of block.notes){
    const sp = noteToPc(track.tuning[nt.string]);
    if (sp == null) return null;
    pcs.push((sp + nt.fret) % 12);
    if (nt.string < bassStr){ bassStr = nt.string; bass = (sp + nt.fret) % 12; }
  }
  return { pcs, bass };
}
function blockLabel(track, block){
  const d = blockPitchData(track, block);
  if (!d || !d.pcs.length) return "";
  if (block.mode === "seq") return d.pcs.map(p => PC_NAMES[p]).join(" ");
  return identifyChord(d.pcs, d.bass) || "";
}
// Krumhansl–Schmuckler key profiles
const KK_MAJ = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
const KK_MIN = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function pearson(a, b){
  const n = a.length, ma = a.reduce((x,y)=>x+y,0)/n, mb = b.reduce((x,y)=>x+y,0)/n;
  let num=0, da=0, db=0;
  for (let i=0;i<n;i++){ const x=a[i]-ma, y=b[i]-mb; num+=x*y; da+=x*x; db+=y*y; }
  return (da && db) ? num/Math.sqrt(da*db) : 0;
}
function findKey(hist){
  if (hist.reduce((a,b)=>a+b,0) === 0) return null;
  let best = null;
  for (let t=0;t<12;t++){
    const pmaj=[], pmin=[];
    for (let i=0;i<12;i++){ pmaj.push(KK_MAJ[(i-t+12)%12]); pmin.push(KK_MIN[(i-t+12)%12]); }
    const cmaj = pearson(hist, pmaj), cmin = pearson(hist, pmin);
    if (!best || cmaj > best.score) best = { score:cmaj, name:PC_NAMES[t]+" major", tonic:t, mode:"major" };
    if (cmin > best.score) best = { score:cmin, name:PC_NAMES[t]+" minor", tonic:t, mode:"minor" };
  }
  return best;
}
function scaleNotes(tonic, mode){
  const iv = mode === "minor" ? [0,2,3,5,7,8,10] : [0,2,4,5,7,9,11];
  return iv.map(i => PC_NAMES[(tonic+i)%12]);
}

/* ---------- translate a track to another instrument / tuning ---------- */
// Assign a consistent absolute pitch to each open string (pitch-class tunings have no octave):
// anchor the lowest string in the C1–B1 octave, then keep strings strictly ascending.
function openMidis(tuning){
  const pcs = tuning.map(noteToPc);
  if (pcs.some(p => p == null)) return null;
  const midis = [24 + pcs[0]];
  for (let i = 1; i < pcs.length; i++){
    const prev = midis[i-1];
    let m = pcs[i] + 12 * Math.ceil((prev - pcs[i]) / 12);
    if (m <= prev) m += 12;
    midis.push(m);
  }
  return midis;
}
function scoreCombo(combo, isChord, anchor){
  const frets = combo.map(c => c.f);
  const span = Math.max(...frets) - Math.min(...frets);
  const dev = combo.reduce((a, c) => a + c.dev, 0);
  let sc = dev * 2 + span * 1.5;                                   // register first, then compactness
  if (isChord){ const ss = combo.map(c => c.s); sc += (ss.length - new Set(ss).size) * 100; } // no two chord notes on one string
  if (anchor != null){ const avg = frets.reduce((a,b)=>a+b,0) / frets.length; sc += Math.abs(avg - anchor) * 0.5; } // stay near the last cluster
  return sc;
}
function chooseCombo(cands, isChord, anchor){
  const total = cands.reduce((a, c) => a * c.length, 1);
  if (total > 20000) return cands.map(c => c[0]);                 // long run → greedy nearest-register
  let best = null;
  const rec = (i, cur) => {
    if (i === cands.length){ const sc = scoreCombo(cur, isChord, anchor); if (!best || sc < best.sc) best = { sc, combo: cur.slice() }; return; }
    for (const opt of cands[i]){ cur.push(opt); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return best.combo;
}
function translateParts(parts, srcTuning, targetTuning){            // remaps notes in place on the given parts
  const src = openMidis(srcTuning), tgt = openMidis(targetTuning);
  if (!src || !tgt) return false;
  const nT = targetTuning.length;
  const candidates = srcMidi => {
    const pc = ((srcMidi % 12) + 12) % 12, cs = [];
    for (let s = 0; s < nT; s++) for (let f = 0; f <= MAX_FRET; f++){
      const m = tgt[s] + f;
      if ((((m % 12) + 12) % 12) === pc) cs.push({ s, f, dev: Math.abs(m - srcMidi) });
    }
    cs.sort((a, b) => a.dev - b.dev);
    return cs.slice(0, 5);                                        // nearest-register options per note
  };
  for (const part of parts){
    let anchor = null;
    for (const block of part.blocks){
      if (!block.notes.length) continue;
      const cands = block.notes.map(nt => candidates(src[nt.string] + nt.fret));
      if (cands.some(c => !c.length)) continue;
      const combo = chooseCombo(cands, block.mode === "chord", anchor);
      block.notes.forEach((nt, i) => { nt.string = combo[i].s; nt.fret = combo[i].f; });
      const fr = combo.map(c => c.f); anchor = fr.reduce((a,b)=>a+b,0) / fr.length;
    }
  }
  return true;
}
// non-destructive: deep-copy the source track, retune the copy, and return it as a new variation track
function translateToVariation(src, targetInst, targetTuning, label){
  const copy = {
    id: uid(),
    name: (src.name || "track") + " → " + label,
    instrument: targetInst,
    tuning: targetTuning.slice(),
    parts: src.parts.map(p => ({
      id: uid(), name: p.name, effects: p.effects,
      blocks: p.blocks.map(b => ({
        id: uid(), mode: b.mode,
        controls: b.controls ? { ...b.controls } : undefined,
        pickup: b.pickup ? { ...b.pickup } : undefined,
        notes: b.notes.map(n => ({ id: uid(), string: n.string, fret: n.fret, tech: n.tech })),
      })),
    })),
  };
  translateParts(copy.parts, src.tuning, targetTuning);
  return copy;
}
function histFor(track, blocks){
  const h = new Array(12).fill(0);
  for (const b of blocks){ const d = blockPitchData(track, b); if (d) for (const p of d.pcs) h[p]++; }
  return h;
}
function partTheory(track, part){
  if (!part.blocks.length) return "";
  const chords = [];
  part.blocks.forEach((b, i) => { const c = blockChordName(track, b); if (c) chords.push((i+1) + ":" + c); });
  const key = findKey(histFor(track, part.blocks));
  let s = "";
  if (chords.length) s += "chords " + chords.join("  ");
  if (key){ if (s) s += "   ·   "; s += "key ~" + key.name + " (" + scaleNotes(key.tonic, key.mode).join(" ") + ")"; }
  return s;
}
function songTheory(song){
  const h = new Array(12).fill(0);
  for (const t of song.tracks) for (const p of t.parts){ const hh = histFor(t, p.blocks); for (let i=0;i<12;i++) h[i]+=hh[i]; }
  const key = findKey(h);
  return key ? ("song key ~" + key.name + "  (" + scaleNotes(key.tonic, key.mode).join(" ") + ")") : "";
}

/* ---------- voice dictation (Web Speech API) ---------- */
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
ui.voice.supported = !!SpeechRec;
let _recog = null;

function voiceToggle(){ ui.voice.listening ? voiceStop() : voiceStart(); }
function voiceStart(){
  if (!SpeechRec) return;
  if (!_recog){
    _recog = new SpeechRec();
    _recog.continuous = true; _recog.interimResults = true; _recog.lang = "en-US";
    _recog.onresult = onVoiceResult;
    _recog.onerror = e => { ui.voice.last = "mic: " + e.error; if (e.error==="not-allowed"||e.error==="service-not-allowed") ui.voice.listening = false; render(); };
    _recog.onend = () => { if (ui.voice.listening){ try{ _recog.start(); }catch(e){} } };
  }
  ui.voice.listening = true; ui.voice.last = "listening…"; ui.voice.transcript = "";
  try{ _recog.start(); }catch(e){}
  render();
}
function voiceStop(){ ui.voice.listening = false; if (_recog){ try{ _recog.stop(); }catch(e){} } render(); }
function onVoiceResult(ev){
  let fin = "", intr = "";
  for (let i=ev.resultIndex;i<ev.results.length;i++){ const r=ev.results[i]; if (r.isFinal) fin += r[0].transcript+" "; else intr += r[0].transcript; }
  if (intr){ ui.voice.transcript = intr.trim(); const el = document.getElementById("voiceTranscript"); if (el) el.textContent = ui.voice.transcript; }
  if (fin.trim()){ ui.voice.transcript = fin.trim(); const msg = runVoice(fin); ui.voice.last = msg || ("heard: " + fin.trim()); render(); }
}
const NUMWORDS = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,twentieth:20};
function normalizeVoice(t){
  t = " " + t.toLowerCase().replace(/[^a-z0-9#\s]/g," ") + " ";
  t = t.replace(/\b([a-g])\s*sharp\b/g,"$1#").replace(/\b([a-g])\s*flat\b/g,"$1b");
  t = t.replace(/\btwenty[\s-]?(one|two|three|four)\b/g,(m,u)=>String(20+NUMWORDS[u]));
  Object.keys(NUMWORDS).forEach(w => { t = t.replace(new RegExp("\\b"+w+"\\b","g"), String(NUMWORDS[w])); });
  t = t.replace(/\b(\d+)(st|nd|rd|th)\b/g,"$1");
  return t.replace(/\s+/g," ").trim();
}
function parseNote(t, track){
  const n = track.tuning.length;
  let si = null, fret = null, usedNum = null;
  let m = t.match(/\b(low|lower|bottom|high|higher|top)?\s*([a-g](?:#|b)?)\s*string\b/);   // <note> string
  if (m){
    const q = m[1], pc = noteToPc(m[2]); const cands = [];
    for (let i=0;i<n;i++) if (noteToPc(track.tuning[i]) === pc) cands.push(i);
    if (cands.length) si = (q && /high|higher|top/.test(q)) ? cands[cands.length-1] : cands[0];
  }
  if (si == null){ m = t.match(/\bstring\s*(\d{1,2})\b/); if (m){ const num=+m[1]; if (num>=1&&num<=n){ si=n-num; usedNum=m[1]; } } }
  if (/\bopen\b/.test(t)) fret = 0;
  if (fret == null){ m = t.match(/\bfret\s*(\d{1,2})\b/) || t.match(/\b(\d{1,2})\s*fret\b/); if (m) fret = +m[1]; }
  if (fret == null){ const nums = [...t.matchAll(/\b(\d{1,2})\b/g)].map(x=>x[1]); const c = nums.find(x=>x!==usedNum); if (c != null) fret = +c; }
  if (si == null && (fret != null || /\d/.test(t))){                                        // bare "<note> 5"
    m = t.match(/\b(low|lower|bottom|high|higher|top)?\s*([a-g](?:#|b)?)\b/);
    if (m){ const q=m[1], pc=noteToPc(m[2]); const cands=[]; for (let i=0;i<n;i++) if (noteToPc(track.tuning[i])===pc) cands.push(i);
      if (cands.length) si = (q && /high|higher|top/.test(q)) ? cands[cands.length-1] : cands[0]; }
  }
  return (si != null && fret != null) ? { si, fret } : null;
}
function runVoice(text){
  const track = currentTrack(); if (!track) return "no track";
  // split on delimiters FIRST (normalize strips commas), then normalize each chunk
  const chunks = (" " + text.toLowerCase() + " ").split(/\s*,\s*|\s*;\s*|\s+and\s+|\s+then\s+/)
    .map(s => normalizeVoice(s)).filter(Boolean);
  const done = [];
  for (const c of chunks){
    const t = " " + c + " ";
    const hasNote = /\d/.test(t) || /\bopen\b/.test(t) || /string/.test(t);
    if (/\b(single|sequence|melody|individual)\b/.test(t)){ ui.picker.mode = "seq"; if (!hasNote){ done.push("individual-notes mode"); continue; } }
    if (/\bchord\b/.test(t)){ ui.picker.mode = "chord"; if (!hasNote){ done.push("chord mode"); continue; } }
    if (/\bblock\b/.test(t) || /\bnext\b/.test(t) || /\bcommit\b/.test(t)){ addBlock(); done.push("＋ block"); continue; }
    if (/\bclear\b/.test(t)){ ui.picker.notes = []; ui.picker.activeNote = null; done.push("cleared"); continue; }
    if (/\b(undo|remove|delete|scratch)\b/.test(t)){ const l = ui.picker.notes[ui.picker.notes.length-1]; if (l) removeNote(l.id); done.push("removed last"); continue; }
    if (/\bpart\b/.test(t) && /\b(new|add)\b/.test(t)){ const tr = currentTrack(); const p = newPart("Part "+(tr.parts.length+1)); tr.parts.push(p); ui.partId = p.id; done.push("new part"); continue; }
    let tech = null;
    if (/\bpalm\b|\bmute\b|\bpm\b/.test(t)) tech = "pm";
    else if (/\bbend\b/.test(t)) tech = "bend";
    else if (/\bharmonic/.test(t)) tech = "harm";
    const nt = parseNote(t, track);
    if (nt){
      pickFret(nt.si, nt.fret);
      let msg = `${track.tuning[nt.si]}(s${track.tuning.length - nt.si}) f${nt.fret}`;
      if (tech){ setTech(tech); msg += " +" + tech; }
      done.push(msg); continue;
    }
    if (tech){ setTech(tech); done.push("+" + tech); continue; }
  }
  return done.length ? ("✓ " + done.join(" · ")) : null;
}
function voicePanel(){
  const v = ui.voice;
  if (!v.supported) return `<div class="voice no-print muted">voice dictation needs Chrome or Edge (Web Speech API) over https — open the live site (file:// / some browsers have no speech API).</div>`;
  return `<div class="voice no-print">
    <button class="${v.listening?"on":""}" data-action="voice-toggle">${v.listening?"◉ listening — tap to stop":"● voice dictate"}</button>
    <button data-action="voice-help">${v.help?"hide":"commands"}</button>
    <span id="voiceTranscript" class="muted">${esc(v.transcript||"")}</span>
    <span class="vlast">${esc(v.last||"")}</span>
    ${v.help?`<div class="voicehelp muted">“B string 12 fret” · “string 2 fret 7” · “low B 5 / high E 3” · “open D string” · “chord” / “individual notes” · “palm mute / bend / harmonic” · “add block” · “clear” · “undo” · “new part”. Chain with “and” or commas: “D string 5 and A string 5 and add block”, or just pause between phrases. (Mic audio is transcribed by the browser’s speech service — Google, in Chrome.)</div>`:""}
  </div>`;
}

/* ---------- render ---------- */
function arrow(v){ return v === "up" ? "↑" : v === "down" ? "↓" : "—"; }

function renderTopBar(){
  const opts = DB.songs.map(x => `<option value="${x.id}" ${x.id===DB.activeSongId?"selected":""}>${esc(x.name||"untitled")}</option>`).join("");
  return `<div class="bar no-print">
    <span class="brand">riffraff</span>
    <span class="sep"></span>
    <select data-action="select-song" title="open song">${opts}</select>
    <button data-action="new-song">new</button>
    <button data-action="import">import</button>
    <button data-action="export-json">.json</button>
    <button data-action="export-txt">.txt</button>
    <button data-action="print">print</button>
    <button data-action="theory-toggle">theory: ${ui.showTheory ? "on" : "off"}</button>
    <button data-action="theme-switch">theme: ${DB.theme === "rich" ? "wood" : "mono"}</button>
    ${DB.theme === "rich" ? `<button data-action="colors-toggle" class="${DB.colors !== false ? "on" : ""}">colors: ${DB.colors !== false ? "on" : "off"}</button>` : ""}
    <span class="grow"></span>
    <button data-action="delete-song">delete song</button>
  </div>`;
}
function renderSongMeta(){
  const s = currentSong();
  const st = ui.showTheory ? songTheory(s) : "";
  return `<div class="song">
    <input class="h1" data-bind="song.name" value="${esc(s.name)}" placeholder="song name">
    <input class="artist" data-bind="song.artist" value="${esc(s.artist)}" placeholder="artist / band">
  </div>${st ? `<div class="songtheory">♪ ${esc(st)}</div>` : ""}`;
}
function renderTrackControls(t){
  const presets = Object.keys(INST(t.instrument).presets);
  return `<div class="trackctl no-print">
    <span class="muted">${esc(INST(t.instrument).label)} ·</span>
    <span class="muted">name</span> <input data-bind="track.name" value="${esc(t.name)}">
    <span class="sep"></span>
    <span class="muted">tuning</span>
    <select data-action="tuning-preset"><option value="">preset…</option>${presets.map(p=>`<option>${esc(p)}</option>`).join("")}</select>
    ${t.tuning.map((s,i)=>`<input class="tun" data-bind="tuning.${i}" value="${esc(s)}" title="string ${t.tuning.length-i} (low→high)">`).join("")}
    <span class="sep"></span>
    <button data-action="del-track">delete track</button>
  </div>`;
}
function renderXlate(t){
  const insts = allInstruments();
  const inst = ui.xlate.inst || t.instrument;
  const presets = Object.keys(INST(inst).presets);
  const preset = ui.xlate.preset || presets[0];
  return `<div class="xlate no-print">
    <span class="muted">new variation on</span>
    <select data-action="xlate-inst">${Object.keys(insts).map(k=>`<option value="${k}" ${k===inst?"selected":""}>${esc(insts[k].label)}</option>`).join("")}</select>
    <select data-action="xlate-preset">${presets.map(p=>`<option ${p===preset?"selected":""}>${esc(p)}</option>`).join("")}</select>
    <button data-action="xlate-go">create variation ▸</button>
    <button data-action="xlate-cancel">cancel</button>
    <span class="muted">— adds a translated copy as a new track; the original stays untouched</span>
  </div>`;
}
function renderInstMgr(){
  if (!ui.instMgr.open) return "";
  const customs = DB.instruments || [];
  const list = customs.length
    ? customs.map(i => `<div class="imrow"><b>${esc(i.label)}</b> <span class="muted">${i.default.length} str · ${esc(i.default.join(" "))} · ${(i.controls||[]).length} controls</span>
        <span class="imrowbtns"><button data-action="inst-edit" data-id="${i.id}">edit</button><button data-action="inst-del" data-id="${i.id}">delete</button></span></div>`).join("")
    : `<div class="muted">No custom instruments yet. Built-ins (6/7/8-string guitar, 4/5-string bass) are always available.</div>`;
  const body = ui.instMgr.draft ? renderInstForm(ui.instMgr.draft) : `<div class="imnew"><button class="primary" data-action="inst-new">+ new instrument</button></div>`;
  return `<div class="modal no-print" data-action="inst-backdrop"><div class="modalbox">
    <div class="modalhd"><b>Instruments</b><button data-action="inst-close">close</button></div>
    <div class="imlist">${list}</div>
    ${body}
  </div></div>`;
}
function renderInstForm(d){
  const ctrls = d.controls.map((c, i) => `<div class="imctrl">
    <select data-im="ckind" data-i="${i}"><option value="switch" ${c.kind==="switch"?"selected":""}>switch</option><option value="knob" ${c.kind==="knob"?"selected":""}>knob</option></select>
    <input data-im="cname" data-i="${i}" value="${esc(c.name)}" placeholder="name (e.g. pickup)" size="12">
    <input data-im="cpos" data-i="${i}" value="${esc(c.pos)}" placeholder="positions, comma-separated (e.g. bridge, neck, both)" size="34">
    <button data-action="inst-delctrl" data-i="${i}">×</button>
  </div>`).join("");
  return `<div class="imform">
    <div class="imrow2"><label>name</label> <input data-im="name" value="${esc(d.name)}" placeholder="e.g. Ibanez RG8" size="24"></div>
    <div class="imrow2"><label>tuning</label> <input data-im="tuning" value="${esc(d.tuning)}" placeholder="low→high, e.g. F# B E A D G B E" size="34"></div>
    <div class="imrow2"><label>controls</label> <span class="muted">switches &amp; knobs this instrument has — shown in the builder</span></div>
    ${ctrls}
    <div class="imrow2"><button data-action="inst-addctrl">+ control</button></div>
    <div class="imrow2"><button class="primary" data-action="inst-save">save instrument</button><button data-action="inst-cancel">cancel</button>
      ${d.err ? `<span class="imerr">${esc(d.err)}</span>` : ""}</div>
  </div>`;
}
function saveInstrument(){
  const d = ui.instMgr.draft; if (!d) return;
  const name = d.name.trim();
  const tuning = d.tuning.trim().split(/\s+/).filter(Boolean);
  if (!name){ d.err = "name required"; render(); return; }
  if (!tuning.length || tuning.some(n => noteToPc(n) === null)){ d.err = "tuning must be space-separated notes (e.g. F# B E A D G B E)"; render(); return; }
  const controls = d.controls.map(c => {
    const positions = ["—", ...c.pos.split(",").map(s => s.trim()).filter(p => p && p !== "—")];
    return { kind: c.kind, name: (c.name.trim() || c.kind), positions };
  }).filter(c => c.positions.length > 1);
  const id = ui.instMgr.editId || ("inst" + Date.now().toString(36) + Math.floor(Math.random()*1e6).toString(36));
  const inst = { id, label: name, default: tuning, presets: { [name]: tuning }, controls };
  DB.instruments = DB.instruments || [];
  const idx = DB.instruments.findIndex(x => x.id === id);
  if (idx >= 0) DB.instruments[idx] = inst; else DB.instruments.push(inst);
  ui.instMgr.draft = null; ui.instMgr.editId = null;
  persist(); render();
}
function renderTrackBar(){
  const s = currentSong();
  const tabs = s.tracks.map(t => `<button class="tab ${t.id===ui.trackId?"on":""}" data-action="select-track" data-id="${t.id}">${esc(t.name||"track")}</button>`).join("");
  const t = currentTrack();
  const insts = allInstruments();
  return `<div class="trackbar">
    <h2 class="sect">Select instrument</h2>
    <div class="tabs no-print">${tabs}
      <select data-action="add-track"><option value="">+ add track…</option>${Object.keys(insts).map(k=>`<option value="${k}">${esc(insts[k].label)}</option>`).join("")}</select>
      <button data-action="inst-open">instruments…</button>
    </div>
    ${ t ? renderTrackControls(t) : `<div class="muted">no tracks — add one ↑</div>` }
  </div>`;
}
function renderFretboard(track){
  const n = track.tuning.length;
  const dispMid = Math.floor(n/2), SINGLE = new Set([3,5,7,9,15,17,19,21]), DBL = new Set([12,24]);
  let head = `<tr><th></th>`;
  for (let f=0; f<=MAX_FRET; f++){
    const dot = (f===12||f===24) ? "··" : ([3,5,7,9,15,17,19,21].includes(f) ? "·" : "");
    head += `<th>${f}<br><span class="dot">${dot}</span></th>`;
  }
  head += `</tr>`;
  let body = "";
  for (let row=0; row<n; row++){
    const si = n - 1 - row;                       // low-string index for this display row
    body += `<tr><th class="strlabel">${esc(track.tuning[si])}</th>`;
    for (let f=0; f<=MAX_FRET; f++){
      const note = ui.picker.notes.find(nt => nt.string===si && nt.fret===f);
      const sel = note && note.id===ui.picker.activeNote ? "sel" : "";
      let mk = "";
      if (note){
        const rich = DB.theme === "rich";
        const sp = noteToPc(track.tuning[si]);
        const pc = sp == null ? null : (sp + f) % 12;
        const label = rich ? (pc == null ? "●" : PC_NAMES[pc]) : (ui.picker.mode === "seq" ? String(ui.picker.notes.indexOf(note)+1) : "●");
        const style = colorsOn() && pc != null ? ` style="background:${pcColor(pc)}"` : "";
        const count = ui.picker.notes.filter(nt => nt.string===si && nt.fret===f).length;   // repeats at this spot
        const tq = note.tech === "bend" ? "b" : note.tech === "harm" ? "◇" : note.tech === "pm" ? "PM" : "";
        mk = `<span class="mk"${style}>${esc(label)}</span>`
           + (count > 1 ? `<span class="cnt">${count}</span>` : "")
           + (tq ? `<span class="tq">${tq}</span>` : "");
      }
      const inlay = (SINGLE.has(f) && row===dispMid) || (DBL.has(f) && (row===dispMid-1 || row===dispMid+1)) ? " inlay" : "";
      body += `<td class="${f===0?"open":""} ${note?"on":""} ${sel}${inlay}" data-action="fret" data-string="${si}" data-fret="${f}">${mk}</td>`;
    }
    body += `</tr>`;
  }
  return `<table class="fb"><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
function renderChips(track){
  const n = track.tuning.length;
  const seq = ui.picker.mode === "seq";
  if (!ui.picker.notes.length) return `<span class="muted">click the neck to add notes</span>`;
  return ui.picker.notes.map((nt, i) => {
    const dispNum = n - nt.string;                // 1 = highest string
    const tm = nt.tech==="bend"?"b":nt.tech==="harm"?"h":nt.tech==="pm"?"m":"";
    const active = nt.id===ui.picker.activeNote ? "active" : "";
    const num = seq ? `<input class="seqno" type="text" inputmode="numeric" data-action="seqno" data-id="${nt.id}" value="${i+1}" title="position — type a number to reorder">` : "";
    const moves = seq ? `<b data-action="move-note" data-id="${nt.id}" data-dir="-1" title="move earlier">◀</b><b data-action="move-note" data-id="${nt.id}" data-dir="1" title="move later">▶</b>` : "";
    return `<span class="chip ${active}" data-action="select-note" data-id="${nt.id}">${num}S${dispNum}:${nt.fret}${tm}${moves}<b data-action="del-note" data-id="${nt.id}">×</b></span>`;
  }).join("");
}
function renderPicker(){
  const t = currentTrack();
  if (!t) return `<div class="panel no-print muted">add a track to start writing ↑</div>`;
  const part = currentPart();
  const pk = ui.picker;
  const an = pk.notes.find(x => x.id === pk.activeNote);
  const techBtn = (tech,label)=>`<button class="${an&&an.tech===tech?"on":""}" data-action="set-tech" data-tech="${tech}" ${an?"":"disabled"}>${label}</button>`;
  return `<h2 class="sect">Part Builder</h2>
  <div class="panel picker no-print">
    ${voicePanel()}
    <div class="row"><span class="muted">adding to:</span> ${ part ? "▸ " + esc(part.name||"Part") : "<span class=\"muted\">(no part — add one below)</span>" }</div>
    <div class="fbwrap">${renderFretboard(t)}</div>
    <div class="row">${renderChips(t)}</div>
    <div class="row">
      <span class="muted">play as:</span>
      <span class="seg"><button class="${pk.mode==="chord"?"on":""}" data-action="set-mode" data-mode="chord">chord</button><button class="${pk.mode==="seq"?"on":""}" data-action="set-mode" data-mode="seq">individual notes</button></span>
      <span class="sep"></span>
      <span class="muted">technique:</span>
      ${techBtn("pm","PM")} ${techBtn("bend","bend")} ${techBtn("harm","harmonic")}
    </div>
    <div class="row">
      <span class="muted">controls:</span>
      ${instControls(t.instrument).map(c => { const v = ui.picker.controls[c.name] || c.positions[0]; return `<button data-action="cyc-ctrl" data-name="${esc(c.name)}">${esc(c.name)}: ${esc(v)}</button>`; }).join("")}
    </div>
    <div class="row">
      <button class="primary" data-action="add-block" ${part?"":"disabled"}>add block ▸</button>
      <button data-action="clear-notes">clear</button>
    </div>
  </div>`;
}
function effectSelect(p){
  const groups = EFFECTS.map(g =>
    `<optgroup label="${esc(g.group)}">` +
    g.items.map(it => `<option value="${esc((g.prefix || "") + it)}">${esc(it)}</option>`).join("") +
    `</optgroup>`
  ).join("");
  return `<select data-action="add-effect" data-id="${p.id}"><option value="">+ effect…</option>${groups}</select>`;
}
function renderBlockChips(p){
  if (!p.blocks.length) return `<span class="muted">no blocks yet — build them on the neck above</span>`;
  return p.blocks.map((b,i)=>`<span class="chip">${i+1}<b data-action="move-block" data-id="${b.id}" data-dir="-1">◀</b><b data-action="move-block" data-id="${b.id}" data-dir="1">▶</b><b data-action="del-block" data-id="${b.id}">×</b></span>`).join("");
}
function renderPart(t, p){
  const active = p.id === ui.partId;
  const tab = tabHtmlForPart(t, p);
  const legend = legendForPart(p, t.instrument);
  const selBar = (ui.tabSelPart === p.id && ui.tabSel.size) ? renderSelBar() : "";
  return `<div class="part ${active?"active":""}">
    <div class="part-head" data-action="select-part" data-id="${p.id}">
      <span class="br">[</span><input data-bind="part.name" data-id="${p.id}" value="${esc(p.name)}" placeholder="part"><span class="br">]</span>
      <span class="muted">FX:</span> <input class="fx" data-bind="part.effects" data-id="${p.id}" value="${esc(p.effects)}" placeholder="effects used…">
      <span class="no-print">${effectSelect(p)}</span>
      ${(() => { const u = partUsage(currentSong(), t, p); return u.length ? `<span class="muted usedin no-print">in: ${esc(u.join(", "))}</span>` : ""; })()}
    </div>
    <pre class="tab">${tab}</pre>
    ${legend.length ? `<div class="legend">${legend.map(esc).join("   ")}</div>` : ""}
    ${(() => { const th = ui.showTheory ? partTheory(t, p) : ""; return th ? `<div class="theoryline">♪ ${esc(th)}</div>` : ""; })()}
    ${selBar}
    ${(DB.theme === "rich" && ui.tabSelPart === p.id && ui.tabSel.size) ? (() => { const pcs = selectedPcs(t, p); return pcs.size ? renderPiano(pcs) : ""; })() : ""}
    ${active ? `<div class="blockchips no-print">${renderBlockChips(p)}</div>
      <div class="partctl no-print">
        <button data-action="move-part" data-id="${p.id}" data-dir="-1">◀ move</button>
        <button data-action="move-part" data-id="${p.id}" data-dir="1">move ▶</button>
        <button data-action="del-part" data-id="${p.id}">delete part</button>
      </div>` : ""}
  </div>`;
}
function renderSelBar(){
  const sel = selNotes(), n = ui.tabSel.size, one = n === 1 && sel[0] ? sel[0].n : null;
  return `<div class="tbar no-print">
    <span class="muted">${n} note${n > 1 ? "s" : ""}</span>
    <button data-action="tapply" data-tech="pm">PM</button><button data-action="tapply" data-tech="bend">bend</button><button data-action="tapply" data-tech="harm">harmonic</button><button data-action="tapply" data-tech="none">none</button>
    <span class="sep"></span>
    <span class="muted">fret</span>
    <button data-action="tfret" data-d="-1" title="fret −1 (shift+↓)">−</button><input class="tfret" data-action="tfret-set" inputmode="numeric" value="${one ? one.fret : ""}" placeholder="·" title="type a fret"><button data-action="tfret" data-d="1" title="fret +1 (shift+↑)">+</button>
    <span class="muted">string</span>
    <button data-action="tstr" data-d="1" title="higher string, same pitch (↑)">↑</button><button data-action="tstr" data-d="-1" title="lower string, same pitch (↓)">↓</button>
    <span class="sep"></span>
    <button data-action="tdel" title="delete (⌫)">delete</button><button data-action="tclear" title="deselect (esc)">deselect</button>
  </div>`;
}
function renderParts(){
  const t = currentTrack();
  if (!t) return "";
  return `<h2 class="sect">Parts</h2>
  <div class="parts">${t.parts.map(p=>renderPart(t,p)).join("")}
    <div class="partsbar no-print">
      <button data-action="add-part">+ add part</button>
      <span class="sep"></span>
      <button data-action="xlate-open">translate these parts → variation</button>
    </div>
    ${ui.xlate.open ? renderXlate(t) : ""}
  </div>`;
}
function renderFooter(){
  return `<div class="foot muted">click a fret to add — in individual-notes mode tap again to repeat it · drag a note to move it · double-click to remove · hover a tab number to see its note · click / shift-click tab notes to select a range, then apply a technique · selected tab notes: type a fret, ↑↓ string, shift+↑↓ fret ±1, ←→ next note, ⌫ delete · b = bend · &lt;n&gt; = harmonic · PM line = palm mute · autosaves to this browser</div>`;
}
/* ---------- song structure (band chart) ---------- */
// A part (song.defs[]) is the master: name, color, note, layers (who plays what), tab links.
// A section in structure[] is an instance of a part: {id, kind:"sec", def, bars, rep, note}. A pause keeps its own name.
const QUICK_SECTIONS = ["intro","verse","pre-chorus","chorus","bridge","interlude","solo","breakdown","outro"];
const QUICK_BAND = ["guitar 1","guitar 2","bass","drums","vocals","keys"];
const SEC_HUES = [28, 205, 140, 330, 52, 265, 175, 0, 95, 235];
function newSection(def, kind, bars){
  return kind === "pause" ? { id: uid(), kind: "pause", name: "break", bars: 1, rep: 1, note: "" }
                          : { id: uid(), kind: "sec", def, bars: bars || 4, rep: 1, note: "" };
}
function newDef(song, name){
  const cnt = SEC_HUES.map((_, i) => song.defs.filter(d => d.hue === i).length);
  const d = { id: uid(), name: name || "", hue: cnt.indexOf(Math.min(...cnt)), note: "", layers: [], links: [] };
  song.defs.push(d); return d;
}
function defOf(song, e){ return e && e.kind !== "pause" ? (song.defs || []).find(d => d.id === e.def) || null : null; }
function defByName(song, name){ const k = String(name || "").trim().toLowerCase(); return k ? song.defs.find(d => d.name.trim().toLowerCase() === k) : null; }
function defName(d){ return (d && d.name) || "untitled part"; }
function defUses(song, d){ return song.structure.filter(e => e.def === d.id); }
function layerOf(d, b){ return d ? d.layers.find(l => l.b === b) || null : null; }
function addInstance(song, d, at){
  const prev = [...song.structure].reverse().find(x => x.def === d.id);
  const e = newSection(d.id, "sec", prev ? prev.bars : 4);
  if (at == null) song.structure.push(e); else song.structure.splice(at, 0, e);
  return e;
}
function hueStyle(d){ return d ? `--h:${SEC_HUES[d.hue % SEC_HUES.length]}` : ""; }

// migration: old sections carried name + links. Same name → one part. "name: gtr1 chugs + drums" → layers.
const INST_RE = /\b(?:guitar|gtr)\s*\d*|\bbass\b|\bdrums?\b|\bkeys\b|\bsynth\w*|\bvocals?\b|\bvox\b|\bperc\w*/i;
function bandKey(n){ return String(n || "").toLowerCase().replace(/\s+/g, "").replace(/s$/, ""); }
function parseLayers(song, text){
  const out = { layers: [], rest: [] };
  text.split(/\s*(?:\+|,|&|\band\b)\s*/i).map(x => x.trim()).filter(Boolean).forEach(piece => {
    const m = piece.match(INST_RE);
    if (!m){ out.rest.push(piece); return; }
    let mem = song.band.find(x => bandKey(x.name) === bandKey(m[0]));
    if (!mem){ mem = { id: uid(), name: m[0].trim().toLowerCase() }; song.band.push(mem); }
    const what = (piece.slice(0, m.index) + " " + piece.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
    const ex = out.layers.find(l => l.b === mem.id);
    if (ex) ex.what = [ex.what, what].filter(Boolean).join(", "); else out.layers.push({ b: mem.id, what });
  });
  return out;
}
const BAND_ORDER = [/guitar|gtr/, /bass/, /drum|perc/, /key|synth/, /voc|vox/];
function bandRank(m){ const k = m.name.toLowerCase(); const i = BAND_ORDER.findIndex(r => r.test(k)); return i < 0 ? BAND_ORDER.length : i; }
function migrateSong(s){
  if (!Array.isArray(s.structure)) s.structure = [];
  if (!Array.isArray(s.band)) s.band = [];
  if (!Array.isArray(s.defs)) s.defs = [];
  s.defs.forEach(d => { if (!Array.isArray(d.layers)) d.layers = []; if (!Array.isArray(d.links)) d.links = []; if (d.note == null) d.note = ""; if (d.name == null) d.name = ""; });
  const byName = new Map();
  s.structure.forEach(e => {
    if (e.kind === "pause"){ delete e.links; return; }
    if (e.def && s.defs.some(d => d.id === e.def)) return;
    const raw = String(e.name || "").trim(), k = raw.toLowerCase();
    let d = byName.get(k);
    if (!d){
      const ci = raw.indexOf(":");
      const head = ci > 0 ? raw.slice(0, ci).trim() : raw;
      const tail = ci > 0 ? raw.slice(ci + 1) : (raw.includes("+") ? raw : "");
      const p = tail ? parseLayers(s, tail) : { layers: [], rest: [] };
      d = newDef(s, head); d.layers = p.layers;
      if (ci > 0) d.note = p.rest.join(", ");        // with no colon, the full text stays in the name
      byName.set(k, d);
    }
    (e.links || []).forEach(l => { if (!d.links.some(x => x.t === l.t && x.p === l.p)) d.links.push({ t: l.t, p: l.p }); });
    e.def = d.id; e.kind = "sec"; delete e.name; delete e.links;
    if (e.note == null) e.note = "";
  });
  if (byName.size) s.band.sort((a, b) => bandRank(a) - bandRank(b) || a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function beatsPerBar(song){ const m = String(song.sig || "4/4").match(/^\s*(\d+)/); const n = m ? +m[1] : 4; return n > 0 ? n : 4; }
function isWhole(x){ return Math.abs(x - Math.round(x)) < 1e-6; }
function parseLen(str, bpb){                                        // "4" = 4 bars, "2b" = 2 beats
  const m = String(str).trim().match(/^(\d+(?:[.,]\d+)?)\s*(b|beats?)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  if (!(n > 0)) return null;
  return m[2] ? n / bpb : n;
}
function lenInput(bars, bpb){ if (isWhole(bars)) return String(Math.round(bars)); const b = bars * bpb; return isWhole(b) ? Math.round(b) + "b" : String(+bars.toFixed(2)); }
function lenText(bars, bpb){
  if (isWhole(bars)){ const n = Math.round(bars); return n + (n === 1 ? " bar" : " bars"); }
  const b = bars * bpb;
  if (isWhole(b)){ const n = Math.round(b); return n + (n === 1 ? " beat" : " beats"); }
  return (+bars.toFixed(2)) + " bars";
}
function entryLen(song, e){ return lenText(e.bars || 1, beatsPerBar(song)) + ((e.rep || 1) > 1 ? " ×" + e.rep : ""); }
function entryShort(song, e){ return lenInput(e.bars || 1, beatsPerBar(song)) + ((e.rep || 1) > 1 ? " ×" + e.rep : ""); }
function entryName(e, song){ return e.kind === "pause" ? (e.name || "break") : defName(defOf(song, e)); }
function structStats(song){                                         // bar numbers count a short (beats) pause as one bar
  const bpb = beatsPerBar(song); let bar = 1, beats = 0; const starts = [];
  (song.structure || []).forEach(e => { starts.push(bar); bar += Math.ceil((e.bars || 1) - 1e-6) * (e.rep || 1); beats += (e.bars || 1) * bpb * (e.rep || 1); });
  const bpm = parseFloat(song.bpm);
  return { bpb, starts, total: bar - 1, secs: bpm > 0 ? beats * 60 / bpm : null };
}
function fmtDur(secs){ const s = Math.round(secs); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function songKeyName(song){
  const h = new Array(12).fill(0);
  for (const t of song.tracks) for (const p of t.parts){ const hh = histFor(t, p.blocks); for (let i = 0; i < 12; i++) h[i] += hh[i]; }
  const k = findKey(h); return k ? "key ~" + k.name : "";
}
function chartMeta(song){
  const st = structStats(song);
  return [song.bpm ? song.bpm + " bpm" : "", song.sig || "4/4", ui.showTheory ? songKeyName(song) : "",
          (song.structure || []).length ? st.total + " bars" : "", st.secs != null && st.total ? "~" + fmtDur(st.secs) : ""].filter(Boolean);
}
function defLinkObjs(song, d){
  return (d ? d.links : []).map(l => { const t = song.tracks.find(x => x.id === l.t); const p = t && t.parts.find(x => x.id === l.p); return p ? { t, p } : null; }).filter(Boolean);
}
function linkObjs(song, e){ return defLinkObjs(song, defOf(song, e)); }
function partUsage(song, t, p){                                     // names of the song parts that use this recorded tab
  return song.defs.filter(d => d.links.some(l => l.t === t.id && l.p === p.id) && defUses(song, d).length).map(defName);
}
function unplacedParts(song){
  const out = [];
  song.tracks.forEach(t => t.parts.forEach(p => { if (p.blocks.length && !partUsage(song, t, p).length) out.push({ t, p }); }));
  return out;
}
function partLabel(song, o){ return (o.p.name || "Part") + (song.tracks.length > 1 ? " · " + (o.t.name || "track") : ""); }
function layerText(song, d){
  return song.band.map(m => { const l = layerOf(d, m.id); return l ? m.name + (l.what ? " " + l.what : "") : null; }).filter(Boolean).join(" · ");
}
function chartLines(song){                                          // plain text, reads fine in any chat app
  const st = structStats(song), S = song.structure || [], L = [];
  const meta = chartMeta(song); if (meta.length) L.push(meta.join(" · "));
  if (!S.length) return L;
  L.push(S.map(e => (e.kind === "pause" ? "‖ " : "") + entryName(e, song) + ((e.rep || 1) > 1 ? " ×" + e.rep : "")).join(" → "));
  L.push("");
  S.forEach((e, i) => L.push(`${i + 1}. ${e.kind === "pause" ? "‖ " : ""}${entryName(e, song)} — ${entryLen(song, e)} (bar ${st.starts[i]})${e.note ? " · " + e.note : ""}`));
  const used = song.defs.filter(d => defUses(song, d).length);
  if (used.length){
    L.push(""); L.push("PARTS");
    used.forEach(d => {
      const tabs = defLinkObjs(song, d).map(o => partLabel(song, o));
      L.push(`${defName(d)}: ${[layerText(song, d), d.note, tabs.length ? "tab: " + tabs.join(", ") : ""].filter(Boolean).join(" · ") || "—"}`);
    });
  }
  return L;
}
function chartText(song){
  const title = (song.name || "Untitled") + (song.artist ? " — " + song.artist : "");
  return [title, ...chartLines(song)].join("\n");
}

// arrangement: top row = parts, one lane per band member. Width follows bars.
function arrGrid(song, items, band, interactive, scale, paper){            // items = [{e, i, w}]; scale = bars the grid width stands for
  const st = structStats(song), S = items.map(x => x.e);
  const act = e => interactive ? ` data-action="arr-sec" data-id="${e.id}"` : "";
  const sel = e => interactive && ui.secSel === e.id ? " sel" : "";
  const fill = scale - items.reduce((a, x) => a + x.w, 0) > 1e-6;
  const pad = fill ? `<div class="afill"></div>` : "";
  let h = `<div class="alab"></div>` + items.map(x => `<div class="aruler">${st.starts[x.i]}</div>`).join("") + pad;
  h += `<div class="alab"></div>` + S.map(e => {
    const d = defOf(song, e), tip = esc(entryName(e, song) + " — " + entryLen(song, e) + (e.note ? " · " + e.note : ""));
    if (!d) return `<div class="ahead pz${sel(e)}"${act(e)} title="${tip}"><b>‖</b></div>`;
    const bm = barMarks(blockBars(e), e.rep || 1);
    return `<div class="ahead hue${bm.cls}${sel(e)}" style="${hueStyle(d)}${bm.css}"${act(e)} title="${tip}"><b>${paper ? esc(defName(d)).replace(/([+,\/])/g, "$1<wbr>") : esc(defName(d))}</b><i>${esc(entryShort(song, e))}</i></div>`;
  }).join("") + pad;
  band.forEach(m => {
    h += `<div class="alab" title="${esc(m.name)}">${esc(m.name)}</div>`;
    for (let i = 0; i < S.length;){
      const e = S[i], d = defOf(song, e), l = layerOf(d, m.id);
      if (!l){ h += `<div class="acell${e.kind === "pause" ? " pz" : ""}"></div>`; i++; continue; }
      let j = i + 1;
      while (j < S.length && S[j].def === e.def) j++;                // same part back to back = one block
      const bm = j - i > 1 ? barMarks(S.slice(i, j).reduce((a, x) => a + blockBars(x), 0), 1) : barMarks(blockBars(e), e.rep || 1);
      h += `<div class="acell on hue${bm.cls}${sel(e)}" style="${hueStyle(d)};grid-column:span ${j - i}${bm.css}"${act(e)} title="${esc(m.name + (l.what ? ": " + l.what : ""))}">${l.what ? `<span>${esc(l.what)}</span>` : ""}</div>`;
      i = j;
    }
    h += pad;
  });
  const cols = items.map(x => `minmax(0,${+x.w.toFixed(3)}fr)`).join(" ") + (fill ? ` minmax(0,${+(scale - items.reduce((a, x) => a + x.w, 0)).toFixed(3)}fr)` : "");
  return `<div class="arr" style="grid-template-columns:var(--labw) ${cols};min-width:calc(var(--labw) + ${+scale.toFixed(2)} * var(--barw))">${h}</div>`;
}
function barMarks(n, r){                                            // bar lines inside a block; heavier line where a repeat starts
  const cls = (n > 1 ? " bars" : "") + (r > 1 ? " reps" : "");
  return { cls, css: cls ? `;--n:${n};--r:${r}` : "" };
}
function blockBars(e){ return Math.max(1, Math.round((e.bars || 1) * (e.rep || 1))); }
function arrItems(song){ return (song.structure || []).map((e, i) => ({ e, i, w: Math.max(0.5, (e.bars || 1) * (e.rep || 1)) })); }
function renderArrange(song, interactive, band){                    // screen: one line, scrolls sideways
  const items = arrItems(song); if (!items.length) return "";
  return `<div class="arrwrap">${arrGrid(song, items, band || song.band, interactive, items.reduce((a, x) => a + x.w, 0))}</div>`;
}
const PRINT_BARS = 8;                                               // print: lines of 8 bars, same scale on every line, like systems on a score
function renderArrangePrint(song, band){
  const items = arrItems(song); if (!items.length) return "";
  const lines = []; let cur = [], acc = 0;
  items.forEach(x => { if (cur.length && acc + x.w > PRINT_BARS + 1e-6){ lines.push(cur); cur = []; acc = 0; } cur.push(x); acc += x.w; });
  if (cur.length) lines.push(cur);
  return `<div class="arrprint">${lines.map(L => arrGrid(song, L, band || song.band, false, Math.max(PRINT_BARS, L.reduce((a, x) => a + x.w, 0)), true)).join("")}</div>`;
}
// print + shared view: one row per section, one column per band member
function renderMatrix(song, band){
  const S = song.structure || [];
  if (!S.length) return "";
  const st = structStats(song), B = band || song.band, solo = B.length === 1 && B !== song.band;
  const rows = S.map((e, i) => {
    const d = defOf(song, e);
    if (!d) return `<tr class="pz"><td class="cnum">${i + 1}</td><td class="cnum">${st.starts[i]}</td><td class="cname">‖ ${esc(entryName(e, song))}</td><td class="clen">${esc(entryLen(song, e))}</td>${B.map(() => "<td></td>").join("")}<td>${esc(e.note || "")}</td></tr>`;
    const tacet = solo && !layerOf(d, B[0].id);
    return `<tr${tacet ? ` class="tacet"` : ""}><td class="cnum">${i + 1}</td><td class="cnum">${st.starts[i]}</td>
      <td class="cname cpart"><span class="sw hue" style="${hueStyle(d)}"></span>${esc(defName(d))}</td>
      <td class="clen">${esc(entryLen(song, e))}</td>
      ${B.map(m => { const l = layerOf(d, m.id); return `<td class="clay">${l ? esc(l.what || "•") : solo ? "tacet" : ""}</td>`; }).join("")}
      <td>${esc([d.note, e.note].filter(Boolean).join(" · "))}</td></tr>`;
  }).join("");
  return `<table class="ctab${solo ? " solo" : ""}"><thead><tr><th>#</th><th>bar</th><th>part</th><th>length</th>${B.map(m => `<th>${esc(m.name)}</th>`).join("")}<th>notes</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function trackIsMember(t, m){ const n = x => bandKey(x).replace(/^gtr/, "guitar"); return n(t.name) === n(m.name); }
function memberLinks(song, d, m){                                   // tabs for one member: tracks named like the member, else all of the part's tabs
  const all = defLinkObjs(song, d);
  if (!m) return all;
  if (!layerOf(d, m.id)) return [];
  const own = all.filter(o => trackIsMember(o.t, m));
  return own.length ? own : all;
}
function renderChart(song, memberId){                               // static chart: print + shared view. memberId = one band member's copy
  const S = song.structure || [], meta = chartMeta(song);
  const m = memberId ? song.band.find(x => x.id === memberId) : null;
  const band = m ? [m] : song.band;
  let tabs = "";
  if (song.chartTabs !== false){
    const seen = new Set(), list = [];
    if (S.length) S.forEach(e => memberLinks(song, defOf(song, e), m).forEach(o => { const k = o.t.id + "|" + o.p.id; if (!seen.has(k)){ seen.add(k); list.push(o); } }));
    else song.tracks.forEach(t => t.parts.forEach(p => list.push({ t, p })));
    tabs = list.filter(o => o.p.blocks.length).map(o => {
      const used = partUsage(song, o.t, o.p), lg = legendForPart(o.p, o.t.instrument);
      return `<div class="ctabpart"><div class="cth">${esc(o.p.name || "Part")}
        <span class="muted">— ${esc(o.t.name || "")} · ${esc(o.t.tuning.join(" "))}${used.length ? " · " + esc(used.join(", ")) : ""}${o.p.effects ? " · FX: " + esc(o.p.effects) : ""}</span></div>
        <pre class="tab">${esc(tabTextForPart(o.t, o.p))}</pre>${lg.length ? `<div class="legend">${lg.map(esc).join("   ")}</div>` : ""}</div>`;
    }).join("");
  }
  return `<div class="chhead"><div class="ctitle">${esc(song.name || "Untitled")}${song.artist ? ` <span class="muted">— ${esc(song.artist)}</span>` : ""}${m ? `<span class="cfor">${esc(m.name)}</span>` : ""}</div>
      ${meta.length ? `<div class="cmeta">${esc(meta.join(" · "))}</div>` : ""}</div>
    <div class="no-print">${renderArrange(song, false, band)}</div>
    <div class="print-only">${renderArrangePrint(song, band)}</div>
    ${renderMatrix(song, band)}
    ${tabs ? `<div class="ctabs">${tabs}</div>` : ""}`;
}
function partOptions(song){
  const opt = (t, p) => `<option value="${t.id}|${p.id}">${esc(p.name || "Part")}</option>`;
  const body = song.tracks.length > 1
    ? song.tracks.map(t => `<optgroup label="${esc(t.name || "track")}">${t.parts.map(p => opt(t, p)).join("")}</optgroup>`).join("")
    : song.tracks.map(t => t.parts.map(p => opt(t, p)).join("")).join("");
  return `<option value="">+ tab</option>${body}`;
}
function renderModeBar(view){
  return `<div class="modebar seg no-print">
    <button data-action="view-tabs" class="${view === "tabs" ? "on" : ""}">tabs</button>
    <button data-action="view-struct" class="${view === "struct" ? "on" : ""}">song structure</button>
  </div>`;
}
function renderSeqRow(s, e, i, st){
  const pz = e.kind === "pause", d = defOf(s, e);
  const name = pz
    ? `<input data-sbind="name" data-id="${e.id}" value="${esc(e.name)}" placeholder="break">`
    : `<select class="defsel hue" style="${hueStyle(d)}" data-action="sec-def" data-id="${e.id}">${s.defs.map(x => `<option value="${x.id}"${x.id === e.def ? " selected" : ""}>${esc(defName(x))}</option>`).join("")}<option value="__new">+ new part…</option></select>`;
  return `<div class="srow${pz ? " pz" : ""}${ui.secSel === e.id ? " sel" : ""}">
    <span class="sn${d ? " hue" : ""}" style="${hueStyle(d)}">${i + 1}</span>
    <span class="muted">${st.starts[i]}</span>
    ${name}
    <input class="num" data-sbind="bars" data-id="${e.id}" value="${esc(lenInput(e.bars || 1, st.bpb))}" title="bars, or beats: 2b">
    <span class="rep">×<input class="num" data-sbind="rep" data-id="${e.id}" value="${e.rep || 1}"></span>
    <input data-sbind="note" data-id="${e.id}" value="${esc(e.note)}" placeholder="notes">
    <span class="sbtns"><b data-action="sec-move" data-id="${e.id}" data-dir="-1" title="up">↑</b><b data-action="sec-move" data-id="${e.id}" data-dir="1" title="down">↓</b><b data-action="sec-dup" data-id="${e.id}" title="repeat">⧉</b><b data-action="sec-del" data-id="${e.id}" title="remove">×</b></span>
  </div>`;
}
function renderPartCard(s, d, opts){
  const uses = defUses(s, d), open = ui.defOpen === d.id;
  const bars = uses.reduce((a, e) => a + (e.bars || 1) * (e.rep || 1), 0);
  const links = defLinkObjs(s, d).map(o => `<span class="chip"><span class="lnk" data-action="go-part" data-t="${o.t.id}" data-p="${o.p.id}">${esc(partLabel(s, o))}</span><b data-action="def-unlink" data-id="${d.id}" data-t="${o.t.id}" data-p="${o.p.id}">×</b></span>`).join("");
  const head = `<div class="pchead" data-action="def-open" data-id="${d.id}">
      <span class="sw hue" style="${hueStyle(d)}"></span>
      <b class="pcname">${esc(defName(d))}</b>
      <span class="muted pcuse">${uses.length ? "×" + uses.length + " · " + lenText(bars, beatsPerBar(s)) : "unused"}</span>
      <button class="pcadd" data-action="def-place" data-id="${d.id}" title="add to the end of the song">+ add</button>
    </div>`;
  if (!open){
    const sum = [layerText(s, d), d.note].filter(Boolean).join(" · ");
    return `<div class="pcard" id="pc-${d.id}">${head}${sum ? `<div class="pcsum" data-action="def-open" data-id="${d.id}">${esc(sum)}</div>` : ""}</div>`;
  }
  return `<div class="pcard open" id="pc-${d.id}">${head}
    <div class="pcbody">
      <div class="pcf"><input class="pcin" data-dbind="name" data-id="${d.id}" value="${esc(d.name)}" placeholder="part name"></div>
      <div class="pcf swatches">${SEC_HUES.map((h, i) => `<b class="swatch hue${d.hue === i ? " on" : ""}" style="--h:${h}" data-action="def-hue" data-id="${d.id}" data-h="${i}"></b>`).join("")}</div>
      <div class="layers">${s.band.map(m => { const l = layerOf(d, m.id); return `<div class="lrow${l ? " on" : ""}">
          <button class="lwho${l ? " on" : ""}" data-action="def-layer" data-id="${d.id}" data-b="${m.id}">${esc(m.name)}</button>
          <input data-lbind="what" data-id="${d.id}" data-b="${m.id}" value="${esc(l ? l.what : "")}" placeholder="${l ? "plays…" : "—"}"></div>`; }).join("")}
        ${s.band.length ? "" : `<div class="muted">add band members above</div>`}
      </div>
      <div class="pcf"><input class="pcin" data-dbind="note" data-id="${d.id}" value="${esc(d.note)}" placeholder="note for every use"></div>
      <div class="pcf links">${links}<select data-action="def-link" data-id="${d.id}">${opts}</select></div>
      <div class="pcf pcact"><button data-action="def-dup" data-id="${d.id}">duplicate part</button><span class="grow"></span><button data-action="def-del" data-id="${d.id}">delete</button></div>
    </div></div>`;
}
function renderBand(s){
  const mem = s.band.map(m => `<span class="chip bm"><input data-band="name" data-id="${m.id}" value="${esc(m.name)}" size="${Math.max(3, m.name.length)}"><b data-action="band-del" data-id="${m.id}" title="remove">×</b></span>`).join("");
  const quick = QUICK_BAND.filter(n => !s.band.some(m => bandKey(m.name) === bandKey(n)));
  return `<div class="band"><span class="muted">band</span>${mem}
    <button class="q" data-action="band-add">+ member</button>
    ${s.band.length < 3 ? quick.map(n => `<button class="q" data-action="band-add" data-name="${n}">${n}</button>`).join("") : ""}</div>`;
}
function renderStructure(){
  const s = currentSong(), st = structStats(s), S = s.structure, opts = partOptions(s);
  const un = unplacedParts(s);
  const anyTabs = s.tracks.some(t => t.parts.some(p => p.blocks.length));
  return `<div class="no-print">
    <h2 class="sect">Song structure</h2>
    <div class="smeta">
      <label><input class="num" data-bind="song.bpm" value="${esc(s.bpm || "")}" placeholder="—" inputmode="numeric"> bpm</label>
      <label><input class="num" data-bind="song.sig" value="${esc(s.sig || "4/4")}"> time</label>
      ${S.length ? `<span class="muted">${st.total} bars${st.secs != null ? " · ~" + fmtDur(st.secs) : ""}</span>` : ""}
    </div>
    ${renderArrange(s, true)}
    <div class="sgrid">
      <div class="scol">
        <h3 class="sub">Sequence</h3>
        ${S.length ? `<div class="srows"><div class="srow hd"><span>#</span><span>bar</span><span>part</span><span>bars</span><span>×</span><span>notes</span><span></span></div>${S.map((e, i) => renderSeqRow(s, e, i, st)).join("")}</div>` : ""}
        <div class="sbar">
          <button data-action="sec-add">+ section</button>
          ${QUICK_SECTIONS.map(n => `<button class="q" data-action="sec-add" data-name="${n}">${n}</button>`).join("")}
          <button data-action="sec-pause">+ pause</button>
          ${!S.length && anyTabs ? `<span class="sep"></span><button data-action="struct-from-parts">build from recorded parts</button>` : ""}
        </div>
        ${un.length && S.length ? `<div class="unplaced"><span class="muted">unplaced tabs:</span>${un.map(o => `<button data-action="place-part" data-t="${o.t.id}" data-p="${o.p.id}">+ ${esc(partLabel(s, o))}</button>`).join("")}</div>` : ""}
      </div>
      <div class="scol lib">
        <h3 class="sub">Parts</h3>
        ${renderBand(s)}
        <div class="pcards">${s.defs.map(d => renderPartCard(s, d, opts)).join("")}</div>
        <div class="sbar"><button data-action="def-add">+ new part</button></div>
      </div>
    </div>
    <h2 class="sect">Share</h2>
    <div class="sbar">
      <button data-action="chart-tabs" class="${s.chartTabs !== false ? "on" : ""}">tabs in chart: ${s.chartTabs !== false ? "on" : "off"}</button>
      ${renderPrintBtns(s)}
      <button data-action="copy-chart">copy as text</button>
      <button data-action="copy-link">copy share link</button>
    </div>
  </div>
  <div class="print-only chart">${renderChart(s, ui.printFor)}</div>`;
}
function renderPrintBtns(song){
  if (!song.band.length || !(song.structure || []).length) return `<button data-action="print">print</button>`;
  return `<span class="seg printseg"><button data-action="print-for" class="${ui.printFor ? "" : "on"}">print all</button>${song.band.map(m => `<button data-action="print-for" data-id="${m.id}" class="${ui.printFor === m.id ? "on" : ""}">${esc(m.name || "member")}</button>`).join("")}</span>`;
}
function renderShared(){
  return `<div class="bar no-print">
    <span class="brand">riffraff</span><span class="sep"></span><span class="muted">shared song</span><span class="sep"></span>
    ${renderPrintBtns(ui.shared.song)}
    <button data-action="shared-save">save to my songs</button>
    <button data-action="shared-close">close</button>
  </div>
  <div class="chart">${renderChart(ui.shared.song, ui.printFor)}</div>`;
}
function applySbind(el, doRender){
  const s = currentSong(), id = el.dataset.id, v = el.value, ds = el.dataset;
  if (ds.dbind){ const d = s.defs.find(x => x.id === id); if (d) d[ds.dbind] = v; }
  else if (ds.lbind){
    const d = s.defs.find(x => x.id === id); if (!d) return;
    let l = layerOf(d, ds.b);
    if (!l && v.trim()){ l = { b: ds.b, what: "" }; d.layers.push(l); d.layers.sort((a, b) => s.band.findIndex(m => m.id === a.b) - s.band.findIndex(m => m.id === b.b)); }
    if (l) l.what = v;
  }
  else if (ds.band){ const m = s.band.find(x => x.id === id); if (m) m.name = v; }
  else {
    const e = (s.structure || []).find(x => x.id === id); if (!e) return;
    const f = ds.sbind;
    if (f === "name") e.name = v;
    else if (f === "note") e.note = v;
    else if (f === "bars"){ const n = parseLen(v, beatsPerBar(s)); if (n != null) e.bars = n; }
    else if (f === "rep"){ const n = parseInt(v, 10); if (n >= 1) e.rep = Math.min(n, 99); }
  }
  persist();
  if (doRender) render();
}
function addSectionNamed(s, name){                                  // reuse the part with that name, or make it
  let d = defByName(s, name), fresh = false;
  if (!d){ d = newDef(s, name || ""); fresh = true; }
  const e = addInstance(s, d);
  if (fresh){ ui.defOpen = d.id; }
  ui.secSel = e.id;
  return { d, e, fresh };
}
function structFromParts(s){                                        // one part per recorded-part name; same-named parts on other tracks link together
  const groups = new Map();
  s.tracks.forEach(t => t.parts.forEach(p => {
    if (!p.blocks.length) return;
    const k = (p.name || "").trim().toLowerCase() || p.id;
    if (!groups.has(k)) groups.set(k, { name: p.name, links: [] });
    groups.get(k).links.push({ t: t.id, p: p.id });
  }));
  groups.forEach(g => { const d = newDef(s, g.name); d.links = g.links; addInstance(s, d); });
}

/* ---------- share links: whole song packed into the URL hash (never sent to a server) ---------- */
function b64url(bytes){ let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64url(str){ const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
async function packJson(obj){
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (!window.CompressionStream) return "j" + b64url(bytes);
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer();
  return "z" + b64url(new Uint8Array(buf));
}
async function unpackJson(code){
  const bytes = unb64url(code.slice(1));
  if (code[0] === "j") return JSON.parse(new TextDecoder().decode(bytes));
  return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
}
async function shareUrl(song){
  const insts = (DB.instruments || []).filter(i => song.tracks.some(t => t.instrument === i.id));
  return location.origin + location.pathname + "#s=" + await packJson({ v: 1, song, insts });
}
async function openShared(){
  const m = location.hash.match(/^#s=(.+)$/);
  if (!m) return;
  try {
    const obj = await unpackJson(m[1]);
    if (!obj || !obj.song || !Array.isArray(obj.song.tracks)) throw new Error("bad");
    migrateSong(obj.song);
    ui.shared = obj;
  } catch (err){ alert("This share link looks broken."); clearHash(); }
  render();
}
function clearHash(){ history.replaceState(null, "", location.pathname + location.search); }
function flashBtn(btn, text){ if (!btn) return; const o = btn.textContent; btn.textContent = text; setTimeout(() => { btn.textContent = o; }, 1400); }
function copyText(text, btn){
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => flashBtn(btn, "copied ✓"), () => window.prompt("Copy:", text));
  else window.prompt("Copy:", text);
}

function render(){
  // keep focus on the input being edited (renders after a change shouldn't kick you out of the row)
  const ae = document.activeElement;
  let fsel = null, fs = 0, fe = 0;
  if (ae && ae.tagName === "INPUT" && app.contains(ae)){
    const dk = ["sbind", "dbind", "lbind", "band"].find(k => ae.dataset[k]);
    fsel = dk ? `[data-${dk}="${ae.dataset[dk]}"][data-id="${ae.dataset.id}"]${ae.dataset.b ? `[data-b="${ae.dataset.b}"]` : ""}`
         : ae.dataset.bind ? `[data-bind="${ae.dataset.bind}"]${ae.dataset.id ? `[data-id="${ae.dataset.id}"]` : ""}` : null;
    try { fs = ae.selectionStart; fe = ae.selectionEnd; } catch (_){}
  }
  ensureValid();
  const view = ui.shared ? "shared" : DB.view === "struct" ? "struct" : "tabs";
  document.body.dataset.theme = DB.theme || "mono";
  document.body.dataset.colors = colorsOn() ? "on" : "off";
  document.body.dataset.view = view;
  if (view === "shared"){ app.innerHTML = renderShared(); return; }
  app.innerHTML =
    renderTopBar() + renderSongMeta() + renderModeBar(view) +
    (view === "struct" ? renderStructure() : renderTrackBar() + renderPicker() + renderParts() + renderFooter()) +
    renderInstMgr();
  if (fsel){ const n = app.querySelector(fsel); if (n){ n.focus(); try { n.setSelectionRange(fs, fe); } catch (_){} } }
}

/* ---------- picker actions ---------- */
function pickFret(stringIdx, fret){
  const pk = ui.picker;
  if (pk.mode === "seq"){                         // individual notes: every tap records a note (repeats ok)
    const note = { id: uid(), string: stringIdx, fret, tech: "none" };
    pk.notes.push(note); pk.activeNote = note.id; render(); return;
  }
  const existing = pk.notes.find(nt => nt.string===stringIdx && nt.fret===fret);
  if (existing){ pk.activeNote = existing.id; render(); return; }   // chord: click a note to highlight it
  for (let j=pk.notes.length-1;j>=0;j--) if (pk.notes[j].string===stringIdx) pk.notes.splice(j,1);
  const note = { id: uid(), string: stringIdx, fret, tech: "none" };
  pk.notes.push(note); pk.activeNote = note.id;
  render();
}
function removeNote(id){
  const pk = ui.picker;
  const i = pk.notes.findIndex(nt => nt.id === id);
  if (i < 0) return;
  pk.notes.splice(i,1);
  if (pk.activeNote === id) pk.activeNote = pk.notes.length ? pk.notes[pk.notes.length-1].id : null;
}
function moveNote(id, dir){
  const pk = ui.picker;
  const i = pk.notes.findIndex(n => n.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= pk.notes.length) return;
  const [x] = pk.notes.splice(i,1); pk.notes.splice(j,0,x);
  pk.activeNote = id; render();
}
function setSeqNo(id, val){                                          // type a position to reorder
  const pk = ui.picker;
  const from = pk.notes.findIndex(n => n.id === id);
  if (from < 0) return;
  let to = (parseInt(val,10) || 1) - 1;
  to = Math.max(0, Math.min(pk.notes.length - 1, to));
  const [x] = pk.notes.splice(from,1); pk.notes.splice(to,0,x);
  pk.activeNote = id; render();
}
function setTech(tech){
  const n = ui.picker.notes.find(x => x.id === ui.picker.activeNote);
  if (!n) return;
  n.tech = (n.tech === tech) ? "none" : tech;
  render();
}
function cycleControl(name){
  const t = currentTrack(); if (!t) return;
  const c = instControls(t.instrument).find(x => x.name === name); if (!c) return;
  const cur = ui.picker.controls[name] || c.positions[0];
  ui.picker.controls[name] = c.positions[(c.positions.indexOf(cur) + 1) % c.positions.length];
  render();
}
function addBlock(){
  const p = currentPart();
  if (!p || !ui.picker.notes.length) return;
  p.blocks.push({
    id: uid(), mode: ui.picker.mode,
    notes: ui.picker.notes.map(nt => ({ string: nt.string, fret: nt.fret, tech: nt.tech })),
    controls: { ...ui.picker.controls },
  });
  ui.picker.notes = []; ui.picker.activeNote = null;   // mode + controls stay sticky
  persist(); render();
}

/* ---------- structural actions ---------- */
function move(arr, id, dir){
  const i = arr.findIndex(x => x.id === id); const j = i + dir;
  if (i<0 || j<0 || j>=arr.length) return;
  const [x] = arr.splice(i,1); arr.splice(j,0,x);
}
function download(name, text, type){
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
function importSong(obj){
  if (!obj || !Array.isArray(obj.tracks)){ alert("That doesn't look like a riffraff song (.json)."); return; }
  obj.id = uid();
  DB.songs.push(obj); DB.activeSongId = obj.id; ui.trackId = null; ui.partId = null;
  persist(); render();
}

/* ---------- input binding ---------- */
function applyBind(bind, id, val, doRender){
  const s = currentSong();
  if (bind === "song.name") s.name = val;
  else if (bind === "song.artist") s.artist = val;
  else if (bind === "song.bpm") s.bpm = val.replace(/[^\d.]/g, "");
  else if (bind === "song.sig") s.sig = val.trim() || "4/4";
  else if (bind === "track.name"){ const t = currentTrack(); if (t) t.name = val; }
  else if (bind === "part.name"){ const p = findPart(id) || currentPart(); if (p) p.name = val; }
  else if (bind === "part.effects"){ const p = findPart(id) || currentPart(); if (p) p.effects = val; }
  else if (bind.startsWith("tuning.")){ const t = currentTrack(); if (t) t.tuning[+bind.split(".")[1]] = val; }
  persist();
  if (doRender) render();
}

/* ---------- drag a placed note to a new fret ---------- */
let _drag = null, _suppressClick = false;
function cellUnder(x, y){
  const el = document.elementFromPoint(x, y);
  return (el && el.closest) ? el.closest('td[data-action="fret"]') : null;
}
function onPointerDown(e){
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const cell = e.target.closest && e.target.closest('td.on[data-action="fret"]');
  if (!cell){
    const span = e.target.closest && e.target.closest('.tn[data-action="tnote"]');
    if (span) startTabDrag(span);                  // drag across tab notes to select a range
    return;
  }
  const si = +cell.dataset.string, fr = +cell.dataset.fret;
  const note = ui.picker.notes.find(n => n.string === si && n.fret === fr);
  if (!note) return;
  _drag = { id: note.id, fromSi: si, fromFr: fr, moved: false, overCell: null, originCell: cell };
  cell.classList.add("lifted");
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp, { once: true });
  window.addEventListener("pointercancel", onPointerUp, { once: true });
}
function onPointerMove(e){
  if (!_drag) return;
  const cell = cellUnder(e.clientX, e.clientY);
  const isOrigin = cell && +cell.dataset.string === _drag.fromSi && +cell.dataset.fret === _drag.fromFr;
  if (cell && !isOrigin){ _drag.moved = true; document.body.classList.add("dragging"); if (e.cancelable) e.preventDefault(); }
  const hl = isOrigin ? null : cell;
  if (hl !== _drag.overCell){
    if (_drag.overCell) _drag.overCell.classList.remove("dragover");
    if (hl) hl.classList.add("dragover");
    _drag.overCell = hl;
  }
}
function onPointerUp(e){
  window.removeEventListener("pointermove", onPointerMove);
  const d = _drag; _drag = null;
  document.body.classList.remove("dragging");
  if (!d) return;
  if (d.overCell) d.overCell.classList.remove("dragover");
  if (d.originCell) d.originCell.classList.remove("lifted");
  if (!d.moved) return;                         // a press without a move → let the click select it
  const cell = cellUnder(e.clientX, e.clientY);
  if (cell) moveNoteTo(d.id, +cell.dataset.string, +cell.dataset.fret);
  _suppressClick = true; setTimeout(() => { _suppressClick = false; }, 60);
  render();
}
function moveNoteTo(id, si, fr){
  const pk = ui.picker;
  const note = pk.notes.find(n => n.id === id); if (!note) return;
  pk.notes = pk.notes.filter(n => n.id === id || !(n.string === si && n.fret === fr)); // overwrite any note already there
  note.string = si; note.fret = fr;
  if (pk.mode === "chord") pk.notes = pk.notes.filter(n => n.id === id || n.string !== si); // chord = one per string
  pk.activeNote = id;
}

/* ---------- drag-select a range of notes on the rendered tab ---------- */
let _tdrag = null;
function tnUnder(x, y){ const el = document.elementFromPoint(x, y); return (el && el.closest) ? el.closest('.tn[data-action="tnote"]') : null; }
function startTabDrag(span){
  const part = findPart(span.dataset.part); if (!part) return;
  _tdrag = { partId: part.id, startKey: span.dataset.b + ":" + span.dataset.n, moved: false, range: null };
  window.addEventListener("pointermove", onTabDragMove);
  window.addEventListener("pointerup", onTabDragUp, { once: true });
  window.addEventListener("pointercancel", onTabDragUp, { once: true });
}
function onTabDragMove(e){
  if (!_tdrag) return;
  const span = tnUnder(e.clientX, e.clientY); if (!span) return;
  const part = findPart(_tdrag.partId); if (!part) return;
  const curKey = span.dataset.b + ":" + span.dataset.n;
  if (curKey !== _tdrag.startKey) _tdrag.moved = true;
  const keys = flatKeys(part), a = keys.indexOf(_tdrag.startKey), b = keys.indexOf(curKey);
  if (a < 0 || b < 0) return;
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const range = new Set(keys.slice(lo, hi + 1));
  _tdrag.range = range;
  document.querySelectorAll('pre.tab .tn').forEach(sp => {
    sp.classList.toggle("tsel", sp.dataset.part === part.id && range.has(sp.dataset.b + ":" + sp.dataset.n));
  });
}
function onTabDragUp(){
  window.removeEventListener("pointermove", onTabDragMove);
  const d = _tdrag; _tdrag = null;
  if (!d || !d.moved) return;                       // a plain click → onClick selects the single note
  ui.tabSel = d.range || new Set([d.startKey]);
  ui.tabSelPart = d.partId; ui.tabAnchor = d.startKey;
  _suppressClick = true; setTimeout(() => { _suppressClick = false; }, 60);
  render();
}

/* ---------- events ---------- */
function onClick(e){
  if (_suppressClick){ _suppressClick = false; return; }
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action;
  const id = el.dataset.id;
  const s = currentSong();
  switch (a){
    case "new-song": { const ns = newSong(); DB.songs.push(ns); DB.activeSongId = ns.id; ui.trackId=null; ui.partId=null; persist(); render(); break; }
    case "delete-song":
      if (DB.songs.length<=1){ if(!confirm("Delete the only song? A fresh empty one will replace it.")) break; }
      else if (!confirm("Delete this song?")) break;
      DB.songs = DB.songs.filter(x => x.id !== DB.activeSongId);
      DB.activeSongId = DB.songs[0] ? DB.songs[0].id : null; ui.trackId=null; ui.partId=null; persist(); render(); break;
    case "import": fileInput.click(); break;
    case "export-json": download(slug(s.name)+".json", JSON.stringify(s,null,2), "application/json"); break;
    case "export-txt": download(slug(s.name)+".txt", songText(s), "text/plain"); break;
    case "print": ui.printFor = null; render(); window.print(); break;
    case "print-for": ui.printFor = id || null; render(); window.print(); break;
    case "theory-toggle": ui.showTheory = !ui.showTheory; render(); break;
    case "theme-switch": DB.theme = DB.theme === "rich" ? "mono" : "rich"; persist(); render(); break;
    case "colors-toggle": DB.colors = DB.colors === false ? true : false; persist(); render(); break;

    case "view-tabs": DB.view = "tabs"; persist(); render(); break;
    case "view-struct": DB.view = "struct"; clearTabSel(); persist(); render(); break;
    case "sec-add": {
      const r = addSectionNamed(s, el.dataset.name || "");
      persist(); render();
      if (r.fresh && !r.d.name){ const n = app.querySelector(`[data-dbind="name"][data-id="${r.d.id}"]`); if (n) n.focus(); }
      break;
    }
    case "sec-pause": { const e2 = newSection(null, "pause"); s.structure.push(e2); persist(); render(); break; }
    case "sec-move": move(s.structure, id, +el.dataset.dir); persist(); render(); break;
    case "sec-del": s.structure = s.structure.filter(x => x.id !== id); persist(); render(); break;
    case "sec-dup": {                                                // another use of the same part
      const i = s.structure.findIndex(x => x.id === id); if (i < 0) break;
      const c = JSON.parse(JSON.stringify(s.structure[i])); c.id = uid(); s.structure.splice(i + 1, 0, c); ui.secSel = c.id; persist(); render(); break;
    }
    case "arr-sec": {
      const e2 = s.structure.find(x => x.id === id); if (!e2) break;
      ui.secSel = ui.secSel === id ? null : id; if (e2.def && ui.secSel) ui.defOpen = e2.def; render();
      const c = ui.secSel && document.getElementById("pc-" + e2.def); if (c) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
      break;
    }
    case "def-open": ui.defOpen = ui.defOpen === id ? null : id; render(); break;
    case "def-add": { const d = newDef(s, ""); ui.defOpen = d.id; persist(); render(); const n = app.querySelector(`[data-dbind="name"][data-id="${d.id}"]`); if (n) n.focus(); break; }
    case "def-place": { const d = s.defs.find(x => x.id === id); if (d){ const e2 = addInstance(s, d); ui.secSel = e2.id; persist(); render(); } break; }
    case "def-hue": { const d = s.defs.find(x => x.id === id); if (d){ d.hue = +el.dataset.h; persist(); render(); } break; }
    case "def-layer": {
      const d = s.defs.find(x => x.id === id); if (!d) break;
      const b = el.dataset.b;
      if (layerOf(d, b)) d.layers = d.layers.filter(l => l.b !== b);
      else { d.layers.push({ b, what: "" }); d.layers.sort((x, y) => s.band.findIndex(m => m.id === x.b) - s.band.findIndex(m => m.id === y.b)); }
      persist(); render();
      if (layerOf(d, b)){ const n = app.querySelector(`[data-lbind][data-id="${d.id}"][data-b="${b}"]`); if (n) n.focus(); }
      break;
    }
    case "def-dup": {
      const d = s.defs.find(x => x.id === id); if (!d) break;
      const c = JSON.parse(JSON.stringify(d)); c.id = uid(); c.name = (d.name || "part") + " 2";
      const cnt = SEC_HUES.map((_, i) => s.defs.filter(x => x.hue === i).length); c.hue = cnt.indexOf(Math.min(...cnt));
      s.defs.splice(s.defs.indexOf(d) + 1, 0, c); ui.defOpen = c.id; persist(); render();
      const n = app.querySelector(`[data-dbind="name"][data-id="${c.id}"]`); if (n){ n.focus(); n.select(); }
      break;
    }
    case "def-del": {
      const d = s.defs.find(x => x.id === id); if (!d) break;
      const n = defUses(s, d).length;
      if (n && !confirm(`Delete "${defName(d)}" and its ${n} section${n > 1 ? "s" : ""} in the song?`)) break;
      s.defs = s.defs.filter(x => x !== d); s.structure = s.structure.filter(e2 => e2.def !== d.id); persist(); render(); break;
    }
    case "def-unlink": { const d = s.defs.find(x => x.id === id); if (d){ d.links = d.links.filter(l => !(l.t === el.dataset.t && l.p === el.dataset.p)); persist(); render(); } break; }
    case "band-add": {
      const m = { id: uid(), name: el.dataset.name || "" }; s.band.push(m); persist(); render();
      if (!m.name){ const n = app.querySelector(`[data-band][data-id="${m.id}"]`); if (n) n.focus(); }
      break;
    }
    case "band-del": {
      const m = s.band.find(x => x.id === id); if (!m) break;
      const used = s.defs.filter(d => layerOf(d, id)).length;
      if (used && !confirm(`Remove ${m.name || "this member"}? ${used} part${used > 1 ? "s lose" : " loses"} this layer.`)) break;
      s.band = s.band.filter(x => x !== m); s.defs.forEach(d => { d.layers = d.layers.filter(l => l.b !== id); }); persist(); render(); break;
    }
    case "go-part": DB.view = "tabs"; ui.trackId = el.dataset.t; ui.partId = el.dataset.p; clearTabSel(); persist(); render(); break;
    case "place-part": {
      const t = s.tracks.find(x => x.id === el.dataset.t), p = t && t.parts.find(x => x.id === el.dataset.p); if (!p) break;
      let d = defByName(s, p.name); if (!d) d = newDef(s, p.name);
      if (!d.links.some(l => l.t === t.id && l.p === p.id)) d.links.push({ t: t.id, p: p.id });
      addInstance(s, d); persist(); render(); break;
    }
    case "struct-from-parts": structFromParts(s); persist(); render(); break;
    case "chart-tabs": s.chartTabs = s.chartTabs === false; persist(); render(); break;
    case "copy-chart": copyText(chartText(s), el); break;
    case "copy-link": shareUrl(s).then(url => copyText(url, el)); break;
    case "shared-close": ui.shared = null; clearHash(); render(); break;
    case "shared-save": {
      const sh = ui.shared; if (!sh) break;
      const copy = JSON.parse(JSON.stringify(sh.song)); copy.id = uid();
      DB.instruments = DB.instruments || [];
      (sh.insts || []).forEach(i => { if (!DB.instruments.some(x => x.id === i.id)) DB.instruments.push(i); });
      DB.songs.push(copy); DB.activeSongId = copy.id; ui.trackId = null; ui.partId = null;
      DB.view = (copy.structure || []).length ? "struct" : "tabs";
      ui.shared = null; clearHash(); persist(); render(); break;
    }

    case "inst-open": ui.instMgr = { open:true, draft:null, editId:null }; render(); break;
    case "inst-close": ui.instMgr = { open:false, draft:null, editId:null }; render(); break;
    case "inst-backdrop": if (e.target.classList.contains("modal")){ ui.instMgr = { open:false, draft:null, editId:null }; render(); } break;
    case "inst-new": ui.instMgr.draft = { name:"", tuning:"", err:"", controls: DEFAULT_CONTROLS.map(c => ({ kind:c.kind, name:c.name, pos:c.positions.filter(p=>p!=="—").join(", ") })) }; ui.instMgr.editId = null; render(); break;
    case "inst-edit": { const inst = (DB.instruments||[]).find(x => x.id === id); if (inst){ ui.instMgr.editId = id; ui.instMgr.draft = { name:inst.label, tuning:inst.default.join(" "), err:"", controls:(inst.controls||DEFAULT_CONTROLS).map(c => ({ kind:c.kind, name:c.name, pos:c.positions.filter(p=>p!=="—").join(", ") })) }; render(); } break; }
    case "inst-del": if (confirm("Delete this custom instrument?")){ DB.instruments = (DB.instruments||[]).filter(x => x.id !== id); persist(); render(); } break;
    case "inst-addctrl": if (ui.instMgr.draft){ ui.instMgr.draft.controls.push({ kind:"switch", name:"", pos:"" }); render(); } break;
    case "inst-delctrl": if (ui.instMgr.draft){ ui.instMgr.draft.controls.splice(+el.dataset.i, 1); render(); } break;
    case "inst-cancel": ui.instMgr.draft = null; ui.instMgr.editId = null; render(); break;
    case "inst-save": saveInstrument(); break;
    case "voice-toggle": voiceToggle(); break;
    case "voice-help": ui.voice.help = !ui.voice.help; render(); break;

    case "xlate-open": { const tr = currentTrack(); if (tr){ const ps = Object.keys(INST(tr.instrument).presets); ui.xlate = { open:true, inst: tr.instrument, preset: ps[0] }; render(); } break; }
    case "xlate-cancel": ui.xlate.open = false; render(); break;
    case "xlate-go": {
      const srcT = currentTrack(); if (!srcT) break;
      const inst = ui.xlate.inst || srcT.instrument;
      const presetName = ui.xlate.preset;
      const target = INST(inst).presets[presetName] || INST(inst).default;
      const variation = translateToVariation(srcT, inst, target, presetName || INST(inst).label);
      const song = currentSong(), idx = song.tracks.findIndex(t => t.id === srcT.id);
      song.tracks.splice(idx + 1, 0, variation);           // add after the original; original untouched
      ui.trackId = variation.id; ui.partId = variation.parts[0] ? variation.parts[0].id : null;
      ui.xlate.open = false; clearTabSel(); persist(); render(); break;
    }
    case "select-track": { ui.trackId=id; const t=currentTrack(); ui.partId = t&&t.parts[0] ? t.parts[0].id : null; ui.picker.controls = {}; clearTabSel(); persist(); render(); break; }
    case "del-track":
      if (!confirm("Delete this track and its parts?")) break;
      s.tracks = s.tracks.filter(t => t.id !== ui.trackId); ui.trackId=null; persist(); render(); break;

    case "add-part": { const t=currentTrack(); const p=newPart("Part "+(t.parts.length+1)); t.parts.push(p); ui.partId=p.id; persist(); render(); break; }
    case "select-part":
      ui.partId = id;
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT"){ persist(); break; } // keep focus
      persist(); render(); break;
    case "del-part":
      if (!confirm("Delete this part?")) break;
      { const t=currentTrack(); t.parts = t.parts.filter(p => p.id !== id); ui.partId=null; persist(); render(); } break;
    case "move-part": move(currentTrack().parts, id, +el.dataset.dir); persist(); render(); break;

    case "fret": pickFret(+el.dataset.string, +el.dataset.fret); break;
    case "select-note": ui.picker.activeNote = id; render(); break;
    case "move-note": moveNote(id, +el.dataset.dir); break;
    case "del-note": removeNote(id); render(); break;
    case "clear-notes": ui.picker.notes=[]; ui.picker.activeNote=null; render(); break;
    case "set-mode": ui.picker.mode = el.dataset.mode; render(); break;
    case "set-tech": setTech(el.dataset.tech); break;
    case "cyc-ctrl": cycleControl(el.dataset.name); break;
    case "add-block": addBlock(); break;

    case "del-block": { const p=currentPart(); if(p){ p.blocks=p.blocks.filter(b=>b.id!==id); clearTabSel(); persist(); render(); } break; }
    case "move-block": { const p=currentPart(); if(p){ move(p.blocks, id, +el.dataset.dir); clearTabSel(); persist(); render(); } break; }

    case "tnote": {
      const part = findPart(el.dataset.part); if (!part) break;
      const key = el.dataset.b + ":" + el.dataset.n;
      if (ui.tabSelPart !== part.id){ ui.tabSel = new Set(); ui.tabSelPart = part.id; ui.tabAnchor = null; }
      if (e.shiftKey && ui.tabAnchor){
        const keys = flatKeys(part), a = keys.indexOf(ui.tabAnchor), b = keys.indexOf(key);
        if (a >= 0 && b >= 0){ const [lo, hi] = a < b ? [a, b] : [b, a]; ui.tabSel = new Set(keys.slice(lo, hi + 1)); }
        else { ui.tabSel = new Set([key]); ui.tabAnchor = key; }
      } else if (e.metaKey || e.ctrlKey){
        if (ui.tabSel.has(key)) ui.tabSel.delete(key); else ui.tabSel.add(key);
        ui.tabAnchor = key;
      } else { ui.tabSel = new Set([key]); ui.tabAnchor = key; }
      render(); break;
    }
    case "tapply": {
      const part = findPart(ui.tabSelPart); if (!part) break;
      const tech = el.dataset.tech;
      ui.tabSel.forEach(k => { const [bid, ni] = k.split(":"); const blk = part.blocks.find(x => x.id === bid); if (blk && blk.notes[+ni]) blk.notes[+ni].tech = tech; });
      persist(); render(); break;
    }
    case "tclear": clearTabSel(); render(); break;
    case "tfret": nudgeSelFret(+el.dataset.d); break;
    case "tstr": moveSelString(+el.dataset.d); break;
    case "tdel": deleteSel(); break;
  }
}
function clearTabSel(){ ui.tabSel = new Set(); ui.tabSelPart = null; ui.tabAnchor = null; }

/* ---------- edit recorded notes: acts on the tab selection ---------- */
function selNotes(){
  const part = findPart(ui.tabSelPart); if (!part) return [];
  const out = [];
  ui.tabSel.forEach(k => { const [bid, ni] = k.split(":"); const b = part.blocks.find(x => x.id === bid); if (b && b.notes[+ni]) out.push({ b, n: b.notes[+ni] }); });
  return out;
}
function setSelFret(f){
  f = Math.max(0, Math.min(MAX_FRET, f));
  selNotes().forEach(o => { o.n.fret = f; });
  persist(); render();
}
function nudgeSelFret(d){
  selNotes().forEach(o => { o.n.fret = Math.max(0, Math.min(MAX_FRET, o.n.fret + d)); });
  persist(); render();
}
function moveSelString(dir){                                        // +1 = next higher string; pitch stays the same
  const t = currentTrack(); if (!t) return;
  selNotes().forEach(o => {
    const to = o.n.string + dir; if (to < 0 || to >= t.tuning.length) return;
    const lo = dir > 0 ? o.n.string : to, a = noteToPc(t.tuning[lo]), b = noteToPc(t.tuning[lo + 1]);
    if (a == null || b == null) return;
    const f = o.n.fret - dir * ((b - a + 12) % 12);
    if (f < 0 || f > MAX_FRET) return;
    if (o.b.mode === "chord" && o.b.notes.some(x => x !== o.n && x.string === to)) return;   // chord: one note per string
    o.n.string = to; o.n.fret = f;
  });
  persist(); render();
}
function deleteSel(){
  const part = findPart(ui.tabSelPart); if (!part) return;
  const keys = flatKeys(part), idx = [...ui.tabSel].map(k => keys.indexOf(k)).filter(i => i >= 0);
  const first = idx.length ? Math.min(...idx) : 0;
  const sel = selNotes();
  sel.forEach(o => { o.b.notes = o.b.notes.filter(x => x !== o.n); });
  part.blocks = part.blocks.filter(b => b.notes.length);
  const after = flatKeys(part);
  if (after.length){ const k = after[Math.min(first, after.length - 1)]; ui.tabSel = new Set([k]); ui.tabAnchor = k; }
  else clearTabSel();
  persist(); render();
}
function stepSel(dir){
  const part = findPart(ui.tabSelPart); if (!part) return;
  const keys = flatKeys(part); if (!keys.length) return;
  const cur = ui.tabAnchor && ui.tabSel.has(ui.tabAnchor) ? ui.tabAnchor : [...ui.tabSel][0];
  const i = Math.max(0, Math.min(keys.length - 1, keys.indexOf(cur) + dir));
  ui.tabSel = new Set([keys[i]]); ui.tabAnchor = keys[i];
  render();
}
let _fretBuf = null;                                                // "1" then "2" quickly → fret 12
function onKeyDown(e){
  if (!ui.tabSel.size || ui.shared || DB.view === "struct" || ui.instMgr.open) return;
  const tg = e.target;
  if (tg && (tg.tagName === "INPUT" || tg.tagName === "SELECT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (/^[0-9]$/.test(k)){
    const d = +k, now = Date.now();
    let v = d;
    if (_fretBuf && now - _fretBuf.t < 900 && _fretBuf.v > 0 && _fretBuf.v * 10 + d <= MAX_FRET) v = _fretBuf.v * 10 + d;
    _fretBuf = { v, t: now };
    e.preventDefault(); setSelFret(v); return;
  }
  _fretBuf = null;
  if (k === "ArrowUp" || k === "ArrowDown"){ e.preventDefault(); const d = k === "ArrowUp" ? 1 : -1; if (e.shiftKey) nudgeSelFret(d); else moveSelString(d); return; }
  if (k === "ArrowLeft" || k === "ArrowRight"){ e.preventDefault(); stepSel(k === "ArrowRight" ? 1 : -1); return; }
  if (k === "Delete" || k === "Backspace"){ e.preventDefault(); deleteSel(); return; }
  if (k === "Escape"){ clearTabSel(); render(); }
}
function updateDraft(el){
  const d = ui.instMgr.draft; if (!d) return;
  const f = el.dataset.im, i = +el.dataset.i;
  if (f === "name") d.name = el.value;
  else if (f === "tuning") d.tuning = el.value;
  else if (f === "ckind") d.controls[i].kind = el.value;
  else if (f === "cname") d.controls[i].name = el.value;
  else if (f === "cpos") d.controls[i].pos = el.value;
}
function onInput(e){
  const el = e.target;
  if (el.dataset.im){ updateDraft(el); return; }
  if (el.dataset.sbind || el.dataset.dbind || el.dataset.lbind || el.dataset.band){ applySbind(el, false); return; }
  const b = el.dataset.bind;
  if (b) applyBind(b, el.dataset.id, el.value, false);
}
function onChange(e){
  const el = e.target, a = el.dataset.action;
  if (el.dataset.im){ updateDraft(el); return; }
  // structure edits: render after focus has moved, so tabbing through a row keeps going
  if (el.dataset.sbind){ applySbind(el, false); setTimeout(render, 0); return; }
  if (el.dataset.bind === "song.bpm" || el.dataset.bind === "song.sig"){ applyBind(el.dataset.bind, null, el.value, false); setTimeout(render, 0); return; }
  if (el.dataset.dbind || el.dataset.lbind || el.dataset.band){ applySbind(el, false); setTimeout(render, 0); return; }
  if (a === "def-link"){
    const d = currentSong().defs.find(x => x.id === el.dataset.id);
    if (d && el.value){ const [t, p] = el.value.split("|"); if (!d.links.some(l => l.t === t && l.p === p)) d.links.push({ t, p }); persist(); }
    render(); return;
  }
  if (a === "sec-def"){
    const s = currentSong(), e2 = s.structure.find(x => x.id === el.dataset.id); if (!e2) return;
    if (el.value === "__new"){ const d = newDef(s, ""); e2.def = d.id; ui.defOpen = d.id; persist(); render(); const n = app.querySelector(`[data-dbind="name"][data-id="${d.id}"]`); if (n) n.focus(); return; }
    e2.def = el.value; persist(); render(); return;
  }
  if (a === "select-song"){ DB.activeSongId = el.value; ui.trackId=null; ui.partId=null; persist(); render(); return; }
  if (a === "tuning-preset"){
    const t = currentTrack(); const preset = INST(t.instrument).presets[el.value];
    if (preset){ t.tuning = [...preset]; persist(); render(); } return;
  }
  if (a === "add-effect"){
    const p = findPart(el.dataset.id); if (p && el.value){ p.effects = p.effects ? p.effects + ", " + el.value : el.value; persist(); render(); }
    return;
  }
  if (a === "seqno"){ setSeqNo(el.dataset.id, el.value); return; }
  if (a === "tfret-set"){ const f = parseInt(el.value, 10); if (!isNaN(f)) setSelFret(f); else render(); return; }
  if (a === "add-track"){ if (el.value){ const t = newTrack(el.value); currentSong().tracks.push(t); ui.trackId = t.id; ui.partId = t.parts[0].id; ui.picker.controls = {}; clearTabSel(); persist(); render(); } return; }
  if (a === "xlate-inst"){ ui.xlate.inst = el.value; ui.xlate.preset = Object.keys(INST(el.value).presets)[0]; render(); return; }
  if (a === "xlate-preset"){ ui.xlate.preset = el.value; return; }
  if (el.dataset.bind) applyBind(el.dataset.bind, el.dataset.id, el.value, true);
}
function onFile(e){
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { importSong(JSON.parse(r.result)); } catch(err){ alert("Could not read that file."); } fileInput.value=""; };
  r.readAsText(f);
}

function onDblClick(e){
  const el = e.target.closest('td[data-action="fret"]');
  if (!el) return;
  const note = ui.picker.notes.find(nt => nt.string === +el.dataset.string && nt.fret === +el.dataset.fret);
  if (note){ removeNote(note.id); render(); }
}

app.addEventListener("click", onClick);
app.addEventListener("dblclick", onDblClick);
document.addEventListener("keydown", onKeyDown);
app.addEventListener("pointerdown", onPointerDown);
app.addEventListener("input", onInput);
app.addEventListener("change", onChange);
fileInput.addEventListener("change", onFile);
window.addEventListener("hashchange", openShared);
render();
openShared();
