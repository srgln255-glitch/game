// Ulaanbaatar 3D Game Modes: Free Roam, UB Taxi, Peace Ave Time Trial, UB Drift King
window.UBGame = window.UBGame || {};

window.UBGame.ModeManager = class UBModeManager {
  constructor(game) {
    this.game = game;
    this.mode = 'freeroam';
    this.entities = [];
    this.score = 0;
    this.timer = 0;
    this.combo = 1;
    this.discovered = new Set();

    // Taxi mode state
    this.taxiPhase = 'pickup'; // 'pickup' | 'dropoff'
    this.taxiFares = 0;
    this.taxiOrigin = null;
    this.taxiDest = null;

    // Time trial checkpoints
    this.checkpoints = [];
    this.cpIndex = 0;

    // Drift mode state
    this.driftBank = 0;
    this.driftGrace = 0;
  }

  clear() {
    for (const e of this.entities) {
      this.game.scene.remove(e.mesh);
    }
    this.entities = [];
    this.checkpoints = [];
  }

  start(mode) {
    this.clear();
    this.mode = mode;
    this.score = 0;
    this.combo = 1;
    this.discovered.clear();
    this.driftBank = 0;
    this.driftGrace = 0;

    const g = this.game;

    if (mode === 'freeroam') {
      g.setPlayerTransform(0, 0, -14, 0);
      this._spawnSoyomboCoins();
      this._updateHUD(
        'ЧӨЛӨӨТ АЯЛАЛ',
        'ТӨГРӨГ / ОНОО', '0₮',
        'ДУРСГАЛТ ГАЗАР', '0/8',
        'ЦУВРАЛ', 'x1',
        'Сүхбаатарын талбай, Blue Sky, Зайсан, Гандан зэрэг 8 газрыг нээ!'
      );
      g.showToast('🇲🇳 Улаанбаатарын чөлөөт аялал эхэллээ!');
    } else if (mode === 'taxi') {
      this.timer = 110;
      this.taxiFares = 0;
      this.taxiPhase = 'pickup';
      g.setPlayerTransform(-25, 0, 0, -Math.PI / 2);
      this._spawnNextTaxiJob();
      g.showToast('🚕 УБ Такси: Цэнхэр багана дээр очиж зорчигчоо ав!');
    } else if (mode === 'timetrial') {
      this.timer = 0;
      this.cpIndex = 0;
      g.setPlayerTransform(-160, 0, 0, -Math.PI / 2);
      this._setupCheckpoints();
      this._updateHUD(
        'ЭНХТАЙВНЫ СОРИЛ',
        'ХУГАЦАА', '0.0с',
        'ЦЭГ', `1/${this.checkpoints.length}`,
        'ХУРД', '0',
        'Гэрэлтсэн цагираг бүрээр дайрч Зайсан толгойд хүр!'
      );
      g.showToast('⚡ Хурдны сорил эхэллээ! Энхтайвны өргөн чөлөөгөөр урагшаа!');
    } else if (mode === 'drift') {
      this.timer = 90;
      g.setPlayerTransform(0, 0, -18, 0);
      this._updateHUD(
        'УБ ДРИФТ ХААН',
        'ДРИФТ ОНОО', '0',
        'ҮЛДСЭН ЦАГ', '90с',
        'ҮРЖҮҮЛЭГЧ', 'x1',
        'Space дарж эргэлт дээр дрифт хийж оноо хураа!'
      );
      g.showToast('🔥 90 секундийн дрифт шоу! Space дарж гулгаарай!');
    }
  }

  _spawnSoyomboCoins() {
    const spots = [
      [0, -28], [48, -6], [80, -48], [-98, -8], [-168, -110],
      [0, 168], [0, 250], [150, 95], [120, 0], [-120, 110],
      [0, -110], [-65, -188], [75, -186], [155, 68], [-200, 0]
    ];
    const geo = new THREE.OctahedronGeometry(1.15, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.2
    });
    for (const [x, z] of spots) {
      const y = this.game.city.getHeight(x, z) + 1.5;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.game.scene.add(mesh);
      this.entities.push({ type: 'coin', x, z, y, mesh, active: true });
    }
  }

  _spawnNextTaxiJob() {
    this.clear();
    const spots = this.game.city.LANDMARKS;
    const fromIdx = Math.floor(Math.random() * spots.length);
    let toIdx = Math.floor(Math.random() * spots.length);
    if (toIdx === fromIdx) toIdx = (fromIdx + 3) % spots.length;

    // Place pickup slightly off building center onto road/plaza
    const offsetRoad = (lm) => {
      if (lm.id === 'sukhbaatar') return { name: lm.name, x: 0, z: -18 };
      if (lm.id === 'bluesky') return { name: lm.name, x: 40, z: -8 };
      if (lm.id === 'shangrila') return { name: lm.name, x: 75, z: -10 };
      if (lm.id === 'department') return { name: lm.name, x: -102, z: -8 };
      if (lm.id === 'gandan') return { name: lm.name, x: -175, z: -110 };
      if (lm.id === 'peacebridge') return { name: lm.name, x: 0, z: 126 };
      if (lm.id === 'zaisan') return { name: lm.name, x: 0, z: 248 };
      return { name: lm.name, x: 145, z: 108 };
    };

    this.taxiOrigin = offsetRoad(spots[fromIdx]);
    this.taxiDest = offsetRoad(spots[toIdx]);
    this.taxiPhase = 'pickup';

    this._createBeacon(this.taxiOrigin.x, this.taxiOrigin.z, 0x38bdf8, true);
    this._updateHUD(
      'УБ ТАКСИ',
      'ОРЛОГО', `${this.score.toLocaleString()}₮`,
      'ЦАГ', `${Math.ceil(this.timer)}с`,
      'ХҮРГЭЛТ', `${this.taxiFares}`,
      `Зорчигчийг ав: ${this.taxiOrigin.name} ➔ ${this.taxiDest.name}`
    );
  }

  _createBeacon(x, z, colorHex, withPassenger = false) {
    const g = new THREE.Group();
    const y = this.game.city.getHeight(x, z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.6, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    beam.position.y = 9;
    g.add(ring, beam);

    if (withPassenger) {
      const person = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, 1.25, 8),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b })
      );
      body.position.y = 0.85;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xfde68a })
      );
      head.position.y = 1.7;
      person.add(body, head);
      person.position.set(2.2, 0, 0);
      g.add(person);
    }

    g.position.set(x, y, z);
    this.game.scene.add(g);
    this.entities.push({ type: 'beacon', x, z, y, mesh: g });
  }

  _setupCheckpoints() {
    this.checkpoints = [
      { x: -120, z: 0 },
      { x: -60, z: 0 },
      { x: 0, z: 0 },
      { x: 60, z: 0 },
      { x: 120, z: 0 },
      { x: 120, z: -60 },
      { x: 120, z: -110 },
      { x: 0, z: -110 },
      { x: -120, z: -110 },
      { x: -120, z: 0 },
      { x: -120, z: 110 },
      { x: 0, z: 110 },
      { x: 0, z: 168 },
      { x: 0, z: 254 }
    ];
    this._renderActiveCheckpoint();
  }

  _renderActiveCheckpoint() {
    this.clear();
    const cp = this.checkpoints[this.cpIndex];
    if (!cp) return;
    const y = this.game.city.getHeight(cp.x, cp.z);
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(4.5, 0.38, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    torus.position.set(cp.x, y + 3.2, cp.z);
    this.game.scene.add(torus);
    this.entities.push({ type: 'cp', x: cp.x, z: cp.z, y, mesh: torus });
  }

  getActiveWaypoint() {
    if (this.mode === 'taxi' && this.entities.length > 0) {
      return { x: this.entities[0].x, z: this.entities[0].z, color: this.taxiPhase === 'pickup' ? '#38bdf8' : '#10b981' };
    }
    if (this.mode === 'timetrial' && this.checkpoints[this.cpIndex]) {
      const cp = this.checkpoints[this.cpIndex];
      return { x: cp.x, z: cp.z, color: '#38bdf8' };
    }
    return null;
  }

  update(dt, elapsed) {
    const g = this.game;
    const px = g.player.x;
    const pz = g.player.z;

    if (this.mode === 'freeroam') {
      // Spin & collect Soyombo coins
      for (const e of this.entities) {
        if (!e.active) continue;
        e.mesh.rotation.y += dt * 2.4;
        e.mesh.position.y = e.y + Math.sin(elapsed * 3 + e.x) * 0.25;
        if (Math.hypot(px - e.x, pz - e.z) < 3.6) {
          e.active = false;
          e.mesh.visible = false;
          this.score += 5000;
          g.audio.playChime(1.2);
          g.showToast('✨ Алтан Соёмбо! +5,000₮');
        }
      }

      // Discover UB Landmarks
      for (const lm of g.city.LANDMARKS) {
        if (!this.discovered.has(lm.id) && Math.hypot(px - lm.x, pz - lm.z) < lm.radius) {
          this.discovered.add(lm.id);
          this.score += 15000;
          g.audio.playChime(1.0);
          g.showToast(`📍 ${lm.name} нээгдлээ! +15,000₮`);
          g.saveBest('freeroam', this.discovered.size);
        }
      }

      this._updateHUD(
        'ЧӨЛӨӨТ АЯЛАЛ',
        'ТӨГРӨГ', `${this.score.toLocaleString()}₮`,
        'ДУРСГАЛТ ГАЗАР', `${this.discovered.size}/8`,
        'ХУРД', `${Math.round(Math.abs(g.player.forwardSpeed) * 3.6)}`,
        this.discovered.size === 8 ? '🏆 Та Улаанбаатарын бүх дурсгалт газрыг нээлээ!' : 'Хотын 8 дурсгалт газрыг нээж аялаарай!'
      );
    } else if (this.mode === 'taxi') {
      this.timer -= dt;
      const target = this.taxiPhase === 'pickup' ? this.taxiOrigin : this.taxiDest;
      if (this.entities[0]) {
        this.entities[0].mesh.rotation.y += dt * 1.6;
      }

      if (target && Math.hypot(px - target.x, pz - target.z) < 5.5 && Math.abs(g.player.forwardSpeed) < 16) {
        if (this.taxiPhase === 'pickup') {
          this.taxiPhase = 'dropoff';
          this.clear();
          this._createBeacon(this.taxiDest.x, this.taxiDest.z, 0x10b981, false);
          g.audio.playChime(1.1);
          g.showToast(`🚕 Зорчигч суулаа! ➔ ${this.taxiDest.name}`);
        } else {
          this.taxiFares++;
          const distBonus = Math.round(Math.hypot(this.taxiDest.x - this.taxiOrigin.x, this.taxiDest.z - this.taxiOrigin.z) * 55);
          const fare = 8000 + distBonus;
          this.score += fare;
          this.timer = Math.min(120, this.timer + 18);
          g.audio.playChime(1.35);
          g.showToast(`💵 Хүргэлт амжилттай! +${fare.toLocaleString()}₮ (+18с)`);
          this._spawnNextTaxiJob();
        }
      }

      this._updateHUD(
        'УБ ТАКСИ',
        'ОРЛОГО', `${this.score.toLocaleString()}₮`,
        'ҮЛДСЭН ЦАГ', `${Math.max(0, Math.ceil(this.timer))}с`,
        'ХҮРГЭЛТ', `${this.taxiFares}`,
        this.taxiPhase === 'pickup'
          ? `Цэнхэр цэгт очиж зорчигч ав (${this.taxiOrigin.name})`
          : `Ногоон цэгт хүргэ: ${this.taxiDest.name}`
      );

      if (this.timer <= 0) {
        g.saveBest('taxi', this.score);
        g.endGame('ТАКСИ ЭЭЛЖ ДУУСЛАА', 'ӨДРИЙН ОРЛОГО', `${this.taxiFares} зорчигч амжилттай хүргэлээ.`, [
          { label: 'Нийт орлого', value: `${this.score.toLocaleString()}₮` },
          { label: 'Хүргэсэн', value: `${this.taxiFares} хүн` }
        ]);
      }
    } else if (this.mode === 'timetrial') {
      this.timer += dt;
      const cp = this.checkpoints[this.cpIndex];
      if (this.entities[0]) {
        this.entities[0].mesh.rotation.y += dt * 2.2;
      }
      if (cp && Math.hypot(px - cp.x, pz - cp.z) < 6.2) {
        g.audio.playChime(1.0 + this.cpIndex * 0.04);
        this.cpIndex++;
        if (this.cpIndex >= this.checkpoints.length) {
          const finalSec = Number(this.timer.toFixed(1));
          g.saveBest('timetrial', finalSec, true);
          g.endGame('СОРИЛ ДУУСЛАА', 'БАЯР ХҮРГЭЕ!', 'Энхтайвны өргөн чөлөөнөөс Зайсан хүртэл амжилттай уралдаж дууслаа.', [
            { label: 'Нийт хугацаа', value: `${finalSec}с` },
            { label: 'Хүлэг', value: g.selectedCarSpec.shortName }
          ]);
          return;
        }
        this._renderActiveCheckpoint();
      }
      this._updateHUD(
        'ЭНХТАЙВНЫ СОРИЛ',
        'ХУГАЦАА', `${this.timer.toFixed(1)}с`,
        'ЦЭГ', `${this.cpIndex + 1}/${this.checkpoints.length}`,
        'ХУРД', `${Math.round(Math.abs(g.player.forwardSpeed) * 3.6)}`,
        'Цэнхэр цагиргийг даган Зайсан толгой руу хурдал!'
      );
    } else if (this.mode === 'drift') {
      this.timer -= dt;
      const driftVal = g.player.driftAmount;
      if (driftVal > 0.25 && Math.abs(g.player.forwardSpeed) > 8) {
        this.driftGrace = 1.4;
        this.driftBank += driftVal * Math.abs(g.player.forwardSpeed) * dt * 22;
        this.combo = Math.min(5, 1 + Math.floor(this.driftBank / 700));
      } else {
        this.driftGrace -= dt;
        if (this.driftGrace <= 0 && this.driftBank > 0) {
          const gained = Math.round(this.driftBank * this.combo);
          this.score += gained;
          if (gained > 250) {
            g.audio.playChime(1.15);
            g.showToast(`🔥 Дрифт +${gained.toLocaleString()} (x${this.combo})`);
          }
          this.driftBank = 0;
          this.combo = 1;
        }
      }

      this._updateHUD(
        'УБ ДРИФТ ХААН',
        'ОНОО', `${(this.score + Math.round(this.driftBank * this.combo)).toLocaleString()}`,
        'ҮЛДСЭН ЦАГ', `${Math.max(0, Math.ceil(this.timer))}с`,
        'ЦУВРАЛ', `x${this.combo}`,
        this.driftBank > 20 ? `🔥 Гулгаж байна: +${Math.round(this.driftBank)} x${this.combo}` : 'Хурд авч Space даран дрифт хий!'
      );

      if (this.timer <= 0) {
        const total = this.score + Math.round(this.driftBank * this.combo);
        g.saveBest('drift', total);
        g.endGame('ДРИФТ ШОУ ДУУСЛАА', 'УБ ДРИФТИЙН АВАРГА', 'Улаанбаатарын гудамжаар гайхалтай гулгалт үзүүллээ.', [
          { label: 'Нийт оноо', value: total.toLocaleString() },
          { label: 'Машин', value: g.selectedCarSpec.shortName }
        ]);
      }
    }
  }

  _updateHUD(modeName, l1, v1, l2, v2, l3, v3, objText) {
    document.getElementById('hud-mode-name').textContent = modeName;
    document.getElementById('hud-stat1-lbl').textContent = l1;
    document.getElementById('hud-stat1-val').textContent = v1;
    document.getElementById('hud-stat2-lbl').textContent = l2;
    document.getElementById('hud-stat2-val').textContent = v2;
    document.getElementById('hud-stat3-lbl').textContent = l3;
    document.getElementById('hud-stat3-val').textContent = v3;
    document.getElementById('hud-objective').textContent = objText;
  }
};
