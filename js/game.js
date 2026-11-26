// Main UB Drive 3D Engine: Website Showcase, Vehicle Physics, AI Traffic, Cameras & Minimap
window.UBGame = window.UBGame || {};

window.UBGame.Game = class UBDriveGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.audio = new window.UBGame.Audio();

    this.state = 'web'; // 'web' | 'playing' | 'paused' | 'ended'
    this.cameraMode = 0; // 0: Chase, 1: Hood, 2: Wide Drone, 3: Top-Down
    this.headlightsOn = false;

    // Three.js Renderer & Scene
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 760);

    // Build 3D Ulaanbaatar City
    this.city = new window.UBGame.City(this.scene);

    // Vehicle selection & Player Car
    this.selectedCarId = 'prius20';
    this.selectedColorIdx = 0;
    this.selectedCarSpec = window.UBGame.Vehicles.CAR_MODELS[0];
    this.carRig = null;
    this.skidParticles = [];

    this.player = {
      x: 0,
      y: 0,
      z: -16,
      vy: 0,
      vx: 0,
      vz: 0,
      yaw: 0,
      forwardSpeed: 0,
      steerAngle: 0,
      boost: 100,
      driftAmount: 0,
      grounded: true
    };

    // Showcase Turntable Orbit Drag on Landing Website
    this.orbitAngle = 0.58;
    this.orbitPitch = 0.22;
    this.isDraggingOrbit = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    // AI Traffic Vehicles cruising Ulaanbaatar avenues
    this.traffic = [];
    this._spawnTraffic();

    // Modes & High Scores
    this.modes = new window.UBGame.ModeManager(this);
    this.bests = this._loadBests();

    this.keys = {};
    this._rebuildPlayerCar();
    this._initWebsiteUI();
    this._bindEvents();
    this._refreshBestUI();

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._loop();
  }

  _rebuildPlayerCar() {
    if (this.carRig) {
      this.scene.remove(this.carRig.group);
    }
    const models = window.UBGame.Vehicles.CAR_MODELS;
    const spec = models.find(m => m.id === this.selectedCarId) || models[0];
    this.selectedCarSpec = spec;
    const colorObj = spec.colors[this.selectedColorIdx] || spec.colors[0];

    this.carRig = window.UBGame.Vehicles.createCarMesh(spec.id, colorObj.hex);
    this.carRig.group.position.set(this.player.x, this.player.y, this.player.z);
    this.carRig.group.rotation.y = this.player.yaw;
    this.scene.add(this.carRig.group);
    this._applyHeadlights();

    // Update UI badges
    document.getElementById('hero-car-name').textContent = spec.name;
    document.getElementById('hero-car-plate').textContent = spec.plate;
    document.getElementById('spec-engine').textContent = spec.engineLabel;
    document.getElementById('spec-topspeed').textContent = `${spec.topSpeedKmh} км/ц`;
    document.getElementById('spec-drive').textContent = spec.driveLabel;
    document.getElementById('hud-car-tag').textContent = spec.shortName;
    document.getElementById('hud-car-plate').textContent = spec.plate;
  }

  _spawnTraffic() {
    const V = window.UBGame.Vehicles;
    const lanes = [
      // Peace Avenue Eastbound & Westbound
      { axis: 'x', fixed: 4.5, dir: 1, min: -230, max: 230, kind: 'bus' },
      { axis: 'x', fixed: 4.5, dir: 1, min: -230, max: 230, kind: 'taxi' },
      { axis: 'x', fixed: -4.5, dir: -1, min: -230, max: 230, kind: 'suv' },
      { axis: 'x', fixed: -4.5, dir: -1, min: -230, max: 230, kind: 'sedan' },
      // Baga Toiruu & Narny Zam
      { axis: 'x', fixed: -106, dir: 1, min: -210, max: 210, kind: 'taxi' },
      { axis: 'x', fixed: -114, dir: -1, min: -210, max: 210, kind: 'bus' },
      { axis: 'x', fixed: 106, dir: 1, min: -210, max: 210, kind: 'suv' },
      { axis: 'x', fixed: 114, dir: -1, min: -210, max: 210, kind: 'taxi' },
      // North-South Avenues (x = -120, x = 120, x = 0 south of square)
      { axis: 'z', fixed: -124, dir: 1, min: -130, max: 130, kind: 'taxi' },
      { axis: 'z', fixed: -116, dir: -1, min: -130, max: 130, kind: 'suv' },
      { axis: 'z', fixed: 124, dir: 1, min: -130, max: 215, kind: 'bus' },
      { axis: 'z', fixed: 116, dir: -1, min: -130, max: 215, kind: 'taxi' },
      { axis: 'z', fixed: 4.5, dir: 1, min: 15, max: 215, kind: 'taxi' },
      { axis: 'z', fixed: -4.5, dir: -1, min: 15, max: 215, kind: 'suv' }
    ];

    for (let i = 0; i < lanes.length; i++) {
      const ln = lanes[i];
      const v = V.createTrafficVehicle(ln.kind);
      const tPos = ln.min + ((i * 53) % (ln.max - ln.min));
      const speed = (ln.kind === 'bus' ? 8.5 : 12.5) + (i % 3) * 1.6;
      const x = ln.axis === 'x' ? tPos : ln.fixed;
      const z = ln.axis === 'z' ? tPos : ln.fixed;
      v.group.position.set(x, this.city.getHeight(x, z), z);
      v.group.rotation.y = ln.axis === 'x' ? (ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (ln.dir > 0 ? Math.PI : 0);
      this.scene.add(v.group);
      this.traffic.push({ ...ln, x, z, speed, mesh: v.group, radius: v.halfLength * 0.72 });
    }
  }

  _initWebsiteUI() {
    // Populate Garage Car List
    const listEl = document.getElementById('garage-car-list');
    listEl.innerHTML = '';
    for (const m of window.UBGame.Vehicles.CAR_MODELS) {
      const btn = document.createElement('button');
      btn.className = `car-option${m.id === this.selectedCarId ? ' selected' : ''}`;
      btn.dataset.carId = m.id;
      btn.innerHTML = `
        <div>
          <div class="car-option-title">${m.name}</div>
          <div class="car-option-sub">${m.engineLabel} • ${m.driveLabel}</div>
        </div>
        <span class="car-option-tag">${m.topSpeedKmh} км/ц</span>
      `;
      btn.addEventListener('click', () => this.selectCar(m.id));
      listEl.appendChild(btn);
    }

    // Populate Landmarks Directory Tab
    const lmEl = document.getElementById('landmarks-directory');
    lmEl.innerHTML = '';
    for (const lm of this.city.LANDMARKS) {
      const card = document.createElement('div');
      card.className = 'landmark-card';
      card.innerHTML = `
        <div class="lm-head"><h3>${lm.name}</h3></div>
        <div class="lm-coords">📍 ${lm.district}</div>
        <p>${lm.desc}</p>
      `;
      lmEl.appendChild(card);
    }

    this._refreshGarageInspector();
  }

  selectCar(carId) {
    this.selectedCarId = carId;
    this.selectedColorIdx = 0;
    document.querySelectorAll('.car-option').forEach(el => {
      el.classList.toggle('selected', el.dataset.carId === carId);
    });
    this._rebuildPlayerCar();
    this._refreshGarageInspector();
    this.audio.playChime(1.05);
  }

  _refreshGarageInspector() {
    const spec = this.selectedCarSpec;
    document.getElementById('insp-cat').textContent = spec.category;
    document.getElementById('insp-name').textContent = spec.name;
    document.getElementById('insp-plate-text').textContent = spec.plate;
    document.getElementById('insp-desc').textContent = spec.desc;

    document.getElementById('bar-val-speed').textContent = spec.statBars.speed;
    document.getElementById('bar-speed').style.width = `${spec.statBars.speed}%`;
    document.getElementById('bar-val-accel').textContent = spec.statBars.accel;
    document.getElementById('bar-accel').style.width = `${spec.statBars.accel}%`;
    document.getElementById('bar-val-hand').textContent = spec.statBars.handling;
    document.getElementById('bar-hand').style.width = `${spec.statBars.handling}%`;

    const swEl = document.getElementById('color-swatches');
    swEl.innerHTML = '';
    spec.colors.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = `swatch${idx === this.selectedColorIdx ? ' active' : ''}`;
      btn.style.background = c.css;
      btn.title = c.name;
      btn.addEventListener('click', () => {
        this.selectedColorIdx = idx;
        this._rebuildPlayerCar();
        this._refreshGarageInspector();
      });
      swEl.appendChild(btn);
    });
  }

  _bindEvents() {
    // Navbar Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
      });
    });

    document.getElementById('btn-goto-garage').addEventListener('click', () => {
      document.querySelector('.nav-tab[data-tab="garage"]').click();
    });

    // Time of Day Switchers (Website & HUD)
    document.querySelectorAll('.time-btn').forEach(btn => {
      btn.addEventListener('click', () => this.setTimeOfDay(btn.dataset.time));
    });
    document.getElementById('btn-hud-time').addEventListener('click', () => {
      const order = ['day', 'sunset', 'night'];
      const next = order[(order.indexOf(this.city.timeOfDay) + 1) % order.length];
      this.setTimeOfDay(next);
    });

    // Sound Buttons
    const toggleSound = () => {
      const on = this.audio.toggle();
      document.getElementById('web-sound-btn').textContent = on ? '🔊 Дуу' : '🔇 Дуу';
      document.getElementById('btn-hud-sound').textContent = on ? '🔊' : '🔇';
    };
    document.getElementById('web-sound-btn').addEventListener('click', toggleSound);
    document.getElementById('btn-hud-sound').addEventListener('click', toggleSound);

    // Launch Game Buttons
    document.querySelectorAll('.mode-card').forEach(card => {
      card.addEventListener('click', () => this.startGame(card.dataset.mode));
    });
    document.getElementById('btn-quick-launch').addEventListener('click', () => this.startGame('freeroam'));
    document.getElementById('btn-drive-selected').addEventListener('click', () => this.startGame('freeroam'));

    // HUD Action Buttons
    document.getElementById('btn-hud-lights').addEventListener('click', () => this.toggleHeadlights());
    document.getElementById('btn-hud-cam').addEventListener('click', () => this.cycleCamera());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause());

    // Pause & Result Modal Buttons
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart').addEventListener('click', () => this.startGame(this.modes.mode));
    document.getElementById('btn-menu').addEventListener('click', () => this.returnToWebsite());
    document.getElementById('btn-play-again').addEventListener('click', () => this.startGame(this.modes.mode));
    document.getElementById('btn-result-menu').addEventListener('click', () => this.returnToWebsite());

    // Keyboard Input
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (this.state === 'playing') {
        if (e.code === 'KeyC') this.cycleCamera();
        if (e.code === 'KeyL') this.toggleHeadlights();
        if (e.code === 'KeyH') this.audio.playHorn(this.selectedCarId === 'lc200' || this.selectedCarId === 'porter');
        if (e.code === 'KeyR') this._resetCarOnRoad();
        if (e.code === 'KeyT') document.getElementById('btn-hud-time').click();
        if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      } else if (this.state === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) {
        this.togglePause();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Touch buttons
    document.querySelectorAll('.tbtn').forEach(btn => {
      const code = btn.dataset.key;
      const onDown = (e) => { e.preventDefault(); this.keys[code] = true; this.audio.ensureContext(); };
      const onUp = (e) => { e.preventDefault(); this.keys[code] = false; };
      btn.addEventListener('touchstart', onDown, { passive: false });
      btn.addEventListener('touchend', onUp, { passive: false });
      btn.addEventListener('mousedown', onDown);
      btn.addEventListener('mouseup', onUp);
      btn.addEventListener('mouseleave', onUp);
    });

    // Showcase Orbit Drag
    this.container.addEventListener('mousedown', (e) => {
      this.isDraggingOrbit = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.audio.ensureContext();
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isDraggingOrbit || this.state !== 'web') return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.orbitAngle -= dx * 0.008;
      this.orbitPitch = Math.max(0.08, Math.min(0.65, this.orbitPitch + dy * 0.005));
    });
    window.addEventListener('mouseup', () => {
      this.isDraggingOrbit = false;
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  setTimeOfDay(mode) {
    this.city.setTimeOfDay(mode);
    document.querySelectorAll('.time-btn').forEach(b => b.classList.toggle('active', b.dataset.time === mode));
    this.headlightsOn = mode === 'night';
    this._applyHeadlights();
    document.getElementById('btn-hud-time').textContent = mode === 'night' ? '☀️' : mode === 'sunset' ? '🌙' : '🌇';
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this._applyHeadlights();
    this.showToast(this.headlightsOn ? '💡 Их гэрэл аслаа' : '💡 Их гэрэл унтарлаа');
  }

  _applyHeadlights() {
    if (!this.carRig) return;
    this.carRig.headlight.intensity = this.headlightsOn ? 2.8 : 0;
    this.carRig.headMat.emissiveIntensity = this.headlightsOn ? 1.6 : 0.45;
  }

  cycleCamera() {
    this.cameraMode = (this.cameraMode + 1) % 4;
    const names = ['Хойд Камер', 'Капот / Урд', 'Дрон Камер', 'Дээрээс Харах'];
    this.showToast(`🎥 ${names[this.cameraMode]}`);
  }

  startGame(mode) {
    this.audio.ensureContext();
    this.state = 'playing';
    document.getElementById('web-shell').classList.add('hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    document.getElementById('result-overlay').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    this.modes.start(mode);
  }

  returnToWebsite() {
    this.state = 'web';
    this.modes.clear();
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    document.getElementById('result-overlay').classList.add('hidden');
    document.getElementById('web-shell').classList.remove('hidden');
    this.setPlayerTransform(0, 0, -18, 0.35);
    this.audio.updateEngine(false, 0, 'hybrid', false, 0);
    this._refreshBestUI();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      document.getElementById('pause-overlay').classList.remove('hidden');
      this.audio.updateEngine(false, 0, 'hybrid', false, 0);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      document.getElementById('pause-overlay').classList.add('hidden');
    }
  }

  endGame(badge, title, subtitle, stats) {
    this.state = 'ended';
    this.audio.updateEngine(false, 0, 'hybrid', false, 0);
    document.getElementById('result-badge').textContent = badge;
    document.getElementById('result-title').textContent = title;
    document.getElementById('result-subtitle').textContent = subtitle;
    const stEl = document.getElementById('result-stats');
    stEl.innerHTML = stats.map(s => `<div class="res-stat"><span>${s.label}</span><strong>${s.value}</strong></div>`).join('');
    document.getElementById('result-overlay').classList.remove('hidden');
    this._refreshBestUI();
  }

  setPlayerTransform(x, y, z, yaw) {
    const h = this.city.getHeight(x, z);
    this.player.x = x;
    this.player.y = Math.max(y, h);
    this.player.z = z;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.vy = 0;
    this.player.yaw = yaw;
    this.player.forwardSpeed = 0;
    this.player.boost = 100;
    this.player.grounded = true;
    this.carRig.group.position.set(this.player.x, this.player.y, this.player.z);
    this.carRig.group.rotation.set(0, this.player.yaw, 0);
  }

  _resetCarOnRoad() {
    this.setPlayerTransform(this.player.x, 0, this.player.z, this.player.yaw);
    this.showToast('🔄 Машиныг тэгшиллээ');
  }

  showToast(msg) {
    const el = document.getElementById('banner-toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  _loadBests() {
    try {
      return JSON.parse(localStorage.getItem('ub_drive_bests') || '{}');
    } catch {
      return {};
    }
  }

  saveBest(mode, val, lowerIsBetter = false) {
    const cur = this.bests[mode];
    const improved = cur === undefined || (lowerIsBetter ? val < cur : val > cur);
    if (improved) {
      this.bests[mode] = val;
      try { localStorage.setItem('ub_drive_bests', JSON.stringify(this.bests)); } catch {}
    }
  }

  _refreshBestUI() {
    document.getElementById('best-freeroam').textContent = `Нээсэн: ${this.bests.freeroam || 0}/8`;
    document.getElementById('best-taxi').textContent = `Дээд орлого: ${(this.bests.taxi || 0).toLocaleString()}₮`;
    document.getElementById('best-timetrial').textContent = this.bests.timetrial ? `Шилдэг цаг: ${this.bests.timetrial}с` : 'Шилдэг цаг: —';
    document.getElementById('best-drift').textContent = `Дээд оноо: ${(this.bests.drift || 0).toLocaleString()}`;
  }

  _updateDrivingPhysics(dt) {
    const p = this.player;
    const spec = this.selectedCarSpec;

    const throttle = (this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0;
    const brake = (this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0;
    const left = (this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0;
    const right = (this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0;
    const handbrake = !!this.keys['Space'];
    const wantBoost = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && p.boost > 2 && throttle > 0;

    if (wantBoost) {
      p.boost = Math.max(0, p.boost - dt * 28);
    } else {
      p.boost = Math.min(100, p.boost + dt * 11);
    }

    const boostMult = wantBoost ? 1.38 : 1.0;
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    // Current velocity decomposed into forward and lateral components
    let vFwd = p.vx * fwdX + p.vz * fwdZ;
    let vLat = p.vx * rightX + p.vz * rightZ;

    // Acceleration / Braking / Reverse
    if (throttle) {
      vFwd += spec.accel * boostMult * dt;
    }
    if (brake) {
      if (vFwd > 1.5) {
        vFwd -= spec.accel * 1.85 * dt;
      } else {
        vFwd -= spec.accel * 0.72 * dt; // Reverse
      }
    }
    if (!throttle && !brake) {
      vFwd *= Math.pow(0.48, dt);
    }
    if (handbrake) {
      vFwd *= Math.pow(0.25, dt);
    }

    const maxSpd = spec.maxSpeed * boostMult;
    vFwd = Math.max(-14, Math.min(maxSpd, vFwd));

    // Steering response
    const steerInput = left - right;
    p.steerAngle += (steerInput * 0.42 - p.steerAngle) * Math.min(1, dt * 10);
    const speedFactor = Math.min(1, Math.abs(vFwd) / 7);
    const dirSign = vFwd >= -0.4 ? 1 : -1;
    const driftSteerBonus = handbrake ? 1.35 : 1.0;
    p.yaw += steerInput * spec.handling * speedFactor * dirSign * driftSteerBonus * dt;

    // Lateral tire grip (lower grip on handbrake -> smooth drifting!)
    const latGrip = handbrake ? 0.94 : spec.driftGrip;
    vLat *= Math.pow(1 - latGrip, dt * 14);

    p.driftAmount = Math.min(1.5, Math.abs(vLat) / 9);
    p.forwardSpeed = vFwd;

    // Reconstruct world velocity
    const nFwdX = -Math.sin(p.yaw);
    const nFwdZ = -Math.cos(p.yaw);
    const nRightX = Math.cos(p.yaw);
    const nRightZ = -Math.sin(p.yaw);

    p.vx = nFwdX * vFwd + nRightX * vLat;
    p.vz = nFwdZ * vFwd + nRightZ * vLat;

    p.x += p.vx * dt;
    p.z += p.vz * dt;

    // World Boundary Clamp
    p.x = Math.max(-295, Math.min(295, p.x));
    p.z = Math.max(-265, Math.min(310, p.z));

    // Building & Landmark Collisions
    const carRadius = 1.9;
    for (const c of this.city.colliders) {
      if (c.type === 'circle') {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const dist = Math.hypot(dx, dz);
        const minD = c.r + carRadius;
        if (dist < minD && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          p.x = c.x + nx * minD;
          p.z = c.z + nz * minD;
          if (Math.abs(vFwd) > 7) this.audio.playCrash(Math.abs(vFwd) / 35);
          p.vx *= 0.45;
          p.vz *= 0.45;
        }
      } else {
        const closestX = Math.max(c.x - c.hw, Math.min(p.x, c.x + c.hw));
        const closestZ = Math.max(c.z - c.hd, Math.min(p.z, c.z + c.hd));
        const dx = p.x - closestX;
        const dz = p.z - closestZ;
        const dist = Math.hypot(dx, dz);
        if (dist < carRadius) {
          if (dist > 0.001) {
            const nx = dx / dist;
            const nz = dz / dist;
            p.x = closestX + nx * carRadius;
            p.z = closestZ + nz * carRadius;
          } else {
            p.z += carRadius;
          }
          if (Math.abs(vFwd) > 7) this.audio.playCrash(Math.abs(vFwd) / 35);
          p.vx *= 0.4;
          p.vz *= 0.4;
        }
      }
    }

    // AI Traffic Collision
    for (const t of this.traffic) {
      const dx = p.x - t.x;
      const dz = p.z - t.z;
      const dist = Math.hypot(dx, dz);
      const minD = t.radius + 1.5;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        p.x = t.x + nx * minD;
        p.z = t.z + nz * minD;
        if (Math.abs(vFwd) > 5) this.audio.playCrash(0.5);
        p.vx *= 0.35;
        p.vz *= 0.35;
      }
    }

    // Terrain / Bridge / Ramp Gravity & Slope Pitch
    const groundY = this.city.getHeight(p.x, p.z);
    if (p.y > groundY + 0.12 || !p.grounded) {
      p.vy -= 24 * dt;
      p.y += p.vy * dt;
      if (p.y <= groundY) {
        p.y = groundY;
        p.vy = 0;
        p.grounded = true;
      }
    } else {
      const prevY = p.y;
      p.y = groundY;
      p.vy = (groundY - prevY) / Math.max(0.008, dt);
      p.grounded = true;
    }

    // Compute pitch from terrain slope ahead/behind
    const hFront = this.city.getHeight(p.x + nFwdX * 1.6, p.z + nFwdZ * 1.6);
    const hBack = this.city.getHeight(p.x - nFwdX * 1.6, p.z - nFwdZ * 1.6);
    const pitch = Math.atan2(hFront - hBack, 3.2);

    // Update 3D Car Rig transforms, wheel spin, steering & body roll
    this.carRig.group.position.set(p.x, p.y, p.z);
    this.carRig.group.rotation.set(0, p.yaw, 0);
    this.carRig.chassis.rotation.x = pitch + (throttle ? -0.025 : brake ? 0.035 : 0);
    this.carRig.chassis.rotation.z = -steerInput * speedFactor * 0.055;

    for (const piv of this.carRig.frontSteerPivots) {
      piv.rotation.y = p.steerAngle;
    }
    for (const w of this.carRig.wheels) {
      w.rotation.x -= vFwd * dt * 2.5;
    }

    // Brighten brake lights when braking or reversing
    this.carRig.tailMat.emissiveIntensity = (brake || handbrake) ? 1.8 : 0.5;

    // Audio Engine Update
    this.audio.updateEngine(true, Math.abs(vFwd) / spec.maxSpeed, spec.engineType, wantBoost, p.driftAmount);

    // Update HUD Speedometer, Gear, Boost & UB District
    const kmh = Math.round(Math.abs(vFwd) * 3.6);
    document.getElementById('hud-speed').textContent = kmh;
    document.getElementById('hud-gear').textContent = handbrake ? 'P' : vFwd < -0.6 ? 'R' : kmh < 2 ? 'N' : wantBoost ? 'S' : 'D';
    document.getElementById('hud-boost-bar').style.width = `${Math.round(p.boost)}%`;
    document.getElementById('hud-district').textContent = this.city.getDistrictName(p.x, p.z);
  }

  _updateTraffic(dt) {
    for (const t of this.traffic) {
      if (t.axis === 'x') {
        t.x += t.dir * t.speed * dt;
        if (t.x > t.max) t.x = t.min;
        if (t.x < t.min) t.x = t.max;
      } else {
        t.z += t.dir * t.speed * dt;
        if (t.z > t.max) t.z = t.min;
        if (t.z < t.min) t.z = t.max;
      }
      const y = this.city.getHeight(t.x, t.z);
      t.mesh.position.set(t.x, y, t.z);
    }
  }

  _updateCamera(dt) {
    if (this.state === 'web') {
      // Live 3D Showroom Camera orbiting selected Mongolian car at Sukhbaatar Square
      if (!this.isDraggingOrbit) {
        this.orbitAngle += dt * 0.25;
      }
      const dist = 8.4;
      const cx = this.player.x + Math.sin(this.orbitAngle) * dist;
      const cz = this.player.z + Math.cos(this.orbitAngle) * dist;
      const cy = this.player.y + 1.8 + Math.sin(this.orbitPitch) * 4.2;
      this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.12);
      this.camera.lookAt(this.player.x - 1.2, this.player.y + 1.0, this.player.z);
      return;
    }

    const p = this.player;
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);

    if (this.cameraMode === 0) {
      // Dynamic Chase Camera
      const dist = 8.5 + Math.min(3.0, Math.abs(p.forwardSpeed) * 0.08);
      const targetPos = new THREE.Vector3(
        p.x - fwdX * dist,
        p.y + 3.6,
        p.z - fwdZ * dist
      );
      this.camera.position.lerp(targetPos, Math.min(1, dt * 8.5));
      this.camera.lookAt(p.x + fwdX * 6, p.y + 1.4, p.z + fwdZ * 6);
    } else if (this.cameraMode === 1) {
      // Hood / First-person Driver Camera
      this.camera.position.set(p.x + fwdX * 0.55, p.y + 1.65, p.z + fwdZ * 0.55);
      this.camera.lookAt(p.x + fwdX * 18, p.y + 1.35, p.z + fwdZ * 18);
    } else if (this.cameraMode === 2) {
      // Wide Drone Camera showing UB skyline
      const targetPos = new THREE.Vector3(p.x - fwdX * 16, p.y + 9.5, p.z - fwdZ * 16);
      this.camera.position.lerp(targetPos, Math.min(1, dt * 5));
      this.camera.lookAt(p.x + fwdX * 8, p.y + 1.2, p.z + fwdZ * 8);
    } else {
      // Top-down Urban Navigation Camera
      const targetPos = new THREE.Vector3(p.x, p.y + 42, p.z + 18);
      this.camera.position.lerp(targetPos, Math.min(1, dt * 6));
      this.camera.lookAt(p.x, p.y, p.z);
    }
  }

  _drawMinimap() {
    const canvas = document.getElementById('minimap');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const scale = 0.25; // world -320..+320 mapped around player
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.fillStyle = '#09101f';
    ctx.fillRect(0, 0, w, h);

    const toMap = (wx, wz) => ({
      x: cx + (wx - this.player.x) * scale,
      y: cy + (wz - this.player.z) * scale
    });

    // Draw Tuul River band
    const riverY = cy + (168 - this.player.z) * scale;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.45)';
    ctx.fillRect(0, riverY - 5, w, 10);

    // Draw Main UB Avenues
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 3;
    for (const rz of [-110, 0, 110]) {
      const py = cy + (rz - this.player.z) * scale;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
    }
    for (const rx of [-120, 0, 120]) {
      const px = cx + (rx - this.player.x) * scale;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }

    // Draw Landmarks
    for (const lm of this.city.LANDMARKS) {
      const m = toMap(lm.x, lm.z);
      ctx.fillStyle = this.modes.discovered.has(lm.id) ? '#10b981' : '#f5b942';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw AI Traffic dots
    ctx.fillStyle = '#ef4444';
    for (const t of this.traffic) {
      const m = toMap(t.x, t.z);
      ctx.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);
    }

    // Draw Active Taxi / Checkpoint Waypoint
    const wp = this.modes.getActiveWaypoint();
    if (wp) {
      const m = toMap(wp.x, wp.z);
      const clampedX = Math.max(8, Math.min(w - 8, m.x));
      const clampedY = Math.max(8, Math.min(h - 8, m.y));
      ctx.strokeStyle = wp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Player Arrow at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.player.yaw);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.city.update(dt, this.elapsed);
    this._updateTraffic(dt);

    if (this.state === 'playing') {
      this._updateDrivingPhysics(dt);
      this.modes.update(dt, this.elapsed);
      this._drawMinimap();
    }

    this._updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.ubGame = new window.UBGame.Game();
});
