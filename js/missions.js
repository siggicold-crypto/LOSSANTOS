import * as THREE from "three";

export class MissionManager {
  constructor(scene, onReward) {
    this.scene = scene;
    this.onReward = onReward;
    this.cash = 1250;
    this.index = 0;
    this.missions = [
      { title: "Downtown Dropoff", desc: "Reach the glowing yellow beacon at Plaza Ave.", pos: new THREE.Vector3(0, 0, 70), reward: 500 },
      { title: "Red Garage Run", desc: "Speed over to the Red Parking Garage checkpoint.", pos: new THREE.Vector3(-70, 0, 0), reward: 750 },
      { title: "Palm Boulevard", desc: "Deliver the package along Palm Boulevard.", pos: new THREE.Vector3(70, 0, -70), reward: 1000 },
      { title: "Midnight Express", desc: "Final stop: Downtown South Intersection.", pos: new THREE.Vector3(0, 0, -105), reward: 1500 }
    ];

    this.beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 26, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf5b942,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
      })
    );
    this.scene.add(this.beacon);
    this.updateBeacon();
  }

  get current() {
    return this.missions[this.index];
  }

  updateBeacon() {
    this.beacon.position.set(this.current.pos.x, 13, this.current.pos.z);
  }

  update(playerPos, titleEl, descEl, distEl) {
    this.beacon.rotation.y += 0.02;
    const dist = Math.hypot(playerPos.x - this.current.pos.x, playerPos.z - this.current.pos.z);
    titleEl.textContent = this.current.title;
    descEl.textContent = this.current.desc;
    distEl.textContent = `${Math.round(dist)}m away`;

    if (dist < 4.5) {
      this.cash += this.current.reward;
      this.onReward(this.cash);
      this.index = (this.index + 1) % this.missions.length;
      this.updateBeacon();
    }
  }
}
