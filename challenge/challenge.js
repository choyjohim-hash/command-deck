(() => {
  const byId = (id) => document.getElementById(id);
  const canvas = byId("chart");
  const context = canvas.getContext("2d");
  const choices = [...byId("choices").querySelectorAll("button")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const samplePeriod = .20;
  const testDuration = 5;
  const interval = samplePeriod * 1000;
  let tank;
  let samples;
  let timer;
  let phase;
  const percent = (value) => value.toFixed(1) + "%";

  function sample() {
    return tank.snapshot();
  }

  function drawTrend() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!context || !width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const plot = { left: 37, right: width - 17, top: 14, bottom: height - 24 };
    const x = (time) => plot.left + time / testDuration * (plot.right - plot.left);
    const y = (value) => plot.bottom - (value - 50) / 12 * (plot.bottom - plot.top);
    context.font = "12px Consolas, monospace";
    context.fillStyle = "#adbfc7";
    context.strokeStyle = "#263e48";
    context.lineWidth = 1;
    for (const level of [50, 55, 60]) {
      context.fillText(level + "%", 5, y(level) + 4);
      context.beginPath();
      context.moveTo(plot.left, y(level));
      context.lineTo(plot.right, y(level));
      context.stroke();
    }
    context.fillText("0 s", plot.left, height - 7);
    context.fillText("5 s", plot.right - 19, height - 7);
    const traces = [
      { key: "setpoint", color: "#91c8ec", dash: [5, 5] },
      { key: "reported", color: "#ffce83", dash: [] },
    ];
    if (phase === "solved") traces.push({ key: "level", color: "#a5f4e9", dash: [] });
    for (const { key, color, dash } of traces) {
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = 2.5;
      context.setLineDash(dash);
      context.beginPath();
      context.moveTo(x(0), y(samples[0][key]));
      if (key === "setpoint" && samples.length > 1) context.lineTo(x(0), y(samples[1][key]));
      for (let i = 1; i < samples.length; i++) context.lineTo(x(i * samplePeriod), y(samples[i][key]));
      context.stroke();
      const last = samples.at(-1);
      context.beginPath();
      context.arc(x((samples.length - 1) * samplePeriod), y(last[key]), 3, 0, Math.PI * 2);
      context.fill();
    }
    context.setLineDash([]);
  }

  function drawReadouts() {
    byId("reported").value = percent(tank.reported);
    byId("setpoint").value = percent(tank.setpoint);
    byId("age").value = phase === "inspect" || phase === "solved" ? tank.reportAge.toFixed(1) + " s" : "—";
    byId("age").classList.toggle("stale", phase === "inspect" || phase === "solved");
    drawTrend();
  }

  function reset() {
    clearInterval(timer);
    tank = new TankModel();
    samples = [sample()];
    phase = "ready";
    byId("run").disabled = false;
    byId("inspect").disabled = byId("reset").disabled = true;
    byId("choices").hidden = false;
    for (const button of choices) {
      button.disabled = true;
      button.removeAttribute("aria-pressed");
    }
    byId("result").hidden = true;
    byId("feedback").textContent = "";
    byId("run-status").textContent = "Steady at 55%";
    byId("decision-hint").textContent = "Run the setpoint change and inspect the report age to unlock your decision.";
    byId("evidence").textContent = "Run the setpoint change to see what the operator sees.";
    byId("actual-legend").hidden = true;
    canvas.setAttribute("aria-label", "Reported level and target both start at 55 percent.");
    drawReadouts();
  }

  function finishRun() {
    clearInterval(timer);
    phase = "observed";
    byId("run-status").textContent = "5-second test complete";
    byId("inspect").disabled = false;
    byId("evidence").textContent = "The target rose to 60%, but the report stayed at 55%. Check how old that report is.";
    canvas.setAttribute("aria-label", "Target rose to 60 percent. The report stayed at 55 percent throughout the five-second test.");
    byId("inspect").focus({ preventScroll: true });
  }

  function run() {
    phase = "running";
    byId("run").disabled = true;
    byId("reset").disabled = false;
    byId("run-status").textContent = "Running setpoint test";
    byId("evidence").textContent = "Watching the reported level…";
    tank.command("sensor");
    tank.command("raise");
    function advance() {
      tank.step(samplePeriod);
      samples.push(sample());
    }
    const sampleCount = Math.round(testDuration / samplePeriod);
    if (reducedMotion.matches) {
      for (let i = 0; i < sampleCount; i++) advance();
      drawReadouts();
      finishRun();
      return;
    }
    drawReadouts();
    timer = setInterval(() => {
      advance();
      drawReadouts();
      if (samples.length > sampleCount) finishRun();
    }, interval);
  }

  function inspect() {
    phase = "inspect";
    byId("inspect").disabled = true;
    byId("evidence").textContent = "The last report is 5.0 seconds old. The monitor’s stale limit is 1.5 seconds.";
    byId("decision-hint").textContent = "You have the report age. Make the operator’s call.";
    for (const button of choices) button.disabled = false;
    drawReadouts();
    choices[0].focus();
  }

  function decide(event) {
    const choice = event.currentTarget;
    for (const button of choices) button.setAttribute("aria-pressed", String(button === choice));
    if (choice.dataset.choice !== "verify") {
      byId("feedback").textContent = choice.dataset.choice === "trust"
        ? "A plausible number can still be stale. Check the report age against the limit and try again."
        : "A stale report tells you about the signal. You still need evidence of the actual level before declaring a high-level alarm.";
      return;
    }
    phase = "solved";
    byId("choices").hidden = true;
    byId("feedback").textContent = "";
    byId("decision-hint").textContent = "Operator decision complete";
    byId("result-detail").textContent =
      "The report froze at " + percent(tank.reported) + " while the simulated tank reached " + percent(tank.level)
      + ". The green trace shows the simulator’s actual level.";
    byId("actual-legend").hidden = false;
    canvas.setAttribute("aria-label", "The target rose to 60 percent, the report stayed at 55 percent, and the simulated actual level reached " + percent(tank.level) + ".");
    byId("result").hidden = false;
    drawReadouts();
    byId("result").focus();
  }

  byId("run").addEventListener("click", run);
  byId("inspect").addEventListener("click", inspect);
  for (const id of ["reset", "again"]) {
    byId(id).addEventListener("click", () => {
      reset();
      byId("run").focus();
    });
  }
  for (const button of choices) button.addEventListener("click", decide);
  byId("share").addEventListener("click", async () => {
    const url = document.querySelector("link[rel=canonical]").href;
    try {
      await navigator.clipboard.writeText(url);
      byId("share-fallback").hidden = true;
      byId("share-feedback").textContent = "Challenge link copied.";
    } catch {
      const input = byId("share-url");
      input.value = url;
      byId("share-fallback").hidden = false;
      input.focus();
      input.select();
    }
  });
  byId("continue-shift").addEventListener("click", () => {
    try {
      sessionStorage.setItem("deck-handoff", JSON.stringify({ tank: tank.save(), samples }));
    } catch { /* The deck can reconstruct this deterministic trial without storage. */ }
  });
  reset();
  new ResizeObserver(drawTrend).observe(canvas);
})();
