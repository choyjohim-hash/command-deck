const scene = document.querySelector(".room-scene");
const roomView = document.querySelector(".room-view");
const monitorLinks = [...scene.querySelectorAll("[data-screen]")];
const directory = document.querySelector(".screen-directory");
const cameraControls = document.querySelector(".room-controls");
const roomMenus = [...cameraControls.querySelectorAll("details")];
const panControls = [...cameraControls.querySelectorAll("[data-pan]")];
const surface = document.querySelector(".monitor-surface");
const content = surface.querySelector(".screen-content");
const back = surface.querySelector(".back-to-room");
const readingLinks = [...surface.querySelectorAll(".reading-navigation a")];
const quietMotion = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const tourEntry = document.querySelector("[data-enter-tour]");
const defaultView = 0.72;
let aim = defaultView;
let viewLeft = 0;
let drag;
let activeLink;
let returnFocus;
let sectionAnchor;
let pending;
let using3D;
let reading;

function fitOffset(offset, viewportSize, sceneSize) {
  return Math.max(Math.min(0, viewportSize - sceneSize), Math.min(offset, 0));
}

function cameraAt(x, y, magnification) {
  scene.style.setProperty("--camera-x", `${fitOffset(x, roomView.clientWidth, scene.offsetWidth * magnification)}px`);
  scene.style.setProperty("--camera-y", `${fitOffset(y, roomView.clientHeight, scene.offsetHeight * magnification)}px`);
  scene.style.setProperty("--camera-zoom", magnification);
}

function setView() {
  const width = roomView.clientWidth;
  const sceneWidth = scene.offsetWidth;
  viewLeft = fitOffset(width / 2 - aim * sceneWidth, width, sceneWidth);
  cameraAt(viewLeft, (roomView.clientHeight - scene.offsetHeight) * 0.5, 1);
  roomView.classList.toggle("can-pan", sceneWidth - width > 2);
  panControls[0].disabled = viewLeft > -1;
  panControls[1].disabled = viewLeft < width - sceneWidth + 1;
}

function look(direction) {
  const nextLeft = fitOffset(viewLeft - direction * roomView.clientWidth * 0.65,
    roomView.clientWidth, scene.offsetWidth);
  aim = (roomView.clientWidth / 2 - nextLeft) / scene.offsetWidth;
  setView();
}

function focusMonitor(link) {
  if (link.dataset.monitorSection) {
    link = monitorLinks.find((candidate) => candidate.hash === `#${link.dataset.monitorSection}`) || link;
  }
  const centreX = link.offsetLeft + link.offsetWidth / 2;
  const centreY = link.offsetTop + link.offsetHeight / 2;
  const zoom = Math.min(5, roomView.clientWidth * 0.91 / link.offsetWidth,
    roomView.clientHeight * 0.78 / link.offsetHeight);
  scene.style.setProperty("--camera-x", `${roomView.clientWidth / 2 - centreX * zoom}px`);
  scene.style.setProperty("--camera-y", `${roomView.clientHeight / 2 - centreY * zoom}px`);
  scene.style.setProperty("--camera-zoom", zoom);
  scene.classList.add("is-zoomed");
  link.classList.add("screen-selected");
  return {
    left: (roomView.clientWidth - link.offsetWidth * zoom) / 2,
    top: (roomView.clientHeight - link.offsetHeight * zoom) / 2,
    width: link.offsetWidth * zoom,
    height: link.offsetHeight * zoom
  };
}

function paintScreen({ id, left, top, width, height }) {
  if (activeLink?.hash !== `#${id}`) return;
  surface.dataset.monitorView = id;
  Object.assign(surface.style, {
    left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`
  });
  if (!surface.hidden) return;
  const section = document.getElementById(activeLink.dataset.monitorSection || id);
  if (!sectionAnchor) {
    sectionAnchor = document.createComment("Monitor section");
    section.before(sectionAnchor);
    content.append(section);
  }
  surface.setAttribute("aria-labelledby", section.getAttribute("aria-labelledby"));
  surface.hidden = false;
  content.scrollTop = 0;
  back.focus({ preventScroll: true });
}

function approachScreen() {
  const id = activeLink.hash.slice(1);
  reading = !root.classList.contains("deck-tour");
  surface.classList.toggle("reading-surface", reading);
  back.textContent = reading ? "Back to portfolio" : "Back to room";
  if (reading) {
    for (const link of readingLinks) {
      if (link.hash === activeLink.hash) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    scene.classList.add("is-zoomed");
    using3D = false;
    paintScreen({ id, left: 0, top: 0, width: 0, height: 0 });
    return;
  }
  using3D = !document.dispatchEvent(new CustomEvent("portfolio-monitor-open", {
    detail: { id }, cancelable: true
  }));
  scene.classList.add("is-zoomed");
  if (using3D) return;
  const position = focusMonitor(activeLink);
  pending = setTimeout(() => paintScreen({ id, ...position }), quietMotion.matches ? 0 : 460);
}

function leaveMonitor() {
  clearTimeout(pending);
  if (!activeLink) return;
  surface.hidden = true;
  if (sectionAnchor) {
    sectionAnchor.replaceWith(content.firstElementChild);
    sectionAnchor = null;
  }
  for (const link of monitorLinks) link.classList.remove("screen-selected");
  scene.classList.remove("is-zoomed");
  scene.inert = false;
  cameraControls.inert = false;
  document.querySelector(".portfolio-masthead").inert = false;
  document.querySelector(".portfolio-projects").inert = false;
  activeLink = null;
  setView();
  if (using3D) document.dispatchEvent(new Event("portfolio-monitor-close"));
  else (returnFocus?.closest(".monitor-surface") ? tourEntry : returnFocus)?.focus({ preventScroll: true });
}

function syncMonitor() {
  const link = monitorLinks.find((item) => item.hash === location.hash);
  if (link === activeLink) return;
  leaveMonitor();
  if (!link) return;
  activeLink = link;
  returnFocus = link;
  scene.inert = true;
  cameraControls.inert = true;
  document.querySelector(".portfolio-masthead").inert = true;
  document.querySelector(".portfolio-projects").inert = true;
  approachScreen();
}

function goBackToRoom() {
  if (!reading && history.state?.roomScreen) {
    history.back();
  } else {
    history.replaceState(null, "", location.href.split("#")[0]);
    syncMonitor();
  }
}

if (typeof ResizeObserver === "function") {
  document.documentElement.classList.add("room-ready");
  cameraControls.hidden = false;
  tourEntry.hidden = false;
  const tourLabel = tourEntry.querySelector("[data-tour-label]");
  let waitFor3D = matchMedia("(hover: hover) and (pointer: fine)").matches && "WebGL2RenderingContext" in window;
  let awaitingTour = false;
  function enterTour() {
    awaitingTour = false;
    root.classList.remove("tour-awaiting");
    tourEntry.removeAttribute("aria-busy");
    tourLabel.textContent = "Enter the 3D tour";
    root.classList.add("deck-tour");
    const entry = root.classList.contains("room-3d")
      ? roomView.querySelector(".enter-room") : directory.querySelector("summary");
    entry.focus({ preventScroll: true });
    document.dispatchEvent(new Event("portfolio-tour-enter"));
  }
  function finishTourLoad() {
    waitFor3D = false;
    if (awaitingTour) enterTour();
  }
  document.addEventListener("portfolio-first-frame", finishTourLoad);
  document.addEventListener("portfolio-3d-unavailable", finishTourLoad);
  tourEntry.addEventListener("click", () => {
    if (!waitFor3D) {
      enterTour();
      return;
    }
    if (awaitingTour) return;
    awaitingTour = true;
    tourEntry.setAttribute("aria-busy", "true");
    tourLabel.textContent = "Opening reception…";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (awaitingTour) root.classList.add("tour-awaiting");
    }));
  });
  document.querySelector("[data-exit-tour]").addEventListener("click", () => {
    root.classList.remove("deck-tour");
    for (const menu of roomMenus) menu.open = false;
    document.dispatchEvent(new Event("portfolio-tour-exit"));
    tourEntry.focus({ preventScroll: true });
  });
  for (const link of [...monitorLinks, ...document.querySelectorAll("[data-monitor-link]")]) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      for (const menu of roomMenus) menu.open = false;
      if (location.hash !== link.hash) history.pushState({ roomScreen: true }, "", link.hash);
      syncMonitor();
      returnFocus = link;
    });
  }
  for (const button of panControls) {
    button.addEventListener("click", () => look(Number(button.dataset.pan)));
  }
  cameraControls.querySelector("[data-reset-camera]").addEventListener("click", () => {
    aim = defaultView;
    setView();
  });
  roomView.addEventListener("pointerdown", (event) => {
    if (document.documentElement.classList.contains("room-3d")
      || !event.isPrimary || event.button !== 0 || event.target.closest("[data-screen]")
      || !roomView.classList.contains("can-pan") || activeLink) return;
    drag = { pointer: event.pointerId, start: event.clientX, left: viewLeft };
    roomView.setPointerCapture(event.pointerId);
    scene.classList.add("is-dragging");
  });
  roomView.addEventListener("pointermove", (event) => {
    if (drag?.pointer !== event.pointerId) return;
    const left = fitOffset(drag.left + event.clientX - drag.start, roomView.clientWidth, scene.offsetWidth);
    aim = (roomView.clientWidth / 2 - left) / scene.offsetWidth;
    setView();
  });
  roomView.addEventListener("lostpointercapture", () => {
    drag = undefined;
    scene.classList.remove("is-dragging");
  });
  roomView.addEventListener("focusin", (event) => {
    const link = event.target.closest("[data-screen]");
    if (!link || activeLink || !link.matches(":focus-visible")) return;
    const frame = roomView.getBoundingClientRect();
    const centre = link.offsetLeft + link.offsetWidth / 2;
    if (centre + viewLeft < 35 || centre + viewLeft > frame.width - 35) {
      aim = centre / scene.offsetWidth;
      setView();
    }
  });
  const layout = new ResizeObserver(() => {
    if (!activeLink) setView();
    else if (!using3D && !reading) {
      const position = focusMonitor(activeLink);
      if (!surface.hidden) paintScreen({ id: activeLink.hash.slice(1), ...position });
    }
  });
  layout.observe(roomView);
  setView();
  back.addEventListener("click", goBackToRoom);
  document.addEventListener("portfolio-screen-ready", (event) => paintScreen(event.detail));
  document.addEventListener("portfolio-3d-ready", () => {
    if (!activeLink || reading) return;
    clearTimeout(pending);
    surface.hidden = true;
    approachScreen();
  });
  document.addEventListener("portfolio-3d-unavailable", () => {
    if (!activeLink || !using3D) return;
    surface.hidden = true;
    approachScreen();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!activeLink) {
      const menu = roomMenus.find((item) => item.open);
      if (menu) {
        menu.open = false;
        menu.querySelector("summary").focus({ preventScroll: true });
      }
      return;
    }
    event.preventDefault();
    goBackToRoom();
  });
  window.addEventListener("popstate", syncMonitor);
  window.addEventListener("hashchange", syncMonitor);
  syncMonitor();
}
