export type SimSpeed = 1 | 10 | 30 | 60;

const WIB_OFFSET = 7 * 3600;

export function wibNowSec(): number {
  return (Date.now() / 1000 + WIB_OFFSET) % 86400;
}

const st = { speed: 1 as SimSpeed, baseSim: wibNowSec(), baseReal: Date.now() / 1000, live: true };

export function getSimSeconds(): number {
  if (st.live) return wibNowSec();
  const real = Date.now() / 1000;
  return (((st.baseSim + (real - st.baseReal) * st.speed) % 86400) + 86400) % 86400;
}

function rebase(sim: number) {
  st.baseSim = sim;
  st.baseReal = Date.now() / 1000;
}

export function setSpeed(speed: SimSpeed) {
  const now = getSimSeconds();
  st.live = false;
  st.speed = speed;
  rebase(now);
}

export function setSimTime(sec: number) {
  st.live = false;
  rebase(((sec % 86400) + 86400) % 86400);
}

export function goLive() {
  st.live = true;
  st.speed = 1;
  rebase(wibNowSec());
}

export function getSpeed(): SimSpeed {
  return st.speed;
}

export function isLive(): boolean {
  return st.live;
}
