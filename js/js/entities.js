import * as THREE from "three";

export function createPlayerMesh() {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd6a27c, roughness: 0.65 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xbcbab5, roughness: 0.85 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x2c221b, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.52, 8, 12), shirt);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), skin);
  head.position.y = 1.82;
  head.castShadow = true;
  root.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
  hairCap.position.y = 1.85;
  root.add(hairCap);

  const makeLimb = (mat, r, len, x, y) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 10), mat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    root.add(m);
    return m;
  };

  const leftLeg = makeLimb(pants, 0.12, 0.62, -0.16, 0.45);
  const rightLeg = makeLimb(pants, 0.12, 0.62, 0.16, 0.45);
  const leftArm = makeLimb(skin, 0.085, 0.52, -0.4, 1.22);
  const rightArm = makeLimb(skin, 0.085, 0.52, 0.4, 1.22);

  root.userData = { leftLeg, rightLeg, leftArm, rightArm };
  return root;
}

export function createSportsCar(color = 0x11151d) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.18 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.08 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 4.6), bodyMat);
  chassis.position.y = 0.58;
  chassis.castShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 2.2), glassMat);
  cabin.position.set(0, 1.12, -0.2);
  cabin.castShadow = true;
  car.add(cabin);

  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff1e3c });
  [-0.7, 0.7].forEach((x) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.08), tailLightMat);
    tl.position.set(x, 0.68, -2.31);
    car.add(tl);
  });

  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  [-0.7, 0.7].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), headLightMat);
    hl.position.set(x, 0.62, 2.31);
    car.add(hl);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [[-1.08, 1.45], [1.08, 1.45], [-1.08, -1.45], [1.08, -1.45]].forEach(([x, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.38, z);
    w.castShadow = true;
    car.add(w);
  });

  return car;
}

export function spawnTraffic(scene, count, half, stride) {
  const colors = [0xd62828, 0x2a9d8f, 0xe9c46a, 0x457b9d, 0xf8f9fa];
  const cars = [];
  for (let i = 0; i < count; i++) {
    const mesh = createSportsCar(colors[i % colors.length]);
    const roadZ = -half + (i % 4) * stride;
    mesh.position.set((Math.random() - 0.5) * half * 1.4, 0, roadZ + 3.2);
    mesh.rotation.y = Math.PI / 2;
    scene.add(mesh);
    cars.push({ mesh, speed: 12 + Math.random() * 8 });
  }
  return cars;
}
