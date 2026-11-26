// 10 Authentic Mongolian Vehicles Catalog & Procedural 3D Car + Cockpit Builder
window.UBGame = window.UBGame || {};

window.UBGame.Vehicles = (function () {
  const CAR_MODELS = [
    {
      id: 'prius20',
      name: 'Toyota Prius 20',
      shortName: 'ПРИУС 20',
      category: 'ГИБРИД ХОТ ХӨЛӨГ',
      plate: '4820 УБА',
      engineLabel: '1.5L Hybrid',
      driveLabel: 'FWD',
      engineType: 'hybrid',
      topSpeedKmh: 170,
      maxSpeed: 37,
      accel: 24,
      handling: 2.85,
      driftGrip: 0.90,
      mass: 1.0,
      statBars: { speed: 72, accel: 70, handling: 88 },
      desc: 'Улаанбаатарын гудамжны жинхэнэ хаан. Шатхуун хэмнэлттэй, хотын түгжрэл болон нарийн гудамжинд хамгийн шаламгай гибрид загвар.',
      colors: [
        { name: 'Мөнгөлөг', hex: 0xcbd5e1, css: '#cbd5e1' },
        { name: 'Цагаан сувд', hex: 0xf1f5f9, css: '#f1f5f9' },
        { name: 'Хөх тэнгэр', hex: 0x38bdf8, css: '#38bdf8' },
        { name: 'Такси шар', hex: 0xfacc15, css: '#facc15' }
      ],
      hasTaxiSign: false
    },
    {
      id: 'prius30',
      name: 'Toyota Prius 30',
      shortName: 'ПРИУС 30',
      category: 'УБ ТАКСИ & ХОТ ХӨЛӨГ',
      plate: '7730 УБҮ',
      engineLabel: '1.8L Hybrid',
      driveLabel: 'FWD',
      engineType: 'hybrid',
      topSpeedKmh: 185,
      maxSpeed: 40,
      accel: 27,
      handling: 2.95,
      driftGrip: 0.91,
      mass: 1.05,
      statBars: { speed: 78, accel: 76, handling: 92 },
      desc: 'Шинэ үеийн аэродинамик загвартай, УБ-ийн такси болон өдөр тутмын хамгийн түгээмэл машин. Гэрэлтсэн ТАКСИ тэмдэгтэй.',
      colors: [
        { name: 'Цагаан сувд', hex: 0xf8fafc, css: '#f8fafc' },
        { name: 'Хар саарал', hex: 0x334155, css: '#334155' },
        { name: 'Мөнгөлөг', hex: 0x94a3b8, css: '#94a3b8' },
        { name: 'Улаан дарс', hex: 0xb91c1c, css: '#b91c1c' }
      ],
      hasTaxiSign: true
    },
    {
      id: 'lc200',
      name: 'Toyota Land Cruiser 200',
      shortName: 'ЛАНД 200',
      category: 'ХҮЧИРХЭГ V8 4WD ЖИЙП',
      plate: '0001 УНЭ',
      engineLabel: '4.6L V8',
      driveLabel: '4WD',
      engineType: 'v8',
      topSpeedKmh: 210,
      maxSpeed: 44,
      accel: 30,
      handling: 2.35,
      driftGrip: 0.93,
      mass: 1.7,
      statBars: { speed: 86, accel: 85, handling: 76 },
      desc: 'Монголын зам болон бартаанд шалгарсан V8 хөдөлгүүртэй хүчирхэг жийп. Зайсангийн өгсүүр болон Гэр хорооллын шороон замд торохгүй.',
      colors: [
        { name: 'Цагаан сувд', hex: 0xf1f5f9, css: '#f1f5f9' },
        { name: 'Хар обсидиан', hex: 0x111827, css: '#111827' },
        { name: 'Говийн хүрэл', hex: 0x78553a, css: '#78553a' },
        { name: 'Саарал металл', hex: 0x475569, css: '#475569' }
      ]
    },
    {
      id: 'lx570',
      name: 'Lexus LX 570',
      shortName: 'ЛЕКСУС 570',
      category: 'ТАНСАГ ЗЭРЭГЛЭЛИЙН V8',
      plate: '8888 УБА',
      engineLabel: '5.7L V8',
      driveLabel: '4WD',
      engineType: 'v8',
      topSpeedKmh: 225,
      maxSpeed: 47,
      accel: 32,
      handling: 2.45,
      driftGrip: 0.92,
      mass: 1.75,
      statBars: { speed: 94, accel: 90, handling: 80 },
      desc: 'Хотын төвийн хамгийн нэр хүндтэй тансаг жийп. Алмазан нүүр, L-хэлбэрийн LED гэрэл болон хүчирхэг 5.7L V8 хурдтай.',
      colors: [
        { name: 'Хар сувд', hex: 0x0f172a, css: '#0f172a' },
        { name: 'Цагаан сувд', hex: 0xf8fafc, css: '#f8fafc' },
        { name: 'Титаниум', hex: 0x64748b, css: '#64748b' },
        { name: 'Гүн хөх', hex: 0x1e3a8a, css: '#1e3a8a' }
      ]
    },
    {
      id: 'porter',
      name: 'Hyundai Porter II',
      shortName: 'ПОРТЕР II',
      category: 'ХОТЫН АЧАА ТЭЭВЭР',
      plate: '2150 УБӨ',
      engineLabel: '2.5L CRDi',
      driveLabel: 'RWD',
      engineType: 'diesel',
      topSpeedKmh: 145,
      maxSpeed: 33,
      accel: 21,
      handling: 2.4,
      driftGrip: 0.87,
      mass: 1.4,
      statBars: { speed: 60, accel: 64, handling: 74 },
      desc: 'Улаанбаатарын зах, Нарантуул, Гэр хороололд өдөр бүр харагддаг ачааны тэрэг. Тэвшин дээрээ ачаа хайрцаг тээвэрлэдэг.',
      colors: [
        { name: 'Портер Хөх', hex: 0x1d4ed8, css: '#1d4ed8' },
        { name: 'Цагаан', hex: 0xf1f5f9, css: '#f1f5f9' },
        { name: 'Ногоон', hex: 0x15803d, css: '#15803d' }
      ]
    },
    {
      id: 'crown',
      name: 'Toyota Crown Athlete',
      shortName: 'КРАУН',
      category: 'ХОТЫН ДРИФТ & VIP СЕДАН',
      plate: '0707 УБЦ',
      engineLabel: '3.0L V6',
      driveLabel: 'RWD',
      engineType: 'sedan',
      topSpeedKmh: 230,
      maxSpeed: 48,
      accel: 33,
      handling: 2.8,
      driftGrip: 0.82,
      mass: 1.25,
      statBars: { speed: 95, accel: 92, handling: 84 },
      desc: 'Хойд дугуй хөтлөгчтэй спортлог седан. Энхтайвны өргөн чөлөө болон Сүхбаатарын талбайн тойрогт дрифт хийхэд төгс зохицно.',
      colors: [
        { name: 'Цагаан сувд', hex: 0xf8fafc, css: '#f8fafc' },
        { name: 'Хар металл', hex: 0x18181b, css: '#18181b' },
        { name: 'Гүн цэнхэр', hex: 0x1e40af, css: '#1e40af' },
        { name: 'Улаан', hex: 0x991b1b, css: '#991b1b' }
      ]
    },
    {
      id: 'alphard',
      name: 'Toyota Alphard VIP',
      shortName: 'АЛЬФАРД',
      category: 'ТАНСАГ ГЭР БҮЛИЙН МИНИВЭН',
      plate: '3333 УБА',
      engineLabel: '3.5L V6',
      driveLabel: 'AWD',
      engineType: 'v8',
      topSpeedKmh: 195,
      maxSpeed: 41,
      accel: 26,
      handling: 2.55,
      driftGrip: 0.91,
      mass: 1.5,
      statBars: { speed: 80, accel: 78, handling: 82 },
      desc: 'Улаанбаатарын бизнес болон гэр бүлийн тансаг тээвэр. Хром нүүр, өндөр тав тухтай салонтой.',
      colors: [
        { name: 'Цагаан сувд', hex: 0xf8fafc, css: '#f8fafc' },
        { name: 'Хар гялгар', hex: 0x09090b, css: '#09090b' },
        { name: 'Саарал', hex: 0x64748b, css: '#64748b' }
      ]
    },
    {
      id: 'starex',
      name: 'Hyundai Grand Starex',
      shortName: 'СТАРЕКС',
      category: 'АЯЛАЛ & МИКРОАВТОБУС',
      plate: '5050 УБС',
      engineLabel: '2.5L Turbo',
      driveLabel: 'RWD',
      engineType: 'diesel',
      topSpeedKmh: 165,
      maxSpeed: 36,
      accel: 23,
      handling: 2.42,
      driftGrip: 0.89,
      mass: 1.45,
      statBars: { speed: 70, accel: 68, handling: 76 },
      desc: 'Хотын зах болон аялал жуулчлалын салшгүй хэсэг. Олон зорчигчтой Зайсан руу өгсөхөд найдвартай.',
      colors: [
        { name: 'Мөнгөлөг', hex: 0x94a3b8, css: '#94a3b8' },
        { name: 'Хар', hex: 0x1e293b, css: '#1e293b' },
        { name: 'Цагаан', hex: 0xf1f5f9, css: '#f1f5f9' }
      ]
    },
    {
      id: 'uaz469',
      name: 'UAZ-469 Hunter',
      shortName: 'УАЗ-469',
      category: 'МОНГОЛЫН ДОМОГТ БАРТААТ',
      plate: '1990 УНЧ',
      engineLabel: '2.7L 4x4',
      driveLabel: '4WD',
      engineType: 'diesel',
      topSpeedKmh: 140,
      maxSpeed: 34,
      accel: 25,
      handling: 2.65,
      driftGrip: 0.88,
      mass: 1.35,
      statBars: { speed: 62, accel: 72, handling: 84 },
      desc: 'Монгол орны уул хад, Гэр хорооллын өгсүүр замаар ямар ч саадгүй давхидаг домогт Фургон / УАЗ-469.',
      colors: [
        { name: 'Цэргийн ногоон', hex: 0x3f6212, css: '#3f6212' },
        { name: 'Саарал', hex: 0x64748b, css: '#64748b' },
        { name: 'Элсэн шар', hex: 0xa16207, css: '#a16207' }
      ]
    },
    {
      id: 'mark2',
      name: 'Toyota Mark II Tourer V',
      shortName: 'МАРК II',
      category: 'УБ ДРИФТИЙН ДОМОГ',
      plate: '0909 УБМ',
      engineLabel: '2.5L 1JZ Turbo',
      driveLabel: 'RWD',
      engineType: 'sedan',
      topSpeedKmh: 240,
      maxSpeed: 50,
      accel: 35,
      handling: 2.95,
      driftGrip: 0.78,
      mass: 1.2,
      statBars: { speed: 98, accel: 96, handling: 86 },
      desc: 'Шөнийн Улаанбаатарын дрифт сонирхогчдын мөрөөдлийн 1JZ турбо хөлөг. Хамгийн хурдан бөгөөд хамгийн уян хатан гулгалттай.',
      colors: [
        { name: 'Цагаан сувд', hex: 0xf8fafc, css: '#f8fafc' },
        { name: 'Номин хөх', hex: 0x0284c7, css: '#0284c7' },
        { name: 'Хар карбон', hex: 0x18181b, css: '#18181b' },
        { name: 'Алтан шар', hex: 0xd97706, css: '#d97706' }
      ]
    }
  ];

  function createPlateTexture(plateText) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(4, 4, 42, 56);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☀', 25, 29);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('MNG', 25, 49);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 148, 34);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createTaxiSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 128, 48);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ТАКСИ', 64, 25);
    return new THREE.CanvasTexture(canvas);
  }

  function makeWheel(radius, width) {
    const wheelGroup = new THREE.Group();
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rimGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.25, metalness: 0.85 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheelGroup.add(rim);

    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.04, radius * 0.9, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x52525b, metalness: 0.8, roughness: 0.3 })
    );
    wheelGroup.add(spoke);
    return wheelGroup;
  }

  function createCockpitOverlay() {
    // 3D Interior Cockpit visible in Camera Mode 1 (Салон / Кабин)
    const cockpit = new THREE.Group();
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 0.42), dashMat);
    dash.position.set(0, 0.96, -0.78);
    cockpit.add(dash);

    // Glowing digital instrument cluster
    const cluster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    cluster.position.set(-0.34, 1.08, -0.56);
    cockpit.add(cluster);

    // A-Pillars
    const pillarGeo = new THREE.BoxGeometry(0.07, 0.65, 0.07);
    const pL = new THREE.Mesh(pillarGeo, dashMat);
    pL.position.set(-0.74, 1.28, -0.74);
    pL.rotation.x = -0.55;
    const pR = pL.clone();
    pR.position.x = 0.74;
    cockpit.add(pL, pR);

    // Steering Wheel Group (Mongolian RHD/LHD — left side driver!)
    const steerGroup = new THREE.Group();
    steerGroup.position.set(-0.34, 1.02, -0.52);
    steerGroup.rotation.x = -0.3;
    const wheelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.022, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    const wheelBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.29, 0.035, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.8 })
    );
    centerCap.rotation.x = Math.PI / 2;
    steerGroup.add(wheelRing, wheelBar, centerCap);
    cockpit.add(steerGroup);

    cockpit.visible = false;
    return { cockpit, steerGroup };
  }

  function createCarMesh(modelId, colorHex) {
    const spec = CAR_MODELS.find(m => m.id === modelId) || CAR_MODELS[0];
    const bodyColor = colorHex !== undefined ? colorHex : spec.colors[0].hex;

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.24, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.86 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.2 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 0.9, roughness: 0.1 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55, roughness: 0.2 });

    const isSUV = modelId === 'lc200' || modelId === 'lx570' || modelId === 'uaz469';
    const isVan = modelId === 'alphard' || modelId === 'starex';
    const isPorter = modelId === 'porter';
    const isSedan = modelId === 'crown' || modelId === 'mark2';

    const wheelRadius = isSUV ? 0.44 : (isPorter || isVan) ? 0.36 : 0.34;
    const wheelWidth = isSUV ? 0.3 : 0.24;
    const wheelBaseZ = isSUV ? 1.48 : (isPorter || isVan) ? 1.48 : 1.38;
    const trackX = isSUV ? 0.96 : 0.84;

    if (isPorter) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 4.4), trimMat);
      frame.position.set(0, 0.46, 0);
      chassis.add(frame);
      const cabLower = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.8, 1.45), paintMat);
      cabLower.position.set(0, 0.92, -1.42);
      cabLower.castShadow = true;
      const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.65, 1.2), paintMat);
      cabUpper.position.set(0, 1.56, -1.32);
      cabUpper.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 0.08), glassMat);
      windshield.position.set(0, 1.55, -1.94);
      windshield.rotation.x = 0.14;
      chassis.add(cabLower, cabUpper, windshield);

      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 2.75), trimMat);
      bedFloor.position.set(0, 0.64, 0.8);
      const sideMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45, metalness: 0.3 });
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 2.75), sideMat);
      leftWall.position.set(-0.87, 0.9, 0.8);
      const rightWall = leftWall.clone();
      rightWall.position.x = 0.87;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.44, 0.08), sideMat);
      backWall.position.set(0, 0.9, 2.14);
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.85), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      box1.position.set(-0.36, 0.98, 0.4);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.75), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      box2.position.set(0.36, 0.94, 1.1);
      chassis.add(bedFloor, leftWall, rightWall, backWall, box1, box2);
    } else if (isVan) {
      // Toyota Alphard / Hyundai Grand Starex tall luxury/tour van
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.65, 4.65), paintMat);
      lower.position.set(0, 0.72, 0);
      lower.castShadow = true;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.82, 3.65), paintMat);
      upper.position.set(0, 1.44, 0.36);
      upper.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.68, 0.1), glassMat);
      windshield.position.set(0, 1.4, -1.5);
      windshield.rotation.x = 0.46;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.54, 3.2), glassMat);
      sideGlass.position.set(0, 1.46, 0.36);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.55, 0.08), modelId === 'alphard' ? chromeMat : trimMat);
      grille.position.set(0, 0.76, -2.33);
      chassis.add(lower, upper, windshield, sideGlass, grille);
    } else if (isSUV) {
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.68, 4.55), paintMat);
      lowerBody.position.set(0, 0.78, 0);
      lowerBody.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 1.35), paintMat);
      hood.position.set(0, 1.15, -1.52);
      hood.rotation.x = 0.05;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.66, 2.7), paintMat);
      cabin.position.set(0, 1.42, 0.42);
      cabin.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.1), glassMat);
      windshield.position.set(0, 1.4, -0.94);
      windshield.rotation.x = modelId === 'uaz469' ? 0.14 : 0.36;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.44, 2.35), glassMat);
      sideGlass.position.set(0, 1.44, 0.42);
      const grille = new THREE.Mesh(
        new THREE.BoxGeometry(modelId === 'lx570' ? 1.1 : 1.24, 0.46, 0.08),
        modelId === 'lx570' ? trimMat : chromeMat
      );
      grille.position.set(0, 0.82, -2.28);
      chassis.add(lowerBody, hood, cabin, windshield, sideGlass, grille);

      if (modelId === 'uaz469') {
        // Rear spare tire mounted on back door
        const spare = makeWheel(0.38, 0.22);
        spare.rotation.y = Math.PI / 2;
        spare.position.set(0, 1.0, 2.35);
        chassis.add(spare);
      }
    } else if (isSedan) {
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 4.48), paintMat);
      lowerBody.position.set(0, 0.58, 0);
      lowerBody.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 1.45), paintMat);
      hood.position.set(0, 0.84, -1.42);
      hood.rotation.x = 0.05;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.5, 1.95), paintMat);
      cabin.position.set(0, 1.06, 0.15);
      cabin.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 0.08), glassMat);
      windshield.position.set(0, 1.02, -0.84);
      windshield.rotation.x = 0.58;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 1.65), glassMat);
      sideGlass.position.set(0, 1.07, 0.15);
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.07, 0.22), paintMat);
      spoiler.position.set(0, 0.92, 2.12);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.06), trimMat);
      grille.position.set(0, 0.56, -2.25);
      chassis.add(lowerBody, hood, cabin, windshield, sideGlass, spoiler, grille);
    } else {
      // Prius 20 / 30
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.48, 4.25), paintMat);
      lowerBody.position.set(0, 0.58, 0);
      lowerBody.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 1.15), paintMat);
      hood.position.set(0, 0.82, -1.48);
      hood.rotation.x = 0.14;
      const roofPeak = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.46, 1.65), paintMat);
      roofPeak.position.set(0, 1.06, 0.06);
      roofPeak.castShadow = true;
      const hatchSlope = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.15), paintMat);
      hatchSlope.position.set(0, 0.96, 1.25);
      hatchSlope.rotation.x = -0.26;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.5, 0.08), glassMat);
      windshield.position.set(0, 1.04, -0.82);
      windshield.rotation.x = 0.65;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.59, 0.32, 1.75), glassMat);
      sideGlass.position.set(0, 1.06, 0.12);
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.2), trimMat);
      spoiler.position.set(0, 0.9, 2.02);
      chassis.add(lowerBody, hood, roofPeak, hatchSlope, windshield, sideGlass, spoiler);

      if (spec.hasTaxiSign) {
        const taxiMat = new THREE.MeshStandardMaterial({
          map: createTaxiSignTexture(),
          emissive: 0xfacc15,
          emissiveIntensity: 0.45
        });
        const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.22), taxiMat);
        taxiSign.position.set(0, 1.38, -0.05);
        chassis.add(taxiSign);
      }
    }

    const frontZ = isVan ? -2.33 : isSUV ? -2.28 : isPorter ? -2.16 : -2.14;
    const rearZ = isVan ? 2.33 : isSUV ? 2.28 : isPorter ? 2.18 : 2.14;
    const hlY = isSUV ? 0.86 : isPorter ? 0.78 : 0.65;
    const hlX = isSUV ? 0.68 : 0.62;

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
    hlL.position.set(-hlX, hlY, frontZ);
    const hlR = hlL.clone();
    hlR.position.x = hlX;
    chassis.add(hlL, hlR);

    const tlY = isSUV ? 0.92 : isPorter ? 0.62 : 0.72;
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
    tlL.position.set(-hlX, tlY, rearZ);
    const tlR = tlL.clone();
    tlR.position.x = hlX;
    chassis.add(tlL, tlR);

    const plateMat = new THREE.MeshBasicMaterial({ map: createPlateTexture(spec.plate) });
    const plateRear = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
    plateRear.position.set(0, tlY - 0.16, rearZ + 0.02);
    const plateFront = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
    plateFront.position.set(0, hlY - 0.22, frontZ - 0.02);
    plateFront.rotation.y = Math.PI;
    chassis.add(plateRear, plateFront);

    // 10D Turbo Exhaust Flame Cone
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const exhaustFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 8), flameMat);
    exhaustFlame.rotation.x = Math.PI / 2;
    exhaustFlame.position.set(-0.55, 0.34, rearZ + 0.42);
    exhaustFlame.visible = false;
    chassis.add(exhaustFlame);

    // 4 Wheels
    const wheels = [];
    const frontSteerPivots = [];
    const wheelPositions = [
      { x: -trackX, z: -wheelBaseZ, front: true },
      { x: trackX, z: -wheelBaseZ, front: true },
      { x: -trackX, z: wheelBaseZ, front: false },
      { x: trackX, z: wheelBaseZ, front: false }
    ];
    for (const wp of wheelPositions) {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wheelRadius, wp.z);
      const w = makeWheel(wheelRadius, wheelWidth);
      pivot.add(w);
      root.add(pivot);
      wheels.push(w);
      if (wp.front) frontSteerPivots.push(pivot);
    }

    const headlight = new THREE.SpotLight(0xfff7d6, 0, 62, Math.PI / 4.2, 0.45, 1.4);
    headlight.position.set(0, hlY + 0.2, frontZ);
    const hlTarget = new THREE.Object3D();
    hlTarget.position.set(0, 0.2, frontZ - 18);
    chassis.add(headlight, hlTarget);
    headlight.target = hlTarget;

    const { cockpit, steerGroup } = createCockpitOverlay();
    root.add(cockpit);

    return {
      group: root,
      chassis,
      wheels,
      frontSteerPivots,
      headMat,
      tailMat,
      headlight,
      exhaustFlame,
      cockpit,
      steerWheel: steerGroup,
      spec
    };
  }

  function createTrafficVehicle(kind) {
    const group = new THREE.Group();
    if (kind === 'bus') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 2.35, 8.2),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
      );
      body.position.y = 1.5;
      body.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.55, 8.22),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      stripe.position.y = 1.3;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.39, 0.8, 7.6),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 })
      );
      glass.position.y = 2.05;
      const routeLed = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.24, 0.1),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      routeLed.position.set(0, 2.48, -4.11);
      group.add(body, stripe, glass, routeLed);
      for (const z of [-2.5, 2.4]) {
        for (const x of [-1.1, 1.1]) {
          const w = makeWheel(0.46, 0.28);
          w.position.set(x, 0.46, z);
          group.add(w);
        }
      }
      return { group, halfLength: 4.3, halfWidth: 1.25 };
    }

    const palette = kind === 'taxi' ? 0xfacc15 : kind === 'suv' ? 0x1e293b : 0xcbd5e1;
    const h = kind === 'suv' ? 0.72 : 0.52;
    const len = kind === 'suv' ? 4.3 : 4.0;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, h, len),
      new THREE.MeshStandardMaterial({ color: palette, roughness: 0.3, metalness: 0.45 })
    );
    body.position.y = 0.62;
    body.castShadow = true;
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.5, len * 0.52),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.18, metalness: 0.8 })
    );
    cab.position.set(0, 0.62 + h * 0.5 + 0.22, 0.15);
    group.add(body, cab);

    if (kind === 'taxi') {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.2), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      sign.position.set(0, 1.44, 0);
      group.add(sign);
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    head.position.set(0, 0.62, -len * 0.5 - 0.02);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tail.position.set(0, 0.62, len * 0.5 + 0.02);
    group.add(head, tail);

    for (const z of [-1.25, 1.25]) {
      for (const x of [-0.82, 0.82]) {
        const w = makeWheel(0.32, 0.22);
        w.position.set(x, 0.32, z);
        group.add(w);
      }
    }
    return { group, halfLength: len * 0.52, halfWidth: 0.95 };
  }

  return {
    CAR_MODELS,
    createCarMesh,
    createTrafficVehicle
  };
})();
