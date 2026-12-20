export const CONFIG = {
  city: {
    gridCount: 5,       // 5x5 city blocks
    blockSize: 54,
    roadWidth: 16,
    sidewalkWidth: 4
  },
  player: {
    walkSpeed: 7.5,
    sprintSpeed: 13.5,
    jumpForce: 9.0,
    gravity: 22.0
  },
  vehicle: {
    maxSpeed: 52.0,
    reverseSpeed: 16.0,
    accel: 26.0,
    brake: 38.0,
    turnRate: 2.35,
    nitroBoost: 1.65
  },
  lighting: {
    day: {
      sky: 0x7ab8ff,
      fog: 0x99ccff,
      sunColor: 0xfff5e0,
      sunIntensity: 2.2,
      ambientIntensity: 0.85
    },
    sunset: {
      sky: 0xff8c5a,
      fog: 0xd97b66,
      sunColor: 0xffa652,
      sunIntensity: 1.8,
      ambientIntensity: 0.65
    },
    night: {
      sky: 0x0b1021,
      fog: 0x101830,
      sunColor: 0x6f8cff,
      sunIntensity: 0.55,
      ambientIntensity: 0.35
    }
  }
};
