import * as THREE from "three";
import { buildStation } from "./world.js";
import { UI } from "./ui.js";
import { loadSave, writeSave } from "./save.js";
import { AudioDirector } from "./audio.js";
import "./style.css";

const ui = new UI();
const audio = new AudioDirector();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 420);
camera.position.set(0, 1.7, 5);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.querySelector("#app").prepend(renderer.domElement);
const hemi = new THREE.HemisphereLight("#78818b", "#111316", 1.2); scene.add(hemi);
const flashlight = new THREE.SpotLight("#e5e8d5", 55, 24, Math.PI/8, 0.45, 1.2);
flashlight.position.set(0, 1.6, 0); flashlight.target.position.set(0,1.4,-4); camera.add(flashlight, flashlight.target); scene.add(camera);
const { door, silhouette, platformLamps, encounters, bedSpawnPoints, finalTrain, escapeHazards } = buildStation(scene);
silhouette.visible = false;
encounters.forEach(item => { item.actor.visible = false; });

const settings = { mode:localStorage.getItem("platform-zero-mode")||"normal", quality:localStorage.getItem("platform-zero-quality")||"high", sensitivity:Number(localStorage.getItem("platform-zero-sensitivity")||16), subtitles:localStorage.getItem("platform-zero-subtitles")!=="false", vibration:localStorage.getItem("platform-zero-vibration")!=="false" };
const state = { started:false, fuses:[], battery:100, light:true, power:false, locker:false, key:false, chapter:1, objective:0, unlocked:false, chapterComplete:false, seenFigure:false, encounters:[], chapter2Clues:[], chapter2Complete:false, tvClueHeard:false, signalMapRead:false, trainPlateRead:false, chapter3Complete:false, introSeen:false, notebook:["12 July — the station clock stopped at 12:07 AM."], items:[] };
let saved = loadSave();
if (saved) Object.assign(state, saved);
if(!Array.isArray(state.storyClues))state.storyClues=[];if(!Array.isArray(state.puzzleSteps))state.puzzleSteps=[];if(!Array.isArray(state.chapter2Clues))state.chapter2Clues=[];if(!Array.isArray(state.fuses))state.fuses=[];if(!Array.isArray(state.encounters))state.encounters=[];if(!Array.isArray(state.items))state.items=[];if(!Array.isArray(state.notebook))state.notebook=["12 July — the station clock stopped at 12:07 AM."];if(!Number.isFinite(state.escapeElapsed))state.escapeElapsed=0;if(!Number.isFinite(state.escapeStage))state.escapeStage=0;if(!Number.isFinite(state.escapeMistakes))state.escapeMistakes=0;if(!state.day)state.day=1;if(!Number.isFinite(state.deaths))state.deaths=0;

// Each fresh investigation gets a different clue layout. The layout is saved
// with the checkpoint, so Continue restores the exact same clue positions.
const clueSpawnSlots = [
  [-40, .24, -72], [-20, .24, -92], [0, .24, -112],
  [20, .24, -132], [40, .24, -152], [-40, .24, -172],
  [-20, .24, -192], [0, .24, -82], [20, .24, -102],
  [40, .24, -182], [-20, .24, -152], [20, .24, -192]
];
function makeClueLayout() {
  const slots = clueSpawnSlots.slice();
  for (let i=slots.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [slots[i],slots[j]]=[slots[j],slots[i]];
  }
  return { ticket:slots[0], tag:[slots[1][0],.68,slots[1][2]], photo:[slots[2][0],.28,slots[2][2]] };
}
if (!state.clueLayout) state.clueLayout = makeClueLayout();
function applyClueLayout() {
  for (const id of ["ticket","tag","photo"]) {
    const object=scene.getObjectByName("chapter2-"+(id==="tag"?"luggage-tag":id==="photo"?"photograph":"ticket"));
    const position=state.clueLayout?.[id];
    if(object && Array.isArray(position) && position.length===3) object.position.set(...position);
  }
}
applyClueLayout();
for (const id of state.fuses) { const fuse = scene.getObjectByName("fuse-"+id); if (fuse) fuse.visible=false; }
if (state.unlocked) door.visible=false;
if (state.seenFigure) silhouette.visible=true;
if (Array.isArray(state.encounters)) state.encounters.forEach(id => { const item=encounters.find(entry=>entry.id===id); if(item) item.actor.visible=false; });
if (state.power) platformLamps.forEach(lamp => { lamp.intensity=34; lamp.distance=13; });
scene.traverse(o=>{if(o.userData.interact==="story-clue")o.visible=state.chapter>=o.userData.storyChapter&&!state.storyClues.includes(o.userData.storyId);if(o.userData.interact==="final-escape")o.visible=state.chapter>=8&&!state.completed;
    if(o.userData.interact==="story-step")o.visible=o.userData.storyChapter===state.chapter&&!state.puzzleSteps.includes(o.userData.stepId);});
scene.traverse(o => { if (o.name.startsWith("chapter2-") || o.name==="passenger-board-header") o.visible = state.chapter >= 2; if (o.userData.interact==="clue2-item" && state.chapter2Clues.includes(o.userData.clueId)) o.visible=false; });
let yaw = 0, pitch = 0, velocity = new THREE.Vector3(), keys = {}, locked = false, last = performance.now(), toastCooldown = 0, fearUntil=0, fearPower=0;
const raycaster = new THREE.Raycaster();
const blockers = [];
scene.traverse(o => { if (o.isMesh && !o.userData.interact && !["railway calendar","railway notice","fluorescent fixture"].includes(o.name)) blockers.push(o); });
const clock = new THREE.Clock();
function save() {
  const ok=writeSave({ ...state, notebook:state.notebook, items:state.items });
  if(ok){saved={...state};ui.toast("Checkpoint saved.");}
  else ui.toast("Checkpoint could not be saved on this device.");
  return ok;
}
function syncProgressVisibility(){
  scene.traverse(o=>{
    if(o.userData.interact==="story-clue")o.visible=state.chapter>=o.userData.storyChapter&&!state.storyClues.includes(o.userData.storyId);
    if(o.userData.interact==="final-escape")o.visible=state.chapter>=8&&!state.completed;
    if(o.userData.interact==="story-step")o.visible=o.userData.storyChapter===state.chapter&&!state.puzzleSteps.includes(o.userData.stepId);
    if(o.name.startsWith("chapter2-")||o.name==="passenger-board-header"){
      o.visible=state.chapter>=2;
      if(o.userData.interact==="clue2-item"&&state.chapter2Clues.includes(o.userData.clueId))o.visible=false;
    }
  });
  if(state.unlocked)door.visible=false;
  if(state.seenFigure)silhouette.visible=true;
  if(finalTrain){finalTrain.visible=!!state.escapeSequence;if(!state.escapeSequence&&!state.completed)finalTrain.position.set(0,0,-224);}
  if(escapeHazards)escapeHazards.visible=!!state.escapeSequence;
  encounters.forEach(e=>{e.actor.visible=false;e.dangerUntil=0;e.hideAt=0;});
}
syncProgressVisibility();
function updateObjective() {
  const names=["","THE LAST TRAIN","THE SILENT WAITING ROOM","THE SIGNAL ROOM","THE COACH WITHOUT A NUMBER","BENEATH THE FOOTBRIDGE","THE 12:07 LOOP","THE PLATFORM ZERO MANIFEST","THE LAST ANNOUNCEMENT"];
  document.querySelector("#chapter-label").textContent=state.completed?"ESCAPED — PLATFORM ZERO":`DAY ${state.day||1}/5 • CLUE ${Math.min(state.chapter,8)}/8 — ${names[Math.min(state.chapter,8)]}`;const life=document.querySelector("#day-counter");if(life)life.textContent=`DAY ${state.day||1} / 5 • BED ${state.day||1} / 5`;
  const text = state.chapter >= 3 ? (state.chapter3Complete ? "Clue 3 complete — the S-0 carriage is connected to the blocked Line 0. Search for the next record." : state.tvClueHeard ? (state.signalMapRead ? "Signal grid points to the abandoned S-0 carriage. Inspect its number plate." : "Inspect the signal grid map in the control room.") : "Play the CRT television in the signal control room to reveal the third clue.") : state.chapter >= 2 ? (state.chapter2Complete ? "Chapter 2 complete — proceed to the signal control room." : state.chapter2Clues.length < 3 ? "Search the waiting room for three passenger traces ("+state.chapter2Clues.length+"/3)." : "Inspect the unclaimed-property board and identify the missing passenger.") : state.chapterComplete ? "Chapter 1 complete — the last announcement has begun." : !state.power ? "Find three fuses and restore emergency electricity." : !state.locker ? "Find the office locker and discover the rusty key." : !state.unlocked ? "Unlock the station-master office." : "Enter the office and inspect the station duty log.";
  if(state.chapter>=4&&state.chapter<=8){const required={4:["coach-seal","coach-register"],5:["bridge-hatch","bridge-wheel"],6:["clock-relay","timetable-board"],7:["manifest-stamp","platform-speaker"],8:["reel-switch","reel-tuner"]}[state.chapter];const count=required.filter(id=>state.puzzleSteps.includes(id)).length;ui.objective("Investigate "+names[state.chapter]+": complete both checks ("+count+"/2), then inspect the record.");}else if(state.completed)ui.objective("You escaped Platform Zero. The last announcement has ended.");else ui.objective(text);
}
function applyGraphics() {
  const profile={
    low:{ratio:Math.min(devicePixelRatio,.85),anisotropy:1,shadows:false},
    medium:{ratio:Math.min(devicePixelRatio,1.25),anisotropy:4,shadows:false},
    high:{ratio:Math.min(devicePixelRatio,2),anisotropy:renderer.capabilities.getMaxAnisotropy(),shadows:true}
  }[settings.quality] || {ratio:Math.min(devicePixelRatio,2),anisotropy:renderer.capabilities.getMaxAnisotropy(),shadows:true};
  renderer.setPixelRatio(profile.ratio);
  renderer.shadowMap.enabled=profile.shadows;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  scene.traverse(o=>{
    const materials=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);
    for(const material of materials){
      for(const key of ["map","emissiveMap","roughnessMap","metalnessMap","normalMap","aoMap"]){
        const texture=material[key];
        if(texture){texture.anisotropy=profile.anisotropy;texture.minFilter=settings.quality==="low"?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=settings.quality!=="low";texture.needsUpdate=true;}
      }
    }
  });
  renderer.setSize(innerWidth,innerHeight);
}
function enterLandscape() {
  const root=document.documentElement;
  if(root.requestFullscreen) root.requestFullscreen().then(()=>screen.orientation?.lock?.("landscape")?.catch(()=>{})).catch(()=>{});
  else screen.orientation?.lock?.("landscape").catch(()=>{});
}
function say(line, duration=4200) {
  if(!settings.subtitles) return;
  const box=document.querySelector("#dialogue");
  document.querySelector("#dialogue-text").textContent=line;
  box.classList.remove("hidden"); clearTimeout(box._timer);
  box._timer=setTimeout(()=>box.classList.add("hidden"),duration);
}
function start() { state.started = true; if(!state.day)state.day=1; applyGraphics(); enterLandscape(); audio.start(); ui.showGame(); updateObjective(); renderer.domElement.requestPointerLock?.(); if (!state.introSeen) { state.introSeen=true; say("Abhi: Yeh Motihari Junction hi hai… lekin itni raat ko yahan koi kaise ho sakta hai?",6500); ui.openPanel("The Last Train","CHAPTER 1 — PROLOGUE","<p>12:07 AM. The last train was supposed to pass through Motihari Junction.</p><p>You woke on a cold platform with no memory of arriving. The station clock is frozen. The ticket windows are shut. Somewhere beyond the tracks, a public-address speaker clicks on.</p><blockquote>“Attention, passengers. The last service is delayed. Please remain on the platform.”</blockquote><p>Find the first clue hidden in the station. Motihari Junction is familiar, but tonight its platforms do not obey the rules you know. Do not follow any voice that calls you by name.</p>"); } save(); }
document.querySelector("#new-game").onclick = () => { localStorage.removeItem("platform-zero-save-v1"); Object.assign(state,{started:false,fuses:[],battery:100,light:true,power:false,locker:false,key:false,chapter:1,objective:0,unlocked:false,chapterComplete:false,seenFigure:false,encounters:[],chapter2Clues:[],chapter2Complete:false,tvClueHeard:false,signalMapRead:false,trainPlateRead:false,chapter3Complete:false,day:1,deaths:0,completed:false,storyClues:[],puzzleSteps:[],escapeSequence:false,escapeElapsed:0,escapeStage:0,escapeMistakes:0,escapePromptUntil:0,introSeen:false,clueLayout:makeClueLayout(),notebook:["12 July — the station clock stopped at 12:07 AM."],items:[]}); applyClueLayout();syncProgressVisibility(); camera.position.set(...bedSpawnPoints[0]); start(); };
document.querySelector("#continue-game").onclick = () => {
  const checkpoint=loadSave();
  if(!checkpoint){ui.toast("No checkpoint found. Choose New Game.");return;}
  if(checkpoint.completed){ui.openPanel("Beyond Platform Zero","ESCAPE COMPLETE","<p>This checkpoint has already completed the journey.</p><p class=\"feedback\">YOU ESCAPED PLATFORM ZERO</p>");return;}
  saved=checkpoint;Object.assign(state,checkpoint);
  if(!Array.isArray(state.storyClues))state.storyClues=[];
  if(!Array.isArray(state.chapter2Clues))state.chapter2Clues=[];
  if(!Array.isArray(state.fuses))state.fuses=[];
  if(!Array.isArray(state.encounters))state.encounters=[];
  if(!Array.isArray(state.items))state.items=[];
  if(!Array.isArray(state.notebook))state.notebook=[];
  if(!Array.isArray(state.storyClues))state.storyClues=[];
  if(!Array.isArray(state.puzzleSteps))state.puzzleSteps=[];
  if(!Array.isArray(state.chapter2Clues))state.chapter2Clues=[];
  if(!Array.isArray(state.encounters))state.encounters=[];
  if(!Array.isArray(state.items))state.items=[];
  if(!Number.isFinite(state.escapeElapsed))state.escapeElapsed=0;
  if(!Number.isFinite(state.escapeStage))state.escapeStage=0;
  if(!Number.isFinite(state.escapeMistakes))state.escapeMistakes=0;
  state.escapePromptUntil=0;
  if(!state.day)state.day=1;
  if(!state.clueLayout)state.clueLayout=makeClueLayout();
  applyClueLayout();syncProgressVisibility();
  for(const id of state.fuses){const fuse=scene.getObjectByName("fuse-"+id);if(fuse)fuse.visible=false;}
  if(state.power)platformLamps.forEach(lamp=>{lamp.intensity=34;lamp.distance=13;});
  camera.position.set(...bedSpawnPoints[Math.min(4,(state.day||1)-1)]);
  if(state.escapeSequence){
    const train=scene.getObjectByName("final escape train");
    const speed=settings.mode==="hard"?5.2:settings.mode==="medium"?4.7:4.2;
    state.escapeElapsed=Number(state.escapeElapsed)||0;
    if(train){train.visible=true;train.position.z=Math.min(-170,-224+state.escapeElapsed*speed);camera.position.set(train.position.x,3.85,train.position.z+1.2);}
  }
  updateObjective();start();
};
document.querySelector("#resume").onclick = () => { ui.pause.classList.add("hidden"); renderer.domElement.requestPointerLock?.(); };
document.querySelector("#save").onclick = save;
document.querySelector("#to-menu").onclick = () => { save(); ui.showMenu(); ui.pause.classList.add("hidden"); document.exitPointerLock?.(); };
document.querySelector("#panel-close").onclick = () => ui.closePanel();
document.querySelector("#open-settings").onclick=()=>document.querySelector("#settings-panel").classList.remove("hidden");
document.querySelector("#settings-close").onclick=()=>document.querySelector("#settings-panel").classList.add("hidden");
document.querySelector("#settings-save").onclick=()=>{settings.quality=document.querySelector("#graphics-quality").value;settings.sensitivity=Number(document.querySelector("#look-sensitivity").value);settings.subtitles=document.querySelector("#show-subtitles").checked;settings.vibration=document.querySelector("#vibration").checked;Object.entries({mode:settings.mode,quality:settings.quality,sensitivity:settings.sensitivity,subtitles:settings.subtitles,vibration:settings.vibration}).forEach(([k,v])=>localStorage.setItem("platform-zero-"+k,v));applyGraphics();document.querySelector("#settings-panel").classList.add("hidden");ui.toast("Settings saved.");};
const modeText={normal:"Balanced exploration and atmospheric scares.",medium:"More frequent encounters, stronger tension and harder exploration.",hard:"Unpredictable scares, limited flashlight power and the toughest experience."};
document.querySelectorAll("[data-mode]").forEach(b=>{b.classList.toggle("active",b.dataset.mode===settings.mode);b.onclick=()=>{settings.mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x===b));document.querySelector("#mode-description").textContent=modeText[settings.mode];localStorage.setItem("platform-zero-mode",settings.mode);};});
document.querySelector("#graphics-quality").value=settings.quality;document.querySelector("#look-sensitivity").value=settings.sensitivity;document.querySelector("#sensitivity-value").value=settings.sensitivity;document.querySelector("#look-sensitivity").addEventListener("input",e=>document.querySelector("#sensitivity-value").value=e.target.value);document.querySelector("#show-subtitles").checked=settings.subtitles;document.querySelector("#vibration").checked=settings.vibration;document.querySelector("#mode-description").textContent=modeText[settings.mode]||modeText.normal;
document.querySelector("#lock-close").onclick = () => ui.closeLock();
document.querySelector("#lock-submit").onclick = () => {
  const value = document.querySelector("#lock-code").value;
  const feedback = document.querySelector("#lock-feedback");
  if (value === "1207") { state.locker = true; state.key = true; state.items.push("Rusty station key","Kabir photograph","Station map"); state.notebook.push("Locker code: 1207 — the railway calendar reads 12 July."); feedback.textContent = "CLICK. The locker opens."; ui.toast("Rusty key collected."); ui.closeLock(); updateObjective(); save(); }
  else { audio.error(); feedback.textContent = "The mechanism refuses to turn."; }
};
document.addEventListener("keydown", e => {
  keys[e.code] = true;
  if(state.escapeSequence&&(e.code==="Space"||e.code==="KeyE")){e.preventDefault();escapeAction();}
  if (e.code === "Escape" && state.started) { ui.pause.classList.toggle("hidden"); document.exitPointerLock?.(); }
  if (e.code === "KeyF") toggleLight();
  if (e.code === "KeyE" && !state.escapeSequence) interact();
  if (e.code === "KeyI") showInventory();
  if (e.code === "KeyJ") showNotebook();
});
document.addEventListener("keyup", e => keys[e.code] = false);
document.addEventListener("mousemove", e => { if (document.pointerLockElement === renderer.domElement && !ui.isOverlayOpen()) look(e.movementX,e.movementY); });
renderer.domElement.addEventListener("click", () => { if (state.started && !ui.isOverlayOpen() && !ui.isTouch) renderer.domElement.requestPointerLock?.(); });
function look(dx,dy) { yaw -= dx*(settings.sensitivity/2600); pitch -= dy*(settings.sensitivity/2600); pitch = THREE.MathUtils.clamp(pitch,-1.25,1.25); camera.rotation.set(pitch,yaw,0,"YXZ"); }
function toggleLight() { state.light = !state.light; flashlight.visible = state.light && state.battery > 0; ui.toast(state.light ? "Flashlight on." : "Flashlight off."); }
function showInventory() { ui.openPanel("Inventory","COLLECTED OBJECTS",state.items.length ? "<ul>"+state.items.map(x=>"<li>"+x+"</li>").join("")+"</ul>" : "<p>Your inventory is empty.</p>"); }
function showNotebook() { ui.openPanel("Investigation notebook","RECORDED CLUES","<ul>"+state.notebook.map(x=>"<li>"+x+"</li>").join("")+"</ul>"); }
function interact() {
  if(state.escapeSequence){escapeAction();return;}
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const hits = raycaster.intersectObjects(scene.children,true).filter(h=>h.object.userData.interact);
  if (!hits.length || hits[0].distance > 3.2) return;
  const obj = hits[0].object, type = obj.userData.interact;
  if (type === "fuse") {
    const id = obj.userData.fuseId;
    if (!state.fuses.includes(id)) { state.fuses.push(id); audio.pickup(); state.items.push("Electrical fuse "+id); state.notebook.push("Fuse "+id+" recovered from Platform 1."); obj.visible=false; say("Abhi: Ek fuse mil gaya. Bas… yeh awaaz kahan se aayi?"); ui.toast("Fuse collected ("+state.fuses.length+"/3)."); save(); }
  } else if (type === "calendar") {
    state.notebook.push("Wall calendar: 12 JULY — NIGHT DUTY. The four digits may matter.");
    ui.openPanel("Wall calendar","FOUND CLUE","<p>The paper is curled at the edges. One date has been circled in red:</p><blockquote>12 JULY — NIGHT DUTY</blockquote><p>The station clock is frozen at 12:07.</p>");
  } else if (type === "fuseboard") {
    if (state.fuses.length < 3) ui.toast("The board needs three fuses.");
    else if (!state.power) { state.power=true; platformLamps.forEach(lamp => { lamp.intensity=34; lamp.distance=13; }); audio.power(); state.notebook.push("Emergency power restored. The platform lights wake one by one."); ui.toast("Emergency power restored."); updateObjective(); save(); }
    else ui.toast("The emergency board is already active.");
  } else if (type === "locker") {
    if (!state.power) ui.toast("The locker keypad has no power.");
    else if (!state.locker) ui.openLock();
    else ui.toast("The locker is empty.");
  } else if (type === "office-door") {
    if (!state.key) ui.toast("Locked. Find the rusty key in the station locker.");
    else { door.visible = false; ui.toast("The station office door swings inward."); state.unlocked=true; state.notebook.push("The station-master office is open. A duty log lies on the desk."); updateObjective(); save(); }
  } else if (type === "signal-tv") {
    if (state.chapter < 3) { ui.toast("The television has no signal. The signal room clue is not active yet."); return; }
    if (state.tvClueHeard) { ui.toast("The CRT is dead again. Only a faint electrical hum remains."); return; }
    state.tvClueHeard=true;
    const screen=obj.material;
    screen.emissive.set("#3a7772");screen.emissiveIntensity=1.5;
    audio.tvBroadcast();
    say("TV: …platform zero… signal block… 12:07… do not let the train depart…",8500);
    state.notebook.push("Signal-room television: a broken broadcast repeated Platform Zero, signal block and 12:07. The screen went black immediately after.");
    state.items.push("Recorded signal-room broadcast");
    ui.toast("A broken railway broadcast crackles through the CRT.");
    save();
    setTimeout(()=>{screen.emissive.set("#102426");screen.emissiveIntensity=.18;audio.tvOff();say("Abhi: TV apne aap band ho gaya… par signal block ka matlab kya hai?",5200);},7200);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const spoken=new SpeechSynthesisUtterance("Attention. Platform zero. Signal block twelve zero seven. Do not let the train depart.");
      spoken.rate=.78;spoken.pitch=.62;spoken.volume=.72;
      window.speechSynthesis.speak(spoken);
      setTimeout(()=>window.speechSynthesis.cancel(),6500);
    }
  } else if (type === "signal-map") {
    if (state.chapter < 3 || !state.tvClueHeard) { ui.toast("The signal grid is meaningless until the broadcast is recorded."); return; }
    if (!state.signalMapRead) {
      state.signalMapRead=true;
      state.notebook.push("Signal grid: Line 0 is marked BLOCKED. A hand-drawn route points to the withdrawn S-0 carriage in the far parcel yard.");
      say("Abhi: Line zero… yeh route us purani train tak ja raha hai.");
      ui.openPanel("Signal Grid","CLUE 3 — SIGNAL TRACE","<p>The dusty board shows a route marked <b>LINE 0 — BLOCKED</b>. A red pencil line ends at the withdrawn S-0 carriage in the far yard.</p><p class='feedback'>NEXT: INSPECT THE S-0 CARRIAGE</p>");
      updateObjective(); save();
    } else ui.toast("The red route ends at the withdrawn S-0 carriage.");
  } else if (type === "train-plate") {
    if (state.chapter < 3 || !state.signalMapRead) { ui.toast("The carriage plate means nothing until you trace the signal grid."); return; }
    if (!state.chapter3Complete) {
      state.trainPlateRead=true; state.chapter3Complete=true; state.chapter=4;syncProgressVisibility();scene.traverse(o=>{if(o.userData.interact==="story-clue"&&o.userData.storyChapter===4)o.visible=true;});
      state.notebook.push("Clue 3 solved: the S-0 carriage was withdrawn from service but remains tied to the impossible Line 0 signal.");
      state.items.push("S-0 carriage identification");
      audio.announcement(); say("Abhi: Yeh train service se hata di gayi thi… phir signal kisne bheja?",6500);
      ui.openPanel("The Coach Without a Number","CLUE 3 — COMPLETE","<p>The S-0 plate matches the impossible signal route. The carriage should not exist on any active railway record.</p><blockquote>LINE 0 — BLOCKED / COACH S-0 — WITHDRAWN</blockquote><p>Inside the carriage, something knocks three times. The next investigation begins.</p><p class='feedback'>CLUE 3 COMPLETE</p>");
      updateObjective(); save();
    } else ui.toast("The S-0 carriage record is already solved.");

  } else if(type==="story-step"){
    const ch=obj.userData.storyChapter,id=obj.userData.stepId;
    if(ch!==state.chapter){ui.toast("This investigation is not active yet.");return;}
    // Each location has a deliberate evidence order: establish the clue first,
    // then perform the physical check it points to.
    const prerequisites={
      "coach-register":"coach-seal",
      "bridge-wheel":"bridge-hatch",
      "clock-relay":"timetable-board",
      "manifest-stamp":"platform-speaker",
      "reel-tuner":"reel-switch"
    };
    const prerequisite=prerequisites[id];
    if(prerequisite&&!state.puzzleSteps.includes(prerequisite)){
      const hints={
        "coach-register":"The broken seal must be documented before checking the register.",
        "bridge-wheel":"Locate and inspect the hatch before trying its locking wheel.",
        "clock-relay":"Read the repeated 12:07 timetable pattern before tracing the relay.",
        "manifest-stamp":"Listen to the platform speaker for the missing number before checking the stamp.",
        "reel-tuner":"Restore the reel deck power before tuning its frequency."
      };
      ui.toast(hints[id]);say("Abhi: "+hints[id],4200);return;
    }
    if(!state.puzzleSteps.includes(id)){
      state.puzzleSteps.push(id);obj.visible=false;
      const soundKind=({ "coach-seal":"metal","coach-register":"metal","bridge-hatch":"metal","bridge-wheel":"metal","clock-relay":"relay","timetable-board":"speaker","manifest-stamp":"metal","platform-speaker":"speaker","reel-switch":"reel","reel-tuner":"reel" })[id]||"metal";
      if(id==="reel-switch")audio.power();
      audio.investigation(soundKind);
      const evidence={
        "coach-seal":["Broken coach seal","The seal is split from the inside. Its stamped number is S-0, but the inspection sheet says the carriage was sealed before the station closed.","Abhi: Is seal ko bahar se nahi toda gaya… andar se kisi ne khola tha."],
        "coach-register":["S-0 carriage register","The carbon copy lists seat 07 twice. One entry is crossed out, then rewritten in fresh ink: K.R. — NOT DEPARTED.","Abhi: Ek hi seat par do naam… aur dono mein se koi train se gaya hi nahi."],
        "bridge-hatch":["Maintenance hatch","Fresh dust marks surround the hatch. Three shallow knocks answer from below, then stop as soon as the platform speaker clicks.","Abhi: Neeche koi hai… ya phir yeh awaaz kahin aur se aa rahi hai?"],
        "bridge-wheel":["Sub-platform locking wheel","The wheel turns only after the hatch is inspected. Beneath it, an old maintenance plate points toward a passage marked LINE 0.","Abhi: Platform ke neeche bhi Line Zero ka raasta hai."],
        "clock-relay":["12:07 relay cabinet","The relay is warm although its power feed is disconnected. Its indicator repeats the same short pulse every time the station clock reaches 12:07.","Abhi: Bijli band hai, phir bhi relay chal raha hai. Yeh mumkin nahi."],
        "timetable-board":["Timetable loop","Every cancelled service has been overwritten with 12:07. The final row lists a departure with no destination and no train number.","Abhi: Yeh timetable kisi train ka intezaar nahi kar raha… kisi ke aane ka kar raha hai."],
        "manifest-stamp":["Passenger manifest stamp","The final stamp is dated tomorrow. The passenger line is filled in with ABHI, although the ink is still wet.","Abhi: Mera naam… kal ki tareekh mein kaise likha hai?"],
        "platform-speaker":["Platform speaker recording","A missing passenger number repeats between bursts of static: coach S-0, seat 07. A second voice warns the listener not to answer the next announcement.","Abhi: Agar speaker mera naam le… toh mujhe jawaab nahi dena hai."],
        "reel-switch":["Announcement reel power","The reel motor starts without a connected mains cable. A strip of paper feeds out, carrying the words: FINAL SERVICE — ONE PASSENGER ONLY.","Abhi: Yeh recording mere aane se pehle hi mere baare mein jaanti thi."],
        "reel-tuner":["Announcement reel frequency","The dial settles at 12:07. The recording clears: the train roof is the only route beyond Platform Zero, but the signal gantry is still active.","Abhi: Aakhri announcement… aur aakhri raasta bhi mil gaya."]
      }[id]||["Evidence recorded",obj.userData.stepDescription,"Abhi: "+obj.userData.stepDescription];
      state.notebook.push(evidence[1]);
      say(evidence[2],5200);
      const required={4:["coach-seal","coach-register"],5:["bridge-hatch","bridge-wheel"],6:["clock-relay","timetable-board"],7:["manifest-stamp","platform-speaker"],8:["reel-switch","reel-tuner"]}[ch];
      const done=required.filter(step=>state.puzzleSteps.includes(step)).length;
      ui.toast("Investigation checks completed ("+done+"/2).");
      if(done===2){
        const clue=scene.getObjectByName("story clue "+ch);
        if(clue)clue.visible=true;
        ui.openPanel("Investigation updated","TWO CHECKS COMPLETE","<p>"+evidence[1]+"</p><p>Both records now agree. The main evidence marker has appeared nearby. Return to it to connect the clue.</p><p class='feedback'>MAIN RECORD UNLOCKED</p>");
      }else{
        ui.openPanel(evidence[0],"EVIDENCE RECORDED","<p>"+evidence[1]+"</p><p class='feedback'>ONE MORE INVESTIGATION CHECK REQUIRED</p>");
      }
      updateObjective();save();
    }
  } else if(type==="story-clue"){
    const ch=obj.userData.storyChapter,id=obj.userData.storyId;
    if(ch!==state.chapter){ui.toast("This record is not active yet.");return;}
    const required={4:["coach-seal","coach-register"],5:["bridge-hatch","bridge-wheel"],6:["clock-relay","timetable-board"],7:["manifest-stamp","platform-speaker"],8:["reel-switch","reel-tuner"]}[ch];
    if(required&&!required.every(step=>state.puzzleSteps.includes(step))){ui.toast("Complete both investigation checks before reading this record.");return;}
    if(!state.storyClues.includes(id)){
      state.storyClues.push(id);obj.visible=false;state.notebook.push(obj.userData.storyDescription);state.items.push(obj.userData.storyTitle);audio.announcement();say("Abhi: "+obj.userData.storyDescription,6000);
      if(ch===8){
        ui.openPanel("The Last Announcement","CLUE 8 — COMPLETE","<p>The reel contains Abhi's voice. A train engine starts in the far yard. The departure lever is now active.</p><p class='feedback'>FINAL ESCAPE UNLOCKED</p>");
        const train=scene.getObjectByName("final escape train");if(train)train.visible=true;
      } else {
        state.chapter=ch+1;
        syncProgressVisibility();
        scene.traverse(o=>{if(o.userData.interact==="story-step")o.visible=o.userData.storyChapter===state.chapter&&!state.puzzleSteps.includes(o.userData.stepId);if(o.userData.interact==="story-clue"&&o.userData.storyChapter===state.chapter&&!state.storyClues.includes(o.userData.storyId))o.visible=false;if(o.userData.interact==="final-escape"&&state.chapter>=8)o.visible=true;});
        ui.openPanel(obj.userData.storyTitle,"CLUE "+ch+" — COMPLETE","<p>"+obj.userData.storyDescription+"</p><p class='feedback'>NEXT INVESTIGATION ACTIVE</p>");
      }
      updateObjective();save();
    }
  } else if(type==="final-escape"){
    if(state.chapter<8||!state.storyClues.includes("announcement-reel")){ui.toast("Recover the final announcement reel first.");return;}
    state.escapeSequence=true;state.started=true;state.escapeElapsed=0;state.escapeStage=0;state.escapeMistakes=0;state.escapePromptUntil=0;
    const train=scene.getObjectByName("final escape train");if(train)train.visible=true;
    if(escapeHazards)escapeHazards.visible=true;
    ui.closePanel();ui.toast("Abhi climbs onto the moving train roof. Hold on!");
    say("Abhi: Train chal padi! Mujhe upar chadhna hoga… ab peeche nahi dekhna!",5000);
    save();
  } else if (type === "clue2-item") {
    if (state.chapter < 2) { ui.toast("This clue is not part of the current investigation."); return; }
    const id=obj.userData.clueId;
    if (!state.chapter2Clues.includes(id)) {
      state.chapter2Clues.push(id); obj.visible=false; audio.pickup();
      const clueText={ticket:"A torn ticket: MOTIHARI → UNKNOWN, passenger initials K.R.",tag:"A luggage tag stamped COACH S-0 and seat 07.",photo:"A faded family photograph. One passenger's face has been scratched out."}[id];
      state.notebook.push(clueText); state.items.push(({ticket:"Torn passenger ticket",tag:"Unclaimed luggage tag",photo:"Faded passenger photograph"})[id]);
      say(({ticket:"Abhi: Is ticket par destination hi nahi hai… sirf K.R. likha hai.",tag:"Abhi: Coach S-0? Aisa coach is station par kabhi nahi dekha.",photo:"Abhi: Tasveer mein kisi ka chehra mita diya gaya hai… kyun?"})[id]); ui.toast("Passenger trace found ("+state.chapter2Clues.length+"/3)."); updateObjective(); save();
    }
  } else if (type === "clue2-board") {
    if (state.chapter < 2) { ui.toast("The board is covered in dust."); return; }
    if (state.chapter2Clues.length < 3) ui.toast("Three passenger traces are needed. Keep searching.");
    else if (state.chapter2Complete) ui.toast("The passenger record is already complete.");
    else {
      state.chapter2Complete=true; state.chapter=3; state.notebook.push("Waiting-room clue solved: the missing passenger was listed for Coach S-0, seat 07. The initials K.R. match the photograph.");
      audio.announcement(); updateObjective(); save();
      ui.openPanel("The Silent Waiting Room","CLUE 2 — COMPLETE","<p>The three traces fit together: a torn ticket, an unclaimed luggage tag and a damaged photograph.</p><blockquote>COACH S-0 • SEAT 07 • K.R.</blockquote><p>The board clicks by itself. A new destination appears beneath the old timetable: SIGNAL ROOM. The signal control room television is now powered by an unknown source.</p><p class='feedback'>CLUE 2 COMPLETE</p><p class='muted'>The next clue is now active.</p>");
    }
  } else if (type === "logbook") {
    if (!state.unlocked) ui.toast("The office is locked.");
    else if (!state.chapterComplete) {
      state.chapterComplete = true; state.chapter=2; audio.announcement();
      scene.traverse(o => { if (o.name.startsWith("chapter2-") || o.name==="passenger-board-header") o.visible=true; });
      state.items.push("Station duty log — final entry");
      state.notebook.push("Duty log, 12 July: If the announcement says your name, do not answer. There is no Platform 0.");
      updateObjective();
document.querySelector("#portrait-warning").classList.toggle("hidden",innerWidth>=innerHeight);
      save();
      ui.openPanel("The Last Announcement", "CHAPTER 1 — COMPLETE", "<p>The final duty entry is dated 12 July. The ink is still wet.</p><blockquote>If the announcement says your name, do not answer. There is no Platform 0.</blockquote><p>The loudspeaker crackles overhead. Every platform light goes dark except the one above you.</p><p><em>Passenger… please proceed to Platform Zero.</em></p><p class='feedback'>CHAPTER 1 COMPLETE</p><p class='muted'>END OF CHAPTER ONE — THE LAST TRAIN</p>");
    } else ui.toast("The duty log contains nothing more.");
  }
}

function playerDeath(){
 if(!state.started||state.completed)return;
 audio.scare();if(settings.vibration&&navigator.vibrate)navigator.vibrate(180);
 if((state.day||1)>=5){
  localStorage.removeItem("platform-zero-save-v1");
  Object.assign(state,{started:false,fuses:[],battery:100,light:true,power:false,locker:false,key:false,chapter:1,objective:0,unlocked:false,chapterComplete:false,seenFigure:false,encounters:[],chapter2Clues:[],chapter2Complete:false,tvClueHeard:false,signalMapRead:false,trainPlateRead:false,chapter3Complete:false,day:1,deaths:0,completed:false,storyClues:[],puzzleSteps:[],escapeSequence:false,escapeElapsed:0,introSeen:false,clueLayout:makeClueLayout(),notebook:["12 July — the station clock stopped at 12:07 AM."],items:[]});
  for(const e of encounters){e.actor.visible=false;e.dangerUntil=0;e.hideAt=0;}applyClueLayout();syncProgressVisibility();
  camera.position.set(...bedSpawnPoints[0]);yaw=0;pitch=0;camera.rotation.set(0,0,0);ui.openPanel("Five Lives Exhausted","THE STATION RESETS","<p>Your fifth life has ended. The investigation returns to its first night.</p><p class='feedback'>DAY 1 • BED 1 • CLUE 1</p>");updateObjective();return;
 }
 state.day=(state.day||1)+1;state.deaths=(state.deaths||0)+1;state.battery=100;state.light=true;flashlight.visible=true;
 for(const e of encounters){e.actor.visible=false;e.dangerUntil=0;e.hideAt=0;}
 camera.position.set(...bedSpawnPoints[state.day-1]);yaw=0;pitch=0;camera.rotation.set(0,0,0);state.encounters=[];
 writeSave({...state});updateObjective();ui.openPanel("You woke in the staff dormitory","DAY "+state.day+" — BED "+state.day,"<p>You have returned in the next bed. Your investigation progress remains.</p><p class='feedback'>"+state.day+" / 5 LIVES</p>");
}

function nearestPrompt() {
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const hits=raycaster.intersectObjects(scene.children,true).filter(h=>h.object.userData.interact && h.distance<3.2);
  ui.prompt(hits.length ? "[E] "+({fuse:"Pick up fuse",calendar:"Inspect wall calendar",fuseboard:"Electrical fuse board",locker:"Open locker", "office-door":"Station office door",logbook:"Read station duty log","clue2-item":"Inspect passenger trace","clue2-board":"Inspect unclaimed-property board","signal-tv":"Play signal-room television","signal-map":"Inspect signal grid map","train-plate":"Inspect S-0 carriage plate","story-clue":"Inspect investigation record","story-step":"Perform investigation check","final-escape":"Board the moving train"}[hits[0].object.userData.interact]) : "");
}
function move(dt) {
  if (!state.started || state.escapeSequence || ui.isOverlayOpen()) return;
  const forward = new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const dir = new THREE.Vector3();
  if (keys.KeyW || touchMove.y < -0.15) dir.add(forward);
  if (keys.KeyS || touchMove.y > 0.15) dir.sub(forward);
  if (keys.KeyD || touchMove.x > 0.15) dir.add(right);
  if (keys.KeyA || touchMove.x < -0.15) dir.sub(right);
  dir.normalize();
  const speed = keys.ShiftLeft || touchSprint ? 5.1 : keys.KeyC || touchCrouch ? 1.6 : 3.1;
  const next = camera.position.clone().addScaledVector(dir,speed*dt);
  next.x = THREE.MathUtils.clamp(next.x,-61,61); next.z = THREE.MathUtils.clamp(next.z,-238,9);
  // The station-master office remains physically sealed until its key is used.
  const blockedOffice = !state.unlocked && next.x > 4.15 && next.z < -7.2 && next.z > -16.2;
  if (!blockedOffice) { camera.position.x=next.x; camera.position.z=next.z; }
  camera.position.y=keys.KeyC || touchCrouch ? 1.05 : 1.7;
}
let touchMove={x:0,y:0}, touchSprint=false, touchCrouch=false;
let lastEscapeSave=0;
function escapeAction(){
  if(!state.escapeSequence)return;
  const now=performance.now();
  if(state.escapePromptUntil&&now<=state.escapePromptUntil){
    state.escapePromptUntil=0;audio.announcement();
    const box=document.querySelector("#escape-prompt");if(box)box.classList.add("hidden");
    state.escapeStage=(state.escapeStage||0)+1;
    ui.toast("Good move — Abhi keeps balance on the roof.");
    writeSave({...state});
  }else if(state.escapePromptUntil){ui.toast("Too late — the train jolts!");}
  else ui.toast("Wait for the next danger cue.");
}
const pad=document.querySelector("#move-pad");
pad.addEventListener("pointerdown",e=>pad.setPointerCapture(e.pointerId));
pad.addEventListener("pointermove",e=>{if(e.buttons){const r=pad.getBoundingClientRect();touchMove={x:THREE.MathUtils.clamp((e.clientX-r.left-r.width/2)/(r.width/2),-1,1),y:THREE.MathUtils.clamp((e.clientY-r.top-r.height/2)/(r.height/2),-1,1)};}});
pad.addEventListener("pointerup",()=>touchMove={x:0,y:0});
document.querySelector("#look-zone").addEventListener("pointerdown",e=>{e.currentTarget.dataset.x=e.clientX;e.currentTarget.dataset.y=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);});
document.querySelector("#look-zone").addEventListener("pointermove",e=>{if(e.buttons){const el=e.currentTarget,dx=e.clientX-Number(el.dataset.x),dy=e.clientY-Number(el.dataset.y);look(dx,dy);el.dataset.x=e.clientX;el.dataset.y=e.clientY;}});
document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{const a=b.dataset.action;if(a==="interact")interact();if(a==="brace")escapeAction();if(a==="flashlight")toggleLight();if(a==="sprint")touchSprint=!touchSprint;if(a==="crouch")touchCrouch=!touchCrouch;if(a==="inventory")showInventory();if(a==="notebook")showNotebook();if(a==="pause")ui.pause.classList.remove("hidden");}));
function animate(now) {
  requestAnimationFrame(animate);
  const dt=Math.min((now-last)/1000,0.05); last=now;
  if(state.started) {
    if(state.escapeSequence){
      const train=scene.getObjectByName("final escape train");
      state.escapeElapsed=(state.escapeElapsed||0)+dt;
      if(train){
        train.visible=true;
        const speed=settings.mode==="hard"?5.2:settings.mode==="medium"?4.7:4.2;
        train.position.z=Math.min(-170,train.position.z+dt*speed);
        train.rotation.z=Math.sin(state.escapeElapsed*5.4)*.012;
        train.rotation.x=Math.sin(state.escapeElapsed*3.1)*.008;
        camera.position.set(train.position.x,3.85+Math.sin(state.escapeElapsed*5.4)*.045,train.position.z+1.2);
        yaw=Math.sin(state.escapeElapsed*2.2)*.012;pitch=0;camera.rotation.set(0,yaw,0);
      }
      const escapeSpeed=settings.mode==="hard"?5.2:settings.mode==="medium"?4.7:4.2;
      const escapeCues=[9.2,20.6,31.5].map(distance=>distance/escapeSpeed);
      const escapeLines=["LOW SIGNAL GANTRY — DUCK NOW!","LOOSE ROOF CABLE — BRACE YOURSELF!","PLATFORM ZERO GATE — HOLD ON!"];
      const escapeBox=document.querySelector("#escape-prompt");
      if(state.escapePromptUntil&&now>state.escapePromptUntil){
        state.escapePromptUntil=0;state.escapeMistakes=(state.escapeMistakes||0)+1;
        if(escapeBox)escapeBox.classList.add("hidden");
        if(state.escapeMistakes>=3){
          state.escapeElapsed=0;state.escapeStage=0;state.escapeMistakes=0;
          if(train)train.position.set(0,0,-224);
          ui.toast("The train slows near the signal. Try the roof sequence again!");
        }else{
          state.escapeStage=(state.escapeStage||0)+1;
          ui.toast("Abhi loses time regaining balance. Watch for the next cue.");
        }
      }
      if(!state.escapePromptUntil&&(state.escapeStage||0)<3&&state.escapeElapsed>=escapeCues[state.escapeStage||0]){
        state.escapePromptUntil=now+1700;
        if(escapeBox){escapeBox.textContent=escapeLines[state.escapeStage||0]+"  [SPACE / E / BRACE]";escapeBox.classList.remove("hidden");}
        say("Abhi: "+escapeLines[state.escapeStage||0],1700);
      }
      if(state.escapeElapsed-lastEscapeSave>2.5){lastEscapeSave=state.escapeElapsed;writeSave({...state});}
      if((train?train.position.z>=-170:state.escapeElapsed>=12.9)&&(state.escapeStage||0)>=3&&!state.escapePromptUntil){state.escapeSequence=false;state.completed=true;state.started=false;const box=document.querySelector("#escape-prompt");if(box)box.classList.add("hidden");save();ui.openPanel("Beyond Platform Zero","ESCAPE COMPLETE","<p>The train clears the last signal. Motihari Junction fades into the night, and the frozen clock finally moves beyond 12:07.</p><p class='feedback'>YOU ESCAPED PLATFORM ZERO</p>");updateObjective();}
    } else move(dt);
    flashlight.position.copy(camera.position);
    flashlight.target.position.copy(camera.position).add(new THREE.Vector3(-Math.sin(yaw)*5,Math.sin(pitch)*5,-Math.cos(yaw)*5));
    if(state.light && state.battery>0) { state.battery=Math.max(0,state.battery-dt*(settings.mode==="hard"?.38:settings.mode==="medium"?.29:.22)); flashlight.visible=true; } else flashlight.visible=false;
    ui.battery(state.battery); ui.setBatteryLow(); nearestPrompt();
    // Apparition pursuit belongs to station exploration, not the scripted train-roof finale.
    // Keeping it disabled during escape prevents a ghost collision from teleporting Abhi off the moving train.
    if (state.power && !state.escapeSequence) {
      const p = camera.position;
      for (const event of encounters) {
        if (state.encounters.includes(event.id) || event.actor.visible) continue;
        const dx=p.x-event.position[0], dz=p.z-event.position[1];
        if (Math.hypot(dx,dz) < (settings.mode==="hard"?8.2:settings.mode==="medium"?7.3:6.5)) {
          state.encounters.push(event.id);
          event.actor.visible=true;
          if(event.behavior==="ambush"){
            event.actor.position.set(camera.position.x-Math.sin(yaw)*5.2,0,camera.position.z-Math.cos(yaw)*5.2);
          }else{
            event.actor.position.x += event.shift[0];
            event.actor.position.z += event.shift[1];
          }
          audio.scare();
          fearUntil=now+(settings.mode==="hard"?2600:settings.mode==="medium"?1900:1200); fearPower=settings.mode==="hard"?.055:settings.mode==="medium"?.035:.018;
          if(settings.vibration && navigator.vibrate) navigator.vibrate(settings.mode==="hard"?180:90);
          const lines={tracks:"Abhi: W-wahan… koi patri ke paas khada hai. Mujhe us taraf nahi jaana chahiye.",counter:"Abhi: Ticket counter ke peeche abhi kuch hila… maine apni aankhon se dekha.",bench:"Abhi: Woh bench abhi khaali thi. Phir… yeh kaun baitha hai?",overbridge:"Abhi: Upar kaun tha? Maine abhi kisi ko railing par dekha!",yard:"Abhi: Un purane coaches ke beech kuch reng raha hai…",hall:"Abhi: Woh aadmi abhi door tha… itni jaldi paas kaise aa gaya?"};
          say(lines[event.id]||"Abhi: Yahan kuch theek nahi hai.");
          ui.toast(event.message);
          state.notebook.push(event.note);
          event.dangerUntil=now+(settings.mode==="hard"?5200:settings.mode==="medium"?4300:3400);
          event.chaseSpeed=(event.behavior==="rush"?2.8:event.behavior==="ambush"?2.15:event.behavior==="drift"?.95:1.35)*(settings.mode==="hard"?1.18:settings.mode==="medium"?1.08:1);
          save();
          break;
        }
      }
      for(const event of encounters){
        if(!event.dangerUntil)continue;
        if(now>=event.dangerUntil){event.actor.visible=false;event.dangerUntil=0;continue;}
        // Lightweight procedural apparition motion: each silhouette has its own
        // sway and pulse while active, without expensive skeletal animation.
        const phase=now*.004+(event.id.length*.73);
        if(event.actor.userData.baseY===undefined)event.actor.userData.baseY=event.actor.position.y;
        event.actor.position.y=event.actor.userData.baseY+Math.sin(phase*1.7)*.075;
        event.actor.rotation.y+=Math.sin(phase)*dt*(event.behavior==="rush"?1.8:.9);
        const pulse=1+Math.sin(phase*2.1)*.025;
        event.actor.scale.set(pulse,1/pulse,pulse);
        const dx=camera.position.x-event.actor.position.x,dz=camera.position.z-event.actor.position.z;
        const distance=Math.hypot(dx,dz);
        // Aimed flashlight briefly drives an apparition back, at a battery cost.
        const toGhostX=event.actor.position.x-camera.position.x,toGhostZ=event.actor.position.z-camera.position.z;
        const facingX=-Math.sin(yaw),facingZ=-Math.cos(yaw);
        const facingDot=distance>0.001?(facingX*toGhostX+facingZ*toGhostZ)/distance:0;
        if(state.light&&state.battery>4&&distance>0.001&&distance<7.5&&facingDot>.62&&now>=(event.nextFlinchAt||0)){
          event.stunnedUntil=now+1250;event.nextFlinchAt=now+2900;
          state.battery=Math.max(0,state.battery-7.5);
          event.actor.position.x+=toGhostX/distance*1.8;
          event.actor.position.z+=toGhostZ/distance*1.8;
          audio.error();ui.toast("The flashlight forces it back — battery draining.");
          continue;
        }
        if(now<(event.stunnedUntil||0))continue;
        if(distance<1.65){event.actor.visible=false;event.dangerUntil=0;playerDeath();break;}
        if(distance>0.001){
          const step=Math.min(distance,event.chaseSpeed*dt);
          if(event.behavior==="drift"){
            const sideX=-dz/distance,sideZ=dx/distance;
            event.actor.position.x+=(dx/distance*.72+sideX*.48)*step;
            event.actor.position.z+=(dz/distance*.72+sideZ*.48)*step;
          }else{
            event.actor.position.x+=dx/distance*step;
            event.actor.position.z+=dz/distance*step;
          }
          event.actor.lookAt(camera.position.x,1.25,camera.position.z);
        }
      }
    }
    if(Math.floor(now/1000)%12===0 && now-toastCooldown>11000) { toastCooldown=now; if(state.power) ui.toast("Attention please…"); }
  }
  if(now<fearUntil){const t=(fearUntil-now)/1000;camera.rotation.set(pitch+Math.sin(now*.031)*fearPower*.45,yaw,Math.sin(now*.045)*fearPower*t,"YXZ");} else camera.rotation.z=0;
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener("resize",()=>{document.querySelector("#portrait-warning").classList.toggle("hidden",innerWidth>=innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
updateObjective();
