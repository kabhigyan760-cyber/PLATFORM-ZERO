import * as THREE from "three";

const mat = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
function cube(scene, name, x, y, z, sx, sy, sz, material, interact = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z); mesh.name = name; mesh.userData.interact = interact;
  mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
function signMaterial(title, subtitle) {
  const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext("2d"); ctx.fillStyle = "#17201e"; ctx.fillRect(0,0,1024,256);
  ctx.strokeStyle = "#9a8050"; ctx.lineWidth = 12; ctx.strokeRect(8,8,1008,240);
  ctx.textAlign = "center"; ctx.fillStyle = "#e2d4b2"; ctx.font = "bold 72px Arial"; ctx.fillText(title,512,105);
  ctx.fillStyle = "#b5b3a5"; ctx.font = "34px monospace"; ctx.fillText(subtitle,512,180);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map:texture,roughness:.9});
}

export function buildStation(scene) {
  const concrete = mat("#343a3d"), dark = mat("#151a1d"), green = mat("#34433d"), rust = mat("#574337"), yellow = mat("#8a7848"), brass = mat("#a58a4e", .35, .72);
  scene.background = new THREE.Color("#080d13");
  scene.fog = new THREE.FogExp2("#080d13", 0.035);
  const floor = cube(scene, "platform floor", 0, -0.18, -8, 18, 0.35, 36, concrete);
  cube(scene, "back wall", 0, 3, -25, 18, 6, 0.5, dark);
  cube(scene, "left wall", -9, 3, -8, 0.5, 6, 35, dark);
  cube(scene, "right wall", 9, 3, -8, 0.5, 6, 35, dark);
  cube(scene, "platform edge", 0, 0.03, -21, 18, 0.12, 1.1, yellow);
  for (let z = -24; z < 8; z += 5) {
    cube(scene, "pillar", -6.5, 2, z, 0.55, 4, 0.55, green);
    cube(scene, "pillar", 6.5, 2, z, 0.55, 4, 0.55, green);
  }
  const platformLamps = [];
  for (let z = -23; z < 7; z += 7) {
    const lamp = new THREE.PointLight("#d3d5bd", 22, 10, 2);
    lamp.position.set(0, 4.7, z); scene.add(lamp); platformLamps.push(lamp);
    cube(scene, "fluorescent fixture", 0, 5.1, z, 3.2, 0.12, 0.35, mat("#7e887f", 0.4));
  }
  // Tracks and sleepers beyond the platform edge.
  cube(scene, "track bed", 0, -0.12, -29, 18, 0.3, 12, mat("#17191a"));
  for (const x of [-2.3, 2.3]) cube(scene, "rail", x, 0.05, -29, 0.16, 0.25, 12, mat("#737979", 0.3, 0.8));
  for (let z = -35; z < -23; z += 0.8) cube(scene, "sleeper", 0, -0.01, z, 5.4, 0.16, 0.22, rust);

  // Ticket counter and office nook.
  cube(scene, "ticket counter", -4.5, 1, -5, 4.2, 2, 1.1, rust);
  cube(scene, "counter top", -4.5, 2.05, -5, 4.4, 0.15, 1.25, yellow);
  cube(scene, "office wall", 4.6, 2, -12, 0.35, 4, 8, green);
  const door = cube(scene, "station office door", 4.35, 1.5, -8, 0.25, 3, 2.2, rust, "office-door");
  door.userData.locked = true;
  cube(scene, "office sign", 4.25, 3.4, -8, 0.15, 0.5, 3.1, yellow);

  // Locker and electrical cabinet.
  cube(scene, "locker", 2.8, 1.15, -15, 1.3, 2.3, 0.8, green, "locker");
  cube(scene, "electrical cabinet", -2.6, 1.3, -13, 1.6, 2.6, 0.7, rust, "fuseboard");
  cube(scene, "bench", 0, 0.55, -2, 4, 0.18, 0.8, rust);
  // Three collectible fuse props, placed in visible exploration spots.
  const fuseMat = new THREE.MeshStandardMaterial({ color: "#d4bd77", emissive: "#5a4010" });
  [[-6,0.5,-3],[-1.5,0.5,-17],[5.2,0.5,-20]].forEach((p,i) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,0.55,10), fuseMat);
    f.position.set(...p); f.rotation.z = Math.PI/2; f.name = "fuse-"+(i+1); f.userData.interact = "fuse"; f.userData.fuseId = i+1; scene.add(f);
  });
  // A calendar and a notice give the combination clue.
  cube(scene, "railway calendar", -4.4, 2.8, -5.65, 1.1, 0.9, 0.06, signMaterial("12 JULY", "NIGHT DUTY"), "calendar");
  cube(scene, "railway notice", 0, 2.6, -24.65, 2.6, 1.3, 0.08, mat("#9d947e"));
  // Station-master desk and the final duty log for Chapter 1.
  cube(scene, "station master desk", 6.2, 1, -9, 2.4, 1.8, 1.1, rust);
  const logbook = cube(scene, "station duty log", 6.2, 1.98, -9, 0.7, 0.1, 0.48, mat("#9b8155"), "logbook");
  cube(scene, "office chair", 6.2, 0.55, -7.5, 0.8, 1.1, 0.8, dark);

  // Three distinct, one-time apparitions. Their order depends on where the player explores.
  const silhouette = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.8, 4, 8), mat("#050608"));
  silhouette.position.set(-5, 1.3, -29); scene.add(silhouette);
  const counterShadow = new THREE.Group();
  const shadowBody = new THREE.Mesh(new THREE.CapsuleGeometry(.3,.75,3,7),mat("#07090a"));
  shadowBody.position.set(0,.75,0); shadowBody.rotation.x=.55; counterShadow.add(shadowBody);
  const shadowHead = new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat("#030405"));
  shadowHead.position.set(.12,1.35,.12); counterShadow.add(shadowHead);
  counterShadow.position.set(-6,0,-5); scene.add(counterShadow);
  const benchShadow = new THREE.Group();
  const benchBody = new THREE.Mesh(new THREE.CapsuleGeometry(.25,1.15,3,7),mat("#080a0b"));
  benchBody.position.y=1.15; benchBody.scale.set(.72,1,.72); benchShadow.add(benchBody);
  benchShadow.position.set(4,0,-21); scene.add(benchShadow);
  const encounters = [
    {id:"tracks",actor:silhouette,position:[-5,-29],shift:[0,0],message:"Something is standing beyond the yellow line.",note:"A tall figure appeared beside the tracks, then vanished when the lights blinked."},
    {id:"counter",actor:counterShadow,position:[-6,-5],shift:[.6,0],message:"A movement slips behind the ticket counter.",note:"A crouched shape moved behind the closed ticket counter. No footsteps followed."},
    {id:"bench",actor:benchShadow,position:[4,-21],shift:[0,-.3],message:"The waiting bench is no longer empty.",note:"A thin figure appeared beside the far waiting bench. Looking away made it disappear."}
  ];
  // Extra station dressing: signage, benches, luggage and wall fixtures.
  const platformSign = new THREE.Mesh(new THREE.BoxGeometry(4.8,1.1,.12), signMaterial("MOTIHARI JUNCTION","PLATFORM 1  •  EAST WING"));
  platformSign.position.set(0,4.15,-10); scene.add(platformSign);
  const helpSign = new THREE.Mesh(new THREE.BoxGeometry(2.8,.75,.1), signMaterial("ENQUIRY","NO STAFF ON DUTY"));
  helpSign.position.set(-5.2,3.45,-10); scene.add(helpSign);
  for (const z of [-9,-21]) {
    const bench = cube(scene,"waiting bench",1.8,.58,z,3.2,.16,.72,rust);
    for (const x of [.5,3.1]) cube(scene,"bench support",x,.3,z,.12,.55,.12,dark);
    cube(scene,"abandoned newspaper",1.2,.72,z,.8,.035,.48,mat("#a59b80"));
  }
  const luggage = cube(scene,"old travel trunk",5.8,.42,-25,1.25,.82,.8,rust);
  cube(scene,"trunk latch",5.8,.43,-24.57,.2,.16,.08,brass);
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(.34,.29,.85,14),green);
  bin.position.set(-7,.43,-12); scene.add(bin);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.12,32),mat("#c6bda4"));
  clockFace.rotation.x=Math.PI/2; clockFace.position.set(-7.7,3.5,-20); scene.add(clockFace);
  const clockHand = cube(scene,"stopped clock hand",-7.7,3.5,-20.09,.05,.42,.035,dark); clockHand.rotation.z=-.55;
  // Chapter 2: three passenger traces are scattered across the waiting room.
  const ticket = cube(scene,"chapter2-ticket",-5.8,.18,-18,.42,.04,.7,mat("#d7c59a"),"clue2-item");
  ticket.userData.clueId = "ticket";
  const tag = cube(scene,"chapter2-luggage-tag",5.7,.62,-25,.42,.08,.24,brass,"clue2-item");
  tag.userData.clueId = "tag";
  const photo = cube(scene,"chapter2-photograph",1.8,.74,-9,.48,.025,.34,mat("#b8ad92"),"clue2-item");
  photo.userData.clueId = "photo";
  cube(scene,"chapter2-passenger-board",-7.4,2.2,-16,.12,2.2,2.8,green,"clue2-board");
  cube(scene,"passenger-board-header",-7.31,3.25,-16,.08,.34,2.7,signMaterial("WAITING ROOM","UNCLAIMED PROPERTY"));
  return { door, silhouette, platformLamps, encounters };
}
