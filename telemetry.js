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
  const tank = new TankModel();
  const samplePeriod = 0.2;
  const duration = 30;
  const count = Math.round(duration / samplePeriod);
  const history = Array.from({ length: count }, () => ({
    setpoint: tank.setpoint, level: tank.level, reported: tank.reported
  }));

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
    const x = (index) => plot.left + (plot.right - plot.left) * index / (history.length - 1);
    const y = (level) => plot.bottom - (plot.bottom - plot.top) * (level - 15) / 80;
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
    trace("reported", tank.sensorHeld ? "#ffcb79" : "#e7faff", [2, 3]);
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
    drawTrends();
    document.dispatchEvent(new CustomEvent("tank-state", {
      detail: { running: tank.running, sensorHeld: tank.sensorHeld, reportAge: tank.reportAge, alarm: monitor.dataset.alarm,
        label: alarmText, setpoint: tank.setpoint, level: tank.level, reported: tank.reported, history }
    }));
  }

  function command(action) {
    tank.command(action);
    history[history.length - 1] = { setpoint: tank.setpoint, level: tank.level, reported: tank.reported };
    publish();
  }

  controls.hidden = false;
  for (const button of buttons) {
    button.addEventListener("click", () => command(button.dataset.tankAction));
  }
  document.addEventListener("tank-command", (event) => command(event.detail));
  const observer = new ResizeObserver(drawTrends);
  for (const plot of plots) observer.observe(plot);
  setInterval(() => {
    tank.step(samplePeriod);
    history.push({ setpoint: tank.setpoint, level: tank.level, reported: tank.reported });
    history.shift();
    publish();
  }, samplePeriod * 1000);
  publish();
})();
