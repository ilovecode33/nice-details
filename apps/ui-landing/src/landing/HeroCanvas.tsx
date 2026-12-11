import { useEffect, useRef } from "react";

/**
 * Decorative Three.js backdrop for the hero: two translucent wave ribbons
 * and a few flat-shaded primitives drifting above them. Colours are read
 * from the design tokens (--accent / --text-dim) so the scene follows the
 * active theme and accent. The canvas is aria-hidden decoration; the CSS
 * ambient gradient underneath remains the fallback when WebGL is missing.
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

const ribbonVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vElev;
  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime + uPhase;
    float w = sin(p.x * 0.32 + t * 0.6) * 0.55
      + cos(p.y * 0.45 + t * 0.45) * 0.4
      + sin((p.x + p.y) * 0.18 - t * 0.3) * 0.35;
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
  accent: import("three").Color;
  soft: import("three").Color;
  pale: import("three").Color;
  dim: import("three").Color;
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
    uColorA: { value: import("three").Color };
    uColorB: { value: import("three").Color };
    uOpacity: { value: number };
  }[] = [];

  const makeRibbon = (phase: number, opacity: number, y: number, z: number) => {
    const uniforms = {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uColorA: { value: palette.accent.clone() },
      uColorB: { value: palette.soft.clone() },
      uOpacity: { value: opacity },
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
  makeRibbon(0, 0.5, -1.0, -2);
  makeRibbon(2.4, 0.32, -0.3, -3.2);

  const shapeMeshes: { mesh: import("three").Mesh; baseY: number; speed: number; phase: number }[] =
    [];
  const shapeMaterials: { material: import("three").MeshStandardMaterial; role: keyof Palette }[] =
    [];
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
    scene.add(mesh);
    shapeMeshes.push({ mesh, baseY: shape.position[1], speed: shape.speed, phase: shape.phase });
  }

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
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
  resize();

  const pointer = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  if (!reducedMotion) window.addEventListener("pointermove", onPointerMove, { passive: true });

  let raf = 0;
  let running = false;
  let visible = true;
  const clock = new THREE.Clock();

  const frame = () => {
    const t = clock.getElapsedTime();
    for (const u of ribbonUniforms) u.uTime.value = t;
    for (const { mesh, baseY, speed, phase } of shapeMeshes) {
      mesh.position.y = baseY + Math.sin(t * speed + phase) * 0.14;
      mesh.rotation.y += 0.0022 * speed;
      mesh.rotation.x += 0.0014 * speed;
    }
    points.rotation.y = t * 0.012;
    camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.04;
    camera.position.y += (0.6 - pointer.y * 0.22 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.3, 0);
    renderer.render(scene, camera);
  };

  const start = () => {
    if (running || reducedMotion) return;
    running = true;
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
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    },
    { threshold: 0 },
  );
  visibilityObserver.observe(canvas);

  if (reducedMotion) {
    // One still frame at a pleasing phase; no loop, no parallax.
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
    window.removeEventListener("pointermove", onPointerMove);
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
