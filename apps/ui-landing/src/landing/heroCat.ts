import type { Group, Mesh } from "three";

type ThreeModule = typeof import("three");

export interface HeroCat {
  group: Group;
  hitMesh: Mesh;
  /** Advance idle animation. `excitement` is 0..1 (grabbed/flung = 1). */
  update(elapsed: number, dt: number, excitement: number): void;
  /** React to a tap: purr tilt, happy tail wag, open mouth, hearts. */
  pet(elapsed: number): void;
}

// Guiyuan, the cream-and-cocoa Siamese from the low-poly scene this hero
// borrows. Colours are the cat's own (fixed palette) rather than design
// tokens: he is an illustration of a specific pet, like a photo would be.
const CREAM = 0xdec39c;
const CREAM_LIGHT = 0xecd9b4;
const COCOA = 0x4a3423;
const COCOA_DARK = 0x33241a;
const PINK = 0xd9a08e;
const EYE_BLUE = 0x6db9dd;

export function buildHeroCat(THREE: ThreeModule): HeroCat {
  const mat = (color: number, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading: true });
  const mesh = (
    geometry: ConstructorParameters<typeof THREE.Mesh>[0],
    material: ConstructorParameters<typeof THREE.Mesh>[1],
    x = 0,
    y = 0,
    z = 0,
  ) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    return m;
  };

  const group = new THREE.Group();
  group.rotation.y = 0.18;

  // --- body: sitting haunches, torso, pale chest, browner back patch ---
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const haunch = mesh(new THREE.SphereGeometry(0.62, 7, 5), mat(CREAM), 0, 0.34, -0.05);
  haunch.scale.set(1.18, 0.72, 1.05);
  bodyGroup.add(haunch);
  bodyGroup.add(mesh(new THREE.CylinderGeometry(0.37, 0.57, 0.95, 7), mat(CREAM), 0, 0.82, 0));
  const chest = mesh(new THREE.SphereGeometry(0.4, 7, 5), mat(CREAM_LIGHT), 0, 0.92, 0.14);
  chest.scale.set(0.92, 1.15, 0.72);
  bodyGroup.add(chest);
  const backPatch = mesh(new THREE.SphereGeometry(0.5, 7, 5), mat(0xb99a76), 0, 0.95, -0.22);
  backPatch.scale.set(0.85, 1.05, 0.55);
  bodyGroup.add(backPatch);

  // --- legs: front pair with dark paws, folded back paws at the sides ---
  for (const s of [-1, 1]) {
    bodyGroup.add(
      mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.78, 6), mat(CREAM_LIGHT), s * 0.21, 0.4, 0.4),
    );
    const paw = mesh(new THREE.SphereGeometry(0.135, 6, 5), mat(COCOA), s * 0.21, 0.07, 0.47);
    paw.scale.set(1, 0.55, 1.3);
    bodyGroup.add(paw);
    const backPaw = mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(0x8a6a4c), s * 0.62, 0.1, 0.28);
    backPaw.scale.set(0.8, 0.5, 1.5);
    bodyGroup.add(backPaw);
  }

  // --- tail: curved tube wrapping around the base, tip wags ---
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0.35, 0.06, -0.35);
  group.add(tailGroup);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0.42, 0.04, 0.18),
    new THREE.Vector3(0.48, 0.04, 0.55),
    new THREE.Vector3(0.22, 0.05, 0.85),
    new THREE.Vector3(-0.12, 0.06, 0.92),
  ]);
  tailGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.085, 6, false), mat(COCOA)));
  tailGroup.add(mesh(new THREE.SphereGeometry(0.095, 6, 5), mat(COCOA_DARK), -0.12, 0.06, 0.92));

  // --- head: dark Siamese mask, blue eyes, pink-lined ears, whiskers ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0.05);
  group.add(headGroup);
  const head = mesh(new THREE.SphereGeometry(0.47, 7, 6), mat(CREAM));
  head.scale.set(1, 0.94, 0.92);
  headGroup.add(head);
  const mask = mesh(new THREE.SphereGeometry(0.35, 7, 5), mat(COCOA), 0, -0.04, 0.2);
  mask.scale.set(0.88, 0.82, 0.68);
  headGroup.add(mask);
  const chin = mesh(new THREE.SphereGeometry(0.13, 6, 5), mat(CREAM_LIGHT), 0, -0.3, 0.3);
  chin.scale.set(1.1, 0.6, 0.8);
  headGroup.add(chin);
  const nose = mesh(new THREE.ConeGeometry(0.055, 0.07, 4), mat(0x1f1712, 0.6), 0, -0.1, 0.47);
  nose.rotation.x = Math.PI / 2 + 0.5;
  headGroup.add(nose);
  const mouth = mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), mat(0x6e3b34, 0.7), 0, -0.24, 0.42);
  headGroup.add(mouth);

  const eyes: Group[] = [];
  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * 0.185, 0.09, 0.36);
    headGroup.add(eyeGroup);
    const eye = mesh(
      new THREE.SphereGeometry(0.082, 7, 6),
      new THREE.MeshStandardMaterial({
        color: EYE_BLUE,
        roughness: 0.15,
        metalness: 0.1,
        flatShading: true,
      }),
    );
    eye.scale.set(1, 1.15, 0.55);
    eyeGroup.add(eye);
    const pupil = mesh(new THREE.SphereGeometry(0.034, 5, 5), mat(0x14202a, 0.3), 0, 0, 0.035);
    pupil.scale.set(0.55, 1.3, 0.4);
    eyeGroup.add(pupil);
    eyeGroup.add(
      mesh(
        new THREE.SphereGeometry(0.02, 4, 4),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        s * -0.025,
        0.035,
        0.05,
      ),
    );
    eyes.push(eyeGroup);
  }

  const ears: Group[] = [];
  for (const s of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(s * 0.3, 0.36, -0.02);
    earGroup.rotation.z = s * -0.18;
    headGroup.add(earGroup);
    const ear = mesh(new THREE.ConeGeometry(0.21, 0.46, 4), mat(COCOA), 0, 0.2, 0);
    ear.rotation.y = Math.PI / 4;
    earGroup.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.11, 0.26, 4), mat(PINK), 0, 0.15, 0.07);
    inner.rotation.y = Math.PI / 4;
    earGroup.add(inner);
    ears.push(earGroup);
  }

  const whiskerMat = new THREE.LineBasicMaterial({
    color: 0xfffaf0,
    transparent: true,
    opacity: 0.85,
  });
  for (const s of [-1, 1]) {
    for (let w = 0; w < 3; w++) {
      const points = [
        new THREE.Vector3(s * 0.16, -0.14 - w * 0.045, 0.42),
        new THREE.Vector3(s * 0.52, -0.1 - w * 0.06 + (w - 1) * 0.03, 0.34),
      ];
      headGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), whiskerMat));
    }
  }

  // Generous invisible hit sphere (local units, before the group scale).
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 8, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    }),
  );
  hitMesh.position.set(0, 1.05, 0.1);
  group.add(hitMesh);

  // --- hearts spawned by petting ---
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.12);
  heartShape.bezierCurveTo(0, 0.2, -0.14, 0.2, -0.14, 0.1);
  heartShape.bezierCurveTo(-0.14, 0, 0, -0.06, 0, -0.16);
  heartShape.bezierCurveTo(0, -0.06, 0.14, 0, 0.14, 0.1);
  heartShape.bezierCurveTo(0.14, 0.2, 0, 0.2, 0, 0.12);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.05, bevelEnabled: false });
  const hearts: { mesh: Mesh; life: number; speed: number; drift: number }[] = [];
  const spawnHearts = () => {
    for (let i = 0; i < 6; i++) {
      const heart = new THREE.Mesh(
        heartGeo,
        new THREE.MeshStandardMaterial({
          color: 0xe56b7a,
          roughness: 0.5,
          flatShading: true,
          transparent: true,
          side: THREE.DoubleSide,
        }),
      );
      heart.scale.setScalar(1.6);
      heart.position.set(
        (Math.random() - 0.5) * 0.9,
        2.35 + Math.random() * 0.3,
        0.3 + (Math.random() - 0.5) * 0.4,
      );
      heart.rotation.y = Math.random() * Math.PI;
      group.add(heart);
      hearts.push({
        mesh: heart,
        life: 0,
        speed: 0.5 + Math.random() * 0.4,
        drift: (Math.random() - 0.5) * 0.3,
      });
    }
  };

  let petUntil = -1;
  let meowUntil = -1;
  let blinkTimer = -1;
  let nextBlink = 2.5;
  let nextTwitch = 4;
  const earTwitch = [0, 0];

  const update = (elapsed: number, dt: number, excitement: number) => {
    const petting = elapsed < petUntil;
    // Breathing.
    const breath = Math.sin(elapsed * 1.6) * 0.018;
    bodyGroup.scale.set(1 + breath, 1 + breath * 1.4, 1 + breath);
    // Tail wag: slow idle sway, fast happy wag while petted or grabbed.
    const wagSpeed = petting ? 5 : 1.8 + excitement * 3;
    tailGroup.rotation.y =
      Math.sin(elapsed * wagSpeed) * (petting ? 0.16 : 0.09 + excitement * 0.05);
    // Head: gentle idle sway, tilts into a pet.
    const tiltX = petting ? 0.18 : 0.1;
    const k = Math.min(1, dt * 7);
    headGroup.rotation.x += (tiltX - headGroup.rotation.x) * k;
    headGroup.rotation.z += ((petting ? 0.14 : 0) - headGroup.rotation.z) * k;
    if (!petting) headGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.08;
    headGroup.position.y = 1.52 + (petting ? Math.sin(elapsed * 9) * 0.012 : 0);
    // Mouth opens in a brief meow right after a pet.
    const mouthTarget = elapsed < meowUntil ? 3.2 : 1;
    mouth.scale.y += (mouthTarget - mouth.scale.y) * Math.min(1, dt * 18);
    // Blink state machine.
    if (blinkTimer < 0 && elapsed > nextBlink) blinkTimer = 0;
    if (blinkTimer >= 0) {
      blinkTimer += dt;
      const phase = blinkTimer / 0.22;
      const eyeScale = phase >= 1 ? 1 : phase < 0.5 ? 1 - phase * 1.8 : 0.1 + (phase - 0.5) * 1.8;
      for (const eye of eyes) eye.scale.y = Math.max(0.1, eyeScale);
      if (phase >= 1) {
        blinkTimer = -1;
        nextBlink = elapsed + 2.4 + Math.random() * 2.4;
        for (const eye of eyes) eye.scale.y = 1;
      }
    }
    // Random ear twitch.
    if (elapsed > nextTwitch) {
      nextTwitch = elapsed + 3 + Math.random() * 4;
      earTwitch[Math.random() < 0.5 ? 0 : 1] = 0.25;
    }
    ears.forEach((ear, i) => {
      if (earTwitch[i] > 0) {
        earTwitch[i] -= dt;
        ear.rotation.x = Math.sin(earTwitch[i] * 40) * 0.12 * Math.max(0, earTwitch[i]);
      } else {
        ear.rotation.x = 0;
      }
    });
    // Hearts float up and fade.
    for (let i = hearts.length - 1; i >= 0; i--) {
      const heart = hearts[i];
      heart.life += dt;
      heart.mesh.position.y += heart.speed * dt;
      heart.mesh.position.x += heart.drift * dt;
      const material = heart.mesh.material as InstanceType<typeof THREE.MeshStandardMaterial>;
      material.opacity = Math.max(0, 1 - heart.life / 1.6);
      if (heart.life > 1.6) {
        group.remove(heart.mesh);
        material.dispose();
        hearts.splice(i, 1);
      }
    }
  };

  const pet = (elapsed: number) => {
    petUntil = elapsed + 1.6;
    meowUntil = elapsed + 0.5;
    spawnHearts();
  };

  return { group, hitMesh, update, pet };
}
