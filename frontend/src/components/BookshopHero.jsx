import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BOOKS } from "../data/books.js";
import "./BookshopHero.css";

const BOOK_COUNT = 32;

function makeCoverTexture(book, index, anisotropy) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 480;
  const context = canvas.getContext("2d");
  context.fillStyle = book.cover;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = book.accent;
  context.lineWidth = 3;
  context.globalAlpha = 0.82;
  context.strokeRect(18, 18, 284, 444);
  context.globalAlpha = 1;

  if (book.motif === "grid") {
    context.globalAlpha = 0.55;
    for (let x = 56; x <= 264; x += 52) context.fillRect(x, 72, 2, 336);
    for (let y = 112; y <= 368; y += 52) context.fillRect(56, y, 208, 2);
    context.globalAlpha = 1;
  } else if (book.motif === "circle") {
    context.beginPath();
    context.arc(160, 232, 92, 0, Math.PI * 2);
    context.fillStyle = book.accent;
    context.fill();
    context.beginPath();
    context.arc(160, 232, 42, 0, Math.PI * 2);
    context.fillStyle = book.cover;
    context.fill();
  } else if (book.motif === "diamond") {
    context.beginPath();
    context.moveTo(160, 88);
    context.lineTo(246, 232);
    context.lineTo(160, 376);
    context.lineTo(74, 232);
    context.closePath();
    context.fillStyle = book.accent;
    context.fill();
  } else if (book.motif === "line") {
    context.fillStyle = book.accent;
    for (let y = 112; y <= 360; y += 40) context.fillRect(56, y, 208, 4);
  } else {
    context.beginPath();
    context.ellipse(160, 230, 55, 112, -0.5, 0, Math.PI * 2);
    context.fillStyle = book.accent;
    context.fill();
    context.fillStyle = book.cover;
    context.fillRect(154, 108, 12, 244);
  }

  context.fillStyle = book.accent;
  context.globalAlpha = 0.7;
  context.fillRect(36, 418, 118 + (index % 3) * 18, 4);
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function makePageTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = "#efe7d6";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(117, 92, 61, 0.16)";
  context.lineWidth = 1;
  for (let y = 3; y < canvas.height; y += 5) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(canvas.width, y);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function BookshopHero({
  onSelectBook,
  categories = [],
  activeCategory = "All books",
  onSelectCategory,
}) {
  const canvasRef = useRef(null);
  const onSelectBookRef = useRef(onSelectBook);
  const [webglSupported, setWebglSupported] = useState(true);
  onSelectBookRef.current = onSelectBook;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      setWebglSupported(false);
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.4, 10.8);
    camera.lookAt(0, 0, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.24));
    const keyLight = new THREE.DirectionalLight(0xfff3e4, 2.4);
    keyLight.position.set(-4, 6, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xbfd2ff, 1.1);
    rimLight.position.set(6, 3, -4);
    scene.add(rimLight);

    const geometry = new THREE.BoxGeometry(0.84, 1.5, 0.2);
    const pageTexture = makePageTexture();
    const pageMaterial = new THREE.MeshStandardMaterial({ map: pageTexture, roughness: 0.9 });
    const textures = [];
    const ownedMaterials = [pageMaterial];
    const books = [];
    const meshes = [];

    for (let index = 0; index < BOOK_COUNT; index += 1) {
      const book = BOOKS[(index * 7) % BOOKS.length];
      const texture = makeCoverTexture(book, index, renderer.capabilities.getMaxAnisotropy());
      textures.push(texture);
      const spineMaterial = new THREE.MeshPhysicalMaterial({ color: book.cover, roughness: 0.55, clearcoat: 0.3 });
      const coverMaterial = new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 });
      const backMaterial = new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.6 });
      ownedMaterials.push(spineMaterial, coverMaterial, backMaterial);
      const mesh = new THREE.Mesh(geometry, [pageMaterial, spineMaterial, pageMaterial, pageMaterial, coverMaterial, backMaterial]);
      mesh.userData.bookId = book.id;
      mesh.position.y = -3;

      const group = new THREE.Group();
      group.position.set(7.15 - index * 0.47, -2.62 + index * 0.035, 1.55 - index * 0.05);
      group.rotation.y = 0.32;
      group.add(mesh);
      group.userData = { index, bookId: book.id, mesh, lift: 0, liftVelocity: 0, z: 0, zVelocity: 0 };
      scene.add(group);
      books.push(group);
      meshes.push(mesh);
    }

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projectedCenter = new THREE.Vector3();
    const pointer = { x: 0, y: 0, inside: false, lastMove: performance.now() };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    let width = 1;
    let height = 1;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;

    const updatePointer = (event) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
      pointer.inside = true;
      pointer.lastMove = performance.now();
      pointerNdc.set((pointer.x / width) * 2 - 1, 1 - (pointer.y / height) * 2);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      canvas.style.cursor = hit ? "pointer" : "default";
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      canvas.style.cursor = "default";
    };

    const onClick = (event) => {
      updatePointer(event);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      if (hit) onSelectBookRef.current?.(hit.object.userData.bookId);
    };

    const onWindowBlur = () => { pointer.inside = false; };

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      camera.aspect = width / height;
      camera.fov = width < 620 ? 42 : 40;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    canvas.addEventListener("pointermove", updatePointer);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("click", onClick);
    window.addEventListener("blur", onWindowBlur);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const animate = (time) => {
      frame = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, lastTime ? (time - lastTime) / 1000 : 1 / 60);
      lastTime = time;
      elapsed += dt;

      const idleSweep = !reducedMotion && (coarsePointer || performance.now() - pointer.lastMove > 4000);
      const targetX = idleSweep ? width * ((Math.sin(elapsed * 0.45) + 1) / 2) : pointer.x;
      const targetY = idleSweep ? height * 0.66 : pointer.y;
      const influenceScale = Math.max(width, height) * 0.085;

      books.forEach((group) => {
        const { index, mesh } = group.userData;
        const projected = projectedCenter.set(0, 0.1, 0).applyMatrix4(mesh.matrixWorld).project(camera);
        const screenX = (projected.x * 0.5 + 0.5) * width;
        const screenY = (-projected.y * 0.5 + 0.5) * height;
        const dx = screenX - targetX;
        const dy = (screenY - targetY) * 0.55;
        const influence = pointer.inside || idleSweep ? Math.exp(-((dx * dx + dy * dy) / (influenceScale * influenceScale))) : 0;
        const liftTarget = reducedMotion ? 0 : 0.78 * influence;
        const introduced = reducedMotion || elapsed > 0.25 + (BOOK_COUNT - index) * 0.035;
        const yTarget = (introduced ? 0 : -3) + liftTarget;
        const zTarget = liftTarget * 0.35;
        const substep = dt / 4;

        for (let step = 0; step < 4; step += 1) {
          group.userData.liftVelocity += ((yTarget - mesh.position.y) * 70 - group.userData.liftVelocity * 12.5) * substep;
          mesh.position.y += group.userData.liftVelocity * substep;
          group.userData.zVelocity += ((zTarget - group.userData.z) * 70 - group.userData.zVelocity * 12.5) * substep;
          group.userData.z += group.userData.zVelocity * substep;
        }

        mesh.position.z = group.userData.z;
        mesh.rotation.x = -group.userData.liftVelocity * 0.012;
        group.rotation.z = Math.sin(elapsed * 0.25 + index * 0.07) * 0.012;
      });

      renderer.render(scene, camera);
    };

    frame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", updatePointer);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("blur", onWindowBlur);
      ownedMaterials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      pageTexture.dispose();
      geometry.dispose();
      renderer.dispose();
    };
  }, []);

  const categoriesList = ["All books", ...categories];

  return (
    <section className="oldleaf-hero" aria-labelledby="oldleaf-hero-title">
      <h1 id="oldleaf-hero-title" className="oldleaf-hero-title">Old Leaf</h1>
      <p className="oldleaf-hero-copy">Independent bookshop</p>
      <nav className="oldleaf-hero-categories" aria-label="Browse book categories">
        {categoriesList.map((category) => (
          <button
            className={category === activeCategory ? "active" : ""}
            key={category}
            type="button"
            aria-pressed={category === activeCategory}
            onClick={() => onSelectCategory?.(category)}
          >
            {category}
          </button>
        ))}
      </nav>
      {webglSupported ? (
        <canvas ref={canvasRef} className="oldleaf-hero-canvas" aria-hidden="true" />
      ) : (
        <div className="oldleaf-hero-fallback" aria-label="Featured books">
          {Array.from({ length: BOOK_COUNT }, (_, index) => {
            const book = BOOKS[(index * 7) % BOOKS.length];
            return (
              <button
                key={index}
                type="button"
                aria-label={"View " + book.title}
                onClick={() => onSelectBook?.(book.id)}
                style={{
                  "--book-cover": book.cover,
                  "--book-edge": book.accent,
                  left: 87 - index * 3.1 + "%",
                  bottom: 12 + index * 0.75 + "%",
                }}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
