// Global constants. All coordinates are in "logical" pixels on a 960x540 stage.
export const W = 960;
export const H = 540;

export const PITCH = { L: 90, R: 870, T: 150, B: 490, CY: 320 };
export const GOAL = { H: 140, D: 38, POST: 5 };

export const RULES = { DURATION: 120, GOALS_TO_WIN: 3, GOAL_PAUSE: 2.3, COUNTDOWN: 3 };

export const PHYS = {
  RUN: 178,
  SPRINT: 252,
  ACCEL: 12,
  BALL_R: 10,
  FRIC: 1.0,          // ball ground drag (1/s)
  REST: 0.72,         // wall restitution
  MAX_BALL: 720,
  SHOT: 580,
  KICK_RANGE: 36,
  PICK_RANGE: 25,
  LUNGE_T: 0.26,
  LUNGE_SPEED: 340,
  TACKLE_CD: 1.0,
  TACKLE_RANGE: 38,
  RECOVER: 0.3,
  STAMINA_DRAIN: 28,
  STAMINA_REGEN: 17,
};

// AI parameters. The AI uses the same Player physics; only decision quality differs.
export const DIFFICULTY = {
  easy:   { label: 'EASY',   speed: 0.74, react: 0.34, aimErr: 0.40, power: 0.60, tackleRate: 0.25, sprint: false, predict: false, defend: false, mistake: 0.14, range: 230, coinMult: 1 },
  medium: { label: 'MEDIUM', speed: 0.90, react: 0.16, aimErr: 0.15, power: 0.85, tackleRate: 0.55, sprint: true,  predict: false, defend: 'half', mistake: 0.03, range: 320, keeper: 0.7, coinMult: 1.5 },
  hard:   { label: 'HARD',   speed: 1.00, react: 0.06, aimErr: 0.04, power: 1.00, tackleRate: 1.00, sprint: true,  predict: true,  defend: true,  mistake: 0,    range: 360, keeper: 1, coinMult: 2 },
};
