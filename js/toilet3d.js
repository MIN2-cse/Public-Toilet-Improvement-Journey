/* ============================================================
   3D smart-toilet module (Three.js, self-hosted)
   Drag to orbit · auto-rotate · reacts to the 5-stage cycle
   ============================================================ */
import * as THREE from "../assets/vendor/three/three.module.js";
import { OrbitControls } from "../assets/vendor/addons/controls/OrbitControls.js";

const shell = document.getElementById("sceneShell");
const canvas = document.getElementById("sceneCanvas");

if (shell && canvas) {
  try {
    build(shell, canvas);
  } catch (err) {
    console.warn("3D scene unavailable:", err);
    shell.classList.add("no-webgl");
  }
}

function build(shell, canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1f2e, 0.04);

  // soft studio environment built from a gradient — makes metal, glass and
  // water read properly without downloading an HDR file
  function buildEnvironment() {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#eaf7ff");
    g.addColorStop(0.42, "#a9d3e6");
    g.addColorStop(0.56, "#4d7f99");
    g.addColorStop(1, "#0b2030");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromEquirectangular(tex).texture;
    pmrem.dispose();
    tex.dispose();
    return env;
  }
  scene.environment = buildEnvironment();
  if ("environmentIntensity" in scene) scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(4.1, 2.95, 5.0);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.02, -0.12);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 3.6;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = !reduced;
  controls.autoRotateSpeed = 0.32;
  controls.enablePan = false;

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xcfe9f8, 0x0a1a26, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4.5, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0012;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fd8e6, 0.9);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  const nozzleLight = new THREE.PointLight(0x3fb6a8, 0, 7, 2);
  nozzleLight.position.set(0.5, 1.85, 0);
  scene.add(nozzleLight);

  /* ---------- materials ---------- */
  const mat = {
    white: new THREE.MeshStandardMaterial({ color: 0xf7fbfe, roughness: 0.32, metalness: 0.08 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc6d6e0, roughness: 0.26, metalness: 0.78 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x2b7fae, roughness: 0.3, metalness: 0.32 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x133449, roughness: 0.62, metalness: 0.22 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xa9dcf0, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.38
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x4aa7d8, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.74
    }),
    board: new THREE.MeshStandardMaterial({ color: 0x1b6b4f, roughness: 0.58, metalness: 0.18 }),
    floor: new THREE.MeshStandardMaterial({ color: 0x123044, roughness: 0.92, metalness: 0.05 })
  };

  const root = new THREE.Group();
  scene.add(root);

  const add = (mesh, parent = root) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w, h, d, m, x, y, z, parent) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    return add(mesh, parent);
  };
  const cyl = (rt, rb, h, m, x, y, z, seg = 26, parent) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    mesh.position.set(x, y, z);
    return add(mesh, parent);
  };
  const sphere = (r, m, x, y, z, parent) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m);
    mesh.position.set(x, y, z);
    return add(mesh, parent);
  };
  const tube = (points, r, m) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 12, false), m);
    return add(mesh);
  };

  /* ---------- room ---------- */
  const floor = box(6.4, 0.12, 6.4, mat.floor, 0, -0.06, 0);
  floor.castShadow = false;
  const grid = new THREE.GridHelper(6.4, 16, 0x2f6f8f, 0x1a4157);
  grid.position.y = 0.012;
  grid.material.transparent = true;
  grid.material.opacity = 0.4;
  root.add(grid);

  box(6.4, 3.1, 0.12, new THREE.MeshStandardMaterial({ color: 0x0e2637, roughness: 0.95 }), 0, 1.55, -3.05);
  box(0.12, 3.1, 6.4, new THREE.MeshStandardMaterial({ color: 0x0d2233, roughness: 0.95 }), -3.1, 1.55, 0);

  /* ---------- toilet ---------- */
  const toilet = new THREE.Group();
  toilet.position.set(0.95, 0, 0.15);
  root.add(toilet);
  cyl(0.34, 0.25, 0.52, mat.white, 0, 0.26, 0, 26, toilet);
  cyl(0.35, 0.35, 0.09, mat.white, 0, 0.56, 0, 26, toilet);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 14, 32), mat.white);
  seat.rotation.x = Math.PI / 2;
  seat.position.y = 0.62;
  add(seat, toilet);
  box(0.7, 0.74, 0.3, mat.white, 0.02, 0.87, -0.42, toilet);
  box(0.74, 0.07, 0.35, mat.blue, 0.02, 1.27, -0.42, toilet);
  cyl(0.05, 0.05, 0.03, mat.steel, 0.02, 1.32, -0.42, 20, toilet);

  /* ---------- storage tank ---------- */
  const tank = new THREE.Group();
  tank.position.set(-1.6, 0, -1.15);
  root.add(tank);
  cyl(0.46, 0.46, 1.24, mat.glass, 0, 0.65, 0, 30, tank);
  const waterBody = cyl(0.41, 0.41, 0.92, mat.water, 0, 0.5, 0, 30, tank);
  cyl(0.48, 0.48, 0.09, mat.dark, 0, 1.3, 0, 30, tank);
  cyl(0.48, 0.48, 0.08, mat.steel, 0, 0.04, 0, 30, tank);
  cyl(0.07, 0.07, 0.16, mat.steel, 0.14, 1.4, 0, 18, tank);

  /* ---------- pump + valve ---------- */
  const pumpMat = mat.steel.clone();
  pumpMat.emissive = new THREE.Color(0x2b7fae);
  pumpMat.emissiveIntensity = 0.08;
  const pump = box(0.44, 0.34, 0.34, pumpMat, -0.95, 0.24, 0.62);
  const motor = cyl(0.13, 0.13, 0.34, mat.dark, -1.26, 0.24, 0.62, 22);
  motor.rotation.z = Math.PI / 2;
  const pumpLamp = sphere(0.035, new THREE.MeshStandardMaterial({ color: 0x24a27f, emissive: 0x24a27f, emissiveIntensity: 0.4 }), -0.83, 0.42, 0.79);

  const valveBody = cyl(0.11, 0.11, 0.24, mat.steel, 0, 1.42, -0.1, 20);
  const valveMat = mat.blue.clone();
  valveMat.emissive = new THREE.Color(0x2b7fae);
  valveMat.emissiveIntensity = 0.08;
  const valveHandle = box(0.34, 0.05, 0.1, valveMat, 0, 1.57, -0.1);
  const valveStem = cyl(0.03, 0.03, 0.14, mat.steel, 0, 1.5, -0.1, 12);

  /* ---------- piping ---------- */
  tube([[-1.46, 1.35, -1.15], [-1.2, 1.9, -0.85], [-0.35, 2.0, -0.35], [0, 1.58, -0.1]], 0.045, mat.steel);
  tube([[-0.95, 0.42, 0.62], [-0.72, 1.05, 0.34], [-0.28, 1.36, 0.02], [0, 1.34, -0.08]], 0.04, mat.steel);

  /* ---------- nozzles ---------- */
  const arm = cyl(0.05, 0.05, 1.0, mat.blue, 0.5, 2.06, 0, 18);
  arm.rotation.z = Math.PI / 2;
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x8fd6ef, emissive: 0x2b7fae, emissiveIntensity: 0.2, roughness: 0.25, metalness: 0.5 });
  const nozzles = [0.2, 0.5, 0.8].map((x) => {
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 16), nozzleMat);
    n.position.set(x, 1.96, 0);
    n.rotation.x = Math.PI;
    return add(n);
  });

  /* ---------- electronics ---------- */
  const esp = box(0.36, 0.26, 0.05, mat.board, 1.95, 1.6, -2.96);
  box(0.11, 0.1, 0.03, mat.steel, 1.9, 1.62, -2.92);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x4cf5c6, emissive: 0x2fe6b4, emissiveIntensity: 0.6 });
  const led = sphere(0.022, ledMat, 2.08, 1.68, -2.92);
  const pir = sphere(0.07, new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.4, emissive: 0x2b7fae, emissiveIntensity: 0.15 }), 0.95, 2.5, -2.92);
  const doorSensor = box(0.1, 0.16, 0.06, new THREE.MeshStandardMaterial({ color: 0xeaf6fc, roughness: 0.5, emissive: 0x2b7fae, emissiveIntensity: 0.12 }), 2.6, 1.5, -2.95);

  /* ---------- door outline ---------- */
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1c4055, roughness: 0.8, metalness: 0.2 });
  box(1.06, 2.24, 0.06, doorMat, 2.42, 1.12, -2.99);
  box(0.9, 2.1, 0.03, new THREE.MeshStandardMaterial({ color: 0x255a74, roughness: 0.7 }), 2.42, 1.1, -2.95);

  /* ---------- person ---------- */
  const personMat = {
    skin: new THREE.MeshStandardMaterial({ color: 0xe8b78c, roughness: 0.72, transparent: true }),
    cloth: new THREE.MeshStandardMaterial({ color: 0x3f88a8, roughness: 0.85, transparent: true }),
    dark: new THREE.MeshStandardMaterial({ color: 0x23394a, roughness: 0.8, transparent: true })
  };
  const person = new THREE.Group();
  person.position.set(1.15, 0, 1.55);
  root.add(person);
  const legL = cyl(0.07, 0.06, 0.56, personMat.dark, -0.11, 0.3, 0, 14, person);
  const legR = cyl(0.07, 0.06, 0.56, personMat.dark, 0.11, 0.3, 0, 14, person);
  cyl(0.2, 0.17, 0.72, personMat.cloth, 0, 0.9, 0, 20, person);
  sphere(0.135, personMat.skin, 0, 1.42, 0, person);
  const armL = cyl(0.05, 0.045, 0.56, personMat.skin, -0.27, 0.96, 0, 12, person);
  const armR = cyl(0.05, 0.045, 0.56, personMat.skin, 0.27, 0.96, 0, 12, person);
  armL.rotation.z = 0.12;
  armR.rotation.z = -0.12;
  sphere(0.14, personMat.dark, 0, 1.46, -0.01, person).scale.set(1, 0.72, 1);

  /* ---------- spray particles ---------- */
  const COUNT = 320;
  const sprayGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(COUNT * 3);
  const seeds = [];
  for (let i = 0; i < COUNT; i++) {
    const x = 0.12 + Math.random() * 0.76;
    const y = 1.2 + Math.random() * 0.76;
    const z = -0.32 + Math.random() * 0.64;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    seeds.push(0.012 + Math.random() * 0.03);
  }
  sprayGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const loader = new THREE.TextureLoader();
  const sprayTexture = loader.load("assets/img/water-particle.png");
  sprayTexture.colorSpace = THREE.SRGBColorSpace;
  const sprayMat = new THREE.PointsMaterial({
    color: 0xe6f8ff,
    size: 0.085,
    map: sprayTexture,
    alphaMap: sprayTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });
  const spray = new THREE.Points(sprayGeo, sprayMat);
  root.add(spray);

  /* ---------- stage state ---------- */
  const state = {
    stage: -1,
    personTarget: 1,
    sprayTarget: 0,
    waterTarget: 1,
    glow: { esp: 0.25, pump: 0.25, nozzle: 0.2, valve: 0.15 }
  };
  const stageGlow = [
    { esp: 0.3, pump: 0.15, nozzle: 0.15, valve: 0.15, person: 1, spray: 0 },
    { esp: 0.9, pump: 0.3, nozzle: 0.2, valve: 0.25, person: 0, spray: 0 },
    { esp: 2.2, pump: 0.5, nozzle: 0.35, valve: 0.6, person: 0, spray: 0 },
    { esp: 0.5, pump: 2.4, nozzle: 1.8, valve: 2.4, person: 0, spray: 1 },
    { esp: 0.3, pump: 0.4, nozzle: 0.5, valve: 0.4, person: 0, spray: 0 }
  ];

  function setStage(index) {
    state.stage = index;
    const s = stageGlow[index] || { esp: 0.22, pump: 0.15, nozzle: 0.15, valve: 0.15, person: 0, spray: 0 };
    state.personTarget = s.person;
    state.sprayTarget = s.spray;
    state.glow = { esp: s.esp, pump: s.pump, nozzle: s.nozzle, valve: s.valve };
    state.waterTarget = index === 3 ? 0.985 : index === 4 ? 0.945 : 1;
    const steps = document.querySelectorAll("#sceneSteps span");
    steps.forEach((el, i) => el.classList.toggle("on", i === index));
    const label = document.getElementById("sceneState");
    if (label) {
      const names = [
        "Occupied — cleaning locked",
        "Vacant — waiting",
        "Checking sensors",
        "Washing — valve + pump ON",
        "Idle — monitoring"
      ];
      label.innerHTML = "System state: <b>" + (names[index] || "Idle — monitoring") + "</b>";
    }
  }

  /* ---------- HUD buttons ---------- */
  const rotateBtn = document.getElementById("sceneRotate");
  const resetBtn = document.getElementById("sceneReset");
  rotateBtn &&
    rotateBtn.addEventListener("click", () => {
      controls.autoRotate = !controls.autoRotate;
      rotateBtn.classList.toggle("on", controls.autoRotate);
      rotateBtn.textContent = controls.autoRotate ? "Orbit: on" : "Orbit: off";
    });
  resetBtn &&
    resetBtn.addEventListener("click", () => {
      camera.position.set(4.1, 2.95, 5.0);
      controls.target.set(0, 1.02, -0.12);
      controls.update();
    });
  if (rotateBtn) {
    rotateBtn.classList.toggle("on", controls.autoRotate);
    rotateBtn.textContent = controls.autoRotate ? "Orbit: on" : "Orbit: off";
  }
  canvas.addEventListener("pointerdown", () => {
    if (rotateBtn) {
      controls.autoRotate = false;
      rotateBtn.classList.remove("on");
      rotateBtn.textContent = "Orbit: off";
    }
  });

  /* ---------- sizing + visibility ---------- */
  function resize() {
    const w = shell.clientWidth || 640;
    const h = canvas.clientHeight || 520;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(shell);
  window.addEventListener("resize", resize);

  let visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => entries.forEach((e) => (visible = e.isIntersecting)),
      { threshold: 0.05 }
    ).observe(shell);
  }

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  const lerp = (a, b, t) => a + (b - a) * t;

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const step = reduced ? 1 : Math.min(dt * 4, 1);

    const opacity = lerp(personMat.skin.opacity, state.personTarget, step);
    [personMat.skin, personMat.cloth, personMat.dark].forEach((m) => {
      m.opacity = opacity;
      m.visible = opacity > 0.02;
    });
    person.visible = opacity > 0.02;
    if (person.visible) {
      person.position.y = Math.sin(clock.elapsedTime * 1.6) * 0.012;
      person.rotation.y = lerp(person.rotation.y, -0.35, step * 0.5);
    }

    const wt = lerp(waterBody.scale.y, state.waterTarget, step * 0.35);
    waterBody.scale.y = wt;
    waterBody.position.y = 0.04 + 0.46 * wt;

    sprayMat.opacity = lerp(sprayMat.opacity, state.sprayTarget * 0.95, step);
    if (sprayMat.opacity > 0.02) {
      const arr = sprayGeo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3 + 1] -= seeds[i];
        if (arr[i * 3 + 1] < 0.75) {
          arr[i * 3] = 0.12 + Math.random() * 0.76;
          arr[i * 3 + 1] = 1.95;
          arr[i * 3 + 2] = -0.32 + Math.random() * 0.64;
        }
      }
      sprayGeo.attributes.position.needsUpdate = true;
    }

    ledMat.emissiveIntensity = lerp(ledMat.emissiveIntensity, 0.5 + state.glow.esp, step * 0.6);
    nozzleMat.emissiveIntensity = lerp(nozzleMat.emissiveIntensity, state.glow.nozzle, step * 0.6);
    pumpMat.emissiveIntensity = lerp(pumpMat.emissiveIntensity, state.glow.pump * 0.9, step * 0.6);
    pumpLamp.material.emissiveIntensity = lerp(pumpLamp.material.emissiveIntensity, 0.3 + state.glow.pump, step * 0.6);
    valveMat.emissiveIntensity = lerp(valveMat.emissiveIntensity, state.glow.valve * 0.9, step * 0.6);
    nozzleLight.intensity = lerp(nozzleLight.intensity, state.sprayTarget * 24, step * 0.4);

    controls.update();

    if (visible) renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  setStage(-1);
  resize();
  tick();

  window.ToiletScene = {
    setStage,
    scene,
    camera,
    controls,
    setSpray(on) {
      state.sprayTarget = on ? 1 : 0;
    }
  };
}
