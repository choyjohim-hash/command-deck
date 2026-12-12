(() => {
  const guide = document.querySelector("#campus");
  const film = document.querySelector("#campus-film");
  const route = document.querySelector("#campus-route");
  const instruments = document.querySelector("#instruments");
  const campus = ["bnq_UrrdERA", "Imperial Chemical Engineering · Student campus tour"];
  const labs = ["06uRGm7RRvk", "Imperial College London · Chemical Engineering facilities"];
  const plant = ["4J8EigmaAgE", "Grantham Institute · Carbon capture plant tour"];
  const stops = {
    outside: ["Campus forecourt", "Start outside and follow a sample from the laboratory to the control room. The walkable campus is an original 3D interpretation. The films and Imperial’s 360° tour show the real South Kensington facilities.", campus],
    reception: ["Visitor reception", "Walk through the glass doors on your left for the instrumentation lab. The doors straight ahead lead to the control room. In the film, look for the difference in scale between a laboratory instrument and a pilot plant.", labs],
    lab: ["Instrumentation lab", "Select an instrument on the bench or below. Each represents a different step in turning a physical sample into a measurement.", labs],
    deck: ["Process control room", "Look through the windows and compare the equipment outside with the symbols on the process overview. The operator desk, bench and local gauge share an optional T-101 training exercise. Imperial’s film shows its carbon capture facility.", plant],
    trophy: ["Project gallery", "Select an exhibit to see Joel’s work. Take the plant door at the far side of the gallery to follow the inspection walkway.", labs],
    plant: ["Pilot plant walk", "Start at the local level gauge. Follow the handrail past the pipe rack and turn right at the column bay. Compare the walk with Imperial’s footage of the absorber and regeneration system.", plant],
    lounge: ["Listening room", "A detour into the music behind Joel’s interest in acoustics. Open the flute case or listen to a track, then return to the lab to see how two sensors pick up vibrations in a pipe.", campus],
    pool: ["Terrace", "A recreational detour in the model. Use the ladder to swim or return through the terrace doors to rejoin the research route.", campus]
  };
  const notes = {
    "Flow measurement": "The two blue pickups sit on the same pipe. A vibration travelling along it can reach each pickup at a different time. Compare that delay across repeated runs before treating sound as evidence of flow. This bench illustrates the idea behind Joel’s acoustic work.",
    "Liquid chromatography": "Follow the tubing from the solvent bottles into the stack. A pump drives liquid through a column, where compounds separate. The detector records a signal over time. Retention time helps identify a peak, and a calibration relates its area to concentration.",
    "Automated sampling": "The gantry moves a sampling head over racks of vials. Each position needs a sample identity. If a vial is misplaced, even an accurate analyser can return a convincing result for the wrong sample."
  };
  const itinerary = ["outside","reception","lab","deck","trophy","plant"];
  let current = "outside";
  function button(parent, label, action) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  }
  function show(instrument) {
    const touring = document.documentElement.classList.contains("deck-tour");
    const stop = touring ? current : "outside";
    const [title, copy, [id, credit]] = stops[stop];
    guide.querySelector("h2").textContent = instrument || title;
    guide.querySelector("#campus-copy").textContent = notes[instrument] || copy;
    instruments.hidden = stop !== "lab";
    instruments.replaceChildren();
    if (stop === "lab") for (const name of Object.keys(notes)) {
      button(instruments, name, () => show(name)).setAttribute("aria-pressed", String(name === instrument));
    }
    film.replaceChildren();
    const watch = button(film, "▶  Play facility film", () => {
      const player = document.createElement("iframe");
      player.title = credit;
      player.allow = "autoplay; fullscreen; picture-in-picture";
      player.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
      film.replaceChildren(player);
    });
    watch.style.backgroundImage = "linear-gradient(0deg, #031119ce, transparent 70%), url(https://i.ytimg.com/vi/" + id + "/hqdefault.jpg)";
    guide.querySelector("#campus-credit").textContent = credit;
    guide.querySelector("#film-link").href = "https://www.youtube.com/watch?v=" + id;
    route.replaceChildren();
    const next = itinerary[itinerary.indexOf(stop)+1] || "outside";
    if (!touring) button(route, "Enter the 3D campus →", () => {
      guide.close();
      document.querySelector("[data-enter-tour]").click();
    });
    else if (document.documentElement.classList.contains("room-3d")) {
      button(route, "Walk to " + stops[next][0].toLowerCase() + " →", () => {
        guide.close();
        document.querySelector('[data-room-shortcut="' + next + '"]').click();
      });
    }
    if (!guide.open) guide.showModal();
    guide.scrollTop = 0;
  }
  document.addEventListener("campus-stop", e => { current = e.detail; });
  document.addEventListener("campus-equipment", e => show(e.detail));
  document.querySelectorAll("[data-campus]").forEach(b => b.onclick = () => show());
  guide.querySelector("#close-guide").onclick = () => guide.close();
  guide.addEventListener("close", () => film.replaceChildren());
})();
