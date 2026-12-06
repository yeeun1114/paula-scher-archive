import * as THREE from "three";

const world = document.querySelector("#poster-world");
const hero = document.querySelector("#hero");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const posterNames = ["The Public Theater", "Bring in ’Da Noise, Bring in ’Da Funk", "Henry V", "As You Like It", "The Diva Is Dismissed", "Atlantic Theater Company", "Best in Jazz", "CBS Records Album Covers", "Citibank", "Tiffany & Co.", "Microsoft Windows 8", "Bloomberg", "Museum of Modern Art", "The New School", "Quad Cinema", "NJPAC", "The High Line", "Queens Metropolitan Campus", "Philadelphia Museum of Art", "Jazz at Lincoln Center"];
const count = 20;
const cycle = count;
const autoSpeed = reduced ? 0 : .04;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 140);
camera.position.set(20, 10, 25);
camera.lookAt(-8, 3.5, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.setAttribute("aria-hidden", "true");
world.append(renderer.domElement);
scene.add(new THREE.AmbientLight(0xffffff, 1.6));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
keyLight.position.set(-4, 7, 10);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffffff, .7);
fillLight.position.set(6, -2, 5);
scene.add(fillLight);

const geometry = new THREE.BoxGeometry(6.6, 8.8, .33);
const loader = new THREE.TextureLoader();
function loadCoverTexture(url) {
  const texture = loader.load(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}
const books = [];
for (let i = 0; i < count; i += 1) {
  const posterIndex = i % 20;
  const cover = loadCoverTexture(`assets/img/posters/poster-${String(posterIndex + 1).padStart(2, "0")}.jpg`);
  const mats = [
    new THREE.MeshStandardMaterial({ color: 0x252525, roughness: .75, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0xe2dfd5, roughness: .86, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: .88, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0x292929, roughness: .8, transparent: true }),
    new THREE.MeshStandardMaterial({ map: cover, roughness: .82, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0x171717, roughness: .8, transparent: true })
  ];
  const book = new THREE.Mesh(geometry, mats);
  book.userData = { index: i, title: posterNames[posterIndex], rise: 0, velocity: 0, target: 0, intro: 0, fade: 1 };
  book.rotation.x = -.035;
  scene.add(book);
  books.push(book);
}

let revealed = false;
let trackOffset = 0;
let trackVelocity = 0;
let pointerInside = false;
let hoveredBook = null;
let pointerX = 0, pointerY = 0;
let dragging = false;
let dragPointerId = null;
let dragLastX = 0;
let dragLastTime = 0;
let last = 0;
const pointer = new THREE.Vector2(10, 10);
const raycaster = new THREE.Raycaster();
function reveal() {
  if (revealed) return;
  revealed = true;
  world.classList.add("is-revealed");
  const now = performance.now();
  books.forEach((book, i) => { book.userData.intro = reduced ? 0 : now + i * 15; });
}
window.addEventListener("paula:reveal", reveal);
function resize() {
  const width = world.clientWidth;
  const height = world.clientHeight;
  const useThree = width >= 768;
  document.body.classList.toggle("has-three", useThree);
  renderer.domElement.style.display = useThree ? "block" : "none";
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.set(20, 10, 25);
  camera.lookAt(-8, 3.5, 0);
  camera.updateProjectionMatrix();
  if (!useThree) { pointerInside = false; hoveredBook = null; }
}
new ResizeObserver(resize).observe(world);
resize();
function setPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  pointerInside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  raycaster.setFromCamera(pointer, camera);
  hoveredBook = pointerInside ? raycaster.intersectObjects(books)[0]?.object ?? null : null;
  if (hoveredBook) reveal();
}
hero.addEventListener("pointermove", setPointer);
hero.addEventListener("pointerleave", () => { pointerInside = false; hoveredBook = null; });
hero.addEventListener("pointerdown", (event) => {
  if (event.target.closest?.(".camera-panel")) return;
  raycaster.setFromCamera(pointer, camera);
  if (!raycaster.intersectObjects(books)[0]) return;
  dragging = true;
  dragPointerId = event.pointerId;
  dragLastX = event.clientX;
  dragLastTime = performance.now();
  hoveredBook = null;
  hero.setPointerCapture?.(event.pointerId);
});
hero.addEventListener("pointermove", (event) => {
  if (!dragging || event.pointerId !== dragPointerId) return;
  const now = performance.now();
  const dx = event.clientX - dragLastX;
  const elapsed = Math.max(.016, (now - dragLastTime) / 1000);
  const slotWidth = world.clientWidth * .066;
  trackOffset = mod(trackOffset + dx / slotWidth, cycle);
  trackVelocity = THREE.MathUtils.clamp(dx / elapsed / slotWidth, -12, 12);
  dragLastX = event.clientX;
  dragLastTime = now;
});
const endDrag = (event) => {
  if (event.pointerId !== dragPointerId) return;
  dragging = false;
  dragPointerId = null;
};
hero.addEventListener("pointerup", endDrag);
hero.addEventListener("pointercancel", endDrag);
window.addEventListener("paula:move", (event) => {
  reveal();
  trackVelocity += event.detail.deltaX * 5.5;
});
function mod(value, base) { return ((value % base) + base) % base; }
function cubicReveal(t) {
  const sample = (u, a, b) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3;
  let low = 0, high = 1, u = t;
  for (let i = 0; i < 12; i += 1) {
    u = (low + high) * .5;
    if (sample(u, .16, .3) < t) low = u; else high = u;
  }
  return sample(u, 1, 1);
}
function render(now) {
  const dt = Math.min((now - (last || now)) / 1000, .05);
  last = now;
  const viewportWidth = world.clientWidth;
  const viewportHeight = world.clientHeight;
  camera.updateMatrixWorld(true);
  const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const hovered = !reduced && pointerInside && !dragging ? hoveredBook : null;
  if (pointerInside && !dragging) {
    raycaster.setFromCamera(pointer, camera);
    hoveredBook = raycaster.intersectObjects(books)[0]?.object ?? null;
  }
  books.forEach((book) => {
    const data = book.userData;
    const phase = mod(data.index + trackOffset, cycle);
    const progress = THREE.MathUtils.clamp(phase / (count - 1), 0, 1);
    const heightPx = viewportHeight * (.32 + .15 * progress);
    const topPx = viewportHeight * (.30 + .62 * progress);
    const posterWidthPx = heightPx * .75 * Math.cos(35 * Math.PI / 180);
    const farPitch = viewportWidth * .06;
    const nearPitch = viewportWidth * .088;
    const screenX = posterWidthPx * .5 + farPitch * phase + (nearPitch - farPitch) * phase * phase / (2 * (count - 1));
    const depth = geometry.parameters.height * viewportHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * heightPx);
    let screenCenterX = screenX;
    let revealAlpha = 1;
    if (data.intro) {
      const t = THREE.MathUtils.clamp((now - data.intro) / 700, 0, 1);
      const eased = cubicReveal(t);
      screenCenterX -= posterWidthPx * (1 - eased);
      revealAlpha = eased;
      if (t >= 1) data.intro = 0;
    }
    const viewUnit = 2 * depth * Math.tan(15 * Math.PI / 180) / viewportHeight;
    const screenCenterY = topPx + heightPx / 2;
    const cameraPosition = new THREE.Vector3(
      (screenCenterX - viewportWidth / 2) * viewUnit,
      (viewportHeight / 2 - screenCenterY) * viewUnit,
      -depth
    );
    const worldPosition = camera.localToWorld(cameraPosition);
    data.target = hovered === book ? geometry.parameters.height * .50 : 0;
    if (dt > 0) {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120))), step = dt / steps;
      for (let j = 0; j < steps; j += 1) {
        data.velocity += ((data.target - data.rise) * 78 - data.velocity * 16) * step;
        data.rise += data.velocity * step;
      }
    }
    book.position.copy(worldPosition).addScaledVector(cameraUp, data.rise);
    book.scale.setScalar(1);
    book.quaternion.copy(camera.quaternion);
    book.rotateY(35 * Math.PI / 180);
    const fadeStart = viewportWidth - posterWidthPx * .10;
    const fadeEnd = viewportWidth + posterWidthPx * .75;
    const fadeT = THREE.MathUtils.clamp((screenX - fadeStart) / (fadeEnd - fadeStart), 0, 1);
    const fadeOut = 1 - fadeT * fadeT * (3 - 2 * fadeT);
    data.fade = fadeOut * revealAlpha;
    book.visible = data.fade > .02;
    for (const material of book.material) {
      material.opacity = data.fade;
      material.depthWrite = false;
    }
    book.renderOrder = Math.round((data.rise ? 100 : 0) + progress * 10);
  });
  trackOffset = mod(trackOffset + (autoSpeed + trackVelocity) * dt, cycle);
  trackVelocity *= Math.pow(.12, dt);
  if (renderer.domElement.style.display !== "none") renderer.render(scene, camera);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
