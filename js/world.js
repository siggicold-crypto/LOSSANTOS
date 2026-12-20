import * as THREE from "three";
import { CONFIG } from "./config.js";

function createBuildingTexture(baseColor, windowColor) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 12; y < 500; y += 22) {
    for (let x = 10; x < 246; x += 28) {
      ctx.fillStyle = Math.random() > 0.2 ? windowColor : "#111827";
      ctx.fillRect(x, y, 20, 14);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildCity(scene) {
  const { gridCount, blockSize, roadWidth } = CONFIG.city;
  const stride = blockSize + roadWidth;
  const worldSize = gridCount * stride + roadWidth;
  const colliders = [];

  // Ground / Asphalt
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(worldSize + 400, worldSize + 400),
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.9, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const half = (gridCount * stride) / 2;
  const glassColors = ["#2e3f57", "#364659", "#4a5568", "#1e293b"];
  const garageMat = new THREE.MeshStandardMaterial({
    map: createBuildingTexture("#b91c1c", "#fca5a5"),
    roughness: 0.65
  });

  // Lane markings
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5c542 });
  for (let i = 0; i <= gridCount; i++) {
    const pos = -half + i * stride;
    const hLine = new THREE.Mesh(new THREE.PlaneGeometry(worldSize, 0.35), lineMat);
    hLine.rotation.x = -Math.PI / 2;
    hLine.position.set(0, 0.03, pos);
    scene.add(hLine);

    const vLine = new THREE.Mesh(new THREE.PlaneGeometry(0.35, worldSize), lineMat);
    vLine.rotation.x = -Math.PI / 2;
    vLine.position.set(pos, 0.03, 0);
    scene.add(vLine);
  }

  // City blocks
  for (let gx = 0; gx < gridCount; gx++) {
    for (let gz = 0; gz < gridCount; gz++) {
      const cx = -half + gx * stride + stride / 2;
      const cz = -half + gz * stride + stride / 2;

      // Sidewalk slab
      const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(blockSize, 0.25, blockSize),
        new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.95 })
      );
      sidewalk.position.set(cx, 0.125, cz);
      sidewalk.receiveShadow = true;
      scene.add(sidewalk);

      // Skyscraper or red parking garage
      const isGarage = gx === 1 && gz === 2;
      const w = blockSize * 0.68;
      const d = blockSize * 0.68;
      const h = isGarage ? 20 : 38 + Math.random() * 68;
      const mat = isGarage
        ? garageMat
        : new THREE.MeshStandardMaterial({
            map: createBuildingTexture(
              glassColors[(gx + gz) % glassColors.length],
              "#93c5fd"
            ),
            roughness: 0.28,
            metalness: 0.55
          });

      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      building.position.set(cx, h / 2 + 0.25, cz);
      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);

      colliders.push({
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minZ: cz - d / 2,
        maxZ: cz + d / 2
      });

      // Palm trees on block corners
      [-1, 1].forEach((ox) => {
        [-1, 1].forEach((oz) => {
          const palm = createPalmTree();
          palm.position.set(cx + ox * (blockSize / 2 - 2.2), 0.25, cz + oz * (blockSize / 2 - 2.2));
          scene.add(palm);
        });
      });
    }
  }

  return { colliders, half, stride };
}

function createPalmTree() {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.34, 9.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c5a3b, roughness: 0.95 })
  );
  trunk.position.y = 4.75;
  trunk.castShadow = true;
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.75 });
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.6, 5), leafMat);
    frond.position.y = 9.4;
    frond.rotation.z = Math.PI * 0.42;
    frond.rotation.y = (i / 6) * Math.PI * 2;
    frond.castShadow = true;
    group.add(frond);
  }
  return group;
}
