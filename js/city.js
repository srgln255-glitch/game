// 3D Ulaanbaatar City World, Landmarks, Roads, Terrain & Time-of-Day Lighting
window.UBGame = window.UBGame || {};

window.UBGame.City = class UBCity {
  constructor(scene) {
    this.scene = scene;
    this.colliders = []; // { type: 'box'|'circle', x, z, hw, hd, r }
    this.ramps = [];     // Stunt ramps { x, z, dirX, dirZ, width, length, height }
    this.windowMats = [];
    this.lampBulbs = [];
    this.trafficLights = [];
    this.waterMesh = null;
    this.timeOfDay = 'day';

    this.LANDMARKS = [
      {
        id: 'sukhbaatar',
        name: 'Сүхбаатарын Талбай',
        subtitle: 'Төрийн Ордон ба Чингис Хааны Хөшөө',
        district: 'Чингэлтэй / Сүхбаатар дүүрэг',
        x: 0, z: -48, radius: 26,
        desc: 'Монгол Улсын зүрх болсон төв талбай, Төрийн ордон болон Их Эзэн Чингис хааны хөшөө.'
      },
      {
        id: 'bluesky',
        name: 'Blue Sky Цамхаг',
        subtitle: 'Хөх Тэнгэр Олон Улсын Зочид Буудал',
        district: 'Сүхбаатар дүүрэг',
        x: 52, z: -22, radius: 20,
        desc: 'Улаанбаатарын тэнгэрийг зүсэх дарвуулт хэлбэрт 25 давхар цэнхэр шилэн цамхаг.'
      },
      {
        id: 'shangrila',
        name: 'Shangri-La Төв',
        subtitle: 'Орчин үеийн бизнес цогцолбор',
        district: 'Сүхбаатар дүүрэг',
        x: 84, z: -64, radius: 22,
        desc: 'Олимпийн гудамжны шилэн фасадтай орчин үеийн өндөр барилгууд.'
      },
      {
        id: 'department',
        name: 'Улсын Их Дэлгүүр',
        subtitle: 'Энхтайвны Өргөн Чөлөөний бэлгэ тэмдэг',
        district: 'Чингэлтэй дүүрэг',
        x: -102, z: -24, radius: 22,
        desc: '1961 онд баригдсан нийслэлийн хамгийн алдартай түүхэн их дэлгүүр.'
      },
      {
        id: 'gandan',
        name: 'Гандантэгчэнлин Хийд',
        subtitle: 'Монголын Бурханы Шашны Төв',
        district: 'Баянгол дүүрэг',
        x: -185, z: -120, radius: 25,
        desc: 'Алтан дээвэртэй сүм дуган, суварга бүхий амар амгалангийн цогцолбор.'
      },
      {
        id: 'peacebridge',
        name: 'Энхтайвны Гүүр',
        subtitle: 'Туул голын төв гүүр',
        district: 'Хан-Уул / Сүхбаатар',
        x: 0, z: 168, radius: 24,
        desc: 'Чингисийн өргөн чөлөөг Туул гол давуулан Зайсантай холбодог гол гүүр.'
      },
      {
        id: 'zaisan',
        name: 'Зайсан Толгой',
        subtitle: 'Хүндэтгэлийн Цогцолбор & Мөнхийн Гал',
        district: 'Хан-Уул дүүрэг',
        x: 0, z: 266, radius: 24,
        desc: 'Улаанбаатар хотыг бүхэлд нь тольдон харах өндөрлөг хөшөө дурсгалын цогцолбор.'
      },
      {
        id: 'park',
        name: 'Үндэсний Цэцэрлэгт Хүрээлэн',
        subtitle: 'Ногоон бүс & Усан оргилуур',
        district: 'Баянзүрх дүүрэг',
        x: 155, z: 105, radius: 26,
        desc: 'Хотын зүүн өмнөд хэсгийн цэцэрлэгт хүрээлэн, дугуйн зам болон трамплин бүс.'
      }
    ];

    this._initLights();
    this._buildTerrainAndRiver();
    this._buildRoadNetwork();
    this._buildLandmarks();
    this._buildCityBlocksAndDistricts();
    this._buildGerDistrict();
    this._buildPetrolStationsAndDetails();
    this.setTimeOfDay('day');
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f3f46, 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    this.sunLight.position.set(120, 180, 90);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 520;
    const d = 190;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  setTimeOfDay(mode) {
    this.timeOfDay = mode;
    const isNight = mode === 'night';
    const isSunset = mode === 'sunset';

    if (mode === 'day') {
      this.scene.background = new THREE.Color(0x7cc4fa);
      this.scene.fog = new THREE.FogExp2(0x9bd4fc, 0.0018);
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x475569);
      this.hemiLight.intensity = 0.85;
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.2;
      this.sunLight.position.set(120, 190, 80);
    } else if (isSunset) {
      this.scene.background = new THREE.Color(0xd97757);
      this.scene.fog = new THREE.FogExp2(0xc26d5a, 0.0023);
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x312e81);
      this.hemiLight.intensity = 0.72;
      this.sunLight.color.setHex(0xff9a44);
      this.sunLight.intensity = 1.15;
      this.sunLight.position.set(-180, 58, 110);
    } else {
      // Шөнийн Улаанбаатар
      this.scene.background = new THREE.Color(0x090f1d);
      this.scene.fog = new THREE.FogExp2(0x090f1d, 0.0028);
      this.hemiLight.color.setHex(0x1e3a5f);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.52;
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.32;
      this.sunLight.position.set(-90, 140, -100);
    }

    for (const m of this.windowMats) {
      m.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.45 : 0.08;
    }
    for (const bulb of this.lampBulbs) {
      bulb.material.emissiveIntensity = isNight ? 1.6 : isSunset ? 0.7 : 0.05;
    }
  }

  // Exact drivable terrain + bridge + Zaisan Hill height function
  getHeight(x, z) {
    // 1. Peace Bridge (x around 0) & East Bridge (x around 120) over Tuul River (145 < z < 192)
    const onMainBridge = Math.abs(x) < 10.5 && z >= 132 && z <= 204;
    const onEastBridge = Math.abs(x - 120) < 9.5 && z >= 132 && z <= 204;
    if (onMainBridge || onEastBridge) {
      const t = (z - 132) / (204 - 132); // 0..1
      return Math.sin(t * Math.PI) * 4.6;
    }

    // 2. Zaisan Memorial Hill & drivable approach ramp (z ~ 266, x ~ 0)
    const dxZ = x;
    const dzZ = z - 266;
    const distZ = Math.hypot(dxZ, dzZ);
    if (distZ < 48) {
      if (distZ < 20) return 11.5;
      const t = 1 - (distZ - 20) / 28;
      return 11.5 * (t * t * (3 - 2 * t));
    }
    // Wide drivable ramp from z=214 to z=248 along x=0
    if (Math.abs(x) < 9 && z >= 212 && z <= 250) {
      const rt = (z - 212) / (250 - 212);
      return rt * 11.5;
    }

    // 3. Stunt Ramps
    for (const r of this.ramps) {
      const rx = x - r.x;
      const rz = z - r.z;
      const along = rx * r.dirX + rz * r.dirZ;
      const perp = Math.abs(-rx * r.dirZ + rz * r.dirX);
      if (perp < r.width * 0.5 && along >= 0 && along <= r.length) {
        return (along / r.length) * r.height;
      }
    }

    // 4. Tuul River Basin (148 < z < 188)
    if (z > 146 && z < 190) {
      const mid = Math.sin(((z - 146) / 44) * Math.PI);
      return -2.4 * mid;
    }

    // 5. Ger District Northern Hills (z < -165)
    if (z < -165) {
      const t = Math.min(1, (-165 - z) / 145);
      const undulation = Math.sin(x * 0.03) * 1.6 + Math.cos(z * 0.04) * 1.2;
      return t * 15 + undulation * t;
    }

    // 6. Bogd Khan Mountain Foothills (far south z > 295)
    if (z > 295) {
      const t = Math.min(1, (z - 295) / 80);
      return t * 28 + Math.sin(x * 0.04) * 3 * t;
    }

    return 0;
  }

  getDistrictName(x, z) {
    if (z > 192) return z > 235 && Math.abs(x) < 55 ? '🏔️ Зайсан Толгой' : '🌲 Хан-Уул / Богд Хан';
    if (z >= 145 && z <= 192) return '🌊 Туул Гол / Энхтайвны Гүүр';
    if (z < -165) return '⛺ Гэр Хороолол / Чингэлтэй';
    if (Math.abs(x) < 35 && z > -75 && z < -15) return '🏛️ Сүхбаатарын Талбай';
    if (x > 25 && z > -80 && z < 20) return '🏙️ Blue Sky / Олимпийн Гудамж';
    if (x < -75 && z > -45 && z < 35) return '🏬 Улсын Их Дэлгүүр';
    if (x < -140 && z < -80) return '☸️ Гандан / Баянгол';
    if (x > 105 && z > 60) return '🌳 Үндэсний Цэцэрлэгт Хүрээлэн';
    if (Math.abs(z) < 20) return '🛣️ Энхтайвны Өргөн Чөлөө';
    return '🏙️ Улаанбаатар Хотын Төв';
  }

  _makeSignTexture(text, bg = '#0f172a', fg = '#f8fafc', border = '#f5b942') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = fg;
    ctx.font = 'bold 42px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  _makeWindowTexture(accentColor = '#38bdf8') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 12; y < 500; y += 26) {
      for (let x = 12; x < 244; x += 28) {
        const lit = Math.random() > 0.35;
        ctx.fillStyle = lit ? (Math.random() > 0.2 ? '#fef08a' : accentColor) : '#1e293b';
        ctx.fillRect(x, y, 18, 16);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _buildTerrainAndRiver() {
    // Ground mesh with vertex heights for hills + river basin
    const geo = new THREE.PlaneGeometry(780, 780, 110, 110);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let y = 0;
      if (z > 146 && z < 190) {
        y = -2.4 * Math.sin(((z - 146) / 44) * Math.PI);
      } else if (z < -165) {
        const t = Math.min(1, (-165 - z) / 145);
        y = t * 15 + (Math.sin(x * 0.03) * 1.6 + Math.cos(z * 0.04) * 1.2) * t;
      } else if (z > 295) {
        const t = Math.min(1, (z - 295) / 80);
        y = t * 28 + Math.sin(x * 0.04) * 3 * t;
      } else {
        const distZ = Math.hypot(x, z - 266);
        if (distZ < 48) {
          y = distZ < 20 ? 11.5 : 11.5 * Math.pow(1 - (distZ - 20) / 28, 1.4);
        }
      }
      pos.setY(i, y);

      // Color by zone: city concrete/earth, river pebbles, green park, steppe hills
      let r = 0.24, g = 0.27, b = 0.30;
      if (z > 144 && z < 192) {
        r = 0.36; g = 0.34; b = 0.28; // Riverbank gravel
      } else if (z > 192 || z < -160) {
        r = 0.32; g = 0.44; b = 0.25; // Mongolian steppe grass/mountain
      } else if (x > 110 && z > 60) {
        r = 0.22; g = 0.48; b = 0.24; // National Park grass
      }
      colors.push(r, g, b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.04
    });
    const ground = new THREE.Mesh(geo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Tuul River Water Plane
    const waterGeo = new THREE.PlaneGeometry(780, 38, 32, 4);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.16,
      metalness: 0.65,
      transparent: true,
      opacity: 0.86
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(0, -0.85, 168);
    this.scene.add(this.waterMesh);

    // Distant Bogd Khan & Chingeltei Mountain Peaks framing the UB skyline
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x3b4d36, roughness: 0.95 });
    for (let i = -5; i <= 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(55 + (Math.abs(i) % 2) * 18, 68 + (i % 3) * 14, 7), peakMat);
      cone.position.set(i * 75, 28, 375);
      this.scene.add(cone);
    }
    for (let i = -5; i <= 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(58, 52 + (Math.abs(i) % 3) * 10, 7), peakMat);
      cone.position.set(i * 78, 22, -355);
      this.scene.add(cone);
    }
  }

  _buildRoadNetwork() {
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.84, metalness: 0.08 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });

    const addRoadSegment = (x, z, w, l) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(w, l), asphaltMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.03, z);
      road.receiveShadow = true;
      this.scene.add(road);

      // Dashed center divider
      const horizontal = w > l;
      const span = horizontal ? w : l;
      const step = 10;
      for (let d = -span / 2 + 6; d < span / 2 - 4; d += step) {
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(horizontal ? 4.5 : 0.28, horizontal ? 0.28 : 4.5),
          yellowMat
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(horizontal ? x + d : x, 0.045, horizontal ? z : z + d);
        this.scene.add(dash);
      }
    };

    // Peace Avenue (Энхтайвны Өргөн Чөлөө) z = 0
    addRoadSegment(0, 0, 560, 18);
    // Secondary East-West avenues: Бага Тойруу (z=-110) & Нарны Зам (z=110)
    addRoadSegment(0, -110, 520, 14);
    addRoadSegment(0, 110, 520, 14);

    // Chinggis Avenue (Чингисийн Өргөн Чөлөө) x = 0 (split north of square & south to river)
    addRoadSegment(0, 68, 18, 134);
    addRoadSegment(0, -135, 16, 54);
    // North-South Avenues: x = -120, x = 120, x = -220, x = 220
    addRoadSegment(-120, -10, 15, 280);
    addRoadSegment(120, -10, 15, 280);
    addRoadSegment(-220, -10, 13, 240);
    addRoadSegment(220, -10, 13, 240);

    // Sidewalks flanking Peace Avenue
    for (const sz of [-11, 11]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(560, 0.16, 4), sidewalkMat);
      sw.position.set(0, 0.08, sz);
      sw.receiveShadow = true;
      this.scene.add(sw);
    }

    // Zebra Crosswalks at key intersections
    for (const ix of [-120, 0, 120]) {
      for (let s = -6; s <= 6; s += 2) {
        const zebra = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.6), lineMat);
        zebra.rotation.x = -Math.PI / 2;
        zebra.position.set(ix + s, 0.05, 10);
        this.scene.add(zebra);
      }
    }

    // Peace Bridge (Энхтайвны Гүүр) & East Bridge across Tuul River
    this._buildBridge(0, 18);
    this._buildBridge(120, 15);

    // Streetlamps along Peace Avenue & Chinggis Avenue
    for (let x = -220; x <= 220; x += 36) {
      if (Math.abs(x) < 16) continue;
      this._addStreetLamp(x, -11.5, 0);
      this._addStreetLamp(x, 11.5, Math.PI);
    }
    for (let z = 25; z <= 125; z += 34) {
      this._addStreetLamp(-10.5, z, Math.PI / 2);
      this._addStreetLamp(10.5, z, -Math.PI / 2);
    }

    // Traffic Lights at Peace Ave & Chinggis Ave / West / East intersections
    this._addTrafficLight(11, 11);
    this._addTrafficLight(-11, -11);
    this._addTrafficLight(130, 10);
    this._addTrafficLight(-110, 10);
  }

  _buildBridge(centerX, width) {
    const segs = 16;
    const zStart = 132;
    const zEnd = 204;
    const step = (zEnd - zStart) / segs;
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.35 });

    for (let i = 0; i < segs; i++) {
      const z0 = zStart + i * step;
      const z1 = z0 + step;
      const zm = (z0 + z1) * 0.5;
      const h0 = Math.sin(((z0 - zStart) / (zEnd - zStart)) * Math.PI) * 4.6;
      const h1 = Math.sin(((z1 - zStart) / (zEnd - zStart)) * Math.PI) * 4.6;
      const hm = (h0 + h1) * 0.5;
      const slope = Math.atan2(h1 - h0, step);
      const segLen = Math.hypot(step, h1 - h0) + 0.15;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, segLen), roadMat);
      deck.position.set(centerX, hm - 0.22, zm);
      deck.rotation.x = -slope;
      deck.receiveShadow = true;
      deck.castShadow = true;
      this.scene.add(deck);

      // Bridge Guardrails
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.05, segLen), railMat);
        rail.position.set(centerX + side * (width * 0.5 - 0.3), hm + 0.55, zm);
        rail.rotation.x = -slope;
        this.scene.add(rail);
      }
    }

    // Arch Span Accent over Tuul River
    const archGeo = new THREE.TorusGeometry(16, 0.45, 8, 24, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    const archMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.25 });
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(centerX + side * (width * 0.5 - 0.5), 4.2, 168);
      this.scene.add(arch);
    }

    // Bridge side wall colliders (prevent driving off bridge into water)
    this.colliders.push({ type: 'box', x: centerX - width * 0.5 - 0.6, z: 168, hw: 0.7, hd: 36 });
    this.colliders.push({ type: 'box', x: centerX + width * 0.5 + 0.6, z: 168, hw: 0.7, hd: 36 });
  }

  _addStreetLamp(x, z, rotY) {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.2, 8), poleMat);
    pole.position.y = 3.1;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.6), poleMat);
    arm.position.set(0, 6.1, 0.7);
    g.add(arm);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.08
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.7), bulbMat);
    bulb.position.set(0, 6.02, 1.35);
    g.add(bulb);
    this.lampBulbs.push(bulb);

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    this.scene.add(g);
  }

  _addTrafficLight(x, z) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    pole.position.y = 2.6;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.35, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    box.position.y = 4.6;
    g.add(pole, box);

    const rMat = new THREE.MeshBasicMaterial({ color: 0x3f1d1d });
    const yMat = new THREE.MeshBasicMaterial({ color: 0x3f3210 });
    const gMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

    const rL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), rMat);
    rL.position.set(0, 5.0, 0.24);
    const yL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), yMat);
    yL.position.set(0, 4.6, 0.24);
    const gL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gMat);
    gL.position.set(0, 4.2, 0.24);
    g.add(rL, yL, gL);

    g.position.set(x, 0, z);
    this.scene.add(g);
    this.trafficLights.push({ rMat, yMat, gMat, offset: Math.random() * 12 });
  }

  _buildLandmarks() {
    // 1. SUKHBAATAR SQUARE & GOVERNMENT PALACE (x=0, z=-48)
    const sqMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const sqFloor = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 66), sqMat);
    sqFloor.position.set(0, 0.06, -46);
    sqFloor.receiveShadow = true;
    this.scene.add(sqFloor);

    // Granite Pattern Ring around Sukhbaatar Statue
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(6.5, 8.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 0.14, -44);
    this.scene.add(centerRing);

    // Sukhbaatar Statue Pedestal & Equestrian Figure
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 4.5, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 })
    );
    ped.position.set(0, 2.3, -44);
    ped.castShadow = true;
    const bronze = new THREE.MeshStandardMaterial({ color: 0xb48a3e, metalness: 0.78, roughness: 0.3 });
    const horseBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 2.6), bronze);
    horseBody.position.set(0, 5.2, -44);
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.7, 8), bronze);
    rider.position.set(0, 6.4, -44);
    this.scene.add(ped, horseBody, rider);
    this.colliders.push({ type: 'box', x: 0, z: -44, hw: 2.6, hd: 3.1 });

    // Government Palace (Төрийн Ордон) at z = -86
    const palaceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
    const palace = new THREE.Mesh(new THREE.BoxGeometry(54, 18, 18), palaceMat);
    palace.position.set(0, 9, -86);
    palace.castShadow = true;
    palace.receiveShadow = true;
    this.scene.add(palace);
    this.colliders.push({ type: 'box', x: 0, z: -86, hw: 27, hd: 9 });

    // Chinggis Khaan Colonnade & Golden Seated Monument
    const colonnade = new THREE.Mesh(new THREE.BoxGeometry(30, 11, 6), palaceMat);
    colonnade.position.set(0, 5.5, -75);
    this.scene.add(colonnade);
    for (let cx = -13; cx <= 13; cx += 4.3) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 10.5, 10), palaceMat);
      col.position.set(cx, 5.25, -71.5);
      this.scene.add(col);
    }
    const chinggis = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.2, 3.5), bronze);
    chinggis.position.set(0, 3.8, -71);
    this.scene.add(chinggis);

    // 2. BLUE SKY TOWER (x=52, z=-22) - Iconic Curved Sail Glass Skyscraper
    const glassBlue = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.12,
      metalness: 0.85,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25
    });
    this.windowMats.push(glassBlue);
    const blueSkyGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const tierW = 16 - i * 1.1;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(tierW, 6.5, 11 - i * 0.4), glassBlue);
      tier.position.set(i * 0.45, 3.25 + i * 6.4, 0);
      tier.castShadow = true;
      blueSkyGroup.add(tier);
    }
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 54, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.4 })
    );
    fin.position.set(7.8, 27, 0);
    blueSkyGroup.add(fin);
    this.windowMats.push(fin.material);
    blueSkyGroup.position.set(52, 0, -24);
    this.scene.add(blueSkyGroup);
    this.colliders.push({ type: 'box', x: 52, z: -24, hw: 9.5, hd: 6.5 });

    // 3. SHANGRI-LA TWIN GLASS TOWERS (x=84, z=-64)
    const winTex = this._makeWindowTexture('#facc15');
    const shangriMat = new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.7
    });
    this.windowMats.push(shangriMat);
    const sTower1 = new THREE.Mesh(new THREE.BoxGeometry(16, 46, 14), shangriMat);
    sTower1.position.set(78, 23, -64);
    sTower1.castShadow = true;
    const sTower2 = new THREE.Mesh(new THREE.BoxGeometry(14, 38, 14), shangriMat);
    sTower2.position.set(96, 19, -64);
    sTower2.castShadow = true;
    this.scene.add(sTower1, sTower2);
    this.colliders.push({ type: 'box', x: 78, z: -64, hw: 8, hd: 7 });
    this.colliders.push({ type: 'box', x: 96, z: -64, hw: 7, hd: 7 });

    // 4. STATE DEPARTMENT STORE (УЛСЫН ИХ ДЭЛГҮҮР) at x=-102, z=-28
    const deptMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.65 });
    const dept = new THREE.Mesh(new THREE.BoxGeometry(34, 16, 18), deptMat);
    dept.position.set(-102, 8, -28);
    dept.castShadow = true;
    this.scene.add(dept);
    this.colliders.push({ type: 'box', x: -102, z: -28, hw: 17, hd: 9 });

    const deptSignMat = new THREE.MeshBasicMaterial({
      map: this._makeSignTexture('УЛСЫН ИХ ДЭЛГҮҮР', '#7f1d1d', '#fde047', '#f59e0b')
    });
    const deptSign = new THREE.Mesh(new THREE.BoxGeometry(24, 3.6, 0.8), deptSignMat);
    deptSign.position.set(-102, 18, -19);
    this.scene.add(deptSign);

    // 5. GANDAN MONASTERY (ГАНДАНТЭГЧЭНЛИН ХИЙД) at x=-185, z=-120
    const gandanGroup = new THREE.Group();
    const templeBase = new THREE.Mesh(
      new THREE.BoxGeometry(22, 12, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
    );
    templeBase.position.y = 6;
    templeBase.castShadow = true;
    const redFrieze = new THREE.Mesh(
      new THREE.BoxGeometry(22.6, 2.2, 22.6),
      new THREE.MeshStandardMaterial({ color: 0x991b1b })
    );
    redFrieze.position.y = 11.4;
    const goldRoof = new THREE.Mesh(
      new THREE.ConeGeometry(16.5, 7.5, 4),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 })
    );
    goldRoof.rotation.y = Math.PI / 4;
    goldRoof.position.y = 16;
    gandanGroup.add(templeBase, redFrieze, goldRoof);

    // Flanking White Stupas (Суварга)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    for (const sx of [-16, 16]) {
      const sBase = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), whiteMat);
      sBase.position.set(sx, 1.5, 14);
      const sSpire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.5, 10), whiteMat);
      sSpire.position.set(sx, 5.2, 14);
      gandanGroup.add(sBase, sSpire);
    }
    gandanGroup.position.set(-185, 0, -135);
    this.scene.add(gandanGroup);
    this.colliders.push({ type: 'box', x: -185, z: -135, hw: 11.5, hd: 11.5 });

    // 6. ZAISAN MEMORIAL MONUMENT (ЗАЙСАН ТОЛГОЙ) at x=0, z=266, y=11.5
    const zaisanGroup = new THREE.Group();
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(17, 19, 1, 24),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
    );
    plaza.position.y = 0.4;
    plaza.receiveShadow = true;
    zaisanGroup.add(plaza);

    // Iconic Zaisan Circular Ring Monument on 3 Pillars
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.35 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 3.2, 24, 1, true), ringMat);
    ring.position.y = 8.2;
    ring.material.side = THREE.DoubleSide;
    zaisanGroup.add(ring);

    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 1.8), whiteMat);
      pil.position.set(Math.cos(ang) * 9.5, 4.2, Math.sin(ang) * 9.5);
      zaisanGroup.add(pil);
    }
    const soldier = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 6.8, 8), bronze);
    soldier.position.set(0, 4.2, 0);
    zaisanGroup.add(soldier);
    zaisanGroup.position.set(0, 11.5, 266);
    this.scene.add(zaisanGroup);
    this.colliders.push({ type: 'circle', x: 0, z: 266, r: 4.5 });

    // 7. NATIONAL PARK FOUNTAIN & STUNT RAMPS (x=155, z=105)
    const fBase = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9, 0.8, 20),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
    );
    fBase.position.set(155, 0.4, 95);
    const fWater = new THREE.Mesh(
      new THREE.CylinderGeometry(7.5, 7.5, 0.9, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.5 })
    );
    fWater.position.set(155, 0.45, 95);
    this.scene.add(fBase, fWater);
    this.colliders.push({ type: 'circle', x: 155, z: 95, r: 9 });

    // Add 2 fun Stunt Ramps in the city!
    this._addRamp(155, 58, 0, 1, 7, 14, 3.2);
    this._addRamp(-72, 102, 1, 0, 7, 13, 2.8);
  }

  _addRamp(x, z, dirX, dirZ, width, length, height) {
    const rampGroup = new THREE.Group();
    const angle = Math.atan2(height, length);
    const hypo = Math.hypot(length, height);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.4, hypo),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25 })
    );
    deck.position.set(0, height * 0.5 - 0.1, length * 0.5);
    deck.rotation.x = -angle;
    rampGroup.add(deck);
    rampGroup.position.set(x, 0, z);
    rampGroup.rotation.y = Math.atan2(dirX, dirZ);
    this.scene.add(rampGroup);
    this.ramps.push({ x, z, dirX, dirZ, width, length, height });
  }

  _buildCityBlocksAndDistricts() {
    const texCyan = this._makeWindowTexture('#38bdf8');
    const texGold = this._makeWindowTexture('#fde047');
    const modernGlassMat = new THREE.MeshStandardMaterial({
      map: texCyan,
      emissiveMap: texCyan,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.65
    });
    const warmTowerMat = new THREE.MeshStandardMaterial({
      map: texGold,
      emissiveMap: texGold,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.35,
      metalness: 0.3
    });
    this.windowMats.push(modernGlassMat, warmTowerMat);

    // Classic UB Soviet 9-story Apartment Buildings (Угсармал байр) & Downtown Towers
    const buildings = [
      // Downtown Peace Ave South & North Blocks
      { x: -46, z: -28, w: 18, h: 28, d: 16, mat: modernGlassMat },
      { x: -70, z: -28, w: 16, h: 22, d: 16, mat: warmTowerMat },
      { x: -48, z: 34, w: 22, h: 24, d: 18, mat: modernGlassMat },
      { x: -84, z: 36, w: 26, h: 16, d: 16, mat: warmTowerMat },
      { x: 46, z: 36, w: 22, h: 32, d: 18, mat: modernGlassMat },
      { x: 82, z: 36, w: 24, h: 22, d: 18, mat: warmTowerMat },
      // West Bayangol / 3,4-r Khoroolol style apartment blocks
      { x: -162, z: -32, w: 30, h: 18, d: 14, mat: warmTowerMat },
      { x: -165, z: 38, w: 32, h: 20, d: 14, mat: warmTowerMat },
      { x: -165, z: 75, w: 28, h: 18, d: 14, mat: warmTowerMat },
      { x: -48, z: 76, w: 24, h: 19, d: 14, mat: warmTowerMat },
      { x: 52, z: 76, w: 24, h: 26, d: 14, mat: modernGlassMat },
      // East Bayanzurkh / Sansar blocks
      { x: 165, z: -34, w: 28, h: 24, d: 16, mat: warmTowerMat },
      { x: 165, z: -72, w: 26, h: 20, d: 14, mat: modernGlassMat },
      { x: 45, z: -140, w: 24, h: 22, d: 14, mat: warmTowerMat },
      { x: -55, z: -140, w: 26, h: 18, d: 14, mat: warmTowerMat },
      // Khan-Uul South of Tuul River apartments
      { x: -64, z: 226, w: 26, h: 22, d: 14, mat: modernGlassMat },
      { x: 64, z: 226, w: 26, h: 26, d: 14, mat: modernGlassMat }
    ];

    for (const b of buildings) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
      mesh.position.set(b.x, b.h * 0.5, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ type: 'box', x: b.x, z: b.z, hw: b.w * 0.5, hd: b.d * 0.5 });
    }

    // UB City Trees in National Park & along Avenues
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const treeCoords = [
      [142, 75], [172, 75], [140, 122], [176, 124], [192, 95], [138, 95],
      [-28, -32], [28, -32], [-28, -62], [28, -62], [-152, -110], [-152, -145]
    ];
    for (const [tx, tz] of treeCoords) {
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.2, 6), trunkMat);
      trunk.position.y = 1.1;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.4, 7), leafMat);
      crown.position.y = 4.0;
      crown.castShadow = true;
      tg.add(trunk, crown);
      tg.position.set(tx, 0, tz);
      this.scene.add(tg);
      this.colliders.push({ type: 'circle', x: tx, z: tz, r: 0.8 });
    }
  }

  _buildGerDistrict() {
    // Authentic Mongolian Gers & Wooden Fences (Хашаа) on the Northern Hills
    const feltMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const roofBandMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.92 });

    const gerSpots = [
      [-140, -188], [-115, -196], [-85, -186], [-45, -204], [45, -196], [85, -188], [125, -200], [160, -190]
    ];
    for (const [gx, gz] of gerSpots) {
      const y = this.getHeight(gx, gz);
      const ger = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 2.1, 14), feltMat);
      wall.position.y = 1.05;
      wall.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.25, 14), roofBandMat);
      band.position.y = 1.8;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.65, 1.6, 14), feltMat);
      roof.position.y = 2.88;
      roof.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.2), doorMat);
      door.position.set(0, 0.75, 3.45);
      // Wooden Хашаа Fence around yard
      const fenceBack = new THREE.Mesh(new THREE.BoxGeometry(11, 1.5, 0.18), fenceMat);
      fenceBack.position.set(0, 0.75, -5.2);
      ger.add(wall, band, roof, door, fenceBack);
      ger.position.set(gx, y, gz);
      this.scene.add(ger);
      this.colliders.push({ type: 'circle', x: gx, z: gz, r: 3.7 });
    }
  }

  _buildPetrolStationsAndDetails() {
    // Mongolian Gas Stations (ШТС — ПЕТРОВИС) & Urban Billboards
    const addPetrovic = (x, z) => {
      const g = new THREE.Group();
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(14, 0.8, 9),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
      );
      canopy.position.y = 5.2;
      canopy.castShadow = true;
      g.add(canopy);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(11, 1.8),
        new THREE.MeshBasicMaterial({ map: this._makeSignTexture('ПЕТРОВИС ШТС', '#1e3a8a', '#facc15', '#ffffff') })
      );
      sign.position.set(0, 5.2, 4.55);
      g.add(sign);

      for (const px of [-4.5, 4.5]) {
        const pil = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 5.2, 0.6),
          new THREE.MeshStandardMaterial({ color: 0x1e3a8a })
        );
        pil.position.set(px, 2.6, 0);
        g.add(pil);
        this.colliders.push({ type: 'box', x: x + px, z, hw: 0.5, hd: 0.5 });
      }
      g.position.set(x, 0, z);
      this.scene.add(g);
    };

    addPetrovic(-92, 13);
    addPetrovic(95, 108);

    // Iconic UB Billboards
    const addBillboard = (x, z, rotY, text, bg, fg) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.3, 6, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      post.position.y = 3;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 3.2, 0.35),
        new THREE.MeshBasicMaterial({ map: this._makeSignTexture(text, bg, fg, '#38bdf8') })
      );
      board.position.y = 6.8;
      g.add(post, board);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      this.scene.add(g);
    };

    addBillboard(-36, -15, 0, 'УЛААНБААТАР 3D', '#0f172a', '#f5b942');
    addBillboard(36, 15, Math.PI, 'ЭНХТАЙВНЫ ӨРГӨН ЧӨЛӨӨ', '#1e3a8a', '#f8fafc');
    addBillboard(15, 132, 0, 'ЗАЙСАН ➔ ЭНХТАЙВНЫ ГҮҮР', '#064e3b', '#fde047');
  }

  update(dt, elapsed) {
    // Animate Tuul River shimmer
    if (this.waterMesh) {
      this.waterMesh.position.y = -0.85 + Math.sin(elapsed * 1.8) * 0.08;
    }
    // Cycle UB traffic signals
    for (const tl of this.trafficLights) {
      const phase = (elapsed + tl.offset) % 12;
      tl.gMat.color.setHex(phase < 5.5 ? 0x10b981 : 0x064e3b);
      tl.yMat.color.setHex(phase >= 5.5 && phase < 7 ? 0xfacc15 : 0x3f3210);
      tl.rMat.color.setHex(phase >= 7 ? 0xef4444 : 0x3f1d1d);
    }
  }
};
