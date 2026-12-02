export const staff = { x: -8.10, z: -11.87, width: .56, depth: .60 };

export function installReceptionist(scene, redraw) {
  let character;
  let disposed = false;
  const abort = new AbortController();
  document.addEventListener("portfolio-first-frame", () => {
    requestAnimationFrame(async () => {
      if (disposed) return;
      try {
        const { mountReceptionist } = await import("./receptionist-rig.jsx");
        if (!disposed) character = await mountReceptionist(scene, redraw);
        if (disposed) character?.dispose();
      } catch (error) {
        console.warn("Could not start the receptionist.", error);
      }
    });
  }, { once: true, signal: abort.signal });

  return {
    get ready() { return character?.ready ?? false; },
    update(camera, inReception, active, time, reducedMotion) {
      character?.update(camera, inReception, active, time, reducedMotion);
    },
    dispose() {
      disposed = true;
      abort.abort();
      character?.dispose();
    },
  };
}
