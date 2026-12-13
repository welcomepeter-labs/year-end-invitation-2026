const opening = document.querySelector(".opening");
const theater = document.querySelector(".theater");
const winter = document.querySelector(".winter");
const letter = document.querySelector(".letter");
const title = document.querySelector("#letter-title");
const directions = document.querySelector("#directions");
const introActions = document.querySelector(".intro-actions");
const pause = document.querySelector("#pause");
const skip = document.querySelector("#skip");
const replay = document.querySelector("#replay");
const performers = document.querySelector(".performers");
const horse = document.querySelector(".horse");
const ram = document.querySelector(".ram");
const horseFrames = [...horse.querySelectorAll("img")];
const ramFrames = [...ram.querySelectorAll("img")];
const baton = performers.querySelector(".baton");
const gallop = document.querySelector(".gallop");
const gallopBaton = gallop.querySelector(".baton");
const gallopFrames = [...gallop.querySelectorAll("img")];
const snow = document.querySelector(".snow");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const timing = {
  horseSettles: 2.75,
  ramEnters: 1.18,
  handoff: 3.15,
  turn: 3.48,
  run: 3.85,
  end: 5.67,
};

let state = "ready";
let duration = 0;
let previousTime;
let animationFrame;
let assetsReady = false;
let width = opening.clientWidth;
let height = opening.clientHeight;

function clamp(value) {
  return Math.max(0, Math.min(value, 1));
}

function progress(time, from, to) {
  return clamp((time - from) / (to - from));
}

function mix(from, to, amount) {
  return from + (to - from) * amount;
}

function smooth(amount) {
  return amount * amount * (3 - 2 * amount);
}

function position(element, x, y) {
  element.style.setProperty("--x", x + "px");
  element.style.setProperty("--y", y + "px");
}

function pose(animal, x, y, size, tilt) {
  position(animal, x, y);
  animal.style.setProperty("--width", size + "px");
  animal.style.setProperty("--tilt", tilt + "deg");
}

function showSprite(frames, frame) {
  if (!frames[frame].hidden) return;
  frames.forEach((sprite, index) => { sprite.hidden = index !== frame; });
}

function walkFrame(frames, stride, moving) {
  const walkingPoses = frames.length - 1;
  showSprite(frames, moving ? 1 + Math.floor(stride * walkingPoses) % walkingPoses : 0);
}

function render(time) {
  const narrow = width < 660;
  const horseSize = width * (narrow ? .41 : .31);
  const ramSize = horseSize * .60;
  const ground = height * (narrow ? .75 : .81);
  const mouth = ground - horseSize * .26;
  const handoffLength = width * (narrow ? .084 : .068);
  const horseStep = progress(time, 0, timing.horseSettles);
  const ramStep = progress(time, timing.ramEnters, timing.handoff);
  const turn = smooth(progress(time, timing.turn, timing.run + .12));
  const approach = progress(time, timing.run, timing.end);
  const depth = (Math.pow(9, approach) - 1) / 8;

  const horseX = width * mix(-.09, .455, 1 - Math.pow(1 - horseStep, 1.5))
    - width * .025 * smooth(progress(time, timing.handoff, timing.run));
  const ramMeet = width * .455 + handoffLength;
  const ramX = mix(width * 1.05, ramMeet, smooth(ramStep));
  const horseStride = (horseX + width * .09) / (horseSize * .46);
  const ramStride = (width * 1.05 - ramX) / (ramSize * .56);
  const horseWalking = horseStep < .97;
  const ramWalking = ramStep > 0 && ramStep < .96;
  const horseBob = Math.sin(horseStride * Math.PI * 4) * Number(horseWalking);
  const ramBob = Math.sin(ramStride * Math.PI * 4) * Number(ramWalking);
  const horseLift = horseBob * horseSize * .011;
  const ramLift = ramBob * ramSize * .015;
  const horseAngle = horseBob * .8;
  const ramAngle = ramBob * 1.3;

  pose(horse, horseX, mouth + horseLift, horseSize, horseAngle);
  pose(ram, ramX, mouth + ramLift, ramSize, ramAngle - turn * 4);
  walkFrame(horseFrames, horseStride, horseWalking);
  walkFrame(ramFrames, ramStride, ramWalking);
  const horseOpacity = 1 - smooth(progress(time, timing.run + .3, timing.end - .32));
  horse.style.opacity = String(horseOpacity);
  ram.style.setProperty("--face", String(mix(1, .48, turn)));
  ram.style.opacity = String(1 - turn * .96);
  performers.style.setProperty("--ground-y", ground + "px");
  performers.style.setProperty("--horse-shadow-x", horseX - horseSize * .54 + "px");
  performers.style.setProperty("--horse-shadow-size", horseSize * .74 + "px");
  performers.style.setProperty("--horse-shadow-alpha", String(horseOpacity));
  performers.style.setProperty("--ram-shadow-x", ramX + ramSize * .49 + "px");
  performers.style.setProperty("--ram-shadow-size", ramSize * .71 + "px");
  performers.style.setProperty("--ram-shadow-alpha", String(1 - turn));

  const ramHasBaton = time >= timing.handoff;
  position(baton, ramHasBaton ? ramX : horseX, mouth + (ramHasBaton ? ramLift : horseLift));
  baton.style.setProperty("--length", handoffLength + "px");
  baton.style.setProperty("--thickness", Math.max(3, handoffLength * .12) + "px");
  baton.style.setProperty("--angle", (ramHasBaton ? ramAngle - turn * 3 : horseAngle) + "deg");
  baton.style.setProperty("--slide", ramHasBaton ? "-100%" : "0%");
  baton.style.setProperty("--pivot", ramHasBaton ? "100%" : "0%");
  baton.style.setProperty("--face", ramHasBaton ? String(mix(1, .58, turn)) : "1");
  baton.style.opacity = String(1 - turn);

  const running = time >= timing.run - .13;
  gallop.hidden = !running;
  if (running) {
    const runSize = mix(ramSize * .63, Math.max(width * .89, height * .96), depth);
    const stride = Math.max(0, time - timing.run) * mix(7, 10, approach);
    const frame = Math.floor(stride) % gallopFrames.length;
    const bounce = Math.sin(stride * Math.PI / 2) * runSize * .047;
    const sway = Math.sin(stride * Math.PI / 4) * runSize * .022;
    const distanceY = mouth + ramSize * .14;
    const foregroundY = height * .79;
    position(gallop, mix(ramMeet, width * .5, smooth(approach)) + sway, mix(distanceY, foregroundY, depth) + bounce);
    gallop.style.setProperty("--width", runSize + "px");
    gallop.style.opacity = String(smooth(progress(time, timing.run - .13, timing.run + .12)));
    showSprite(gallopFrames, frame);
    position(gallopBaton, runSize * .5, runSize * .446);
    gallopBaton.style.setProperty("--length", runSize * .62 + "px");
    gallopBaton.style.setProperty("--thickness", Math.max(3, runSize * .055) + "px");
    gallopBaton.style.setProperty("--angle", Math.sin(stride * Math.PI / 2) * 5 + "deg");
  }

  winter.style.setProperty("--camera-scale", String(1 + depth * .21));
  theater.style.setProperty("--rush", String(smooth(progress(time, timing.end - .17, timing.end))));
}

function revealLetter(focusTitle = false) {
  cancelAnimationFrame(animationFrame);
  const moveFocus = focusTitle || introActions.contains(document.activeElement);
  state = "open";
  opening.classList.remove("is-playing", "is-intro");
  performers.hidden = true;
  gallop.hidden = true;
  introActions.hidden = true;
  letter.hidden = false;
  if (directions) directions.hidden = false;
  replay.hidden = !assetsReady;
  letter.classList.add("revealing");
  winter.style.removeProperty("--camera-scale");
  theater.style.removeProperty("--rush");
  if (moveFocus) title.focus({ preventScroll: true });
}

function tick(timestamp) {
  if (previousTime !== undefined) duration += (timestamp - previousTime) / 1000;
  previousTime = timestamp;
  render(Math.min(duration, timing.end));
  if (duration >= timing.end) revealLetter();
  else animationFrame = requestAnimationFrame(tick);
}

function play() {
  state = "playing";
  previousTime = undefined;
  pause.textContent = "일시 정지";
  opening.classList.add("is-playing");
  animationFrame = requestAnimationFrame(tick);
}

function prepareIntro() {
  opening.classList.add("is-intro");
  letter.hidden = true;
  if (directions) directions.hidden = true;
  replay.hidden = true;
  pause.hidden = !assetsReady;
  introActions.hidden = false;
}

function startIntro(focusControls = false) {
  duration = 0;
  prepareIntro();
  letter.classList.remove("revealing");
  performers.hidden = false;
  render(0);
  play();
  if (focusControls) skip.focus({ preventScroll: true });
}

function buildSnow() {
  for (let index = 0; index < 28; index += 1) {
    const particle = document.createElement("i");
    particle.className = "flake";
    particle.style.setProperty("--left", (index * 43 % 99) + "%");
    particle.style.setProperty("--size", (1 + index % 4) + "px");
    particle.style.setProperty("--opacity", String(.27 + (index % 7) * .075));
    particle.style.setProperty("--duration", (6 + index % 6) + "s");
    particle.style.setProperty("--delay", (-index * 2.43) + "s");
    particle.style.setProperty("--drift", (18 + index % 5 * 12) + "px");
    snow.append(particle);
  }
}

pause.addEventListener("click", () => {
  if (state === "paused") {
    play();
    return;
  }
  cancelAnimationFrame(animationFrame);
  state = "paused";
  pause.textContent = "재생 계속";
  opening.classList.remove("is-playing");
});
skip.addEventListener("click", () => revealLetter(true));
replay.addEventListener("click", () => {
  opening.scrollIntoView({ block: "start" });
  startIntro(true);
});

document.querySelector(".masthead").addEventListener("click", (event) => {
  if (event.target.closest("a") && state !== "open") revealLetter();
});
reducedMotion.addEventListener("change", (event) => {
  if (event.matches && state !== "open") revealLetter();
});
new ResizeObserver(() => {
  width = opening.clientWidth;
  height = opening.clientHeight;
  if (state === "paused" || state === "playing") render(duration);
}).observe(opening);

const winterAsset = new Image();
winterAsset.src = new URL("assets/winter.webp", document.currentScript.src);
const pictureAssets = [winterAsset, ...horseFrames, ...ramFrames, ...gallopFrames];
const directVisit = reducedMotion.matches || location.hash === "#directions";
if (!directVisit) prepareIntro();
else state = "open";

buildSnow();
Promise.all(pictureAssets.map((picture) => picture.decode())).then(() => {
  assetsReady = true;
  if (state === "ready") startIntro();
  else replay.hidden = false;
}).catch(() => {
  if (state === "ready") revealLetter();
});

const carol = document.querySelector("#carol");
const carolToggle = document.querySelector("#carol-toggle");
const carolLabel = document.querySelector("#carol-label");
let waitingForFirstPlay = true;

function syncCarolButton() {
  const playing = !carol.paused;
  if (playing) waitingForFirstPlay = false;
  carolToggle.setAttribute("aria-pressed", String(playing));
  carolLabel.textContent = playing ? "캐럴 끄기" : "캐럴 켜기";
}

async function playCarol() {
  if (carol.error) carol.load();
  try {
    await carol.play();
  } catch (error) {
    if (error.name === "AbortError" || error.name === "NotAllowedError") return;
    carolLabel.textContent = "캐럴 다시 시도";
  }
}

carol.addEventListener("play", syncCarolButton);
carol.addEventListener("pause", syncCarolButton);
carol.addEventListener("error", () => {
  syncCarolButton();
  carolLabel.textContent = "캐럴 다시 시도";
});
carolToggle.addEventListener("click", () => {
  if (carol.paused) playCarol();
  else carol.pause();
});
document.addEventListener("click", (event) => {
  if (waitingForFirstPlay && !carolToggle.contains(event.target)) playCarol();
});
syncCarolButton();
carolToggle.hidden = false;
