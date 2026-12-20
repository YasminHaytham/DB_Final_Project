import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BOOKS } from "../data/books.js";
import { themedBook } from "../data/covers.js";
import { useTheme } from "../theme.js";
import "./BookshopHero.css";

const BOOK_COUNT = 32;
const BOOK_W = 0.84;
const BOOK_H = 1.5;
const BOOK_D = 0.2;
const TURN = 0.32; // every book is turned this much about its vertical axis

// Where the row sits, as fractions of the hero. Everything is derived from the hero's own pixel size, so the
// whole row (its lean, the hover lift and the intro) stays inside the hero at every width.
const ROW = {
  sideMargin: 0.01,
  bottomMargin: 0.045,
  size: 0.25, // book height as a share of the hero's height (also capped by the hero's width)
  rise: { wide: 0.75, narrow: 0.3 }, // how far the row climbs toward the left, in book heights (the incline) ...
  maxAngle: { wide: 0.16, narrow: 0.19 }, // ... but never steeper than this (radians: about 9 and 11 degrees)
  cornerFloor: { wide: 0.47, narrow: 0.43 }, // the high (left) end of the row stays below this share of the hero's height
  centerClear: { wide: 0.555, narrow: 0.43 }, // the middle of the row stays below this share, clear of the category links
  lean: { wide: 0.9, narrow: 0.7 }, // 1 = books stand square to the incline, 0 = they stay upright
};

// Motion, slowed down. Each spring is critically damped (damping = 2 * sqrt(stiffness)), so nothing
// overshoots and nothing can swing past the hero's edges.
const LIFT = { k: 16, height: 0.5, pop: 0.35, tilt: 0.05 }; // was stiffness 70, lift 0.78, damping 12.5
const INTRO = { k: 30, startScale: 0.92, drop: 1.15, delay: 0.08, stagger: 0.025 };
const IDLE_SWEEP_SPEED = 0.5; // was 0.45
const damping = (k) => 2 * Math.sqrt(k);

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

function makePageTexture(theme) {
  const light = theme === "light";
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = light ? "#DDD1BB" : "#efe7d6"; // light: a shade darker than the page, so page edges still read
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = light ? "rgba(41, 43, 40, 0.2)" : "rgba(117, 92, 61, 0.16)";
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
  const theme = useTheme();
  const themeRef = useRef(theme);
  const applyThemeRef = useRef(null);
  onSelectBookRef.current = onSelectBook;
  themeRef.current = theme;

  // Re-colour the existing books when the theme changes (no need to rebuild the scene).
  useEffect(() => { applyThemeRef.current?.(theme); }, [theme]);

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

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const geometry = new THREE.BoxGeometry(BOOK_W, BOOK_H, BOOK_D);
    let pageTexture = makePageTexture(themeRef.current);
    const pageMaterial = new THREE.MeshStandardMaterial({ map: pageTexture, roughness: 0.9 });
    const ownedMaterials = [pageMaterial];
    const entries = [];
    const books = [];
    const meshes = [];

    for (let index = 0; index < BOOK_COUNT; index += 1) {
      const source = BOOKS[(index * 7) % BOOKS.length];
      const colors = themedBook(source, themeRef.current);
      const texture = makeCoverTexture(colors, index, anisotropy);
      const spineMaterial = new THREE.MeshPhysicalMaterial({ color: colors.cover, roughness: 0.55, clearcoat: 0.3 });
      const coverMaterial = new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 });
      const backMaterial = new THREE.MeshStandardMaterial({ color: colors.cover, roughness: 0.6 });
      ownedMaterials.push(spineMaterial, coverMaterial, backMaterial);
      entries.push({ source, index, texture, spineMaterial, coverMaterial, backMaterial });
      const mesh = new THREE.Mesh(geometry, [pageMaterial, spineMaterial, pageMaterial, pageMaterial, coverMaterial, backMaterial]);
      mesh.userData.bookId = source.id;

      const group = new THREE.Group();
      group.rotation.order = "ZYX"; // turn about the vertical axis first, then lean in the screen plane
      group.rotation.y = TURN;
      group.add(mesh);
      group.userData = {
        index, mesh, lean: 0, baseScale: 1,
        intro: reducedMotion ? 1 : 0, introVelocity: 0,
        lift: 0, liftVelocity: 0, z: 0, zVelocity: 0,
        base: new THREE.Vector3(),
      };
      scene.add(group);
      books.push(group);
      meshes.push(mesh);
    }

    applyThemeRef.current = (themeName) => {
      const nextPage = makePageTexture(themeName);
      pageMaterial.map = nextPage;
      pageMaterial.needsUpdate = true;
      pageTexture.dispose();
      pageTexture = nextPage;
      entries.forEach((entry) => {
        const colors = themedBook(entry.source, themeName);
        const texture = makeCoverTexture(colors, entry.index, anisotropy);
        entry.coverMaterial.map = texture;
        entry.coverMaterial.needsUpdate = true;
        entry.texture.dispose();
        entry.texture = texture;
        entry.spineMaterial.color.set(colors.cover);
        entry.backMaterial.color.set(colors.cover);
      });
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projectedCenter = new THREE.Vector3();
    const rayPoint = new THREE.Vector3();
    const pointer = { x: 0, y: 0, inside: false, lastMove: performance.now() };
    const layout = { bookPx: 120, midY: 0 };
    let width = 1;
    let height = 1;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;

    // Fit the whole row inside the hero. Books are positioned in screen pixels (so the margins are exact),
    // placed in the scene by casting a ray from the camera through each point onto the book's depth, and then
    // MEASURED: every corner of every book is projected back to the screen and the row is nudged until its real
    // extents sit on the margins. That keeps the guarantee honest despite perspective, lean and turn.
    const corners = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [-1, 1].map((sz) => new THREE.Vector3((sx * BOOK_W) / 2, (sy * BOOK_H) / 2, (sz * BOOK_D) / 2))));

    const placeRow = (x0, y0, x1, y1, bookPx, lean) => {
      books.forEach((group) => {
        const t = group.userData.index / (BOOK_COUNT - 1);
        const depth = 1.25 - t * 1.5; // the right-hand end is nearer to the camera
        const sx = x0 + (x1 - x0) * t;
        const sy = y0 + (y1 - y0) * t;
        rayPoint.set((sx / width) * 2 - 1, 1 - (sy / height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        group.position.copy(camera.position).addScaledVector(rayPoint, (depth - camera.position.z) / rayPoint.z);
        const worldPerPixel = (2 * Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - depth)) / height;
        group.userData.baseScale = (bookPx * worldPerPixel) / BOOK_H; // every book has the same size on screen
        group.userData.lean = -lean; // the row climbs to the left, so the books lean to the right
        group.userData.base.copy(group.position);
      });
    };

    // Extents of the whole row on screen. `lifted` measures the pose of a fully hovered book instead of the
    // resting one, so the fit leaves room for the lift.
    const measureRow = (lifted) => {
      const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
      books.forEach((group) => {
        const { mesh, baseScale, lean, base } = group.userData;
        group.scale.setScalar(baseScale);
        group.rotation.z = lean;
        group.position.set(base.x, base.y + (lifted ? LIFT.height * baseScale : 0), base.z + (lifted ? LIFT.height * LIFT.pop * baseScale : 0));
        mesh.position.set(0, 0, 0);
        mesh.rotation.x = lifted ? -0.04 : 0;
        group.updateMatrixWorld(true);
        corners.forEach((corner) => {
          projectedCenter.copy(corner).applyMatrix4(mesh.matrixWorld).project(camera);
          const px = (projectedCenter.x * 0.5 + 0.5) * width;
          const py = (-projectedCenter.y * 0.5 + 0.5) * height;
          box.minX = Math.min(box.minX, px);
          box.maxX = Math.max(box.maxX, px);
          box.minY = Math.min(box.minY, py);
          box.maxY = Math.max(box.maxY, py);
        });
        group.position.copy(base);
      });
      return box;
    };

    const layoutRow = () => {
      const narrow = width < 620;
      const key = narrow ? "narrow" : "wide";
      const marginX = Math.max(12, width * ROW.sideMargin);
      const marginBottom = Math.max(18, height * ROW.bottomMargin);
      const bottomY = height - marginBottom;
      const cornerFloor = height * ROW.cornerFloor[key];
      const centerClear = height * ROW.centerClear[key];
      const bookPx = Math.min(height * ROW.size, width * (narrow ? 0.62 : 0.5), (bottomY - centerClear) / 1.1);
      const span0 = Math.max(1, width - 2 * marginX - bookPx * 0.6);
      const rise = Math.max(0, Math.min(
        ROW.rise[key] * bookPx, // the incline we want ...
        Math.tan(ROW.maxAngle[key]) * span0, // ... not steeper than the cap
        bottomY - bookPx * 1.08 - cornerFloor, // the high end stays below the title
        2 * (bottomY - bookPx * 1.08 - centerClear), // the middle stays below the category links
      ));
      const leanShare = ROW.lean[key];

      camera.updateMatrixWorld(true);
      let x0 = width - marginX - bookPx * 0.35;
      let x1 = marginX + bookPx * 0.35;
      let y0 = bottomY - bookPx * 0.55;
      let y1 = y0 - rise;
      for (let pass = 0; pass < 6; pass += 1) {
        const lean = leanShare * Math.atan2(y0 - y1, Math.max(1, x0 - x1));
        placeRow(x0, y0, x1, y1, bookPx, lean);
        const rest = measureRow(false);
        const high = measureRow(true);
        x0 += width - marginX - Math.max(rest.maxX, high.maxX); // right end (even when lifted) sits on the right margin
        x1 += marginX - Math.min(rest.minX, high.minX); // left end sits on the left margin
        y0 += bottomY - rest.maxY; // lowest book sits on the bottom margin
        y1 += Math.max(0, cornerFloor - rest.minY); // the highest book never climbs past its floor
      }
      placeRow(x0, y0, x1, y1, bookPx, leanShare * Math.atan2(y0 - y1, Math.max(1, x0 - x1)));
      layout.bookPx = bookPx;
      layout.midY = (y0 + y1) / 2;
    };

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
      layoutRow();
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
      const targetX = idleSweep ? width * ((Math.sin(elapsed * IDLE_SWEEP_SPEED) + 1) / 2) : pointer.x;
      const targetY = idleSweep ? layout.midY : pointer.y;
      const influenceScale = Math.max(layout.bookPx * 0.65, 36);

      books.forEach((group) => {
        const u = group.userData;
        const { index, mesh } = u;
        const projected = projectedCenter.set(0, 0.1, 0).applyMatrix4(mesh.matrixWorld).project(camera);
        const screenX = (projected.x * 0.5 + 0.5) * width;
        const screenY = (-projected.y * 0.5 + 0.5) * height;
        const dx = screenX - targetX;
        const dy = (screenY - targetY) * 0.55;
        const influence = pointer.inside || idleSweep ? Math.exp(-((dx * dx + dy * dy) / (influenceScale * influenceScale))) : 0;
        const liftTarget = reducedMotion ? 0 : LIFT.height * influence;
        const zTarget = liftTarget * LIFT.pop;
        const introTarget = reducedMotion || elapsed > INTRO.delay + (BOOK_COUNT - 1 - index) * INTRO.stagger ? 1 : 0;
        const substep = dt / 4;

        for (let step = 0; step < 4; step += 1) {
          u.liftVelocity += ((liftTarget - u.lift) * LIFT.k - u.liftVelocity * damping(LIFT.k)) * substep;
          u.lift += u.liftVelocity * substep;
          u.zVelocity += ((zTarget - u.z) * LIFT.k - u.zVelocity * damping(LIFT.k)) * substep;
          u.z += u.zVelocity * substep;
          u.introVelocity += ((introTarget - u.intro) * INTRO.k - u.introVelocity * damping(INTRO.k)) * substep;
          u.intro = Math.min(1, Math.max(0, u.intro + u.introVelocity * substep));
        }

        // Intro: each book rises into the row from below the hero, without rotating from a laid-down position.
        const arrive = u.intro;
        group.scale.setScalar(u.baseScale * (INTRO.startScale + (1 - INTRO.startScale) * arrive));
        // lift and drop move the book straight up/down on screen (along the lean it would also slide sideways)
        group.position.set(u.base.x, u.base.y + (u.lift - (1 - arrive) * INTRO.drop * BOOK_H) * u.baseScale, u.base.z + u.z * u.baseScale);
        mesh.rotation.x = -u.liftVelocity * LIFT.tilt;
        group.rotation.z = u.lean + Math.sin(elapsed * 0.25 + index * 0.07) * 0.012;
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
      applyThemeRef.current = null;
      ownedMaterials.forEach((material) => material.dispose());
      entries.forEach((entry) => entry.texture.dispose());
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
            const book = themedBook(BOOKS[(index * 7) % BOOKS.length], theme);
            return (
              <button
                key={index}
                type="button"
                aria-label={"View " + book.title}
                onClick={() => onSelectBook?.(book.id)}
                style={{
                  "--book-cover": book.cover,
                  "--book-edge": book.accent,
                  left: 90 - index * 2.58 + "%",
                  bottom: 5 + index * 0.55 + "%",
                }}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
