// UB DRIVE 10D — Main Engine: Weather, Skidmarks, Exhaust, Cockpit, Radio, 10 Cars
window.UBGame = window.UBGame || {};

window.UBGame.Game = class UBDriveGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.audio = new window.UBGame.Audio();

    this.state = 'web'; // 'web' | 'playing' | 'paused' | 'ended'
    this.cameraMode = 0; // 0:Chase 1:Cockpit/Hood 2:Drone 3:TopDown
    this.headlightsOn = false;
    this.weather = 'clear'; // 'clear' | 'snow' | 'rain'

    // Three.js Core
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 760);

    // Build 3D Ulaanbaatar
    this.city = new window.UBGame.City(this.scene);

    // Vehicle
    this.selectedCarId = 'prius20';
    this.selectedColorIdx = 0;
    this.selectedCarSpec = window.UBGame.Vehicles.CAR_MODELS[0];
    this.carRig = null;

    // 10D FX pools
    this.skidmarks = [];          // { mesh, life }
    this.particles = [];          // snow/rain/exhaust/smoke
    this.exhaustFlameTimer = 0;

    this.player = {
      x: 0, y: 0, z: -16,
      vy: 0, vx: 0, vz: 0,
      yaw: 0,
      forwardSpeed: 0,
      steerAngle: 0,
      boost: 100,
      driftAmount: 0,
      grounded: true
    };

    // Website showroom orbit
    this.orbitAngle = 0.58;
    this.orbitPitch = 0.22;
    this.isDraggingOrbit = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    // AI Traffic
    this.traffic = [];
    this._spawnTraffic();

    // Modes & scores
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

  // ─── CAR ────────────────────────────────────────────────────────────────────

  _rebuildPlayerCar() {
    if (this.carRig) this.scene.remove(this.carRig.group);
    const models = window.UBGame.Vehicles.CAR_MODELS;
    const spec = models.find(m => m.id === this.selectedCarId) || models[0];
    this.selectedCarSpec = spec;
    const colorObj = spec.colors[this.selectedColorIdx] || spec.colors[0];

    this.carRig = window.UBGame.Vehicles.createCarMesh(spec.id, colorObj.hex);
    this.carRig.group.position.set(this.player.x, this.player.y, this.player.z);
    this.carRig.group.rotation.y = this.player.yaw;
    this.scene.add(this.carRig.group);
    this._applyHeadlights();

    document.getElementById('hero-car-name').textContent = spec.name;
    document.getElementById('hero-car-plate').textContent = spec.plate;
    document.getElementById('spec-engine').textContent = spec.engineLabel;
    document.getElementById('spec-topspeed').textContent = `${spec.topSpeedKmh} км/ц`;
    document.getElementById('spec-drive').textContent = spec.driveLabel;
    document.getElementById('hud-car-tag').textContent = spec.shortName;
    document.getElementById('hud-car-plate').textContent = spec.plate;
  }

  selectCar(carId) {
    this.selectedCarId = carId;
    this.selectedColorIdx = 0;
    document.querySelectorAll('.car-option').forEach(el =>
      el.classList.toggle('selected', el.dataset.carId === carId));
    this._rebuildPlayerCar();
    this._refreshGarageInspector();
    this.audio.playChime(1.05);
  }

  // ─── TRAFFIC ────────────────────────────────────────────────────────────────

  _spawnTraffic() {
    const V = window.UBGame.Vehicles;
    const lanes = [
      { axis: 'x', fixed: 4.5,   dir: 1,  min: -230, max: 230,  kind: 'bus' },
      { axis: 'x', fixed: 4.5,   dir: 1,  min: -230, max: 230,  kind: 'taxi' },
      { axis: 'x', fixed: -4.5,  dir: -1, min: -230, max: 230,  kind: 'suv' },
      { axis: 'x', fixed: -4.5,  dir: -1, min: -230, max: 230,  kind: 'sedan' },
      { axis: 'x', fixed: -106,  dir: 1,  min: -210, max: 210,  kind: 'taxi' },
      { axis: 'x', fixed: -114,  dir: -1, min: -210, max: 210,  kind: 'bus' },
      { axis: 'x', fixed: 106,   dir: 1,  min: -210, max: 210,  kind: 'suv' },
      { axis: 'x', fixed: 114,   dir: -1, min: -210, max: 210,  kind: 'taxi' },
      { axis: 'z', fixed: -124,  dir: 1,  min: -130, max: 130,  kind: 'taxi' },
      { axis: 'z', fixed: -116,  dir: -1, min: -130, max: 130,  kind: 'suv' },
      { axis: 'z', fixed: 124,   dir: 1,  min: -130, max: 215,  kind: 'bus' },
      { axis: 'z', fixed: 116,   dir: -1, min: -130, max: 215,  kind: 'taxi' },
      { axis: 'z', fixed: 4.5,   dir: 1,  min: 15,   max: 215,  kind: 'taxi' },
      { axis: 'z', fixed: -4.5,  dir: -1, min: 15,   max: 215,  kind: 'suv' }
    ];
    for (let i = 0; i < lanes.length; i++) {
      const ln = lanes[i];
      const v = V.createTrafficVehicle(ln.kind);
      const tPos = ln.min + ((i * 53) % (ln.max - ln.min));
      const speed = (ln.kind === 'bus' ? 8.5 : 12.5) + (i % 3) * 1.6;
      const x = ln.axis === 'x' ? tPos : ln.fixed;
      const z = ln.axis === 'z' ? tPos : ln.fixed;
      v.group.position.set(x, this.city.getHeight(x, z), z);
      v.group.rotation.y = ln.axis === 'x'
        ? (ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2)
        : (ln.dir > 0 ? Math.PI : 0);
      this.scene.add(v.group);
      this.traffic.push({ ...ln, x, z, speed, mesh: v.group, radius: v.halfLength * 0.72 });
    }
  }

  // ─── WEBSITE UI ─────────────────────────────────────────────────────────────

  _initWebsiteUI() {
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

  _refreshBestUI() {
    document.getElementById('best-freeroam').textContent = `Нээсэн: ${this.bests.freeroam || 0}/8`;
    document.getElementById('best-taxi').textContent = `Дээд орлого: ${(this.bests.taxi || 0).toLocaleString()}₮`;
    document.getElementById('best-timetrial').textContent = this.bests.timetrial ? `Шилдэг цаг: ${this.bests.timetrial}с` : 'Шилдэг цаг: —';
    document.getElementById('best-drift').textContent = `Дээд оноо: ${(this.bests.drift || 0).toLocaleString()}`;
  }

  // ─── EVENTS ─────────────────────────────────────────────────────────────────

  _bindEvents() {
    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
      });
    });
    document.getElementById('btn-goto-garage').addEventListener('click', () =>
      document.querySelector('.nav-tab[data-tab="garage"]').click());

    // Time of day
    document.querySelectorAll('.time-btn').forEach(btn =>
      btn.addEventListener('click', () => this.setTimeOfDay(btn.dataset.time)));
    document.getElementById('btn-hud-time').addEventListener('click', () => {
      const order = ['day', 'sunset', 'night'];
      this.setTimeOfDay(order[(order.indexOf(this.city.timeOfDay) + 1) % order.length]);
    });

    // Weather buttons (website navbar + HUD)
    document.querySelectorAll('.weather-btn').forEach(btn =>
      btn.addEventListener('click', () => this.setWeather(btn.dataset.weather)));
    document.getElementById('btn-hud-weather').addEventListener('click', () => {
      const order = ['clear', 'snow', 'rain'];
      this.setWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
    });

    // Sound
    const toggleSound = () => {
      const on = this.audio.toggle();
      document.getElementById('web-sound-btn').textContent = on ? '🔊 Дуу' : '🔇 Дуу';
      document.getElementById('btn-hud-sound').textContent = on ? '🔊' : '🔇';
    };
    document.getElementById('web-sound-btn').addEventListener('click', toggleSound);
    document.getElementById('btn-hud-sound').addEventListener('click', toggleSound);

    // UB Radio
    document.getElementById('btn-hud-radio').addEventListener('click', () => {
      const on = this.audio.toggleRadio();
      document.getElementById('btn-hud-radio').classList.toggle('active', on);
      this.showToast(on ? '📻 UB FM Радио асаалаа' : '📻 Радио унтарлаа');
    });

    // Modes
    document.querySelectorAll('.mode-card').forEach(card =>
      card.addEventListener('click', () => this.startGame(card.dataset.mode)));
    document.getElementById('btn-quick-launch').addEventListener('click', () => this.startGame('freeroam'));
    document.getElementById('btn-drive-selected').addEventListener('click', () => this.startGame('freeroam'));

    // HUD
    document.getElementById('btn-hud-lights').addEventListener('click', () => this.toggleHeadlights());
    document.getElementById('btn-hud-cam').addEventListener('click', () => this.cycleCamera());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause());

    // Modal buttons
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart').addEventListener('click', () => this.startGame(this.modes.mode));
    document.getElementById('btn-menu').addEventListener('click', () => this.returnToWebsite());
    document.getElementById('btn-play-again').addEventListener('click', () => this.startGame(this.modes.mode));
    document.getElementById('btn-result-menu').addEventListener('click', () => this.returnToWebsite());

    // Keyboard
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (this.state === 'playing') {
        if (e.code === 'KeyC') this.cycleCamera();
        if (e.code === 'KeyL') this.toggleHeadlights();
        if (e.code === 'KeyH') this.audio.playHorn(
          ['lc200', 'lx570', 'porter', 'uaz469'].includes(this.selectedCarId));
        if (e.code === 'KeyR') this._resetCarOnRoad();
        if (e.code === 'KeyT') document.getElementById('btn-hud-time').click();
        if (e.code === 'KeyV') document.getElementById('btn-hud-weather').click();
        if (e.code === 'KeyM') document.getElementById('btn-hud-radio').click();
        if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      } else if (this.state === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) {
        this.togglePause();
      }
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });

    // Touch controls
    document.querySelectorAll('.tbtn').forEach(btn => {
      const code = btn.dataset.key;
      const down = e => { e.preventDefault(); this.keys[code] = true; this.audio.ensureContext(); };
      const up = e => { e.preventDefault(); this.keys[code] = false; };
      btn.addEventListener('touchstart', down, { passive: false });
      btn.addEventListener('touchend', up, { passive: false });
      btn.addEventListener('mousedown', down);
      btn.addEventListener('mouseup', up);
      btn.addEventListener('mouseleave', up);
    });

    // Showroom orbit drag
    this.container.addEventListener('mousedown', e => {
      this.isDraggingOrbit = true;
      this.lastMouseX = e.clientX; this.lastMouseY = e.clientY;
      this.audio.ensureContext();
    });
    window.addEventListener('mousemove', e => {
      if (!this.isDraggingOrbit || this.state !== 'web') return;
      this.orbitAngle -= (e.clientX - this.lastMouseX) * 0.008;
      this.orbitPitch = Math.max(0.08, Math.min(0.65, this.orbitPitch + (e.clientY - this.lastMouseY) * 0.005));
      this.lastMouseX = e.clientX; this.lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.isDraggingOrbit = false; });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ─── TIME / WEATHER ─────────────────────────────────────────────────────────

  setTimeOfDay(mode) {
    this.city.setTimeOfDay(mode);
    document.querySelectorAll('.time-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.time === mode));
    this.headlightsOn = mode === 'night';
    this._applyHeadlights();
    document.getElementById('btn-hud-time').textContent =
      mode === 'night' ? '☀️' : mode === 'sunset' ? '🌙' : '🌇';
  }

  setWeather(w) {
    this.weather = w;
    document.querySelectorAll('.weather-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.weather === w));
    const labels = { clear: '🌤️ Цэлмэг', snow: '❄️ Цас орж байна!', rain: '🌧️ Бороо орж байна!' };
    this.showToast(labels[w]);
    // Rain/snow adjust tire grip dynamically
    this._weatherGripMult = w === 'clear' ? 1.0 : w === 'snow' ? 0.74 : 0.82;
  }

  // ─── HEADLIGHTS / CAMERA ────────────────────────────────────────────────────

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
    const names = ['Хойд Камер', 'Салон / Кабин', 'Дрон Камер', 'Дээрээс Харах'];
    // Show/hide cockpit interior
    if (this.carRig && this.carRig.cockpit) {
      this.carRig.cockpit.visible = (this.cameraMode === 1);
    }
    this.showToast(`🎥 ${names[this.cameraMode]}`);
  }

  // ─── GAME STATE ─────────────────────────────────────────────────────────────

  startGame(mode) {
    this.audio.ensureContext();
    this.state = 'playing';
    this._weatherGripMult = this._weatherGripMult || 1.0;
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
    if (this.carRig && this.carRig.cockpit) this.carRig.cockpit.visible = false;
    this.setPlayerTransform(0, 0, -18, 0.35);
    this.audio.updateEngine(false, 0, 'hybrid', false, 0);
    this._refreshBestUI();
    document.getElementById('speed-vignette').style.opacity = '0';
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
    document.getElementById('result-stats').innerHTML =
      stats.map(s => `<div class="res-stat"><span>${s.label}</span><strong>${s.value}</strong></div>`).join('');
    document.getElementById('result-overlay').classList.remove('hidden');
    this._refreshBestUI();
  }

  setPlayerTransform(x, y, z, yaw) {
    const h = this.city.getHeight(x, z);
    this.player.x = x; this.player.y = Math.max(y, h); this.player.z = z;
    this.player.vx = 0; this.player.vz = 0; this.player.vy = 0;
    this.player.yaw = yaw; this.player.forwardSpeed = 0;
    this.player.boost = 100; this.player.grounded = true;
    this.carRig.group.position.set(x, this.player.y, z);
    this.carRig.group.rotation.set(0, yaw, 0);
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
    try { return JSON.parse(localStorage.getItem('ub10d_bests') || '{}'); } catch { return {}; }
  }

  saveBest(mode, val, lowerIsBetter = false) {
    const cur = this.bests[mode];
    if (cur === undefined || (lowerIsBetter ? val < cur : val > cur)) {
      this.bests[mode] = val;
      try { localStorage.setItem('ub10d_bests', JSON.stringify(this.bests)); } catch {}
    }
  }

  // ─── 10D PARTICLE FX ────────────────────────────────────────────────────────

  _spawnSkidmark(x, y, z) {
    if (this.skidmarks.length > 55) {
      const old = this.skidmarks.shift();
      this.scene.remove(old.mesh);
    }
    const geo = new THREE.PlaneGeometry(0.56 + Math.random() * 0.28, 0.42 + Math.random() * 0.22);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x111827, transparent: true, opacity: 0.72, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = this.player.yaw + (Math.random() - 0.5) * 0.18;
    mesh.position.set(x, y + 0.04, z);
    this.scene.add(mesh);
    this.skidmarks.push({ mesh, life: 1.0 });
  }

  _spawnParticle(type, x, y, z) {
    if (this.particles.length > 180) {
      const old = this.particles.shift();
      this.scene.remove(old.mesh);
    }
    const isSnow = type === 'snow';
    const isRain = type === 'rain';
    const isExhaust = type === 'exhaust';
    const isSmoke = type === 'smoke';

    const size = isSnow ? 0.14 : isRain ? 0.06 : isExhaust ? 0.22 : 0.3;
    const color = isExhaust ? 0x38bdf8 : isSmoke ? 0x475569 : 0xf8fafc;
    const geo = isRain
      ? new THREE.BoxGeometry(0.04, 0.4, 0.04)
      : new THREE.SphereGeometry(size, 4, 4);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: isSmoke ? 0.45 : 0.82
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);

    const spread = isSnow ? 180 : isRain ? 120 : 8;
    const vx = (Math.random() - 0.5) * (isExhaust ? 2.2 : 0.4);
    const vy = isRain ? -18 : isSnow ? -1.2 : (isSmoke ? 2.5 : 1.8);
    const vz = (Math.random() - 0.5) * (isExhaust ? 2.2 : 0.4);
    const life = isExhaust ? 0.45 : isSmoke ? 0.9 : 1.0;

    this.scene.add(mesh);
    this.particles.push({ mesh, vx, vy, vz, life, maxLife: life, type });
  }

  _updateParticles(dt) {
    const p = this.player;

    // Spawn weather particles above camera/player
    if (this.state === 'playing' && (this.weather === 'snow' || this.weather === 'rain')) {
      const count = this.weather === 'rain' ? 6 : 3;
      for (let i = 0; i < count; i++) {
        const ox = (Math.random() - 0.5) * 42;
        const oz = (Math.random() - 0.5) * 42;
        this._spawnParticle(this.weather, p.x + ox, p.y + 18, p.z + oz);
      }
    }

    // Exhaust flames on turbo / heavy acceleration
    if (this.state === 'playing' && this.carRig) {
      const throttle = this.keys['KeyW'] || this.keys['ArrowUp'];
      const wantBoost = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && p.boost > 2 && throttle;
      if (wantBoost || (p.driftAmount > 0.4 && throttle)) {
        this.exhaustFlameTimer += dt;
        if (this.exhaustFlameTimer > 0.06) {
          this.exhaustFlameTimer = 0;
          const fwdX = -Math.sin(p.yaw); const fwdZ = -Math.cos(p.yaw);
          this._spawnParticle('exhaust', p.x - fwdX * 2.4, p.y + 0.38, p.z - fwdZ * 2.4);
        }
        if (this.carRig.exhaustFlame) {
          this.carRig.exhaustFlame.visible = true;
          this.carRig.exhaustFlame.scale.y = 0.7 + Math.sin(this.elapsed * 24) * 0.4;
        }
      } else {
        if (this.carRig.exhaustFlame) this.carRig.exhaustFlame.visible = false;
      }

      // Drift smoke
      if (p.driftAmount > 0.45 && p.grounded) {
        const rx = Math.cos(p.yaw); const rz = -Math.sin(p.yaw);
        for (let side = -1; side <= 1; side += 2) {
          this._spawnParticle('smoke', p.x + rx * side * 0.9, p.y + 0.1, p.z + rz * side * 0.9);
        }
      }
    }

    // Update & fade all particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.life -= dt;
      pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife) * (pt.type === 'smoke' ? 0.45 : 0.82);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Fade skidmarks
    for (let i = this.skidmarks.length - 1; i >= 0; i--) {
      const sk = this.skidmarks[i];
      sk.life -= dt * 0.14;
      sk.mesh.material.opacity = sk.life * 0.72;
      if (sk.life <= 0) {
        this.scene.remove(sk.mesh);
        this.skidmarks.splice(i, 1);
      }
    }
  }

  // ─── PHYSICS ────────────────────────────────────────────────────────────────

  _updateDrivingPhysics(dt) {
    const p = this.player;
    const spec = this.selectedCarSpec;
    const gripMult = this._weatherGripMult || 1.0;

    const throttle = (this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0;
    const brake    = (this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0;
    const left     = (this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0;
    const right    = (this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0;
    const handbrake = !!this.keys['Space'];
    const wantBoost = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && p.boost > 2 && throttle > 0;

    if (wantBoost) p.boost = Math.max(0, p.boost - dt * 28);
    else           p.boost = Math.min(100, p.boost + dt * 11);

    const boostMult = wantBoost ? 1.38 : 1.0;
    const fwdX = -Math.sin(p.yaw), fwdZ = -Math.cos(p.yaw);
    const rgtX =  Math.cos(p.yaw), rgtZ = -Math.sin(p.yaw);

    let vFwd = p.vx * fwdX + p.vz * fwdZ;
    let vLat = p.vx * rgtX + p.vz * rgtZ;

    if (throttle) vFwd += spec.accel * boostMult * dt;
    if (brake) {
      if (vFwd > 1.5) vFwd -= spec.accel * 1.85 * dt;
      else            vFwd -= spec.accel * 0.72 * dt;
    }
    if (!throttle && !brake) vFwd *= Math.pow(0.48, dt);
    if (handbrake) vFwd *= Math.pow(0.25, dt);

    const maxSpd = spec.maxSpeed * boostMult;
    vFwd = Math.max(-14, Math.min(maxSpd, vFwd));

    const steerInput = left - right;
    p.steerAngle += (steerInput * 0.42 - p.steerAngle) * Math.min(1, dt * 10);
    const speedFactor = Math.min(1, Math.abs(vFwd) / 7);
    const driftSteerBonus = handbrake ? 1.35 : 1.0;
    p.yaw += steerInput * spec.handling * speedFactor * (vFwd >= -0.4 ? 1 : -1) * driftSteerBonus * dt;

    // Lateral grip reduced by weather
    const latGrip = (handbrake ? 0.94 : spec.driftGrip) * gripMult;
    vLat *= Math.pow(1 - latGrip, dt * 14);

    p.driftAmount = Math.min(1.5, Math.abs(vLat) / 9);
    p.forwardSpeed = vFwd;

    const nFwdX = -Math.sin(p.yaw), nFwdZ = -Math.cos(p.yaw);
    const nRgtX =  Math.cos(p.yaw), nRgtZ = -Math.sin(p.yaw);
    p.vx = nFwdX * vFwd + nRgtX * vLat;
    p.vz = nFwdZ * vFwd + nRgtZ * vLat;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.x = Math.max(-295, Math.min(295, p.x));
    p.z = Math.max(-265, Math.min(310, p.z));

    // Collisions — buildings
    const carR = 1.9;
    for (const c of this.city.colliders) {
      if (c.type === 'circle') {
        const dx = p.x - c.x, dz = p.z - c.z;
        const dist = Math.hypot(dx, dz), minD = c.r + carR;
        if (dist < minD && dist > 0.001) {
          p.x = c.x + (dx / dist) * minD; p.z = c.z + (dz / dist) * minD;
          if (Math.abs(vFwd) > 7) this.audio.playCrash(Math.abs(vFwd) / 35);
          p.vx *= 0.45; p.vz *= 0.45;
        }
      } else {
        const cx = Math.max(c.x - c.hw, Math.min(p.x, c.x + c.hw));
        const cz = Math.max(c.z - c.hd, Math.min(p.z, c.z + c.hd));
        const dx = p.x - cx, dz = p.z - cz, dist = Math.hypot(dx, dz);
        if (dist < carR) {
          if (dist > 0.001) { p.x = cx + (dx / dist) * carR; p.z = cz + (dz / dist) * carR; }
          else { p.z += carR; }
          if (Math.abs(vFwd) > 7) this.audio.playCrash(Math.abs(vFwd) / 35);
          p.vx *= 0.4; p.vz *= 0.4;
        }
      }
    }

    // Collisions — traffic
    for (const t of this.traffic) {
      const dx = p.x - t.x, dz = p.z - t.z;
      const dist = Math.hypot(dx, dz), minD = t.radius + 1.5;
      if (dist < minD && dist > 0.001) {
        p.x = t.x + (dx / dist) * minD; p.z = t.z + (dz / dist) * minD;
        if (Math.abs(vFwd) > 5) this.audio.playCrash(0.5);
        p.vx *= 0.35; p.vz *= 0.35;
      }
    }

    // Terrain height & gravity
    const groundY = this.city.getHeight(p.x, p.z);
    if (p.y > groundY + 0.12 || !p.grounded) {
      p.vy -= 24 * dt;
      p.y += p.vy * dt;
      if (p.y <= groundY) { p.y = groundY; p.vy = 0; p.grounded = true; }
    } else {
      const prevY = p.y;
      p.y = groundY;
      p.vy = (groundY - prevY) / Math.max(0.008, dt);
      p.grounded = true;
    }

    const hFront = this.city.getHeight(p.x + nFwdX * 1.6, p.z + nFwdZ * 1.6);
    const hBack  = this.city.getHeight(p.x - nFwdX * 1.6, p.z - nFwdZ * 1.6);
    const pitch  = Math.atan2(hFront - hBack, 3.2);

    // Skidmarks when drifting heavily
    if (p.driftAmount > 0.5 && p.grounded) {
      this._spawnSkidmark(p.x + nRgtX * 0.85, p.y, p.z + nRgtZ * 0.85);
      this._spawnSkidmark(p.x - nRgtX * 0.85, p.y, p.z - nRgtZ * 0.85);
    }

    // 3D Rig update
    this.carRig.group.position.set(p.x, p.y, p.z);
    this.carRig.group.rotation.set(0, p.yaw, 0);
    this.carRig.chassis.rotation.x = pitch + (throttle ? -0.025 : brake ? 0.035 : 0);
    this.carRig.chassis.rotation.z = -steerInput * speedFactor * 0.055;

    for (const piv of this.carRig.frontSteerPivots) piv.rotation.y = p.steerAngle;
    for (const w of this.carRig.wheels) w.rotation.x -= vFwd * dt * 2.5;

    // Cockpit steering wheel turns
    if (this.carRig.steerWheel) {
      this.carRig.steerWheel.rotation.z = p.steerAngle * -4.2;
    }

    this.carRig.tailMat.emissiveIntensity = (brake || handbrake) ? 1.8 : 0.5;

    // Audio
    this.audio.updateEngine(true, Math.abs(vFwd) / spec.maxSpeed, spec.engineType, wantBoost, p.driftAmount);
    this.audio.updateRadio(dt);

    // HUD Speedo + district + speed vignette
    const kmh = Math.round(Math.abs(vFwd) * 3.6);
    document.getElementById('hud-speed').textContent = kmh;
    document.getElementById('hud-gear').textContent =
      handbrake ? 'P' : vFwd < -0.6 ? 'R' : kmh < 2 ? 'N' : wantBoost ? 'S' : 'D';
    document.getElementById('hud-boost-bar').style.width = `${Math.round(p.boost)}%`;
    document.getElementById('hud-district').textContent = this.city.getDistrictName(p.x, p.z);

    // 10D Speed vignette — cyan rim glow at high speed
    const vigOpacity = Math.min(0.75, Math.max(0, (kmh - 85) / 60));
    document.getElementById('speed-vignette').style.opacity = vigOpacity.toFixed(3);
  }

  // ─── TRAFFIC UPDATE ─────────────────────────────────────────────────────────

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
      t.mesh.position.set(t.x, this.city.getHeight(t.x, t.z), t.z);
    }
  }

  // ─── CAMERA ─────────────────────────────────────────────────────────────────

  _updateCamera(dt) {
    if (this.state === 'web') {
      if (!this.isDraggingOrbit) this.orbitAngle += dt * 0.25;
      const dist = 8.4;
      const cx = this.player.x + Math.sin(this.orbitAngle) * dist;
      const cz = this.player.z + Math.cos(this.orbitAngle) * dist;
      const cy = this.player.y + 1.8 + Math.sin(this.orbitPitch) * 4.2;
      this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.12);
      this.camera.lookAt(this.player.x - 1.2, this.player.y + 1.0, this.player.z);
      return;
    }

    const p = this.player;
    const fwdX = -Math.sin(p.yaw), fwdZ = -Math.cos(p.yaw);

    if (this.cameraMode === 0) {
      const dist = 8.5 + Math.min(3.0, Math.abs(p.forwardSpeed) * 0.08);
      this.camera.position.lerp(
        new THREE.Vector3(p.x - fwdX * dist, p.y + 3.6, p.z - fwdZ * dist),
        Math.min(1, dt * 8.5));
      this.camera.lookAt(p.x + fwdX * 6, p.y + 1.4, p.z + fwdZ * 6);
    } else if (this.cameraMode === 1) {
      // 10D Cockpit / Салон камер — slightly inside cabin
      this.camera.position.set(p.x + fwdX * 0.3, p.y + 1.52, p.z + fwdZ * 0.3);
      this.camera.lookAt(p.x + fwdX * 22, p.y + 1.38, p.z + fwdZ * 22);
    } else if (this.cameraMode === 2) {
      this.camera.position.lerp(
        new THREE.Vector3(p.x - fwdX * 16, p.y + 9.5, p.z - fwdZ * 16),
        Math.min(1, dt * 5));
      this.camera.lookAt(p.x + fwdX * 8, p.y + 1.2, p.z + fwdZ * 8);
    } else {
      this.camera.position.lerp(
        new THREE.Vector3(p.x, p.y + 42, p.z + 18),
        Math.min(1, dt * 6));
      this.camera.lookAt(p.x, p.y, p.z);
    }
  }

  // ─── MINIMAP ────────────────────────────────────────────────────────────────

  _drawMinimap() {
    const canvas = document.getElementById('minimap');
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const scale = 0.25, cx = w * 0.5, cy = h * 0.5;

    ctx.fillStyle = '#09101f'; ctx.fillRect(0, 0, w, h);

    const toMap = (wx, wz) => ({ x: cx + (wx - this.player.x) * scale, y: cy + (wz - this.player.z) * scale });

    // Tuul River
    const riverY = cy + (168 - this.player.z) * scale;
    ctx.fillStyle = 'rgba(2,132,199,0.45)'; ctx.fillRect(0, riverY - 5, w, 10);

    // Roads
    ctx.strokeStyle = 'rgba(148,163,184,0.38)'; ctx.lineWidth = 3;
    for (const rz of [-110, 0, 110]) {
      const py = cy + (rz - this.player.z) * scale;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
    }
    for (const rx of [-120, 0, 120]) {
      const px = cx + (rx - this.player.x) * scale;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }

    // Landmarks
    for (const lm of this.city.LANDMARKS) {
      const m = toMap(lm.x, lm.z);
      ctx.fillStyle = this.modes.discovered.has(lm.id) ? '#10b981' : '#f5b942';
      ctx.beginPath(); ctx.arc(m.x, m.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // Traffic
    ctx.fillStyle = '#ef4444';
    for (const t of this.traffic) {
      const m = toMap(t.x, t.z); ctx.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);
    }

    // Active waypoint
    const wp = this.modes.getActiveWaypoint();
    if (wp) {
      const m = toMap(wp.x, wp.z);
      const mx = Math.max(8, Math.min(w - 8, m.x)), my = Math.max(8, Math.min(h - 8, m.y));
      ctx.strokeStyle = wp.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.stroke();
    }

    // Player arrow
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-this.player.yaw);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2); ctx.lineTo(-5, 5);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // ─── MAIN LOOP ──────────────────────────────────────────────────────────────

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.city.update(dt, this.elapsed);
    this._updateTraffic(dt);

    if (this.state === 'playing') {
      this._updateDrivingPhysics(dt);
      this._updateParticles(dt);
      this.modes.update(dt, this.elapsed);
      this._drawMinimap();
    } else if (this.state === 'web') {
      this._updateParticles(dt); // keep weather visible on website
    }

    this._updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.ubGame = new window.UBGame.Game();
});
