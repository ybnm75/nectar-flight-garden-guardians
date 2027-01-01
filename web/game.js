(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const UP = new THREE.Vector3(0, 1, 0);

  const missionData = {
    flight: { name: 'Flight School', objective: 'Fly through the golden training rings', total: 8 },
    pollen: { name: 'The Pollen Promise', objective: 'Gather pollen from the marked flowers', total: 10 },
    hornets: { name: 'Hornets at the Gate', objective: 'Break the squadron, then face Captain Vesper', total: 5 },
    storm: { name: 'The Storm Run', objective: 'Follow every beacon and reach the hive', total: 8 }
  };

  const briefings = {
    briefFlight: ['Chapter 1', 'Captain Clover', 'A guardian earns their wings one ring at a time.', 'Follow the golden course. Feel how the garden wind carries you.', 'flight'],
    briefPollen: ['Chapter 2', 'Mara the Gardener', 'The moonflowers are fading. Bring their pollen home.', 'Fly close to every glowing flower and gather its gift.', 'pollen'],
    briefHornets: ['Chapter 3', 'Scout Bumble', 'Vesper and his hornet squadron crossed the north hedge.', 'Break their formation with [E]. Vesper can withstand three pulses.', 'hornets'],
    briefStorm: ['Final Chapter', 'Captain Clover', 'Vesper broke the weather vane. A storm is swallowing the valley.', 'Carry the last golden pollen through every beacon. Bring the future home.', 'storm']
  };

  const prologue = [
    ['Prologue', 'The Last Golden Bloom', 'For one hundred seasons, Clover Garden fed every hive in the valley. Then the flowers began to close, and the honey stores turned silent.'],
    ['Three nights earlier', 'A Promise in the Dark', 'Mara, keeper of the moonflowers, found one living golden bloom. Its pollen could wake the garden—but only a flyer brave enough to cross the coming storm could carry it.'],
    ['Dawn', 'A Guardian Takes Flight', 'Pip was the smallest courier in Clover Hive. Today, Captain Clover gives Pip a guardian crest and one chance to prove that courage is not measured by the size of your wings.']
  ];
  const epilogue = [
    ['Epilogue', 'The Garden Remembers', 'The golden pollen reaches the heart of the hive. Warm light moves through every honeycomb, then spills into the roots below.'],
    ['The next morning', 'A Valley in Bloom', 'The moonflowers open. Bees return to the sky. Even the old weather vane turns toward a gentler wind.'],
    ['Guardian Pip', 'Courage Has Wings', 'Captain Clover fastens the golden crest to Pip’s flight jacket. A new guardian watches over Clover Garden—and this is only the first adventure.']
  ];

  let scene, camera, renderer, clock, bee, beeWings = [], rain, pulseMesh, water, grass, sky, sunLight;
  let rings = [], flowers = [], hornets = [], decorative = [], npcBees = [], projectiles = [], effectParticles = [], pickups = [];
  let mission = 'title', paused = false, progress = 0, score = 0, best = Number(localStorage.getItem('nectarFlightBest') || 0);
  let health = 1, energy = 1, pollen = 0, timer = 0, pulseCooldown = 0, pulseTime = 0, hurtTime = 0;
  let yaw = 0, pitch = -0.08, elapsed = 0, toastTimer = 0, radioTimer = 0, lightning = 0;
  let storyMode = 'prologue', storyIndex = 0, combo = 0, comboTimer = 0, bank = 0, lastProgress = -1;
  const storyFlags = new Set();
  const position = new THREE.Vector3(0, 4, -8);
  const velocity = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const cameraDesired = new THREE.Vector3();
  const keys = new Set();
  let audio = null;

  const flightPoints = [
    [0,3,5], [3.5,5,12], [-1,7,20], [-8,4.2,26],
    [-16,6.4,21], [-22,3.2,12], [-15,5.2,4], [-7,3,-4]
  ];
  const flowerPoints = [
    [8,1.6,8], [17,1.8,5], [28,1.7,11], [31,1.9,-7], [7,1.7,-14],
    [-6,1.8,-19], [-20,1.7,-10], [-29,1.9,4], [-20,1.7,24], [3,1.8,29]
  ];
  const stormPoints = [
    [25,5,21], [18,8,13], [11,4,4], [2,7,-5],
    [-8,3.3,-12], [-17,6.5,-18], [-25,4,-24], [-32,2.5,-27]
  ];
  const hornetAnchors = [[10,4,8], [18,6,-3], [-4,5,-8], [-13,4,11], [4,8,18]];

  function material(color, roughness = .75, metalness = .02, transparent = false, opacity = 1) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent, opacity, side: transparent ? THREE.DoubleSide : THREE.FrontSide });
  }

  function mesh(geometry, mat, parent = scene) {
    const m = new THREE.Mesh(geometry, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function buildSky() {
    const uniforms = {
      top: { value: new THREE.Color(0x287fb3) },
      horizon: { value: new THREE.Color(0xc9eaf0) },
      storm: { value: 0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform float storm; varying vec3 vWorld; void main(){ float h=normalize(vWorld).y; float f=smoothstep(-0.18,0.62,h); vec3 day=mix(horizon,top,f); vec3 dark=mix(vec3(.17,.21,.29),vec3(.055,.085,.14),f); gl_FragColor=vec4(mix(day,dark,storm),1.0); }'
    });
    sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), mat);
    scene.add(sky);
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,3,128,128,120);g.addColorStop(0,'rgba(255,250,205,1)');g.addColorStop(.18,'rgba(255,222,125,.95)');g.addColorStop(.52,'rgba(255,190,65,.25)');g.addColorStop(1,'rgba(255,180,40,0)');x.fillStyle=g;x.fillRect(0,0,256,256);
    const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));flare.scale.set(18,18,1);flare.position.set(-58,58,-90);scene.add(flare);
  }

  function makeGroundTexture() {
    const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#4f9148';x.fillRect(0,0,512,512);
    for(let i=0;i<9000;i++){const tone=70+Math.floor(Math.random()*35);x.fillStyle=`rgba(${38+Math.random()*22},${tone+35},${35+Math.random()*25},${.12+Math.random()*.2})`;x.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*3);}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(12,12);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
  }

  function buildGrass() {
    const count=1500,geo=new THREE.PlaneGeometry(.12,.65),mat=new THREE.MeshStandardMaterial({color:0x347b39,roughness:.95,side:THREE.DoubleSide,alphaTest:.2});
    grass=new THREE.InstancedMesh(geo,mat,count);grass.castShadow=false;grass.receiveShadow=true;const o=new THREE.Object3D();let n=0;
    while(n<count){const x=(Math.random()-.5)*112,z=(Math.random()-.5)*112;if(Math.abs(x)<5.2||Math.abs(z)<4.2||(x>10&&x<29&&z>-26&&z<-8))continue;o.position.set(x,.3,z);o.rotation.set(0,Math.random()*TAU,(Math.random()-.5)*.18);const s=.55+Math.random()*.85;o.scale.set(s,s,s);o.updateMatrix();grass.setMatrixAt(n++,o.matrix);}
    grass.instanceMatrix.needsUpdate=true;scene.add(grass);
  }

  function createRock(x,z,s){const r=mesh(new THREE.DodecahedronGeometry(s,1),material(0x78847d,.96));r.position.set(x,s*.42,z);r.scale.set(1.25,.62,.9);r.rotation.set(Math.random(),Math.random()*TAU,Math.random()*.3);}

  function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x74bedc);
    scene.fog = new THREE.FogExp2(0x9ed0df, .009);
    camera = new THREE.PerspectiveCamera(67, innerWidth / innerHeight, .1, 220);
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .82;
    renderer.physicallyCorrectLights = true;
    $('game').appendChild(renderer.domElement);
    clock = new THREE.Clock();

    const hemi = new THREE.HemisphereLight(0xcfefff, 0x365d31, .88);
    scene.add(hemi);
    sunLight = new THREE.DirectionalLight(0xfff1c5, 2.4);
    sunLight.position.set(-24, 42, -18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -65; sunLight.shadow.camera.right = 65;
    sunLight.shadow.camera.top = 65; sunLight.shadow.camera.bottom = -65;
    sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 130;
    sunLight.shadow.bias = -.00035;
    scene.add(sunLight);

    buildSky();
    buildWorld();
    bee = createBee(false);
    scene.add(bee);
    buildMissionObjects();
    buildRain();
    buildPulse();
    buildPickups();
    createNpcBees();
    bindEvents();
    updateBest();
    resetAdventure();
    const preview=new URLSearchParams(location.search);
    if(preview.has('boss')){setMission('hornets');hornets.slice(0,4).forEach(h=>{h.userData.alive=false;h.visible=false;});progress=4;updateHornets(.016);}
    else if(preview.has('storm'))setMission('storm');
    else if(preview.has('smoke'))setMission('flight');
    else if(preview.has('story')){storyMode='prologue';storyIndex=0;showStory();}
    else showPanel('title');
    animate();
  }

  function buildWorld() {
    const terrain = new THREE.PlaneGeometry(125, 125, 72, 72);
    const tp=terrain.attributes.position;
    for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getY(i),edge=clamp((Math.min(Math.abs(x),Math.abs(z))-5)/24,0,1);tp.setZ(i,(Math.sin(x*.17)+Math.cos(z*.14)+Math.sin((x+z)*.07))*.38*edge);}
    terrain.computeVertexNormals();
    const groundMat=material(0x6a9d58,.96);groundMat.map=makeGroundTexture();groundMat.map.encoding=THREE.sRGBEncoding;
    const ground = mesh(terrain, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;

    const pathMat = material(0xd7c58e);
    const pathA = mesh(new THREE.PlaneGeometry(9, 100), pathMat); pathA.rotation.x = -Math.PI/2; pathA.position.y = .015;
    const pathB = mesh(new THREE.PlaneGeometry(100, 7), pathMat); pathB.rotation.x = -Math.PI/2; pathB.position.y = .02;

    const waterMat = new THREE.MeshPhysicalMaterial({color:0x2f8fc0,roughness:.12,metalness:.05,transparent:true,opacity:.78,clearcoat:1,clearcoatRoughness:.1});
    water = mesh(new THREE.CylinderGeometry(7.5, 8, .18, 64), waterMat);
    water.position.set(19, .02, -17);
    const pondGlow = new THREE.PointLight(0x62c9ef, .8, 22); pondGlow.position.set(19, 2, -17); scene.add(pondGlow);

    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU;
      createTree(Math.cos(a) * (47 + (i%2)*3), Math.sin(a) * (44 + (i%3)), .85 + (i%3)*.13);
    }
    for (let i = 0; i < 52; i++) {
      const x = ((i * 29) % 101) - 50, z = ((i * 47) % 97) - 48;
      if (Math.abs(x) > 6 && !(x > 9 && z < -8 && z > -27)) createDecorFlower(x, z, i % 4);
    }
    buildGrass();
    for(let i=0;i<28;i++){const a=i*2.399,s=18+(i%7)*5;createRock(Math.cos(a)*s,Math.sin(a)*s,.28+(i%4)*.13);}
    for (let i = -6; i <= 6; i++) {
      const post = mesh(new THREE.BoxGeometry(.25, 1.45, 3.4), material(0xe4e1ca));
      post.position.set(-13, .72, i * 4);
    }
    createHive();
    createGazebo();
    createClouds();
  }

  function createTree(x, z, s) {
    const group = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(.3*s, .5*s, 4*s, 9), material(0x745039), group); trunk.position.y = 2*s;
    const crownMat = material(0x39884e);
    [[0,4.6,0,1.8], [1.1,4.2,.1,1.45], [-1,4.1,.2,1.35], [0,5.5,.2,1.35]].forEach(p => {
      const c = mesh(new THREE.IcosahedronGeometry(p[3]*s, 2), crownMat, group); c.position.set(p[0]*s,p[1]*s,p[2]*s);
    });
    group.position.set(x,0,z); scene.add(group);
  }

  function createDecorFlower(x, z, kind) {
    const colors = [0xf56d9c, 0xf7df62, 0xaf83e8, 0xf28d56];
    const g = new THREE.Group();
    const stem = mesh(new THREE.CylinderGeometry(.025,.045,.62,6), material(0x2f8a45),g); stem.position.y=.31;
    const center = mesh(new THREE.SphereGeometry(.12,9,7), material(0xf5be33),g); center.position.y=.65;
    for(let i=0;i<6;i++){ const p=mesh(new THREE.SphereGeometry(.12,8,5),material(colors[kind]),g); p.scale.set(1.5,.35,.8); p.position.set(Math.cos(i/6*TAU)*.2,.65,Math.sin(i/6*TAU)*.2); }
    g.position.set(x,0,z); g.scale.setScalar(.85+(kind%3)*.12); scene.add(g); decorative.push(g);
  }

  function createHive() {
    const g = new THREE.Group();
    const honey = material(0xe7ad35), dark = material(0x5e3d20);
    const body = mesh(new THREE.BoxGeometry(7,4.5,5.5), honey, g); body.position.y=2.25;
    for(let i=0;i<4;i++){ const rail=mesh(new THREE.BoxGeometry(6.4-i*.45,.14,.19),dark,g); rail.position.set(0,.85+i,2.83); }
    const door=mesh(new THREE.CylinderGeometry(.65,.65,.22,28),dark,g); door.rotation.x=Math.PI/2; door.position.set(0,2,2.84);
    const roof=mesh(new THREE.ConeGeometry(5.3,2.2,4),material(0x83522b),g); roof.rotation.y=Math.PI/4; roof.position.y=5.6;
    g.position.set(-34,0,-30); scene.add(g);
    const glow=new THREE.PointLight(0xffc53f,2.2,18); glow.position.set(-34,3,-25); scene.add(glow);
  }

  function createGazebo(){
    const g=new THREE.Group(), wood=material(0xd9d0ab), roof=material(0x4f7867);
    for(let i=0;i<6;i++){const a=i/6*TAU,p=mesh(new THREE.CylinderGeometry(.13,.16,4,8),wood,g);p.position.set(Math.cos(a)*3,2,Math.sin(a)*3);}
    const r=mesh(new THREE.ConeGeometry(4.2,2.1,6),roof,g);r.position.y=5;
    g.position.set(25,0,24);scene.add(g);
  }

  function createClouds(){
    const cloudMat=material(0xffffff,.95,0,true,.72);
    for(let c=0;c<8;c++){const g=new THREE.Group();for(let i=0;i<5;i++){const p=mesh(new THREE.SphereGeometry(2.2+(i%2),10,8),cloudMat,g);p.position.set(i*2.5-5,Math.sin(i)*.8,0);}g.position.set(((c*23)%90)-45,24+(c%3)*5,((c*41)%100)-50);g.userData.speed=.35+(c%3)*.12;scene.add(g);decorative.push(g);}
  }

  function cylinderBetween(a,b,r,mat,parent){const d=new THREE.Vector3().subVectors(b,a),m=mesh(new THREE.CylinderGeometry(r,r,d.length(),7),mat,parent);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.clone().normalize());return m;}

  function createBee(enemy, trackWings = true) {
    const g = new THREE.Group();
    const yellow = material(enemy ? 0x8c3438 : 0xf0b833), black = material(0x2d2824);
    const body = mesh(new THREE.SphereGeometry(.62,16,12), yellow, g); body.scale.set(.9,.78,1.35);
    const head = mesh(new THREE.SphereGeometry(.39,14,10), enemy ? material(0x6f252b) : black, g); head.position.z=.83;
    for(let s of [-.28,.27]){const band=mesh(new THREE.TorusGeometry(.49,.105,8,20),black,g);band.rotation.x=Math.PI/2;band.position.z=s;}
    const eyeMat=material(enemy?0xff8b36:0x62c9e9,.22,.1);
    for(let side of [-1,1]){const eye=mesh(new THREE.SphereGeometry(.1,9,7),eyeMat,g);eye.position.set(side*.24,.1,1.14);}
    const wingMat=material(enemy?0xbed0d7:0xd9f4ff,.2,.02,true,.48);
    for(let side of [-1,1]){const wing=mesh(new THREE.SphereGeometry(.5,12,8),wingMat,g);wing.scale.set(1.15,.09,1.55);wing.position.set(side*.58,.31,-.05);wing.userData.side=side; if(!enemy&&trackWings) beeWings.push(wing);}
    const limb=material(enemy?0x3a2627:0x352f29,.9);
    for(let side of [-1,1]){
      cylinderBetween(new THREE.Vector3(side*.28,-.25,.38),new THREE.Vector3(side*.55,-.62,.58),.035,limb,g);
      cylinderBetween(new THREE.Vector3(side*.55,-.62,.58),new THREE.Vector3(side*.78,-.72,.35),.026,limb,g);
      cylinderBetween(new THREE.Vector3(side*.31,-.29,-.15),new THREE.Vector3(side*.62,-.63,-.18),.036,limb,g);
      cylinderBetween(new THREE.Vector3(side*.62,-.63,-.18),new THREE.Vector3(side*.78,-.66,-.55),.026,limb,g);
      cylinderBetween(new THREE.Vector3(side*.17,.22,1.08),new THREE.Vector3(side*.33,.55,1.38),.025,limb,g);
      const tip=mesh(new THREE.SphereGeometry(.045,7,5),limb,g);tip.position.set(side*.33,.55,1.38);
    }
    const stinger=mesh(new THREE.ConeGeometry(.09,.42,8),limb,g);stinger.rotation.x=-Math.PI/2;stinger.position.z=-1.02;
    if(!enemy){const crest=mesh(new THREE.TorusGeometry(.18,.035,6,18),material(0xffdf63,.25,.55),g);crest.position.set(0,.55,.25);crest.rotation.x=Math.PI/2;}
    g.userData.enemy=enemy; return g;
  }

  function buildMissionObjects() {
    const ringMat = material(0xffd743,.25,.42,true,.95);
    flightPoints.forEach((p,i)=>{const r=mesh(new THREE.TorusGeometry(1.42,.16,12,32),ringMat.clone());r.position.fromArray(p);r.userData={mission:'flight',index:i};rings.push(r);});
    stormPoints.forEach((p,i)=>{const r=mesh(new THREE.TorusGeometry(1.68,.2,12,32),ringMat.clone());r.position.fromArray(p);r.userData={mission:'storm',index:i};rings.push(r);});
    flowerPoints.forEach((p,i)=>flowers.push(createMissionFlower(p,i)));
    hornetAnchors.forEach((p,i)=>{const h=createBee(true);h.position.fromArray(p);h.scale.setScalar(i===4?1.72:1.08);h.userData={index:i,alive:true,boss:i===4,hp:i===4?3:1,maxHp:i===4?3:1,anchor:new THREE.Vector3(...p),attackCooldown:1+i*.3,shotCooldown:1.5+i*.2};scene.add(h);hornets.push(h);});
  }

  function createMissionFlower(p, i) {
    const colors=[0xf65c91,0xf3da45,0xa16fe3,0xf18a43],g=new THREE.Group();
    const stem=mesh(new THREE.CylinderGeometry(.06,.1,1.45,8),material(0x238043),g);stem.position.y=.72;
    const center=mesh(new THREE.SphereGeometry(.27,12,9),material(0xffc52f),g);center.position.y=1.5;
    for(let k=0;k<8;k++){const petal=mesh(new THREE.SphereGeometry(.27,10,7),material(colors[i%4]),g);petal.scale.set(1.35,.25,.72);petal.position.set(Math.cos(k/8*TAU)*.48,1.5,Math.sin(k/8*TAU)*.48);}
    const glow=new THREE.PointLight(0xffdb55,1.8,5);glow.position.y=2;g.add(glow);
    g.position.set(p[0],0,p[2]);g.userData={index:i,collected:false,baseY:0};scene.add(g);return g;
  }

  function buildRain(){
    const count=750,geo=new THREE.BufferGeometry(),data=new Float32Array(count*3);
    for(let i=0;i<count;i++){data[i*3]=(Math.random()-.5)*100;data[i*3+1]=Math.random()*38;data[i*3+2]=(Math.random()-.5)*100;}
    geo.setAttribute('position',new THREE.BufferAttribute(data,3));
    rain=new THREE.Points(geo,new THREE.PointsMaterial({color:0xb8def0,size:.1,transparent:true,opacity:.7}));rain.visible=false;scene.add(rain);
  }

  function buildPulse(){pulseMesh=mesh(new THREE.SphereGeometry(1,16,10),new THREE.MeshBasicMaterial({color:0xffe05c,wireframe:true,transparent:true,opacity:0}));pulseMesh.visible=false;}

  function buildPickups(){
    [[12,5,-4],[-10,7,16],[24,4,18],[-25,5,14],[3,9,23],[-17,3,-23]].forEach((p,i)=>{const g=new THREE.Group(),core=mesh(new THREE.OctahedronGeometry(.28,1),material(0x8de8ff,.15,.35,true,.92),g),halo=mesh(new THREE.TorusGeometry(.43,.025,6,20),new THREE.MeshBasicMaterial({color:0xbff5ff,transparent:true,opacity:.7}),g);halo.rotation.x=Math.PI/2;const light=new THREE.PointLight(0x70dcff,1.5,4);g.add(light);g.position.fromArray(p);g.userData={index:i,collected:false,baseY:p[1]};scene.add(g);pickups.push(g);});
  }

  function createNpcBees(){
    for(let i=0;i<6;i++){const n=createBee(false,false);n.scale.setScalar(.55+(i%3)*.08);n.userData={angle:i/6*TAU,radius:4.5+(i%2)*1.8,height:2.4+(i%3)*.7,speed:.35+(i%3)*.08};scene.add(n);npcBees.push(n);}
  }

  function burst(at,color=0xffdf55,count=14){for(let i=0;i<count;i++){const m=mesh(new THREE.SphereGeometry(.045+Math.random()*.045,5,4),new THREE.MeshBasicMaterial({color,transparent:true,opacity:1}));m.position.copy(at);m.userData={velocity:new THREE.Vector3((Math.random()-.5)*3,Math.random()*2.5,(Math.random()-.5)*3),life:.7+Math.random()*.45,maxLife:1.15};effectParticles.push(m);}}

  function fireSting(from,to,boss){const m=mesh(new THREE.SphereGeometry(boss ? .18 : .11,8,6),new THREE.MeshBasicMaterial({color:boss?0xff4538:0xff9b38}));m.position.copy(from);m.userData={velocity:to.clone().sub(from).normalize().multiplyScalar(boss?8:6.5),life:5,boss};scene.add(m);projectiles.push(m);}

  function bindEvents(){
    addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
    addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyP'&&isActive())togglePause();if(e.code==='Escape'&&document.pointerLockElement)document.exitPointerLock();if(e.code==='Enter')handleEnter();if(e.code==='KeyE')tryPulse();});
    addEventListener('keyup',e=>keys.delete(e.code));
    addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&isActive()&&!paused){yaw-=e.movementX*.0025;pitch=clamp(pitch-e.movementY*.0021,-.58,.48);}});
    renderer.domElement.addEventListener('click',()=>{if(isActive()&&!paused)renderer.domElement.requestPointerLock();});
    $('startButton').onclick=startAdventure;$('acceptButton').onclick=acceptMission;$('resumeButton').onclick=()=>togglePause(false);$('restartButton').onclick=()=>{resetAdventure();startAdventure();};$('titleButton').onclick=returnTitle;$('storyNext').onclick=advanceStory;$('storySkip').onclick=skipStory;
  }

  function initAudio(){if(audio)return;audio=new (window.AudioContext||window.webkitAudioContext)();}
  function tone(freq=600,duration=.18,type='sine',gain=.05){initAudio();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}
  function chime(){tone(660,.35,'sine',.055);setTimeout(()=>tone(990,.45,'sine',.045),100);}
  function buzz(){tone(145,.24,'sawtooth',.025);}

  function resetAdventure(){
    progress=score=combo=0;comboTimer=0;health=energy=1;pollen=0;timer=pulseCooldown=pulseTime=hurtTime=0;paused=false;lastProgress=-1;storyFlags.clear();velocity.set(0,0,0);position.set(0,4,-8);yaw=0;pitch=-.08;
    flowers.forEach(f=>{f.userData.collected=false;f.visible=false;});hornets.forEach(h=>{h.userData.alive=true;h.userData.hp=h.userData.maxHp;h.visible=false;});rings.forEach(r=>r.visible=false);pickups.forEach(p=>{p.userData.collected=false;p.visible=true;});rain.visible=false;
    projectiles.forEach(p=>scene.remove(p));projectiles=[];effectParticles.forEach(p=>scene.remove(p));effectParticles=[];$('bossBar').classList.remove('visible');$('radio').classList.remove('visible');document.body.classList.remove('cinematic');
  }
  function startAdventure(){initAudio();resetAdventure();storyMode='prologue';storyIndex=0;showStory();}
  function returnTitle(){mission='title';showPanel('title');$('hud').classList.remove('visible');document.body.classList.remove('cinematic');updateBest();}
  function handleEnter(){if(mission==='title')startAdventure();else if(mission==='story')advanceStory();else if(briefings[mission])acceptMission();else if(mission==='victory'||mission==='gameover')returnTitle();}
  function showStory(){const pages=storyMode==='prologue'?prologue:epilogue,p=pages[storyIndex];mission='story';$('storyKicker').textContent=p[0];$('storyTitle').textContent=p[1];$('storyText').textContent=p[2];$('storyNext').textContent=storyIndex===pages.length-1?(storyMode==='prologue'?'Begin Chapter One':'See Final Score'):'Continue';showPanel('story');$('hud').classList.remove('visible');$('radio').classList.remove('visible');document.body.classList.add('cinematic');if(document.pointerLockElement)document.exitPointerLock();tone(220+storyIndex*55,.8,'sine',.018);}
  function advanceStory(){const pages=storyMode==='prologue'?prologue:epilogue;if(storyIndex<pages.length-1){storyIndex++;showStory();return;}document.body.classList.remove('cinematic');if(storyMode==='prologue'){mission='briefFlight';showBriefing();}else showEnding(true);}
  function skipStory(){document.body.classList.remove('cinematic');if(storyMode==='prologue'){mission='briefFlight';showBriefing();}else showEnding(true);}
  function acceptMission(){const target=briefings[mission][4];setMission(target);tone(520,.3,'triangle',.05);}
  function setMission(next){
    mission=next;progress=0;velocity.set(0,0,0);pulseCooldown=0;paused=false;showPanel(null);$('hud').classList.add('visible');
    rings.forEach(r=>r.visible=r.userData.mission===next);flowers.forEach(f=>f.visible=next==='pollen'&&!f.userData.collected);hornets.forEach(h=>h.visible=next==='hornets'&&h.userData.alive&&!h.userData.boss);rain.visible=next==='storm';
    if(next==='flight'){position.set(0,3,-3);yaw=0;}
    if(next==='pollen'){position.set(-2,3.5,-5);yaw=.35;}
    if(next==='hornets'){position.set(5,4,6);yaw=1.4;}
    if(next==='storm'){position.set(29,5,27);yaw=-2.4;timer=72;scene.background.set(0x354459);scene.fog.color.set(0x4b5d70);sky.material.uniforms.storm.value=1;sunLight.intensity=.55;}
    else {scene.background.set(0x74bedc);scene.fog.color.set(0x9ed0df);sky.material.uniforms.storm.value=0;sunLight.intensity=2.4;}
    radio('Captain Clover',next==='flight'?'Pip, breathe with the wind. Precision before speed.':next==='pollen'?'Mara marked every living bloom. Bring each one home.':next==='hornets'?'Vesper is leading the attack. Watch for ranged stings.':'The storm is moving faster than forecast. Follow the light, Pip.');
    updateHUD();setTimeout(()=>renderer.domElement.requestPointerLock(),100);
  }

  function complete(nextBrief, bonus){score+=bonus;best=Math.max(best,score);localStorage.setItem('nectarFlightBest',best);chime();mission=nextBrief;projectiles.forEach(p=>scene.remove(p));projectiles=[];$('bossBar').classList.remove('visible');showBriefing();$('hud').classList.remove('visible');if(document.pointerLockElement)document.exitPointerLock();}
  function showBriefing(){
    const b=briefings[mission];rings.forEach(r=>r.visible=false);flowers.forEach(f=>f.visible=false);hornets.forEach(h=>h.visible=false);rain.visible=false;
    $('chapter').textContent=b[0];$('speaker').textContent=b[1];$('dialogue').textContent=b[2];$('dialogue2').textContent=b[3];showPanel('briefing');
  }
  function showPanel(id){['title','story','briefing','pause','ending'].forEach(x=>$(x).classList.toggle('visible',x===id));}
  function togglePause(force){if(!isActive())return;paused=force===undefined?!paused:force;if(paused){showPanel('pause');if(document.pointerLockElement)document.exitPointerLock();}else{showPanel(null);renderer.domElement.requestPointerLock();}}
  function isActive(){return ['flight','pollen','hornets','storm'].includes(mission);}

  function radio(speaker,text,duration=4.8){$('radioSpeaker').textContent=speaker;$('radioText').textContent=text;$('radio').classList.add('visible');radioTimer=duration;}

  function tryPulse(){
    if(mission!=='hornets'||paused||pulseCooldown>0)return;pulseCooldown=2.2;pulseTime=.55;tone(780,.42,'sine',.08);
    hornets.forEach(h=>{if(h.visible&&h.userData.alive&&h.position.distanceToSquared(position)<34){h.userData.hp--;burst(h.position,h.userData.boss?0xff653b:0xffc13b,h.userData.boss?26:14);buzz();if(h.userData.hp<=0){h.userData.alive=false;h.visible=false;progress++;score+=h.userData.boss?1800:600;toast(h.userData.boss?'VESPER RETREATS  +1800':'HORNET DRIVEN OFF  +600');if(h.userData.boss)radio('Vesper','This garden is not worth the storm that is coming...');}else{toast(`VESPER ARMOR ${h.userData.hp} / ${h.userData.maxHp}`);radio('Scout Bumble','Direct hit! Vesper’s armor is cracking.');}}});
    if(progress>=5)complete('briefStorm',3200);
  }

  function update(dt){
    elapsed+=dt;if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('visible');}if(radioTimer>0){radioTimer-=dt;if(radioTimer<=0)$('radio').classList.remove('visible');}if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0)combo=0;}
    animateWorld(dt);
    if(mission==='title'){yaw+=dt*.14;position.set(Math.sin(elapsed*.18)*5,4.2,Math.cos(elapsed*.18)*5);updateBee(dt);updateCamera(dt);return;}
    if(!isActive()||paused)return;
    pulseCooldown=Math.max(0,pulseCooldown-dt);pulseTime=Math.max(0,pulseTime-dt);hurtTime=Math.max(0,hurtTime-dt);
    updateMovement(dt);updateBee(dt);updateMission(dt);updatePickups();updateProjectiles(dt);storyBeat();updateCamera(dt);updateHUD();
  }

  function updateMovement(dt){
    const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),dir=new THREE.Vector3();
    if(keys.has('KeyW'))dir.add(forward);if(keys.has('KeyS'))dir.sub(forward);if(keys.has('KeyD'))dir.add(right);if(keys.has('KeyA'))dir.sub(right);if(keys.has('Space'))dir.y+=.78;if(keys.has('ControlLeft')||keys.has('ControlRight'))dir.y-=.78;
    if(keys.has('ArrowLeft'))yaw+=dt*1.5;if(keys.has('ArrowRight'))yaw-=dt*1.5;if(keys.has('ArrowUp'))pitch=clamp(pitch+dt*.75,-.58,.48);if(keys.has('ArrowDown'))pitch=clamp(pitch-dt*.75,-.58,.48);
    const boosting=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&energy>.02&&dir.lengthSq()>.01,speed=boosting?16:9;
    bee.userData.boosting=boosting;const bankTarget=(keys.has('KeyA') ? .34 : 0)+(keys.has('KeyD') ? -.34 : 0);bank+=(bankTarget-bank)*clamp(dt*6,0,1);
    energy=clamp(energy+(boosting?-.23:.12)*dt,0,1);if(dir.lengthSq()>.001)dir.normalize().multiplyScalar(speed);
    velocity.lerp(dir,clamp(dt*5.2,0,1));if(dir.lengthSq()<.01)velocity.multiplyScalar(1-clamp(dt*2.3,0,.92));
    if(mission==='storm'){velocity.x+=Math.sin(elapsed*1.7)*2.2*dt;velocity.z+=Math.sin(elapsed*.77)*1.1*dt;}
    position.addScaledVector(velocity,dt);position.x=clamp(position.x,-56,56);position.z=clamp(position.z,-56,56);position.y=clamp(position.y,1,24);
    bee.userData.trailTimer=(bee.userData.trailTimer||0)-dt;if(boosting&&bee.userData.trailTimer<=0){bee.userData.trailTimer=.07;burst(position.clone().addScaledVector(forward,-.7),0xffd64b,2);}
  }

  function updateBee(){
    bee.position.copy(position);bee.rotation.set(-pitch*.35,yaw,bank);bee.scale.setScalar(hurtTime>0&&Math.floor(elapsed*14)%2?1.12:1);
    beeWings.forEach(w=>{w.rotation.z=w.userData.side*(.52+Math.sin(elapsed*(bee.userData.boosting?42:28))*.42);});
    if(pulseTime>0){pulseMesh.visible=true;pulseMesh.position.copy(position);const t=1-pulseTime/.55;pulseMesh.scale.setScalar(.5+t*6);pulseMesh.material.opacity=(1-t)*.7;}else pulseMesh.visible=false;
  }

  function updateMission(dt){
    if(mission==='flight'){
      const target=new THREE.Vector3(...flightPoints[progress]);if(position.distanceToSquared(target)<3){burst(target,0xffdc55,18);progress++;score+=250;tone(850,.18,'sine',.05);toast('RING CLEARED  +250');if(progress>=8)complete('briefPollen',1200);}
    }else if(mission==='pollen'){
      flowers.forEach(f=>{if(!f.userData.collected&&position.distanceToSquared(new THREE.Vector3(f.position.x,1.6,f.position.z))<3.2){f.userData.collected=true;f.visible=false;progress++;pollen=clamp(pollen+.1,0,1);combo=comboTimer>0?combo+1:1;comboTimer=6;const gain=320+combo*60;score+=gain;burst(new THREE.Vector3(f.position.x,1.7,f.position.z),0xffd34d,24);tone(920+combo*25,.2,'sine',.055);toast(`POLLEN CHAIN x${combo}  +${gain}`);}});if(progress>=10)complete('briefHornets',1800+combo*100);
    }else if(mission==='hornets')updateHornets(dt);
    else if(mission==='storm'){
      timer-=dt;const target=new THREE.Vector3(...stormPoints[progress]);if(position.distanceToSquared(target)<4){burst(target,0x8ce8ff,24);progress++;score+=450;tone(820,.18,'triangle',.055);toast('BEACON REACHED  +450');if(progress>=8){score+=3500+Math.max(0,Math.floor(timer*50));finish(true);}}
      if(timer<=0){timer=0;finish(false);}
    }
  }

  function updateHornets(dt){
    const boss=hornets[4];
    if(progress>=4&&boss.userData.alive&&!boss.visible){boss.visible=true;boss.position.set(4,11,22);radio('Vesper','You saved flowers. I command the sky. Come closer, little courier.');tone(95,.8,'sawtooth',.07);}
    hornets.forEach((h,i)=>{
      if(!h.userData.alive||!h.visible)return;
      h.userData.attackCooldown=Math.max(0,h.userData.attackCooldown-dt);h.userData.shotCooldown=Math.max(0,h.userData.shotCooldown-dt);
      const radius=h.userData.boss?7:4,speed=h.userData.boss?1.25:.8;
      const patrol=h.userData.anchor.clone().add(new THREE.Vector3(Math.sin(elapsed*speed+i*1.7)*radius,Math.sin(elapsed*1.6+i)*(h.userData.boss?2.2:1.2),Math.cos(elapsed*(speed+.1)+i*2.1)*radius));
      if(patrol.distanceToSquared(position)<(h.userData.boss?420:220))patrol.lerp(position,h.userData.boss ? .42 : .34);
      h.position.lerp(patrol,clamp(dt*(h.userData.boss?3.8:3),0,1));h.lookAt(position);
      if(h.position.distanceToSquared(position)<340&&h.userData.shotCooldown<=0){fireSting(h.position.clone(),position.clone().addScaledVector(velocity,.18),h.userData.boss);h.userData.shotCooldown=h.userData.boss?1.05:2.2+Math.random();tone(h.userData.boss?120:180,.12,'sawtooth',.018);}
      if(h.position.distanceToSquared(position)<2.1&&h.userData.attackCooldown<=0){damagePlayer(h.userData.boss ? .26 : .16,'WING COLLISION!');h.userData.attackCooldown=1.25;}
    });
    $('bossBar').classList.toggle('visible',boss.visible&&boss.userData.alive);
    $('bossBar').querySelector('b').style.width=`${boss.userData.hp/boss.userData.maxHp*100}%`;
  }

  function damagePlayer(amount,message){health=clamp(health-amount,0,1);hurtTime=.7;buzz();toast(message);if(health<=0)finish(false);}

  function updateProjectiles(dt){
    for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i];p.userData.life-=dt;p.position.addScaledVector(p.userData.velocity,dt);p.scale.setScalar(1+Math.sin(elapsed*18)*.14);if(p.position.distanceToSquared(position)<.7){damagePlayer(p.userData.boss ? .22 : .1,p.userData.boss?'VESPER STING!':'INCOMING STING!');burst(p.position,0xff633f,9);p.userData.life=0;}if(p.userData.life<=0){scene.remove(p);projectiles.splice(i,1);}}
  }

  function updatePickups(){
    pickups.forEach(p=>{if(!p.userData.collected&&isActive()&&p.position.distanceToSquared(position)<1.5){p.userData.collected=true;p.visible=false;health=clamp(health+.2,0,1);energy=1;score+=500;burst(p.position,0x8de8ff,20);tone(1180,.35,'sine',.05);toast('DEW CRYSTAL · HEALTH + ENERGY · +500');}});
  }

  function storyBeat(){
    const key=`${mission}:${progress}`;if(storyFlags.has(key))return;
    if(mission==='flight'&&progress===4){storyFlags.add(key);radio('Captain Clover','Halfway. Stop fighting the wind—let it finish the turn for you.');}
    else if(mission==='flight'&&progress===7){storyFlags.add(key);radio('Pip','One ring left. I can do this.');}
    else if(mission==='pollen'&&progress===1){storyFlags.add(key);radio('Mara','That glow is the flower trusting you. Carry it gently.');}
    else if(mission==='pollen'&&progress===5){storyFlags.add(key);radio('Scout Bumble','Movement beyond the north hedge. Dark wings. Fast.');}
    else if(mission==='pollen'&&progress===9){storyFlags.add(key);radio('Vesper','Thank you for gathering the harvest in one convenient place.');}
    else if(mission==='hornets'&&progress===2){storyFlags.add(key);radio('Captain Clover','Their formation is breaking. Stay mobile; those stings track your path.');}
    else if(mission==='storm'&&progress===2){storyFlags.add(key);radio('Mara','The bloom is still alive. I can feel it from here.');}
    else if(mission==='storm'&&progress===5){storyFlags.add(key);radio('Captain Clover','Lightning on the western path. Boost through before it closes!');}
    else if(mission==='storm'&&progress===7){storyFlags.add(key);radio('Pip','I see the hive. Hold on, everyone.');}
  }

  function finish(won){
    best=Math.max(best,score);localStorage.setItem('nectarFlightBest',best);$('hud').classList.remove('visible');$('bossBar').classList.remove('visible');if(document.pointerLockElement)document.exitPointerLock();if(won){storyMode='epilogue';storyIndex=0;chime();showStory();}else{buzz();showEnding(false);}
  }

  function showEnding(won){mission=won?'victory':'gameover';showPanel('ending');const rank=score>=12000?'S':score>=9500?'A':score>=7000?'B':'C';$('endingEyebrow').textContent=won?`MISSION COMPLETE · GUARDIAN RANK ${rank}`:'MISSION FAILED';$('endingTitle').textContent=won?'The Garden Is Safe':'The Garden Still Needs You';$('endingText').textContent=won?'The final pollen reached the hive before the storm. Every flower will bloom again.':'Rest your wings, study the wind, and return when you are ready.';$('finalScore').textContent=String(score).padStart(6,'0');}

  function updateCamera(dt){
    const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),cp=Math.cos(pitch);cameraTarget.copy(position).add(new THREE.Vector3(0,.25,0)).addScaledVector(forward,2);cameraDesired.set(position.x-Math.sin(yaw)*cp*8.2,position.y+3.2-Math.sin(pitch)*5,position.z-Math.cos(yaw)*cp*8.2);camera.position.lerp(cameraDesired,1-Math.pow(.0003,dt));camera.lookAt(cameraTarget);camera.rotateZ(bank*.28);const targetFov=bee&&bee.userData.boosting?76:67;camera.fov+=(targetFov-camera.fov)*clamp(dt*4,0,1);camera.updateProjectionMatrix();
  }

  function animateWorld(dt){
    decorative.forEach(o=>{if(o.userData.speed){o.position.x+=o.userData.speed*dt;if(o.position.x>58)o.position.x=-58;}});
    npcBees.forEach((n,i)=>{n.userData.angle+=dt*n.userData.speed;n.position.set(-34+Math.cos(n.userData.angle)*n.userData.radius,n.userData.height+Math.sin(elapsed*2+i)*.35,-27+Math.sin(n.userData.angle)*n.userData.radius);n.rotation.y=-n.userData.angle;});
    pickups.forEach((p,i)=>{if(p.visible){p.position.y=p.userData.baseY+Math.sin(elapsed*2.2+i)*.28;p.rotation.y+=dt*.9;p.children[1].rotation.z+=dt;}});
    flowers.forEach((f,i)=>{if(f.visible)f.position.y=Math.sin(elapsed*2+i)*.07;});
    rings.forEach(r=>{if(r.visible){r.rotation.z+=dt*.45;const active=r.userData.index===progress;r.material.color.setHex(active?0xffdd4e:0x8c9794);r.material.emissive.setHex(active?0x7a4b00:0);r.scale.setScalar(active?1+Math.sin(elapsed*5)*.05:.88);}});
    if(rain.visible){const a=rain.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){a[i]-=dt*7;a[i+1]-=dt*24;if(a[i+1]<0){a[i+1]=38;a[i]=position.x+(Math.random()-.5)*90;a[i+2]=position.z+(Math.random()-.5)*90;}}rain.geometry.attributes.position.needsUpdate=true;rain.position.set(0,0,0);}
    if(water){water.material.opacity=.72+Math.sin(elapsed*.8)*.05;water.rotation.y+=dt*.025;}
    for(let i=effectParticles.length-1;i>=0;i--){const p=effectParticles[i];p.userData.life-=dt;p.userData.velocity.y-=dt*1.2;p.position.addScaledVector(p.userData.velocity,dt);p.material.opacity=clamp(p.userData.life/p.userData.maxLife,0,1);if(p.userData.life<=0){scene.remove(p);effectParticles.splice(i,1);}}
    if(mission==='storm'){if(lightning<=0&&Math.random()<dt*.075){lightning=.14;tone(55,.55,'sawtooth',.025);}lightning=Math.max(0,lightning-dt);sunLight.intensity=lightning>0?7:.55;renderer.toneMappingExposure=lightning>0?1.18:.72;}else{renderer.toneMappingExposure=.82;}
  }

  function updateHUD(){
    if(!missionData[mission])return;const d=missionData[mission];$('missionName').textContent=d.name;$('objective').textContent=d.objective;$('progress').textContent=`Progress ${progress} / ${d.total}`;$('score').textContent=`SCORE ${String(score).padStart(6,'0')}`;$('healthBar').style.width=`${health*100}%`;$('energyBar').style.width=`${energy*100}%`;$('pollenBar').style.width=`${pollen*100}%`;
    $('timer').textContent=mission==='storm'?`TIME ${Math.ceil(timer).toString().padStart(2,'0')}`:'';$('timer').classList.toggle('danger',mission==='storm'&&timer<15);$('pulseStatus').textContent=mission==='hornets'?(pulseCooldown<=0?'PULSE READY [E]':`PULSE ${pulseCooldown.toFixed(1)}`):'';$('combo').textContent=combo>1?`POLLEN CHAIN ×${combo}`:'';
  }
  function updateBest(){$('bestScore').textContent=`BEST SCORE ${String(best).padStart(6,'0')}`;}
  function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');toastTimer=1.3;}

  function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);update(dt);if(!isActive())updateCamera(dt);renderer.render(scene,camera);}
  init();
})();
