import { BoxGeometry, MeshBasicMaterial, Mesh, AgXToneMapping, CurvePath, Euler, LineCurve3, PCFShadowMap, PerspectiveCamera, PointLight, PMREMGenerator, Quaternion, Raycaster, Vector2, Vector3, WebGLRenderer } from "three";
import { finishCampus, roomReflections } from "./cinema.js";
import { installLightField } from "./light-field.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { createRoom, deskPanel, obstacles, spawn } from "./space.js";
import { listeningRoom, loungeFurniture } from "./listening-room.js";
import { trophyRoom, trophyFurniture } from "./trophy-room.js";
import { basin, poolLadder, poolTerrace, terraceObstacles } from "./pool-terrace.js";
import { createPoolAudio } from "./pool-audio.js";
import { findWalkPath } from "./walk-path.js";
import { connectFluteKeys } from "./flute-voice.js";
import { makeArchitecturalRenderer } from "./render-quality.js";
import { lab, labFurniture } from "./research-lab.js";
import { reception, receptionFurniture } from "./reception.js";
import { installReceptionist } from "./receptionist.js";
import { forecourtFurniture, workshopEntrance } from "./workshop-entrance.js";
import { isPlantWalkable, plantWalk } from "./plant-walk.js";

export function startExperience() {
  const canvas = document.querySelector(".room-canvas");
  const ui = document.querySelector(".walk-controls");
  const enter = ui.querySelector(".enter-room");
  const ladderButton = ui.querySelector("[data-pool-ladder]");
  const touchControls = document.querySelector(".touch-tour-controls");
  const touchLadder = touchControls.querySelector("[data-touch-ladder]");
  const depthButton = touchControls.querySelector("[data-swim-depth]");
  const welcomeButton = touchControls.querySelector("[data-replay-welcome]");
  const coarseInput = matchMedia("(pointer: coarse), (hover: none)");
  const destinations = document.querySelector(".room-destinations");
  const shortcuts = Array.from(destinations.querySelectorAll("[data-room-shortcut]"));
  const roomName = document.querySelector("[data-room-name]");
  const roomGuide = document.querySelector("[data-room-guide]");
  const roomMenus = document.querySelectorAll(".room-menus details");
  const doorButtons = Array.from(document.querySelectorAll("[data-door-toggle]"));
  const soundtrack = document.querySelector(".soundtrack");
  const flutePanel = document.querySelector(".flute-player");
  const returnFlute = flutePanel.querySelector("[data-return-flute]");
  const playFluteNote = connectFluteKeys(flutePanel);
  const reticle = document.querySelector(".room-reticle");
  const targetLabel = document.querySelector(".room-target");
  const hint = document.querySelector(".room-play-hint");
  const root = document.documentElement;
  RectAreaLightUniformsLib.init();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const { scene, receptionScene, entranceScene, deckScene, plantScene, annexes, workshopSky, interactables, drawers, updateTank, updatePool, doors, flute, lid } = createRoom(() => { dirty = true; });
  const doorsByLocation = [
    { id: "lab", from: "reception", geometry: doors.lab, threshold: lab.threshold, axis: "x", across: "z", center: lab.center, room: lab },
    { id: "reception", geometry: doors.reception, threshold: reception.threshold, axis: "z", across: "x", center: reception.center, room: reception },
    { id: "outside", from: "reception", geometry: doors.outside, threshold: workshopEntrance.threshold, axis: "z", across: "x", center: workshopEntrance.center, room: workshopEntrance },
    { id: "lounge", geometry: doors.lounge, threshold: listeningRoom.threshold, axis: "z", across: "x", center: 0, room: listeningRoom },
    { id: "trophy", geometry: doors.trophy, threshold: trophyRoom.threshold, axis: "x", across: "z", center: trophyRoom.center, room: trophyRoom },
    { id: "plant", from: "trophy", geometry: doors.plant, threshold: plantWalk.threshold, axis: "z", across: "x", center: plantWalk.center, room: plantWalk },
    { id: "pool", geometry: doors.pool, threshold: poolTerrace.threshold, axis: "x", across: "z", center: poolTerrace.center, room: poolTerrace }
  ];
  for (const door of doorsByLocation) Object.assign(door, { open: false, progress: 0 });
  const doorFor = (id) => doorsByLocation.find((door) => door.id === id);
  function doorsToDeck(room) {
    const links = [];
    for (let door = doorFor(room); door; door = doorFor(door.from)) links.push(door);
    return links;
  }
  const camera = new PerspectiveCamera(56, 1, 0.055, 96);
  const tourEntry = workshopEntrance.entry;
  camera.position.set(tourEntry.x, tourEntry.y, tourEntry.z);
  camera.rotation.order = "YXZ";
  scene.add(camera);
  const heldFlute = flute.clone();
  heldFlute.position.set(0.05, -0.34, -1.11);
  heldFlute.rotation.set(0.31, -0.26, -0.11);
  heldFlute.scale.setScalar(0.24);
  heldFlute.visible = false;
  camera.add(heldFlute);
  const fluteLight = new PointLight(0xffe8fa, 0, 2.25);
  fluteLight.position.set(-0.37, 0.38, -0.38);
  camera.add(fluteLight);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.19;
  renderer.shadowMap.type = PCFShadowMap;
  let reflections;
  let architecturalRenderer;
  let firstFrame = false;
  let settledAt = 0;
  let sharpAfter = Infinity;
  let pixelRatioLimit = 1;
  let slowDraws = 0;
  let lastDraw = -Infinity;
  let upgradePending = false;
  let warmupTimer;
  let warmupIdle;
  const preparedDoorViews = new Set();
  let transitionUntil = 0;
  let restoreEffects = false;
  const localLights = [];
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!object.isLight || object.isHemisphereLight || object.parent === camera) return;
    const { x, z } = object.getWorldPosition(new Vector3());
    localLights.push({ object, room: roomAt(x, z) });
  });

  let yaw = tourEntry.yaw;
  let pitch = 0.035;
  let playing = false;
  let used = false;
  let pointer;
  let touchWalk = false;
  let lookGesture;
  let selected;
  let clickedDisplay;
  let station;
  let originalPose;
  let flight;
  let transferring = false;
  let dirty = true;
  const film = typeof CINEMA !== 'undefined' && CINEMA;

  if(film){
    finishCampus({scene,deckScene,receptionScene,entranceScene,plantScene,annexes},()=>{dirty=true});
    renderer.toneMappingExposure=1.28;
  }
  installLightField(scene,renderer,()=>{dirty=true;});
  const setProbe = film ? roomReflections(scene,()=>{dirty=true;}) : null;
  const receptionist = installReceptionist(receptionScene, () => { dirty = true; });
  let previousTime = 0;
  let previousWaterFrame = 0;
  let holdingFlute = false;
  let currentRoom;
  let swimming = false;
  const swimDepth = { from: poolLadder.water.y, to: poolLadder.water.y, progress: 1 };
  let swimPhase = 0;
  const poolAudio = createPoolAudio();
  const keys = new Set();
  const touchMoves = new Map();
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);
  const ray = new Raycaster();
  const cursor = new Vector2();
  const velocity = new Vector2();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, lower, upper) => Math.max(lower, Math.min(value, upper));
  const locked = () => document.pointerLockElement === canvas;
  const routeLook = new Quaternion();
  const heading = new Euler(0, 0, 0, "YXZ");

  function transferRoom(change) {
    if (motion.matches) {
      change();
      return;
    }
    transferring = true;
    root.classList.add("room-transfer");
    window.setTimeout(change, 225);
    window.setTimeout(() => {
      transferring = false;
      root.classList.remove("room-transfer");
    }, 520);
  }

  function aim(dx, dy) {
    settledAt = performance.now()+210;
    yaw -= dx * 0.0025;
    pitch = clamp(pitch - dy * 0.0025, -1.45, 1.45);
    dirty = true;
  }

  function updateCamera() {
    if (!flight && !station) camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld(true);
  }

  function screenPose(display) {
    const { id, w, h, angle, hologram } = display.userData.station;
    const vertical = Math.tan(camera.fov * Math.PI / 360);
    const showDesk = id === "telemetry" && canvas.clientWidth >= 820 && camera.aspect >= 1;
    const width = showDesk ? deskPanel.width : w;
    const height = showDesk ? deskPanel.height : h;
    const fit = Math.max(width / (2 * vertical * camera.aspect * 0.94), height / (2 * vertical * 0.82));
    const distance = hologram ? fit + .24 : angle ? Math.min(5.65, fit) : fit;
    const rotation = display.getWorldQuaternion(new Quaternion());
    const position = display.getWorldPosition(new Vector3())
      .add(new Vector3(0, 0, distance).applyQuaternion(rotation));
    return { position, rotation };
  }

  function flyTo(pose, duration, arrive, route) {
    flight = {
      start: performance.now(),
      duration: motion.matches ? 0 : duration,
      origin: { position: camera.position.clone(), rotation: camera.quaternion.clone() },
      destination: pose,
      arrive,
      route
    };
    root.classList.add("room-camera-moving");
    dirty = true;
  }

  function animateFlight(time) {
    const { origin, destination, start, duration, arrive, route } = flight;
    if (route?.doors.some((door) => door.progress < 1)) {
      flight.start = time;
      return;
    }
    const progress = duration ? clamp((time - start) / duration, 0, 1) : 1;
    const eased = progress * progress * (3 - 2 * progress);
    if (route && progress < 1) {
      camera.position.copy(route.path.getPoint(eased));
      const ahead = route.path.getPoint(Math.min(1, eased + 1.7 / route.length));
      const dx = camera.position.x - ahead.x;
      const dz = camera.position.z - ahead.z;
      const lookYaw = route.ladderYaw !== undefined && Math.hypot(dx, dz) < 0.22
        ? route.ladderYaw : Math.atan2(dx, dz);
      routeLook.setFromEuler(heading.set(0.03, lookYaw, 0));
      const weight = clamp(progress / 0.21, 0, 1);
      const arrival = clamp((progress - 0.73) / 0.27, 0, 1);
      camera.quaternion.slerpQuaternions(origin.rotation, routeLook, weight * weight * (3 - 2 * weight));
      camera.quaternion.slerp(destination.rotation, arrival * arrival * (3 - 2 * arrival));
      updateRoomLabel();
    } else {
      camera.position.lerpVectors(origin.position, destination.position, eased);
      camera.quaternion.slerpQuaternions(origin.rotation, destination.rotation, eased);
    }
    if (progress === 1) {
      flight = undefined;
      root.classList.remove("room-camera-moving");
      arrive();
    }
    dirty = true;
  }

  function presentScreen() {
    if (!station) return;
    updateCamera();
    const { id, w, h, hologram } = station.userData.station;
    const depth = hologram ? .24 : 0;
    const upper = station.localToWorld(new Vector3(-w / 2, h / 2, depth)).project(camera);
    const lower = station.localToWorld(new Vector3(w / 2, -h / 2, depth)).project(camera);
    document.dispatchEvent(new CustomEvent("portfolio-screen-ready", {
      detail: {
        id, hologram,
        left: (upper.x + 1) * canvas.clientWidth / 2,
        top: (1 - upper.y) * canvas.clientHeight / 2,
        width: (lower.x - upper.x) * canvas.clientWidth / 2,
        height: (upper.y - lower.y) * canvas.clientHeight / 2
      }
    }));
  }

  function chooseAt(position) {
    updateCamera();
    ray.setFromCamera(position, camera);
    return ray.intersectObjects(interactables, false).find(({ object, point, distance }) => {
      if (object.userData.instrument) return currentRoom === "lab" && distance < 8;
      if (object.userData.inspection) return currentRoom === "plant" && distance < 3.5;
      if (object.userData.ladder) return currentRoom === "pool" && distance < 4.1;
      if (swimming) return false;
      if (object.userData.door) return distance <= 4.2;
      if (object.userData.drawer && distance > 7.5) return false;
      if (object.userData.flute && distance > 8.4) return false;
      const targetRoom = roomAt(point.x, point.z);
      return doorsByLocation.every(({ id, threshold, axis, across, center, geometry }) => {
        if (targetRoom === currentRoom || (id !== targetRoom && id !== currentRoom)) return true;
        const viewerSide = camera.position[axis] - threshold;
        const objectSide = point[axis] - threshold;
        if (viewerSide * objectSide >= 0) return true;
        const fraction = viewerSide / (viewerSide - objectSide);
        const crossing = camera.position[across] + (point[across] - camera.position[across]) * fraction;
        return geometry.allowsPassage(crossing - center);
      });
    })?.object;
  }

  function targetTitle(object) {
    const data = object?.userData;
    if (data?.instrument) return data.instrument;
    if (data?.inspection) return data.inspection;
    if (data?.door) return doorFor(data.door).open ? "Close door" : "Open door";
    if (data?.ladder) return swimming ? "Climb out" : "Climb in";
    if (data?.drawer) return `${data.drawer.open ? "Close" : "Open"} ${data.drawer.title} drawer`;
    if (data?.flute) return "Pick up platinum flute";
    if (data?.exhibit) return data.exhibit.title;
    return data?.station?.title ?? data?.control?.title ?? data?.music?.title ?? "";
  }

  function highlight(object) {
    const title = targetTitle(object);
    const next = title ? object : undefined;
    targetLabel.textContent = title;
    if (next === selected) return;
    selected?.userData.frame?.color.setHex(0x29423f);
    const previousControl = selected?.userData.control;
    previousControl?.mount.color.setHex(previousControl.restColor ?? 0x354e61);
    next?.userData.frame?.color.setHex(0xb7fcff);
    next?.userData.control?.mount.color.setHex(0x96e4f1);
    selected = next;
    targetLabel.hidden = !selected || !playing || touchWalk;
    reticle.classList.toggle("has-target", !!selected);
    canvas.style.cursor = playing && !touchWalk ? "none" : selected ? "pointer" : "";
    dirty = true;
  }

  function pointFor(event) {
    const rect = canvas.getBoundingClientRect();
    return cursor.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
  }

  function openScreen(object) {
    const station = object?.userData.station;
    if (!station) return;
    clickedDisplay = object;
    try {
      document.querySelector(`.room-scene [href="#${station.id}"]`).click();
    } finally {
      clickedDisplay = undefined;
    }
  }

  function activate(object) {
    if (holdingFlute) return;
    if (object?.userData.ladder) climbLadder();
    if (object?.userData.ladder || swimming) return;
    const drawer = object?.userData.drawer;
    if (drawer) {
      drawer.open = !drawer.open;
      highlight(object);
      dirty = true;
      return;
    }
    if (object?.userData.instrument) {
      setPlaying(false);
      if (locked()) document.exitPointerLock();
      document.dispatchEvent(new CustomEvent("campus-equipment", { detail: object.userData.instrument }));
      return;
    }
    if (object?.userData.inspection) {
      setPlaying(false);
      if (locked()) document.exitPointerLock();
      if (object.userData.gauge) document.dispatchEvent(new CustomEvent("tank-command", { detail: "inspect" }));
      document.dispatchEvent(new Event("shift-open"));
      return;
    }
    if (object?.userData.exhibit) {
      setPlaying(false);
      if (locked()) document.exitPointerLock();
      document.dispatchEvent(new CustomEvent("portfolio-exhibit-open", { detail: object.userData.exhibit.id }));
      return;
    }
    if (object?.userData.door) {
      toggleDoor(doorFor(object.userData.door));
      return;
    }
    if (object?.userData.flute) {
      setHoldingFlute(true);
      return;
    }
    const music = object?.userData.music;
    if (music) {
      if (music.action === "load" || !soundtrack.querySelector('input').files.length) {
        setPlaying(false);
        if (locked()) document.exitPointerLock();
        soundtrack.open = true;
        soundtrack.querySelector('input').focus({ preventScroll: true });
      } else {
        document.dispatchEvent(new CustomEvent("room-soundtrack-command", { detail: music.action }));
        music.cap.position.z = music.rest - 0.028;
        dirty = true;
        setTimeout(() => {
          music.cap.position.z = music.rest;
          dirty = true;
        }, 120);
      }
      return;
    }
    const control = object?.userData.control;
    if (control) {
      if (!control.switch) {
        control.actuator.position.z = control.pressDepth - 0.024;
        setTimeout(() => { control.actuator.position.z = control.pressDepth; dirty = true; }, 115);
      }
      document.dispatchEvent(new CustomEvent("tank-command", { detail: control.action }));
      if (!station && !control.keepView) document.querySelector('.room-scene [href="#telemetry"]').click();
    } else if (!station) {
      openScreen(object);
    }
  }

  function setPlaying(enabled) {
    playing = enabled;
    root.classList.toggle("room-walking", enabled);
    ui.hidden = enabled;
    reticle.hidden = !enabled || touchWalk;
    touchControls.hidden = !enabled || !touchWalk;
    hint.hidden = !enabled;
    targetLabel.hidden = !enabled || touchWalk || !selected;
    canvas.style.cursor = enabled && !touchWalk ? "none" : "";
    if (!enabled) {
      releaseInput();
      highlight();
    }
    syncPoolControls();
    dirty = true;
  }

  function setHoldingFlute(held) {
    holdingFlute = held;
    if (held) {
      setPlaying(false);
      if (locked()) document.exitPointerLock();
      soundtrack.open = false;
      flutePanel.querySelector("[data-flute-status]").textContent = "";
    }
    flutePanel.hidden = !held;
    root.classList.toggle("holding-flute", held);
    flute.visible = !held;
    heldFlute.visible = held;
    fluteLight.intensity = held ? 8 : 0;
    (held ? returnFlute : canvas).focus({ preventScroll: true });
    dirty = true;
  }

  returnFlute.addEventListener("click", () => setHoldingFlute(false));
  ladderButton.addEventListener("click", climbLadder);
  touchLadder.addEventListener("click", climbLadder);
  touchControls.querySelector("[data-pause-walk]").addEventListener("click", () => {
    setPlaying(false);
    enter.focus({ preventScroll: true });
  });
  welcomeButton.addEventListener("click", () => receptionist.replay());
  depthButton.addEventListener("click", () => changeSwimDepth(swimDepth.to === poolLadder.water.y));

  for (const button of touchControls.querySelectorAll("[data-move]")) {
    button.addEventListener("pointerdown", (event) => {
      if (!playing || flight || event.button !== 0) return;
      event.preventDefault();
      touchMoves.set(event.pointerId, button.dataset.move);
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("lostpointercapture", (event) => touchMoves.delete(event.pointerId));
  }

  function syncPoolControls() {
    ladderButton.hidden = currentRoom !== "pool";
    ladderButton.textContent = swimming ? "Climb out" : "Climb in";
    enter.textContent = swimming ? "Swim" : used ? "Resume walk" : "Walk around";
    depthButton.hidden = !swimming;
    depthButton.textContent = swimDepth.to === poolLadder.water.y ? "Dive" : "Surface";
    touchLadder.hidden = !swimming;
    hint.textContent = touchWalk ? "Hold an arrow to move · Drag to look · Tap an object to use it" : swimming
      ? "WASD to swim · C to dive · Space to surface · E at ladder · Esc to pause"
      : currentRoom === "pool" ? "WASD to walk · Aim and click the ladder, or press E nearby · Esc to pause"
      : currentRoom === "reception" ? "WASD to move · Aim and click · E to replay welcome at desk · Esc to pause"
      : "WASD to move · Mouse or Shift + arrows to look · Click or Enter to use · Esc to pause";
    if (currentRoom === "pool") roomGuide.textContent = swimming
      ? "Select Swim to move. Use the ladder to get out."
      : "Use the ladder to climb into the pool.";
  }

  function changeSwimDepth(dive) {
    const depth = dive ? -0.74 : poolLadder.water.y;
    if (flight || depth === swimDepth.to) return;
    swimDepth.from = camera.position.y;
    swimDepth.to = depth;
    swimDepth.progress = 0;
    syncPoolControls();
  }

  function setSwimming(enabled) {
    swimming = enabled;
    swimDepth.from = swimDepth.to = poolLadder.water.y;
    swimDepth.progress = 1;
    swimPhase = 0;
    root.classList.toggle("pool-swimming", enabled);
    root.classList.toggle("pool-submerged", enabled && camera.position.y < basin.waterY);
    if (!enabled) poolAudio.update(false, false);
    syncPoolControls();
  }

  function climbLadder() {
    if (currentRoom !== "pool" || flight || station || transferring) return;
    poolAudio.unlock();
    const point = ({ x, y, z }) => new Vector3(x, y, z);
    const entering = !swimming;
    const deck = point(poolLadder.deck);
    const water = point(poolLadder.water);
    const top = point(poolLadder.top);
    const bottom = point(poolLadder.bottom);
    const start = camera.position.clone();
    const path = entering ? findWalkPath(start, deck, isWalkable) : new CurvePath();
    if (!path) return;
    const steps = entering ? [deck, top, bottom, water] : [start, water, bottom, top, deck];
    for (let i = 1; i < steps.length; i += 1) {
      if (steps[i - 1].distanceToSquared(steps[i]) > 0.00001) path.add(new LineCurve3(steps[i - 1], steps[i]));
    }
    const length = path.getLength();
    const ladderYaw = entering ? 0 : Math.PI;
    const rotation = new Quaternion().setFromEuler(heading.set(entering ? -0.075 : 0.025, ladderYaw, 0));
    for (const menu of roomMenus) menu.open = false;
    releaseInput();
    flyTo({ position: steps.at(-1), rotation }, Math.max(1180, length * 330), () => {
      yaw = ladderYaw;
      pitch = entering ? -0.075 : 0.025;
      setSwimming(entering);
      if (!playing) enter.focus({ preventScroll: true });
    }, { path, length, doors: [], ladderYaw });
  }

  enter.addEventListener("click", (event) => {
    if (flight || station || transferring) return;
    if (currentRoom === "pool") poolAudio.unlock();
    for (const menu of roomMenus) menu.open = false;
    used = true;
    touchWalk = event.pointerType === "touch" || event.pointerType === "pen" || coarseInput.matches;
    if (!touchWalk && event.detail) {
      try {
        canvas.requestPointerLock?.()?.catch(() => {});
      } catch {
        // Mouse and keyboard look also work without pointer lock.
      }
    }
    setPlaying(true);
    canvas.focus({ preventScroll: true });
  });
  document.addEventListener("pointerlockchange", () => {
    if (touchWalk) return;
    pointer = undefined;
    setPlaying(locked());
  });
  document.addEventListener("pointerlockerror", () => {
    if (playing) setPlaying(true);
  });
  document.addEventListener("portfolio-monitor-overlay", () => {
    setPlaying(false);
    if (locked()) document.exitPointerLock();
  });
  document.addEventListener("portfolio-monitor-open", (event) => {
    if (!root.classList.contains("room-3d")) return;
    const display = clickedDisplay?.userData.station.id === event.detail.id
      ? clickedDisplay : interactables.find((mesh) => mesh.userData.station?.id === event.detail.id);
    if (!display) return;
    if (holdingFlute) setHoldingFlute(false);
    event.preventDefault();
    setPlaying(false);
    if (locked()) document.exitPointerLock();
    if (!originalPose) {
      originalPose = { position: camera.position.clone(), rotation: camera.quaternion.clone() };
    }
    station = display;
    const remote = roomAt(camera.position.x, camera.position.z) !== "deck";
    if (remote) transferRoom(() => {
      if (station !== display) return;
      const pose = screenPose(display);
      camera.position.copy(pose.position);
      camera.quaternion.copy(pose.rotation);
      presentScreen();
      dirty = true;
    });
    else flyTo(screenPose(display), 540, presentScreen);
  });
  document.addEventListener("portfolio-monitor-close", () => {
    if (!originalPose) return;
    station = undefined;
    const remote = roomAt(originalPose.position.x, originalPose.position.z) !== "deck";
    const restoreFocus = () => {
      originalPose = undefined;
      enter.focus({ preventScroll: true });
    };
    if (remote && !transferring) transferRoom(() => {
      camera.position.copy(originalPose.position);
      camera.quaternion.copy(originalPose.rotation);
      dirty = true;
      restoreFocus();
    });
    else flyTo(originalPose, 470, restoreFocus);
  });
  document.addEventListener("mousemove", (event) => {
    if (locked() && playing) aim(event.movementX, event.movementY);
  });
  window.addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return;
    if (flight?.route?.ladderYaw !== undefined) return;
    if (event.code === "Escape" && flight?.route) {
      flight = undefined;
      root.classList.remove("room-camera-moving");
      const view = heading.setFromQuaternion(camera.quaternion);
      yaw = view.y;
      pitch = view.x;
      updateRoomLabel();
      enter.focus({ preventScroll: true });
      dirty = true;
      return;
    }
    if (holdingFlute) {
      if (event.key === "Escape") setHoldingFlute(false);
      if (!event.repeat && /^[1-8]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        playFluteNote(Number(event.key) - 1);
      }
      return;
    }
    if (event.code === "KeyE" && !event.repeat && currentRoom === "pool" && !soundtrack.open && root.classList.contains("deck-tour")) {
      const ladder = swimming ? poolLadder.water : poolLadder.deck;
      if (Math.hypot(camera.position.x - ladder.x, camera.position.z - ladder.z) < 1.6) climbLadder();
      return;
    }
    if (!playing) return;
    if (event.code === "KeyE" && !event.repeat && !flight && currentRoom === "reception"
      && !event.ctrlKey && !event.altKey && !event.metaKey && receptionist.replay()) {
      event.preventDefault();
      return;
    }
    if (event.code === "KeyE" && !event.repeat && !flight && selected?.userData.drawer) {
      event.preventDefault();
      activate(selected);
      return;
    }
    if (event.code === "Escape" && !locked()) {
      setPlaying(false);
      enter.focus();
    } else if (event.code === "Enter" && !event.repeat && !flight) {
      event.preventDefault();
      activate(selected);
    } else if (event.shiftKey && event.code.startsWith("Arrow") && !flight) {
      event.preventDefault();
      aim(44 * (Number(event.code === "ArrowRight") - Number(event.code === "ArrowLeft")),
        44 * (Number(event.code === "ArrowDown") - Number(event.code === "ArrowUp")));
    } else if (swimming && (event.code === "Space" || event.code === "KeyC")) {
      event.preventDefault();
      changeSwimDepth(event.code === "KeyC");
    } else if (movementKeys.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  function releaseInput() {
    keys.clear();
    touchMoves.clear();
    velocity.set(0, 0);
    pointer = undefined;
    lookGesture = undefined;
  }
  window.addEventListener("blur", releaseInput);
  document.addEventListener("visibilitychange", releaseInput);

  const canPoint = () => !flight && !transferring && (!station || station.userData.station.id === "telemetry");
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !canPoint()) return;
    if (event.pointerType !== "mouse") {
      if (lookGesture) return;
      lookGesture = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if (event.isPrimary) activate(chooseAt(playing && !touchWalk ? cursor.set(0, 0) : pointFor(event)));
  });
  canvas.addEventListener("pointermove", (event) => {
    if (locked() || !canPoint()) return;
    if (event.pointerType !== "mouse") {
      if (lookGesture?.id !== event.pointerId) return;
      const dx = event.clientX - lookGesture.x;
      const dy = event.clientY - lookGesture.y;
      lookGesture.distance += Math.hypot(dx, dy);
      lookGesture.x = event.clientX;
      lookGesture.y = event.clientY;
      if (playing && lookGesture.distance >= 8) aim(dx * 2.1, dy * 2.1);
      return;
    }
    if (playing) {
      if (pointer) aim(event.clientX - pointer.x, event.clientY - pointer.y);
      pointer = { x: event.clientX, y: event.clientY };
    } else {
      highlight(chooseAt(pointFor(event)));
    }
  });
  canvas.addEventListener("pointerup", (event) => {
    if (lookGesture?.id === event.pointerId && lookGesture.distance < 8 && canPoint()) {
      activate(chooseAt(pointFor(event)));
    }
  });
  canvas.addEventListener("lostpointercapture", (event) => {
    if (lookGesture?.id === event.pointerId) lookGesture = undefined;
  });
  document.addEventListener("tank-state", (event) => {
    if (!root.classList.contains("room-3d")) return;
    updateTank(event.detail);
    // Keep the model current everywhere without redrawing unseen instruments.
    if (currentRoom === "deck" || currentRoom === "plant" || station ||
        doorsByLocation.some(door=>door.progress>0 &&
          ((door.from??"deck")==="deck" && currentRoom===door.id ||
            door.id==="plant" && currentRoom==="trophy"))) dirty=true;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = undefined;
    if (!playing) highlight();
  });

  function turnAtEdge(seconds) {
    const rect = canvas.getBoundingClientRect();
    const edge = 24;
    const strength = (value, size) => Math.min(1, Math.max(0, (value - size + edge) / edge))
      - Math.min(1, Math.max(0, (edge - value) / edge));
    const horizontal = strength(pointer.x - rect.left, rect.width);
    const vertical = strength(pointer.y - rect.top, rect.height);
    if (horizontal || vertical) aim(horizontal * seconds * 480, vertical * seconds * 340);
  }

  function roomAt(x, z) {
    if (x > trophyRoom.threshold && z < plantWalk.threshold) return "plant";
    if (z < workshopEntrance.threshold) return "outside";
    if (z < reception.threshold) return x > lab.threshold ? "lab" : "reception";
    if (x < poolTerrace.threshold) return "pool";
    if (x > trophyRoom.threshold) return "trophy";
    return z > listeningRoom.threshold ? "lounge" : "deck";
  }

  function isWalkable(x, z, routeDoors = []) {
    const position = { x, z };
    const roomId = roomAt(x, z);
    const furniture = {
      lab: labFurniture, outside: forecourtFurniture, reception: receptionFurniture, trophy: trophyFurniture,
      lounge: loungeFurniture, pool: terraceObstacles, deck: obstacles,
    }[roomId] ?? [];
    const occupied = furniture.some((item) => Math.abs(x - item.x) < item.width / 2 + 0.32
      && Math.abs(z - item.z) < item.depth / 2 + 0.32);
    if (occupied) return false;
    for (const door of doorsByLocation) {
      const { id, from = "deck", threshold, axis, across, center, geometry, room } = door;
      if (roomId !== from && roomId !== id) continue;
      if (Math.abs(position[axis] - threshold) >= 0.43) continue;
      const offset = position[across] - center;
      if (Math.abs(offset) >= room.doorHalfWidth - 0.12 || (!routeDoors.includes(door) && !geometry.allowsPassage(offset))) return false;
    }
    if (roomId === "plant") return isPlantWalkable(x, z);
    if (roomId === "trophy" && z <= plantWalk.threshold + .36) return isPlantWalkable(x, z);
    if (roomId === "trophy") return x < trophyRoom.end - 0.4 && Math.abs(z - trophyRoom.center) < trophyRoom.halfWidth - 0.36;
    if (roomId === "lounge") return z < listeningRoom.end - 0.4 && Math.abs(x) < listeningRoom.halfWidth - 0.36;
    if (roomId === "pool") return x > poolTerrace.end + 0.37 && z > poolTerrace.minZ + 0.36 && z < poolTerrace.maxZ - 0.36;
    if (roomId === "lab") return x < 7.06 && z > -17.70 && z < -9.65;
    if (roomId === "reception") return x > reception.center - reception.halfWidth + .36;
    if (roomId === "outside") return z > workshopEntrance.end + .42
      && Math.abs(x - workshopEntrance.center) < workshopEntrance.halfWidth - .42;
    return true;
  }

  function updateRoomLabel() {
    const room = roomAt(camera.position.x, camera.position.z);
    if (room !== currentRoom) {
      currentRoom = room;
      const guides = {
        reception: "Glass doors on the left lead to the instrumentation lab.",
        lab: "Select the analyser, sampling robot or flow loop to explore the equipment.",
        outside: "Start at the glass doors or open the field guide for a guided walk.",
        deck: "Look through the process window, then visit the operator consoles.",
        lounge: "Pick up the flute or use the soundtrack panel.",
        trophy: "Explore the exhibits or take the plant door out to the inspection walk.",
        plant: "Click the gauge on your left to log a reading, then follow the walkway.",
        pool: "Walk around the pool or head back through the terrace door."
      };
      for (const button of shortcuts) {
        if (button.dataset.roomShortcut === room) {
          button.setAttribute("aria-current", "location");
          roomName.textContent = button.textContent;
        } else button.removeAttribute("aria-current");
      }
      roomGuide.textContent = guides[room];
      document.dispatchEvent(new CustomEvent("campus-stop", { detail: room }));
      syncPoolControls();
      prepareFullLighting();
    }
    for (const button of doorButtons) {
      const { id, from = "deck", axis, across, threshold, center } = doorFor(button.dataset.doorToggle);
      button.hidden = (room !== id && room !== from)
        || Math.abs(camera.position[axis] - threshold) > 3.45 || Math.abs(camera.position[across] - center) > 3.5;
    }
  }

  function setDoorOpen(door, open) {
    door.open = open;
    const button = doorButtons.find((item) => item.dataset.doorToggle === door.id);
    button.setAttribute("aria-pressed", String(open));
    button.textContent = `${open ? "Close" : "Open"} ${door.id === "pool" ? "terrace" : door.id} door`;
    dirty = true;
  }

  function toggleDoor(door) {
    const { axis, across, threshold, center, room, open } = door;
    const inDoorway = Math.abs(camera.position[axis] - threshold) < 0.6
      && Math.abs(camera.position[across] - center) < room.doorHalfWidth;
    if (open && inDoorway) return;
    setDoorOpen(door, !open);
  }

  for (const button of doorButtons) button.addEventListener("click", () => toggleDoor(doorFor(button.dataset.doorToggle)));
  document.addEventListener("portfolio-tour-exit", () => {
    setPlaying(false);
    if (locked()) document.exitPointerLock();
    if (swimming) setSwimming(false);
    yaw = tourEntry.yaw;
    pitch = 0.035;
    camera.position.set(tourEntry.x, tourEntry.y, tourEntry.z);
    updateRoomLabel();
    highlight();
    dirty = true;
  });
  for (const button of shortcuts) {
    button.addEventListener("click", () => {
      if (flight || station || playing || holdingFlute || transferring || swimming) return;
      const room = button.dataset.roomShortcut;
      if (room === currentRoom) return;
      const door = doorFor(room);
      const entry = door ? door.room.entry : spawn;
      const destination = new Vector3(entry.x, entry.y, entry.z);
      const from = doorsToDeck(currentRoom);
      const to = doorsToDeck(room);
      const routeDoors = [...from.filter(link => !to.includes(link)), ...to.filter(link => !from.includes(link))];
      const path = findWalkPath(camera.position.clone(), destination, (x, z) => isWalkable(x, z, routeDoors));
      if (!path) return;
      for (const menu of roomMenus) menu.open = false;
      for (const routeDoor of routeDoors) setDoorOpen(routeDoor, true);
      const viewYaw = { lab: lab.entry.yaw, reception: reception.entry.yaw, outside: workshopEntrance.entry.yaw, trophy: -Math.PI / 2,
        lounge: Math.PI, pool: Math.PI / 2, plant: .58, deck: spawn.yaw }[room];
      const rotation = new Quaternion().setFromEuler(heading.set(0.03, viewYaw, 0));
      const length = path.getLength();
      flyTo({ position: destination, rotation }, Math.max(1150, length * 220), () => {
        yaw = viewYaw;
        pitch = 0.03;
        updateRoomLabel();
        highlight();
        button.focus({ preventScroll: true });
      }, { path, length, doors: routeDoors });
    });
  }

  function moveSwimDepth(seconds, depthSeconds) {
    const ascending = swimDepth.to > swimDepth.from;
    swimDepth.progress = motion.matches ? 1 : Math.min(1, swimDepth.progress + depthSeconds / (ascending ? 1.03 : 1.24));
    const progress = swimDepth.progress;
    const ease = progress * progress * (3 - 2 * progress);
    const center = swimDepth.from + (swimDepth.to - swimDepth.from) * ease;
    // Fade the bob when beginning a depth change so reversing remains smooth.
    const stroke = Math.min(1, velocity.length() / 1.8);
    swimPhase += seconds * (3.2 + stroke * 2.1);
    const amplitude = (center < basin.waterY ? 0.012 : 0.025) + stroke * 0.024;
    const bob = motion.matches ? 0 : Math.sin(swimPhase) * amplitude * ease;
    camera.position.y = center + bob;
  }

  function move(seconds, depthSeconds) {
    const held = [...touchMoves.values()];
    const down = (key, arrow) => keys.has(key) || keys.has(arrow) || held.includes(key);
    const forward = Number(down("KeyW", "ArrowUp")) - Number(down("KeyS", "ArrowDown"));
    const side = Number(down("KeyD", "ArrowRight")) - Number(down("KeyA", "ArrowLeft"));
    const speed = (swimming ? 1.8 : 3.35) / Math.max(1, Math.hypot(forward, side));
    const targetX = (side * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const targetZ = -(side * Math.sin(yaw) + forward * Math.cos(yaw)) * speed;
    const blend = motion.matches ? 1 : 1 - Math.exp(-seconds * 16);
    velocity.x += (targetX - velocity.x) * blend;
    velocity.y += (targetZ - velocity.y) * blend;
    if (!forward && !side && !swimming && velocity.lengthSq() < 0.0025) {
      velocity.set(0, 0);
      return;
    }
    const x = camera.position.x + velocity.x * seconds;
    const z = camera.position.z + velocity.y * seconds;
    if (swimming) {
      camera.position.x = clamp(x, basin.x - basin.width / 2 + 0.24, basin.x + basin.width / 2 - 0.24);
      camera.position.z = clamp(z, basin.z - basin.depth / 2 + 0.24, basin.z + basin.depth / 2 - 0.24);
      moveSwimDepth(seconds, depthSeconds);
    } else {
      if (isWalkable(x, camera.position.z)) camera.position.x = x;
      if (isWalkable(camera.position.x, z)) camera.position.z = z;
      updateRoomLabel();
    }
    dirty = true;
  }

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = Math.min(90, Math.max(53, 360 / Math.PI * Math.atan(.36 / camera.aspect)));
    camera.updateProjectionMatrix();
    const pixelBudget = coarseInput.matches ? 1_650_000 : architecturalRenderer ? (film?4_800_000:2_800_000) : 3_400_000;
    const ratio = Math.max(1, Math.min(pixelRatioLimit, Math.sqrt(pixelBudget / (width * height))));
    renderer.setDrawingBufferSize(width, height, ratio);
    architecturalRenderer?.resize(width, height, ratio);
    if (station) {
      const pose = screenPose(station);
      if (flight) flight.destination = pose;
      else {
        camera.position.copy(pose.position);
        camera.quaternion.copy(pose.rotation);
        presentScreen();
      }
    }
    dirty = true;
  };
  canvas.hidden = false;
  new ResizeObserver(resize).observe(canvas);
  resize();
  updateCamera();
  ui.hidden = false;
  root.classList.add("room-3d");
  destinations.hidden = false;
  updateRoomLabel();
  function prepareDoorView() {
    if (warmupTimer !== undefined || warmupIdle !== undefined) return;
    const room = currentRoom;
    let group = room === "reception" ? deckScene : undefined;
    if (room === "trophy" && !doorFor("plant").open) group = plantScene;
    if (room === "deck") {
      let nearest = 6;
      for (const door of doorsByLocation) {
        const annex = annexes[door.id];
        if (!annex || door.open || preparedDoorViews.has(annex)) continue;
        const distance = Math.hypot(camera.position[door.axis] - door.threshold, camera.position[door.across] - door.center);
        if (distance >= nearest) continue;
        nearest = distance;
        group = annex;
      }
    }
    if (!group || group.visible || preparedDoorViews.has(group)) return;
    const textures = new Set();
    group.traverse(({ material }) => {
      for (const surface of Array.isArray(material) ? material : [material]) {
        if (!surface) continue;
        for (const value of Object.values(surface)) if (value?.isTexture) textures.add(value);
      }
    });
    const pending = [...textures];
    let cursor = 0;
    let compiled = false;
    const started = performance.now();
    function schedule() {
      if (window.requestIdleCallback) warmupIdle = window.requestIdleCallback(warm);
      else warmupTimer = window.setTimeout(warm, 35);
    }
    function warm(deadline) {
      warmupTimer = warmupIdle = undefined;
      if (!root.classList.contains("deck-tour") || currentRoom !== room || group.visible) return;
      if (deadline?.timeRemaining() < 4 || flight || transferring || performance.now() < transitionUntil
        || doorsByLocation.some((door) => door.progress !== Number(door.open))) {
        schedule();
        return;
      }
      // Compile with the viewer's current lighting, matching the view through the doorway.
      if (!compiled && (room !== "reception" || receptionist.ready || performance.now() - started > 700)) {
        compiled = true;
        renderer.compileAsync(group, camera, scene).catch(() => {});
      }
      for (let i = 0; i < 2 && cursor < pending.length; i++, cursor++) {
        const texture = pending[cursor];
        if (texture.image && texture.version > 0) renderer.initTexture(texture);
      }
      if (compiled && cursor === pending.length) preparedDoorViews.add(group);
      else schedule();
    }
    schedule();
  }

  function prepareFullLighting() {
    if (architecturalRenderer || upgradePending || currentRoom === "outside"
      || !root.classList.contains("deck-tour")) return;
    upgradePending = true;
    function finishLighting() {
      if (currentRoom === "outside" || !root.classList.contains("deck-tour") || !root.classList.contains("room-3d")) {
        upgradePending = false;
        return;
      }
      if (flight || transferring || performance.now() < transitionUntil
        || doorsByLocation.some((door) => door.progress !== Number(door.open))) {
        window.setTimeout(finishLighting, 350);
        return;
      }
      if(!film) reflections = makeReflections(renderer, scene);
      renderer.shadowMap.enabled = true;
      architecturalRenderer = makeArchitecturalRenderer(renderer, scene, camera, coarseInput.matches);
      dirty = true;
      resize();
    }
    window.setTimeout(() => {
      if (window.requestIdleCallback) window.requestIdleCallback(finishLighting, { timeout: 1500 });
      else finishLighting();
    }, 450);
  }
  document.addEventListener("portfolio-tour-enter", () => {
    dirty = true;
    prepareFullLighting();
  });

  renderer.setAnimationLoop((time) => {

    const frameSeconds = (time - (previousTime || time)) / 1000;
    const elapsed = Math.min(0.05, frameSeconds);
    previousTime = time;
    let movingDoor = false;
    for (const door of doorsByLocation) {
      const target = Number(door.open);
      if (door.progress === target) continue;
      movingDoor = true;
      const step = motion.matches ? 1 : Math.min(frameSeconds, .10) * 3.6;
      door.progress += clamp(target - door.progress, -step, step);
      door.geometry.setProgress(door.progress);
      dirty = true;
    }
    if (flight) animateFlight(time);
    let drawerSettled = false;
    for (const state of drawers) {
      const target = Number(state.open);
      if (state.progress === target) continue;
      const step = motion.matches ? 1 : Math.min(frameSeconds, 0.2) * 2.6;
      state.progress += clamp(target - state.progress, -step, step);
      const slide = state.progress ** 2 * (3 - 2 * state.progress);
      state.drawer.position.z = state.z + state.depth * 0.84 * slide;
      drawerSettled ||= state.progress === target;
      dirty = true;
    }
    if (drawerSettled) scene.traverse((object) => {
      if (object.isLight && object.castShadow) object.shadow.needsUpdate = true;
    });
    const lidTarget = holdingFlute ? -1.17 : 0;
    if (lid.rotation.x !== lidTarget) {
      const step = motion.matches ? 1.17 : elapsed * 5;
      lid.rotation.x += clamp(lidTarget - lid.rotation.x, -step, step);
      dirty = true;
    }
    if (playing && !flight && (keys.size || touchMoves.size || velocity.lengthSq() || swimming)) move(elapsed, Math.min(0.25, frameSeconds));
    const poolVisible = root.classList.contains("deck-tour");
    if (poolVisible && !movingDoor && !flight && !transferring) {
      if (time >= sharpAfter) {
        sharpAfter = Infinity;
        // Keep startup light, then use a crisp buffer even on high-DPI displays.
        pixelRatioLimit = Math.min(coarseInput.matches ? 1.65 : 2, Math.max(1.25, devicePixelRatio));
        resize();
      } else if (playing && time - lastDraw <= frameSeconds * 1000 + 1) {
        const slow = frameSeconds > .034 && frameSeconds < 1;
        slowDraws = slow ? slowDraws + 1 : Math.max(0, slowDraws - 2);
        if (slowDraws >= 6 && renderer.getPixelRatio() > 1) {
          pixelRatioLimit = Math.max(1, renderer.getPixelRatio() - .25);
          slowDraws = 0;
          resize();
        }
      } else slowDraws = 0;
    }
    const inReception = currentRoom === "reception";
    const atEntrance = inReception || currentRoom === "outside" || currentRoom === "lab";
    receptionist.update(camera.position, atEntrance, poolVisible && inReception && !flight, time, motion.matches);
    welcomeButton.hidden = !receptionist.canReplay;
    const underwater = swimming && camera.position.y < basin.waterY;
    if (swimming) root.classList.toggle("pool-submerged", underwater);
    if (poolVisible && time - previousWaterFrame >= (swimming ? 24 : 44)
      && (currentRoom === "pool" || flight?.route?.doors.some((door) => door.id === "pool"))) {
      const stroke = updatePool(time / 1000, swimming ? camera.position : undefined, motion.matches, yaw);
      poolAudio.update(swimming && !document.hidden, underwater, stroke);
      previousWaterFrame = time;
      if (!motion.matches) dirty = true;
    }
    if (swimming && !poolVisible) poolAudio.update(false, false);
    if (playing && !flight && !locked() && pointer) turnAtEdge(elapsed);
    if (movingDoor || flight || transferring) {
      transitionUntil = time + 240;
      restoreEffects = true;
    } else if (restoreEffects && time >= transitionUntil) {
      restoreEffects = false;
      dirty = true;
    }
    const warming = !firstFrame && root.classList.contains("tour-awaiting");
    if (settledAt && time >= settledAt) {
      settledAt = 0;
      dirty = true;
    }
    if (!dirty || (!poolVisible && !flight && !station && !warming)) return;
    if (playing && !touchWalk && !flight) highlight(chooseAt(cursor.set(0, 0)));
    updateCamera();
    const receptionDoor = doorFor("reception");
    deckScene.visible = !atEntrance || !!station || receptionDoor.progress > 0;
    const plantDoorOpen = doorFor("plant").progress > 0;
    const onPlantWalk = currentRoom === "plant" || (currentRoom === "trophy" && plantDoorOpen);
    plantScene.visible = deckScene.visible && (currentRoom === "deck" || onPlantWalk || !!station);
    entranceScene.visible = atEntrance || (currentRoom === "deck" && receptionDoor.progress > 0
      && Math.abs(camera.position.z - receptionDoor.threshold) < 4.5);
    doors.outside.frame.visible = entranceScene.visible;
    for (const [room, group] of Object.entries(annexes)) {
      group.visible = currentRoom === room || (currentRoom === "deck" && doorFor(room).progress > 0)
        || (room === "trophy" && currentRoom === "plant");
    }
    doors.plant.frame.visible = annexes.trophy.visible;
    workshopSky.visible = entranceScene.visible || annexes.pool.visible;
    const litRoom = station ? "deck" : currentRoom;
    setProbe?.(litRoom);
    for (const { object, room } of localLights) {
      if (object.userData.plantWalkLight) object.visible = onPlantWalk;
      else if (object.userData.plantLight) object.visible = plantScene.visible;
      else object.visible = room === litRoom || (currentRoom === "plant" && room === "trophy")
        || (atEntrance && (room === "reception" || room === "outside" || room === "lab"));
    }
    renderer.shadowMap.enabled = !!architecturalRenderer || (inReception && receptionist.ready);
    dirty = false;

    if (architecturalRenderer) {
      const active = playing && (velocity.lengthSq() > .0001 || keys.size || touchMoves.size || lookGesture);
      if (active || receptionist.speaking) settledAt = time + 180;
      architecturalRenderer.render(active || settledAt > time, currentRoom, restoreEffects);
    }
    else renderer.render(scene, camera);
    lastDraw = time;
    if (!firstFrame) {
      firstFrame = true;
      sharpAfter = time + 380;

      document.dispatchEvent(new Event("portfolio-first-frame"));
    }
    if (poolVisible && !restoreEffects && !coarseInput.matches) prepareDoorView();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) poolAudio.update(false, false);
  });
  canvas.addEventListener("webglcontextlost", () => {
    renderer.setAnimationLoop(null);
    if (warmupTimer !== undefined) window.clearTimeout(warmupTimer);
    if (warmupIdle !== undefined) window.cancelIdleCallback(warmupIdle);
    receptionist.dispose();
    setProbe?.dispose();
    reflections?.dispose();
    architecturalRenderer?.dispose();
    setPlaying(false);
    if (swimming) setSwimming(false);
    poolAudio.close();
    if (holdingFlute) setHoldingFlute(false);
    if (locked()) document.exitPointerLock();
    root.classList.remove("room-3d");
    root.classList.remove("room-camera-moving");
    canvas.hidden = true;
    ui.hidden = true;
    destinations.hidden = true;
    for (const button of doorButtons) button.hidden = true;
    roomName.textContent = "Command deck";
    roomGuide.textContent = "Choose a monitor to explore.";
    root.classList.remove("in-trophy-room", "in-listening-room");
    document.dispatchEvent(new Event("portfolio-3d-unavailable"));
  }, { once: true });
  document.dispatchEvent(new Event("portfolio-3d-ready"));
}

function makeReflections(renderer, scene) {
  const environment = new RoomEnvironment();
  // Reflect the warm ceiling strips and cool glazing as elongated light sources.
  for (const m of environment.children) {
    if(m.isPointLight)m.intensity*=.56;
    if(m.isMesh && m.material?.emissive?.getHex()){
      m.material.emissive.multiplyScalar(.55);
    }
  }
  function card(x,y,z,w,h,d,color,brightness){
    const mat=new MeshBasicMaterial({color});
    mat.color.multiplyScalar(brightness);
    const mesh=new Mesh(new BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z);
    environment.add(mesh);
  }
  for(const z of [-5,-2,1,4])card(0,3.35,z,6.5,.04,.14,0xffc58d,11);
  for(const z of [-4,-2,0,2,4])card(5,1.32,z,.04,3.14,1.82,0x9bcff6,1.6);
  card(-4.1,1.1,1,.03,3.6,.18,0xffb566,8);
  const generator = new PMREMGenerator(renderer);
  try {
    const map = generator.fromScene(environment, 0.012, 0.1, 75, { size: 128 });
    scene.environment = map.texture;
    scene.environmentIntensity = 0.25;
    return map;
  } catch {
    return undefined;
  } finally {
    environment.dispose();
    generator.dispose();
  }
}
