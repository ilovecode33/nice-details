import { useEffect, useRef } from "react";
import { buildHeroCat, type HeroCat } from "./heroCat";

/**
 * Interactive Three.js backdrop for the hero. Two translucent wave ribbons
 * carry pointer ripples; flat-shaded primitives behave like the library's
 * elastic surfaces — press to squash, drag to pull with a spring lag, and
 * release to overshoot back home. Colours come from the --accent /
 * --text-dim tokens so the scene follows theme and accent switches, and
 * the CSS ambient gradient underneath stays as the no-WebGL fallback.
 * The canvas is aria-hidden decoration: every hero action remains a real
 * button in the content layer above it.
 */
export function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import("three").then((THREE) => {
      if (disposed || !canvas.isConnected) return;
      cleanup = initScene(THREE, canvas);
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="landing__hero-canvas" aria-hidden="true" />;
}

type ThreeModule = typeof import("three");
type Color = import("three").Color;

const ribbonVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec2 uRippleCenter;
  uniform float uRippleStart;
  varying vec2 vUv;
  varying float vElev;
  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime + uPhase;
    float w = sin(p.x * 0.32 + t * 0.6) * 0.55
      + cos(p.y * 0.45 + t * 0.45) * 0.4
      + sin((p.x + p.y) * 0.18 - t * 0.3) * 0.35;
    float age = uTime - uRippleStart;
    float d = distance(p.xy, uRippleCenter);
    w += sin(d * 3.0 - age * 6.0) * exp(-d * 0.55) * exp(-age * 1.6) * step(0.0, age) * 0.9;
    p.z += w;
    vElev = w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const ribbonFragment = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vElev;
  void main() {
    float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
      * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
    vec3 col = mix(uColorB, uColorA, clamp(vElev * 0.5 + 0.5 + uPhase * 0.05, 0.0, 1.0));
    gl_FragColor = vec4(col, edge * uOpacity);
  }
`;

interface Palette {
  accent: Color;
  soft: Color;
  pale: Color;
  dim: Color;
}

function readPalette(THREE: ThreeModule): Palette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) =>
    new THREE.Color(styles.getPropertyValue(name).trim() || fallback);
  const white = new THREE.Color("#ffffff");
  const accent = read("--accent", "#0a84ff");
  return {
    accent,
    soft: accent.clone().lerp(white, 0.5),
    pale: accent.clone().lerp(white, 0.78),
    dim: read("--text-dim", "#6e6e73"),
  };
}

const SHAPES: {
  kind: "icosa" | "octa" | "torus" | "cone";
  role: keyof Palette;
  position: [number, number, number];
  scale: number;
  speed: number;
  phase: number;
}[] = [
  // Kept near the edges so the centre text column stays clear; on narrow
  // screens several drift out of frame, which is fine for decoration.
  { kind: "icosa", role: "accent", position: [-5.2, 2.1, -3], scale: 0.85, speed: 0.5, phase: 0 },
  { kind: "torus", role: "pale", position: [5.4, 1.9, -3.2], scale: 1, speed: 0.4, phase: 1.7 },
  { kind: "octa", role: "soft", position: [4.9, 0.6, -1.6], scale: 0.65, speed: 0.65, phase: 3.1 },
  { kind: "cone", role: "accent", position: [-5, -0.1, -1.2], scale: 0.7, speed: 0.55, phase: 4.4 },
  { kind: "icosa", role: "dim", position: [5.8, -1, -2.2], scale: 0.5, speed: 0.75, phase: 2.2 },
  { kind: "octa", role: "pale", position: [-5.8, -1.2, -3.2], scale: 0.6, speed: 0.45, phase: 5.3 },
  { kind: "torus", role: "soft", position: [-4.6, 3, -3.8], scale: 0.55, speed: 0.35, phase: 0.9 },
];

interface ShapeState {
  mesh: import("three").Object3D;
  hitMesh: import("three").Mesh;
  home: import("three").Vector3;
  velocity: import("three").Vector3;
  baseScale: number;
  speed: number;
  phase: number;
  /** 1D spring for press squash (1 = rest, <1 = squashed). */
  squash: number;
  squashVelocity: number;
  /** Set for the cat: drives its idle animation instead of the shape spin. */
  cat?: HeroCat;
}

function initScene(THREE: ThreeModule, canvas: HTMLCanvasElement): () => void {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer: import("three").WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return () => undefined; // no WebGL: the CSS gradient stays as the backdrop
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 0.6, 8.5);
  camera.lookAt(0, 0.3, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a93, 0.9));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  let palette = readPalette(THREE);
  const ribbonUniforms: {
    uTime: { value: number };
    uPhase: { value: number };
    uColorA: { value: Color };
    uColorB: { value: Color };
    uOpacity: { value: number };
    uRippleCenter: { value: import("three").Vector2 };
    uRippleStart: { value: number };
  }[] = [];

  const makeRibbon = (phase: number, opacity: number, y: number, z: number) => {
    const uniforms = {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uColorA: { value: palette.accent.clone() },
      uColorB: { value: palette.soft.clone() },
      uOpacity: { value: opacity },
      uRippleCenter: { value: new THREE.Vector2(0, 0) },
      uRippleStart: { value: -10 },
    };
    ribbonUniforms.push(uniforms);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 9, 110, 40), material);
    mesh.rotation.x = -Math.PI * 0.42;
    mesh.position.set(0, y, z);
    scene.add(mesh);
    return mesh;
  };
  const frontRibbon = makeRibbon(0, 0.45, -1.0, -2);
  makeRibbon(2.4, 0.28, -0.3, -3.2);

  const shapes: ShapeState[] = [];
  const shapeMaterials: { material: import("three").MeshStandardMaterial; role: keyof Palette }[] =
    [];
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  for (const shape of SHAPES) {
    const geometry =
      shape.kind === "icosa"
        ? new THREE.IcosahedronGeometry(0.42, 0)
        : shape.kind === "octa"
          ? new THREE.OctahedronGeometry(0.36, 0)
          : shape.kind === "torus"
            ? new THREE.TorusGeometry(0.3, 0.11, 10, 22)
            : new THREE.ConeGeometry(0.26, 0.52, 5);
    const material = new THREE.MeshStandardMaterial({
      color: palette[shape.role].clone(),
      roughness: 0.55,
      metalness: 0.05,
      flatShading: true,
    });
    shapeMaterials.push({ material, role: shape.role });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...shape.position);
    mesh.scale.setScalar(shape.scale);
    mesh.rotation.set(shape.phase, shape.phase * 1.3, 0);
    // Generous invisible hit sphere so fat fingers can grab small shapes.
    const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), hitMaterial);
    hitMesh.userData.shapeIndex = shapes.length;
    mesh.add(hitMesh);
    scene.add(mesh);
    shapes.push({
      mesh,
      hitMesh,
      home: new THREE.Vector3(...shape.position),
      velocity: new THREE.Vector3(),
      baseScale: shape.scale,
      speed: shape.speed,
      phase: shape.phase,
      squash: 1,
      squashVelocity: 0,
    });
  }

  // Guiyuan the cat, sitting at the edge like another shape: same springs,
  // same grab/squash physics, plus his own idle life (blink, tail, ears).
  // Home position is set by layoutCat() from the canvas aspect.
  const catBuilt = buildHeroCat(THREE);
  catBuilt.hitMesh.userData.shapeIndex = shapes.length;
  const catGroup = catBuilt.group;
  catGroup.scale.setScalar(0.62);
  scene.add(catGroup);
  const catShape: ShapeState = {
    mesh: catGroup,
    hitMesh: catBuilt.hitMesh,
    home: new THREE.Vector3(3.55, -1.5, 0.6),
    velocity: new THREE.Vector3(),
    baseScale: 0.62,
    speed: 0.5,
    phase: 0,
    squash: 1,
    squashVelocity: 0,
    cat: catBuilt,
  };
  catGroup.position.copy(catShape.home);
  shapes.push(catShape);

  const layoutCat = (aspect: number) => {
    // Wide screens: bottom-right, clear of the centred text column. Narrow
    // screens: still visible in the lower-right corner below the text.
    if (aspect < 1.05) catShape.home.set(1.0, -1.8, 0.9);
    else if (aspect < 1.5) catShape.home.set(2.2, -1.9, 0.7);
    else catShape.home.set(3.55, -1.5, 0.6);
  };

  // Drifting dust points for depth.
  const pointCount = 90;
  const positions = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 13;
    positions[i * 3 + 1] = Math.random() * 5 - 1;
    positions[i * 3 + 2] = -Math.random() * 4 - 0.5;
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pointMaterial = new THREE.PointsMaterial({
    color: palette.dim.clone(),
    size: 0.045,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const points = new THREE.Points(pointGeometry, pointMaterial);
  scene.add(points);

  const applyPalette = () => {
    palette = readPalette(THREE);
    for (const u of ribbonUniforms) {
      u.uColorA.value.copy(palette.accent);
      u.uColorB.value.copy(palette.soft);
    }
    for (const { material, role } of shapeMaterials) material.color.copy(palette[role]);
    pointMaterial.color.copy(palette.dim);
  };
  const paletteObserver = new MutationObserver(applyPalette);
  paletteObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-accent", "style", "class"],
  });

  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const { width, height } = parent.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    layoutCat(camera.aspect);
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
  resize();

  // --- Elastic pointer interaction -------------------------------------
  // Springs are deliberately underdamped (damping < critical) so grabbed
  // shapes overshoot and jiggle on release, matching the press-spring feel
  // of the component library. Vertical page scroll still wins on touch
  // (canvas touch-action: pan-y), so a grab only engages on shapes.
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hitPoint = new THREE.Vector3();
  const grabTarget = new THREE.Vector3();
  const grabOffset = new THREE.Vector3();
  let grabbedIndex = -1;
  let pressInfo: { x: number; y: number; time: number } | null = null;
  let elapsed = 0;

  const setNdc = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    raycaster.setFromCamera(pointerNdc, camera);
  };

  const pickShape = (event: PointerEvent): number => {
    setNdc(event);
    const hits = raycaster.intersectObjects(
      shapes.map((s) => s.hitMesh),
      false,
    );
    return hits.length > 0 ? (hits[0].object.userData.shapeIndex as number) : -1;
  };

  const planePoint = (z: number): boolean => {
    dragPlane.constant = -z;
    return raycaster.ray.intersectPlane(dragPlane, hitPoint) !== null;
  };

  const fireRipple = (event: PointerEvent) => {
    setNdc(event);
    if (!planePoint(-2)) return;
    const local = frontRibbon.worldToLocal(hitPoint.clone());
    const uniforms = ribbonUniforms[0];
    uniforms.uRippleCenter.value.set(local.x, local.y);
    uniforms.uRippleStart.value = elapsed;
  };

  const onPointerDown = (event: PointerEvent) => {
    pressInfo = { x: event.clientX, y: event.clientY, time: performance.now() };
    const index = pickShape(event);
    if (index >= 0 && planePoint(shapes[index].mesh.position.z)) {
      grabbedIndex = index;
      grabOffset.copy(shapes[index].mesh.position).sub(hitPoint);
      grabTarget.copy(shapes[index].mesh.position);
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    }
    fireRipple(event);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (grabbedIndex >= 0) {
      setNdc(event);
      if (planePoint(shapes[grabbedIndex].home.z)) {
        grabTarget.copy(hitPoint).add(grabOffset);
      }
      return;
    }
    // Hover affordance for mouse users; touch gets the same pick on down.
    canvas.style.cursor = pickShape(event) >= 0 ? "grab" : "default";
  };

  const onPointerUp = (event: PointerEvent) => {
    if (grabbedIndex < 0) {
      pressInfo = null;
      return;
    }
    const shape = shapes[grabbedIndex];
    const wasTap =
      pressInfo !== null &&
      performance.now() - pressInfo.time < 250 &&
      Math.hypot(event.clientX - pressInfo.x, event.clientY - pressInfo.y) < 6;
    if (wasTap) {
      // Flick the shape upward; the home spring flings it back with overshoot.
      shape.velocity.y += 2.4;
      shape.velocity.x += (Math.random() - 0.5) * 1.6;
      // Tapping the cat pets him instead of flinging: purr, hearts, meow.
      shape.cat?.pet(elapsed);
    }
    grabbedIndex = -1;
    pressInfo = null;
    canvas.style.cursor = "default";
  };

  if (!reducedMotion) {
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
  }

  // Camera parallax follows the pointer only while nothing is grabbed.
  const parallax = { x: 0, y: 0 };
  const onWindowPointerMove = (event: PointerEvent) => {
    if (grabbedIndex >= 0) return;
    parallax.x = (event.clientX / window.innerWidth - 0.5) * 2;
    parallax.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  if (!reducedMotion)
    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });

  let raf = 0;
  let running = false;
  const clock = new THREE.Clock();
  const target = new THREE.Vector3();

  const meshSpin = (shape: ShapeState, dt: number) => {
    shape.mesh.rotation.y += 0.13 * shape.speed * dt;
    shape.mesh.rotation.x += 0.08 * shape.speed * dt;
  };

  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    for (const u of ribbonUniforms) u.uTime.value = elapsed;

    for (let i = 0; i < shapes.length; i++) {
      const shape = shapes[i];
      const grabbed = i === grabbedIndex;
      target.copy(shape.home);
      target.y += Math.sin(elapsed * shape.speed + shape.phase) * 0.14;
      if (grabbed) target.copy(grabTarget);
      const stiffness = grabbed ? 110 : 26;
      const damping = grabbed ? 12 : 6.5;
      shape.velocity.addScaledVector(target.clone().sub(shape.mesh.position), stiffness * dt);
      shape.velocity.multiplyScalar(Math.max(0, 1 - damping * dt));
      shape.mesh.position.addScaledVector(shape.velocity, dt);
      if (shape.cat) {
        const excitement = grabbed ? 1 : Math.min(1, shape.velocity.length() * 0.35);
        shape.cat.update(elapsed, dt, excitement);
      } else {
        meshSpin(shape, dt);
      }
      // Press squash spring plus velocity stretch, volume-ish preserved.
      const squashTarget = grabbed ? 0.8 : 1;
      shape.squashVelocity += (squashTarget - shape.squash) * 180 * dt;
      shape.squashVelocity *= Math.max(0, 1 - 9 * dt);
      shape.squash += shape.squashVelocity * dt;
      const v = shape.velocity;
      const stretchX = Math.min(Math.abs(v.x) * 0.05, 0.25);
      const stretchY = Math.min(Math.abs(v.y) * 0.05, 0.25);
      const stretchZ = Math.min(Math.abs(v.z) * 0.05, 0.25);
      const s = shape.baseScale * shape.squash;
      shape.mesh.scale.set(s * (1 + stretchX), s * (1 + stretchY), s * (1 + stretchZ));
    }

    points.rotation.y = elapsed * 0.012;
    camera.position.x += (parallax.x * 0.35 - camera.position.x) * 0.04;
    camera.position.y += (0.6 - parallax.y * 0.22 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.3, 0);
    renderer.render(scene, camera);
  };

  const start = () => {
    if (running || reducedMotion) return;
    running = true;
    clock.getDelta(); // discard the gap while stopped
    const loop = () => {
      raf = requestAnimationFrame(loop);
      frame();
    };
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const visibilityObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) start();
      else stop();
    },
    { threshold: 0 },
  );
  visibilityObserver.observe(canvas);

  if (reducedMotion) {
    // One still frame at a pleasing phase; no loop, no parallax, no grabs.
    for (const u of ribbonUniforms) u.uTime.value = 1.2;
    renderer.render(scene, camera);
  } else {
    start();
  }

  return () => {
    stop();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    paletteObserver.disconnect();
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("pointermove", onWindowPointerMove);
    scene.traverse((object) => {
      const mesh = object as import("three").Mesh;
      mesh.geometry?.dispose?.();
      const material = (mesh as { material?: import("three").Material }).material;
      material?.dispose?.();
    });
    pointGeometry.dispose();
    renderer.dispose();
  };
}
