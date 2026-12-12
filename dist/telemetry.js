(() => {
  const monitor = document.querySelector("#telemetry");
  const controls = monitor.querySelector(".tank-controls");
  const diagnostics = document.querySelector("#ot-diagnostics");
  const plots = [monitor, diagnostics].map(section => section.querySelector(".trend canvas"));
  const diagnosticsOutput = {
    level: diagnostics.querySelector("[data-diagnostics-level]"),
    reported: diagnostics.querySelector("[data-diagnostics-reported]"),
    age: diagnostics.querySelector("[data-diagnostics-age]"),
    setpoint: diagnostics.querySelector("[data-diagnostics-setpoint]"),
    status: diagnostics.querySelector("[data-diagnostics-status]"),
    hold: diagnostics.querySelector("[data-diagnostics-hold]"),
  };
  const indicator = monitor.querySelector("#indicator");
  const status = monitor.querySelector("#telemetry-status");
  const output = {
    setpoint: monitor.querySelector("#tank-setpoint"),
    level: monitor.querySelector("#tank-level"),
    reported: monitor.querySelector("#tank-reported")
  };
  const buttons = [...document.querySelectorAll("#telemetry [data-tank-action], #ot-diagnostics [data-tank-action]")];
  const dialog = document.querySelector("#shift");
  const field = id => document.getElementById(id);
  plots.push(dialog.querySelector("canvas"));
  const handoff = new URLSearchParams(location.search).get("shift") === "55";
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(handoff ? "deck-handoff" : "deck-shift-v1"));
    sessionStorage.removeItem("deck-handoff");
  } catch { /* Storage is optional. */ }
  let tank = TankModel.restore(saved?.tank);
  let samples = saved?.samples || [tank.snapshot()];
  function persist() {
    try {
      sessionStorage.setItem("deck-shift-v1", JSON.stringify({ tank: tank.save(), samples }));
    } catch { /* Keep the in-memory session available. */ }
  }
  window.addEventListener("pagehide", persist);
  const samplePeriod = 0.2;
  const duration = 30;
  const count = Math.round(duration / samplePeriod);
  let history;
  function rebuildHistory() {
    history = samples.slice(-count - 1);
    if (history.length === 1) history.unshift(history[0]);
  }
  function startIncident(replay) {
    hideCsv();
    last = performance.now();
    tank = new TankModel();
    samples = [tank.snapshot()];
    tank.command("sensor");
    tank.command("raise");
    if (replay) {
      for (let i = 0; i < 25; i++) {
        tank.step(samplePeriod);
        samples.push(tank.snapshot());
      }
    }
    rebuildHistory();
    publish();
    persist();
  }
  if (handoff) window.history.replaceState(null, "", location.pathname);
  rebuildHistory();

  function drawTrend(canvas) {
    const bounds = canvas.getBoundingClientRect();
    const context = canvas.getContext("2d");
    if (!context || bounds.width < 70 || bounds.height < 40) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * scale);
    const height = Math.round(bounds.height * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    const plot = { left: 25, top: 8, right: bounds.width - 7, bottom: bounds.height - 17 };
    const x = (index) => plot.left + (plot.right - plot.left) * (count + 1 - history.length + index) / count;
    const y = (level) => plot.bottom - (plot.bottom - plot.top) * level / 100;
    context.font = "10px Consolas, monospace";
    context.textBaseline = "middle";

    for (const level of [30, 50, 75]) {
      const alarmThreshold = level === 30 || level === 75;
      context.strokeStyle = alarmThreshold ? "#ac744a" : "#2a4256";
      context.fillStyle = alarmThreshold ? "#f2c29e" : "#a3b8cc";
      context.setLineDash(alarmThreshold ? [3, 4] : []);
      context.beginPath();
      context.moveTo(plot.left, y(level));
      context.lineTo(plot.right, y(level));
      context.stroke();
      context.fillText(String(level), 3, y(level));
    }
    context.setLineDash([]);
    context.fillStyle = "#a3b8cc";
    context.fillText("−30 s", plot.left, plot.bottom + 11);
    context.fillText("Now", plot.right - 18, plot.bottom + 11);

    function trace(key, colour, dash, stepped = false) {
      context.strokeStyle = colour;
      context.setLineDash(dash);
      context.beginPath();
      context.moveTo(x(0), y(history[0][key]));
      for (let i = 1; i < history.length; i += 1) {
        if (stepped) context.lineTo(x(i), y(history[i - 1][key]));
        context.lineTo(x(i), y(history[i][key]));
      }
      context.stroke();
    }
    context.lineWidth = 1.4;
    trace("setpoint", "#d1a4ff", [4, 3], true);
    trace("level", "#9ae6ee", []);
    trace("reported", "#ffcb79", [2, 3]);
    context.setLineDash([]);
  }

  function drawTrends() {
    for (const plot of plots) drawTrend(plot);
  }

  function publish() {
    output.setpoint.value = `${tank.setpoint}%`;
    output.level.value = `${tank.level.toFixed(1)}%`;
    output.reported.value = `${tank.reported.toFixed(1)}%`;
    monitor.dataset.state = tank.sensorHeld ? "stale" : "normal";
    const alarms = [...tank.alarms];
    const hasUnacknowledged = alarms.some(([, acknowledged]) => !acknowledged);
    monitor.dataset.alarm = hasUnacknowledged ? "active" : alarms.length ? "acknowledged" : "clear";
    const label = tank.sensorHeld ? "Sensor held" : tank.running ? "Running" : "Paused";
    if (indicator.textContent !== label) indicator.textContent = label;
    const alarmText = alarms.length
      ? alarms.map(([name, acknowledged]) => acknowledged ? `${name} · acknowledged` : name).join(" / ")
      : "No active alarms";
    if (status.textContent !== alarmText) status.textContent = alarmText;
    diagnostics.dataset.state = monitor.dataset.state;
    diagnosticsOutput.level.value = output.level.value;
    diagnosticsOutput.reported.value = output.reported.value;
    diagnosticsOutput.age.value = `${tank.reportAge.toFixed(1)} s`;
    diagnosticsOutput.setpoint.value = output.setpoint.value;
    const signal = tank.alarms.has("Stale reading") ? "Stale signal" : tank.sensorHeld ? "Signal held" : "Signal live";
    if (diagnosticsOutput.status.textContent !== signal) diagnosticsOutput.status.textContent = signal;
    const holdText = tank.sensorHeld ? "Release signal" : "Hold signal";
    if (diagnosticsOutput.hold.textContent !== holdText) diagnosticsOutput.hold.textContent = holdText;
    for (const button of buttons) {
      if (button.dataset.tankAction === "run") button.setAttribute("aria-pressed", String(tank.running));
      if (button.dataset.tankAction === "sensor") button.setAttribute("aria-pressed", String(tank.sensorHeld));
    }
    renderShift(alarmText, hasUnacknowledged);
    drawTrends();
    document.dispatchEvent(new CustomEvent("tank-state", {
      detail: { inlet: tank.inlet, outlet: tank.outlet, running: tank.running, sensorHeld: tank.sensorHeld, reportAge: tank.reportAge, alarm: monitor.dataset.alarm,
        label: alarmText, setpoint: tank.setpoint, level: tank.level, reported: tank.reported, history }
    }));
  }

  let renderedEvent;
  function renderShift(alarmText, unacked) {
    const chip = document.querySelector(".shift-chip");
    chip.textContent = "T-101 · " + tank.reported.toFixed(1) + "%" + (tank.alarms.size ? " ⚠" : "");
    chip.classList.toggle("warning", tank.alarms.size > 0);
    monitor.querySelector('[data-tank-action="sensor"]').textContent = tank.sensorHeld ? "Restore signal" : "Hold sensor";
    monitor.querySelector('[data-tank-action="run"]').textContent = tank.running ? "Pause flow" : "Resume flow";
    if (!dialog.open) return;
    const readout = dialog.querySelector(".shift-status");
    if (readout.textContent !== alarmText) readout.textContent = alarmText;
    readout.classList.toggle("warning", tank.alarms.size > 0);
    field("sp").textContent = output.setpoint.value;
    field("pv").textContent = output.reported.value;
    field("age").textContent = diagnosticsOutput.age.value;
    field("local").textContent = output.level.value;
    field("inlet").textContent = tank.inlet.toFixed(2) + " L/s";
    field("outlet").textContent = tank.outlet.toFixed(2) + " L/s";
    field("inventory").setAttribute("y", 145 - tank.level * 1.3);
    field("inventory").setAttribute("height", tank.level * 1.3);
    field("target-line").setAttribute("d", "M147 " + (145 - tank.setpoint * 1.3) + " h106");
    const action = name => dialog.querySelector('[data-tank-action="' + name + '"]');
    action("acknowledge").disabled = !unacked;
    action("lower").disabled = tank.setpoint <= 20;
    action("raise").disabled = tank.setpoint >= 90;
    action("run").textContent = tank.running ? "Pause flow" : "Resume flow";
    action("load").textContent = tank.load ? "Restore demand · 5 L/s" : "Raise demand · 8 L/s";
    action("sensor").textContent = tank.sensorHeld ? "Restore reporting" : "Freeze reporting";
    let advice = "Raise the target or change outlet demand. Watch the local level follow the difference between the flows.";
    if (tank.sensorHeld) {
      advice = "Check the local gauge against the frozen report. The link alarms at 1.5 s.";
      if (tank.inspection) {
        const delta = tank.inspection.level - tank.inspection.reported;
        advice = "At inspection, local minus report was " + delta.toFixed(1) + " points. "
          + (unacked ? "Acknowledge the alarm, then restore reporting." : "Restore reporting to refresh the display.");
      }
    } else if (tank.alarms.size) advice = "Review the level and adjust the target or outlet demand. Acknowledging leaves the alarm active.";
    else if (!tank.running) advice = "Both flows are paused. Resume flow to continue the test.";
    else if (tank.load) advice = "Higher demand leaves a steady offset with proportional control. Restore demand to recover the target.";
    else if (tank.review) {
      const { age, acknowledged, checked } = tank.review;
      advice = "Signal restored after " + age.toFixed(1) + " s. "
        + (checked ? "Gauge checked. " : "Gauge check missed. ")
        + (acknowledged ? "Alarm acknowledged." : "Alarm cleared without acknowledgement.");
    }
    field("shift-next").textContent = advice;
    if (renderedEvent !== tank.events[0]) {
      renderedEvent = tank.events[0];
      field("shift-log").replaceChildren(...tank.events.map(event => {
        const row = document.createElement("li");
        for (const value of [event.time.toFixed(1) + " s", event.message, event.level.toFixed(1) + " / " + event.reported.toFixed(1) + "%"]) {
          const cell = document.createElement("span");
          cell.textContent = value;
          row.append(cell);
        }
        return row;
      }));
    }
  }

  function openShift() {
    dialog.showModal();
    dialog.scrollTop = 0;
    field("tour-route").hidden = !!document.querySelector(".is-zoomed") || document.documentElement.classList.contains("deck-tour");
    publish();
  }
  document.querySelectorAll("[data-shift]").forEach(button => button.addEventListener("click", openShift));
  document.addEventListener("shift-open", openShift);
  dialog.querySelector("[data-close-shift]").onclick = () => dialog.close();
  dialog.querySelectorAll("[data-tank-action]").forEach(button => {
    button.onclick = () => command(button.dataset.tankAction);
  });
  field("incident").onclick = () => startIncident(false);
  field("tour-route").onclick = () => {
    dialog.close();
    document.addEventListener("portfolio-tour-enter", () => {
      if (document.documentElement.classList.contains("room-3d")) {
        document.querySelector('[data-room-shortcut="plant"]').click();
      } else document.querySelector('.room-scene [href="#telemetry"]').click();
    }, { once: true });
    document.querySelector("[data-enter-tour]").click();
  };
  function shiftCsv() {
    const rows = samples.map(s => [s.time, "sample", s.level, s.reported, s.setpoint, s.inlet, s.outlet, s.age, s.held, s.alarms]);
    for (const e of [...tank.events].reverse()) rows.push([e.time, e.message, e.level, e.reported, "", "", "", "", "", ""]);
    rows.sort((a, b) => a[0] - b[0]);
    return ["seconds,event,local_pct,reported_pct,target_pct,in_Lps,out_Lps,age_s,held,alarms",
      ...rows.map(row => row.map(value => typeof value === "number" ? value.toFixed(4) : value).join(","))].join("\r\n");
  }
  const csvBox = field("csv-data");
  function hideCsv() {
    csvBox.hidden = true;
    field("view-csv").textContent = "View CSV";
  }
  dialog.addEventListener("close", hideCsv);
  field("view-csv").onclick = () => {
    if (!csvBox.hidden) return hideCsv();
    csvBox.value = shiftCsv();
    csvBox.hidden = false;
    field("view-csv").textContent = "Hide CSV";
    csvBox.focus();
    csvBox.select();
  };
  field("export-shift").onclick = () => {
    const csv = shiftCsv();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "T101-shift.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  function command(action) {
    tank.command(action);
    history[history.length - 1] = tank.snapshot();
    hideCsv();
    persist();
    publish();
  }

  controls.hidden = false;
  for (const button of buttons) {
    button.addEventListener("click", () => command(button.dataset.tankAction));
  }
  document.addEventListener("tank-command", (event) => command(event.detail));
  const observer = new ResizeObserver(drawTrends);
  for (const plot of plots) observer.observe(plot);
  let last = performance.now();
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    if (document.hidden) persist();
  });
  setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    if (now - last < 200) return;
    while (now - last >= 200) {
      tank.step(samplePeriod);
      const sample = tank.snapshot();
      samples.push(sample);
      if (samples.length > 3001) samples.shift();
      history.push(sample);
      if (history.length > count + 1) history.shift();
      last += 200;
    }
    publish();
  }, 100);
  document.addEventListener("portfolio-3d-ready", publish);
  if (handoff && !saved) startIncident(true);
  if (handoff) openShift();
  else publish();
})();
