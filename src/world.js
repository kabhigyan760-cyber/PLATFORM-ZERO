import * as THREE from "three";

const mat = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function surfaceMaterial(base, fleck, repeatX=2, repeatY=2) {
  const canvas=document.createElement("canvas"); canvas.width=256; canvas.height=256;
  const ctx=canvas.getContext("2d"); ctx.fillStyle=base; ctx.fillRect(0,0,256,256);
  let seed=73;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<1700;i++){
    const alpha=.025+rand()*.12;
    ctx.globalAlpha=alpha;ctx.fillStyle=fleck;
    const w=1+rand()*5,h=1+rand()*4;
    ctx.fillRect(rand()*256,rand()*256,w,h);
  }
  ctx.globalAlpha=1;
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(repeatX,repeatY);
  texture.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map:texture,color:"#ffffff",roughness:.92});
}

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
  const concrete = surfaceMaterial("#343a3d","#a0a3a0",4,8), dark = mat("#151a1d"), green = surfaceMaterial("#34433d","#859080",3,5), rust = surfaceMaterial("#574337","#c08b60",3,4), yellow = mat("#8a7848"), brass = mat("#a58a4e", .35, .72);
  scene.background = new THREE.Color("#080d13");
  scene.fog = new THREE.FogExp2("#080d13", 0.007);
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
  // Additional encounter silhouettes are placed in separate station zones.
  // Their movement profiles differ so the same apparition is not repeated.
  const bridgeShadow=new THREE.Group();
  const bridgeBody=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.95,3,7),mat("#050607"));
  bridgeBody.position.y=1.25;bridgeBody.rotation.z=.12;bridgeShadow.add(bridgeBody);
  const bridgeHead=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),mat("#020304"));
  bridgeHead.position.set(.08,2.05,0);bridgeShadow.add(bridgeHead);
  bridgeShadow.position.set(18,0,-108);scene.add(bridgeShadow);
  const yardShadow=new THREE.Group();
  const yardBody=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.55,3,7),mat("#080909"));
  yardBody.position.y=.7;yardBody.rotation.x=.6;yardShadow.add(yardBody);
  const yardHead=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),mat("#020303"));
  yardHead.position.set(.1,1.2,.3);yardShadow.add(yardHead);
  yardShadow.position.set(-36,0,-184);scene.add(yardShadow);
  const hallShadow=new THREE.Mesh(new THREE.CapsuleGeometry(.32,1.25,4,8),mat("#030405"));
  hallShadow.position.set(43,1.35,-66);scene.add(hallShadow);
  const encounters = [
    {id:"tracks",actor:silhouette,position:[-5,-29],shift:[0,0],message:"Something is standing beyond the yellow line.",note:"A tall figure appeared beside the tracks, then vanished when the lights blinked."},
    {id:"counter",actor:counterShadow,position:[-6,-5],shift:[.6,0],message:"A movement slips behind the ticket counter.",note:"A crouched shape moved behind the closed ticket counter. No footsteps followed."},
    {id:"bench",actor:benchShadow,position:[4,-21],shift:[0,-.3],message:"The waiting bench is no longer empty.",note:"A thin figure appeared beside the far waiting bench. Looking away made it disappear.",behavior:"stalker"},
    {id:"overbridge",actor:bridgeShadow,position:[18,-108],shift:[0,0],message:"A shape leans over the footbridge railing, then drops out of sight.",note:"A tall shape watched from the footbridge. Its shadow reached the platform before it moved.",behavior:"rush"},
    {id:"yard",actor:yardShadow,position:[-36,-184],shift:[0,0],message:"Something low moves between the abandoned carriages.",note:"A crouched silhouette crossed the parcel yard, keeping just beyond the flashlight beam.",behavior:"drift"},
    {id:"hall",actor:hallShadow,position:[43,-66],shift:[0,0],message:"A passenger-shaped figure blocks the far end of the empty hall.",note:"A motionless figure stood at the far end of the hall, then appeared closer when the lights flickered.",behavior:"ambush"}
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

  // Expanded explorable junction: five long platforms, multiple tracks and distant station zones.
  const platformXs = [-40,-20,0,20,40];
  const platformNames = ["PLATFORM 1","PLATFORM 2","PLATFORM 3","PLATFORM 4","PLATFORM 5"];
  const platformFloor = mat("#414648"), roofMat = mat("#252d30"), steel = mat("#626b6d",.35,.72);
  for (let i=0;i<platformXs.length;i++) {
    const x=platformXs[i];
    cube(scene,"junction platform "+(i+1),x,.0,-132,7,.32,190,platformFloor);
    cube(scene,"yellow safety line "+(i+1),x+3.05,.19,-132,.12,.035,184,yellow);
    for(let z=-218;z<=-45;z+=17) {
      cube(scene,"platform roof support",x-2.7,3.1,z,.22,6.2,.22,green);
      cube(scene,"platform roof support",x+2.7,3.1,z,.22,6.2,.22,green);
      cube(scene,"platform canopy",x,6.15,z,6.2,.22,17,roofMat);
      const lamp=new THREE.PointLight("#c6cbbd",5.5,13,2);
      lamp.position.set(x,5.5,z); scene.add(lamp);
      cube(scene,"platform light fitting",x,5.95,z,1.3,.1,.3,mat("#a7aa9b",.35));
    }
    const board=cube(scene,"platform number board "+(i+1),x,4.25,-54,4.5,1.25,.16,signMaterial(platformNames[i],"MOTIHARI JUNCTION"));
    board.rotation.y=0;
    for(let z=-65;z>=-205;z-=35) {
      cube(scene,"platform bench",x, .62,z,3.3,.18,.72,rust);
      cube(scene,"platform bin",x-2.5,.55,z-8,.65,1.1,.65,green);
    }
  }
  // Six parallel rails with sleepers; the track corridors run far into the dark.
  const sleeperGeometry = new THREE.BoxGeometry(5.5,.13,.24);
  const sleeperInstances = new THREE.InstancedMesh(sleeperGeometry,rust,6*160);
  sleeperInstances.name="instanced railway sleepers";
  const sleeperTransform = new THREE.Object3D();
  let sleeperIndex=0;
  for(const x of [-52,-32,-12,8,28,48]) {
    cube(scene,"long track ballast",x,-.12,-135,8,.32,184,mat("#202426"));
    for(const dx of [-1.25,1.25]) cube(scene,"long steel rail",x+dx,.08,-135,.16,.28,184,steel);
    for(let z=-226;z<-43;z+=1.15) {
      sleeperTransform.position.set(x,-.005,z);
      sleeperTransform.updateMatrix();
      sleeperInstances.setMatrixAt(sleeperIndex++,sleeperTransform.matrix);
    }
  }
  sleeperInstances.count=sleeperIndex;
  sleeperInstances.instanceMatrix.needsUpdate=true;
  scene.add(sleeperInstances);
  // Two foot overbridges with stairs, railings and lit enclosed walkways.
  for(const z of [-82,-166]) {
    cube(scene,"footbridge walkway",0,7.1,z,108,.42,5.5,concrete);
    cube(scene,"footbridge roof",0,10.1,z,108,.2,6.5,roofMat);
    cube(scene,"footbridge side rail north",0,7.8,z-2.6,108,1.2,.18,steel);
    cube(scene,"footbridge side rail south",0,7.8,z+2.6,108,1.2,.18,steel);
    for(const x of [-48,-24,0,24,48]) {
      const glow=new THREE.PointLight("#aeb9b3",4,12,2); glow.position.set(x,9,z); scene.add(glow);
      cube(scene,"bridge ceiling lamp",x,9.85,z,.9,.1,.3,mat("#9da99f"));
    }
    for(const side of [-1,1]) {
      const sx=side*48;
      for(let step=0;step<12;step++) {
        cube(scene,"footbridge stair",sx-side*step*.85, .35+step*.56,z+side*step*.34,3.5,.35,1.2,concrete);
      }
    }
  }
  // Large central concourse and connecting passage.
  cube(scene,"main concourse floor",0,-.12,-43,118,.3,35,mat("#343b3d"));
  for(const x of [-54,54]) {
    cube(scene,"concourse outer wall",x,5,-43,.7,10,36,dark);
    for(let z=-57;z<=-29;z+=7) cube(scene,"concourse column",x*.88,4.8,z,1,9,1,green);
  }
  for(const x of [-42,-28,28,42]) {
    cube(scene,"concourse roof beam",x,9,-43,.35,.4,36,steel);
  }
  cube(scene,"main concourse sign",0,7.2,-27,15,2,.2,signMaterial("MOTIHARI JUNCTION","MAIN CONCOURSE  •  WAY OUT"));
  // Ticket hall, enquiry, waiting halls and food stalls.
  const buildings=[
    [-48,-35,13,9,22,"RESERVATION OFFICE"],
    [48,-35,13,9,22,"RAILWAY ENQUIRY"],
    [-48,-58,13,8,18,"GENERAL WAITING HALL"],
    [48,-58,13,8,18,"REFRESHMENT ROOM"]
  ];
  for(const [x,z,w,h,d,label] of buildings) {
    cube(scene,label+" floor",x,.05,z,w,.25,d,concrete);
    cube(scene,label+" rear wall",x,h/2,z-d/2,w,h,.45,dark);
    cube(scene,label+" side wall",x-w/2,h/2,z,.45,h,d,green);
    cube(scene,label+" sign",x,h-.7,z-d/2-.28,w*.72,1.05,.12,signMaterial(label,"CLOSED • NIGHT DUTY"));
    for(let j=0;j<3;j++) cube(scene,label+" counter",x-w*.28+j*w*.28,1.2,z-d/2+1.2,2.8,2.4,.9,rust);
  }
  // Parcel yard, goods shed, signal cabins and railway maintenance area.
  cube(scene,"parcel yard ground",0,-.13,-207,116,.25,44,mat("#292e30"));
  cube(scene,"goods shed",55,4,-204,18,8,34,rust);
  cube(scene,"goods shed roof",55,8.2,-204,20,.5,36,roofMat);
  cube(scene,"parcel office", -55,3,-202,15,6,22,green);
  cube(scene,"parcel office sign",-55,6.4,-191,11,1.1,.15,signMaterial("PARCEL OFFICE","LOST PROPERTY"));
  for(const [x,z] of [[-55,-120],[55,-120],[-55,-224],[55,-224]]) {
    cube(scene,"signal cabin",x,3.5,z,9,7,10,green);
    cube(scene,"signal cabin roof",x,7.1,z,10,.35,11,roofMat);
    cube(scene,"signal cabin sign",x,5.8,z-5.1,7,.9,.12,signMaterial("SIGNAL","RESTRICTED AREA"));
  }
  for(const x of [-42,-21,0,21,42]) {
    cube(scene,"railway yard crate",x,1,-213,3,2,3,rust);
    cube(scene,"stacked luggage",x+5,.7,-196,2.5,1.4,2.5,mat("#555044"));
  }
  // Distant station boundary, trees and railway colony silhouettes.
  for(const x of [-64,64]) {
    cube(scene,"outer boundary wall",x,2.2,-135,.6,4.4,190,dark);
    for(let z=-220;z<-48;z+=13) {
      const trunk=cube(scene,"yard tree trunk",x+(x<0?4:-4),1.2,z,.55,2.4,.55,rust);
      const crown=new THREE.Mesh(new THREE.ConeGeometry(2.4,6,7),mat("#17231e")); crown.position.set(trunk.position.x,5,z); scene.add(crown);
    }
  }
  for(const [x,z] of [[-58,-75],[58,-92],[-58,-183],[58,-188]]) {
    cube(scene,"railway colony building",x,5,z,12,10,16,mat("#303638"));
    for(let yy=2;yy<9;yy+=3) for(let xx=-3;xx<=3;xx+=3) cube(scene,"colony window",x+xx,yy,z-8.08,.9,1.2,.08,mat("#a28d60"));
  }

  // Rusted abandoned passenger train in the far yard.
  const trainBody=mat("#503c32",.96), rustPatch=mat("#874b2f",.98), darkGlass=mat("#111b20",.22,.35), wheelMat=mat("#17191a",.55,.7);
  const trainX=28, trainZ=-190;
  cube(scene,"abandoned rusted train underframe",trainX,1.05,trainZ,5.7,1.05,55,mat("#202426",.8,.55));
  cube(scene,"abandoned rusted train carriage",trainX,3.05,trainZ,5.2,3.5,54,trainBody);
  cube(scene,"train roof",trainX,4.92,trainZ,5.35,.38,54,mat("#35393a",.8,.3));
  for(const z of [-215,-205,-195,-185,-175,-165]) {
    cube(scene,"rust streak on carriage",trainX-2.62,3.2,z,.05,2.1,1.1,rustPatch);
    cube(scene,"dark train window",trainX-2.75,3.45,z,.06,1.12,1.92,darkGlass);
    cube(scene,"dark train window opposite",trainX+2.75,3.45,z,.06,1.12,1.92,darkGlass);
    for(const side of [-1,1]) {
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.32,16),wheelMat);
      wheel.rotation.z=Math.PI/2;wheel.position.set(trainX+side*2.35,.72,z);scene.add(wheel);
    }
    cube(scene,"train rusted step",trainX,1.55,z,5.5,.18,.5,rustPatch);
  }
  cube(scene,"train front end",trainX,3.0,-217.4,5.2,3.5,.5,mat("#382c27"));
  cube(scene,"train number plate",trainX,3.4,-217.72,2.2,.65,.08,signMaterial("S-0","SERVICE WITHDRAWN"),"train-plate");
  cube(scene,"train coupler",trainX,1.0,-218.2,.8,.45,1.2,wheelMat);
  // Signal control room dressing and an interactive CRT television.
  cube(scene,"signal control desk",-52,1.15,-125,7,1.8,2.4,rust);
  cube(scene,"control room chair",-52,.65,-121,1.1,1.3,1,dark);
  cube(scene,"control room radio",-54,2.2,-125,1.2,.7,.8,mat("#20282a",.5,.35));
  cube(scene,"radio dial",-54,2.22,-125.43,.65,.25,.04,brass);
  cube(scene,"control room file stack",-50,2.15,-125,1.2,.28,.9,mat("#88775d"));
  cube(scene,"signal tv cabinet",-52,2.55,-127,3.5,2.55,.65,mat("#171b1d",.45,.25));
  const tvScreenMat=new THREE.MeshStandardMaterial({color:"#071315",emissive:"#102426",emissiveIntensity:.18,roughness:.3,metalness:.25});
  const tvScreen=cube(scene,"signal control CRT screen",-52,2.65,-127.36,2.9,1.9,.08,tvScreenMat,"signal-tv");
  tvScreen.userData.clueId="signal-broadcast";
  cube(scene,"tv power light",-53.2,1.55,-127.42,.16,.12,.05,mat("#7b1f19",.35,.1));
  cube(scene,"control room wall map",-47.5,3.4,-126,2.5,2.2,.12,signMaterial("SIGNAL GRID","LINE 0 • BLOCKED"),"signal-map");
  cube(scene,"control room warning board",-57,3.2,-125,2.4,1.5,.12,signMaterial("DO NOT REPLY","UNIDENTIFIED CALLS"));

  // A distant illuminated water tank and a large station clock orient exploration.
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.5,5,16),mat("#3d484b",.45,.55));
  tank.position.set(54,15,-145); scene.add(tank);
  cube(scene,"water tank legs",54,7,-145,9,1,9,steel);
  const distantClock=new THREE.Mesh(new THREE.CylinderGeometry(2,2,.25,32),mat("#c8c0a8"));
  distantClock.rotation.x=Math.PI/2; distantClock.position.set(-52,8,-70); scene.add(distantClock);

  // Five-bed respawn dormitory: a hidden staff room beyond the parcel yard.
  const dormX=0, dormZ=-232, dormWall=mat("#202729"), bedFrame=mat("#34383a",.55,.55), blanket=mat("#45494a"), pillow=mat("#9b9481");
  cube(scene,"five bed dormitory floor",dormX,.02,dormZ,22,.25,15,concrete);
  cube(scene,"dormitory rear wall",dormX,2.5,dormZ-7.5,22,5,.45,dormWall);
  cube(scene,"dormitory left wall",dormX-11,2.5,dormZ,.45,5,15,dormWall);
  cube(scene,"dormitory right wall",dormX+11,2.5,dormZ,.45,5,15,dormWall);
  cube(scene,"dormitory front wall",dormX,2.5,dormZ+7.5,22,5,.45,dormWall);
  cube(scene,"dormitory ceiling",dormX,5.05,dormZ,22,.2,15,roofMat);
  cube(scene,"dormitory sign",dormX,4.25,dormZ+7.22,8,1,.12,signMaterial("RAILWAY STAFF","REST ROOM"));
  const bedSpawnPoints=[];
  for(let i=0;i<5;i++){
    const x=dormX-8+i*4;
    cube(scene,"dorm bed "+(i+1)+" frame",x,.45,dormZ-1,3.2,.35,5.2,bedFrame);
    cube(scene,"dorm bed "+(i+1)+" mattress",x,.72,dormZ-1,3.05,.25,5.0,blanket);
    cube(scene,"dorm bed "+(i+1)+" pillow",x,.9,dormZ+1,2.1,.22,5.0,pillow);
    cube(scene,"dorm bed "+(i+1)+" headboard",x,1.25,dormZ-3.45,3.2,1.25,.18,bedFrame);
    bedSpawnPoints.push([x,1.7,dormZ+3.6]);
  }
  const dormLamp=new THREE.PointLight("#b7a27c",3.2,15,2);dormLamp.position.set(0,4.2,dormZ);scene.add(dormLamp);


  const laterClues=[
    [4,"coach-record",28,2.15,-190,"COACH S-0 LEDGER","The withdrawn carriage ledger names a passenger never checked in."],
    [5,"under-bridge-token",-24,.55,-166,"FOOTBRIDGE TOKEN","A brass token points to a maintenance hatch beneath the bridge."],
    [6,"timetable-strip",48,2.1,-58,"12:07 TIMETABLE","Every departure on the board repeats the same impossible minute."],
    [7,"platform-manifest",-55,2,-202,"PLATFORM ZERO MANIFEST","The final passenger list carries Abhi's name and today's date."],
    [8,"announcement-reel",0,2,-43,"LAST ANNOUNCEMENT REEL","A recorded voice describes the only way out."]
  ];
  for(const [chapter,id,x,y,z,title,description] of laterClues){
    const prop=cube(scene,"story clue "+chapter,x,y,z,1.2,.16,.8,signMaterial(title,description.slice(0,42)),"story-clue");
    Object.assign(prop.userData,{storyChapter:chapter,storyId:id,storyTitle:title,storyDescription:description});
  }
  // Distinct landmark dressing makes each later investigation area readable.
  // Chapter 4: a fenced inspection bay around the withdrawn S-0 carriage.
  cube(scene,"S-0 inspection bay floor",28,.08,-190,15,.18,22,mat("#252a2b"));
  for(const x of [20.8,35.2]){cube(scene,"S-0 bay fence post",x,1.15,-190,.18,2.3,.18,steel);cube(scene,"S-0 bay chain",x,1.65,-190,.12,.08,22,rust);}
  cube(scene,"S-0 inspection placard",28,3.1,-178.7,5,1.1,.12,signMaterial("S-0 INSPECTION","WITHDRAWN • DO NOT BOARD"));
  const bayLamp=new THREE.PointLight("#b18b62",4.5,18,2);bayLamp.position.set(28,5,-188);scene.add(bayLamp);
  // Chapter 5: maintenance access below the footbridge.
  cube(scene,"footbridge maintenance platform",-24,.08,-166,12,.18,12,mat("#292e30"));
  cube(scene,"maintenance hatch frame",-24,.3,-166,3.4,.25,3.4,steel);
  cube(scene,"maintenance hatch cover",-24,.48,-166,3,.16,3,mat("#343a3b",.55,.7));
  for(let z=-172;z<=-160;z+=4)cube(scene,"maintenance pipe",-31,.7,z,.22,.22,3.5,rust);
  cube(scene,"maintenance warning sign",-24,2.5,-159.4,5,1.1,.12,signMaterial("STAFF ONLY","SUB-PLATFORM ACCESS"));
  // Chapter 6: a relay cabinet and an oversized stopped station clock.
  cube(scene,"12:07 relay alcove floor",48,.08,-58,13,.18,14,mat("#252b2d"));
  cube(scene,"clock relay cabinet",46,1.5,-55,2.1,3,.8,green);
  for(let i=0;i<4;i++)cube(scene,"relay indicator "+i,45.35,2.25-i*.48,-54.56,.2,.16,.05,mat(i===2?"#a43c32":"#a18b5e",.4,.2));
  const loopClock=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,.2,32),mat("#bcb39b"));loopClock.rotation.x=Math.PI/2;loopClock.position.set(51,3.6,-64);scene.add(loopClock);
  cube(scene,"loop clock hand",51,3.6,-64.13,.07,1.2,.04,dark).rotation.z=-.9;
  // Chapter 7: a records desk and an illuminated passenger manifest board.
  cube(scene,"manifest office floor",-55,.08,-202,13,.18,14,mat("#292d2e"));
  cube(scene,"manifest records desk",-55,1,-198,5,1.8,2,rust);
  cube(scene,"manifest wall board",-55,3.1,-208,6,2.3,.16,signMaterial("PLATFORM ZERO","FINAL PASSENGER LIST"));
  cube(scene,"manifest desk lamp",-56.7,2.05,-198,.35,.5,.35,brass);
  const manifestLamp=new THREE.PointLight("#bd9864",3.8,12,2);manifestLamp.position.set(-55,3.2,-199);scene.add(manifestLamp);
  // Chapter 8: an announcement booth with a reel deck and acoustic panels.
  cube(scene,"announcement booth floor",0,.08,-43,13,.18,13,mat("#272d30"));
  cube(scene,"announcement booth back wall",0,2.2,-49.5,13,4.4,.25,green);
  for(let x=-5;x<=5;x+=2.5)cube(scene,"booth acoustic panel",x,2.5,-49.28,1.2,3.3,.08,rust);
  cube(scene,"announcement reel console",0,1.2,-40,4.2,1.4,2,mat("#20282b",.55,.55));
  for(const x of [-1.1,1.1]){const reel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.12,20),brass);reel.rotation.x=Math.PI/2;reel.position.set(x,1.95,-40.2);scene.add(reel);}
  const boothLamp=new THREE.PointLight("#9aabb0",3.2,13,2);boothLamp.position.set(0,4,-43);scene.add(boothLamp);
  // Chapter-specific investigation stations. Each clue requires two distinct
  // observations so later chapters are not simple one-click pickups.
  const puzzleStations=[
    [4,"coach-seal",26,1.25,-187,"COACH SEAL","Inspect the broken seal on S-0."],
    [4,"coach-register",30,1.25,-193,"COACH REGISTER","Compare the carriage ledger with the seat plate."],
    [5,"bridge-hatch", -22,.8,-163,"MAINTENANCE HATCH","Find the hidden hatch beneath the footbridge."],
    [5,"bridge-wheel", -27,1.1,-169,"LOCKING WHEEL","Turn the seized maintenance wheel."],
    [6,"clock-relay",46,1.1,-55,"CLOCK RELAY","Trace the 12:07 signal through the relay."],
    [6,"timetable-board",50,1.8,-62,"TIMETABLE BOARD","Read the repeated departure pattern."],
    [7,"manifest-stamp",-52,1.2,-199,"MANIFEST STAMP","Check the final passenger stamp."],
    [7,"platform-speaker",-57,1.5,-205,"PLATFORM SPEAKER","Listen for the missing passenger number."],
    [8,"reel-switch",3,1.1,-40,"REEL POWER","Restore power to the announcement reel."],
    [8,"reel-tuner",-3,1.1,-46,"REEL FREQUENCY","Tune the reel to the station clock."]
  ];
  for(const [chapter,stepId,x,y,z,title,description] of puzzleStations){
    const prop=cube(scene,"investigation "+stepId,x,y,z,.9,.8,.22,signMaterial(title,description.slice(0,35)),"story-step");
    Object.assign(prop.userData,{storyChapter:chapter,stepId,stepTitle:title,stepDescription:description});
  }
  // A dedicated train is held in the far yard until the final reel is solved.
  const finalTrain=new THREE.Group();finalTrain.name="final escape train";
  const escapeTrainBody=cube(finalTrain,"escape train body",0,1.65,0,5.4,2.7,18,mat("#283238",.5,.7));
  cube(finalTrain,"escape train roof",0,3.08,0,5.6,.35,18.2,mat("#171d20",.6,.65));
  // The locomotive nose faces the direction of travel (+Z).
  cube(finalTrain,"escape train front",0,1.7,9.2,5.2,2.5,.45,mat("#41494b",.4,.7));
  cube(finalTrain,"escape train window band",0,2.15,9.45,3.8,.65,.08,mat("#080e12",.1,.8));
  for(let z=-7;z<=7;z+=3.5){
    for(const x of [-2.25,2.25]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.28,12),mat("#111416",.8,.5));
      wheel.rotation.z=Math.PI/2;wheel.position.set(x,.65,z);finalTrain.add(wheel);
    }
  }
  finalTrain.position.set(0,0,-224);finalTrain.visible=false;scene.add(finalTrain);

  // Three visible hazards are aligned with the timed roof-escape cues.
  // Their positions correspond to the train's travel distance at each prompt.
  const escapeHazards=new THREE.Group();escapeHazards.name="final escape hazards";escapeHazards.visible=false;scene.add(escapeHazards);
  const gantryMat=mat("#343b3d",.55,.65), warning=mat("#a33a30",.4,.25), cableMat=mat("#111719",.35,.75);
  for(const x of [-5.1,5.1])cube(escapeHazards,"escape low gantry post",x,2.45,-215,.32,4.9,.32,gantryMat);
  cube(escapeHazards,"escape low signal gantry",0,4.18,-215,10.5,.32,.42,gantryMat);
  for(const x of [-4.2,4.2]){
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),new THREE.MeshStandardMaterial({color:"#a52c25",emissive:"#7b100b",emissiveIntensity:1.6}));
    lamp.position.set(x,3.86,-215);escapeHazards.add(lamp);
  }
  const cable=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,10.4,8),cableMat);
  cable.rotation.z=Math.PI/2;cable.position.set(0,3.72,-204);escapeHazards.add(cable);
  for(const x of [-4.8,4.8]){
    const post=cube(escapeHazards,"platform zero gate post",x,2.25,-193,.3,4.5,.3,warning);
    post.rotation.z=x<0?-.025:.025;
  }
  cube(escapeHazards,"platform zero gate crossbar",0,4.25,-193,9.8,.28,.35,warning);
  const gateLamp=new THREE.PointLight("#a83a31",3,10,2);gateLamp.position.set(0,4.6,-193);escapeHazards.add(gateLamp);
  const escapeMarker=cube(scene,"platform zero departure lever",0,1.15,-212,1.1,2.1,.7,mat("#6b3027"),"final-escape");
  escapeMarker.userData.interact="final-escape";
  return { door, silhouette, platformLamps, encounters, bedSpawnPoints, finalTrain, escapeHazards };
}
