class TankModel {
  constructor() {
    this.setpoint = 55;
    this.level = 55;
    this.reported = 55;
    this.running = true;
    this.sensorHeld = false;
    this.reportAge = 0;
    this.alarms = new Map();
    this.elapsed = 0;
    this.load = false;
    this.events = [];
    this.inspection = null;
    this.log("Shift started");
  }

  log(message) {
    this.events.unshift({ time: this.elapsed, message, level: this.level, reported: this.reported });
    if (this.events.length > 250) this.events.pop();
  }

  get outlet() {
    return this.running ? (this.load ? 8 : 5) : 0;
  }

  get inlet() {
    // Local feedback remains available when the supervisory link freezes.
    return this.running ? Math.min(10, Math.max(0, 5 + (this.setpoint - this.level) / 3.1)) : 0;
  }

  snapshot() {
    return { time: this.elapsed, level: this.level, reported: this.reported,
      setpoint: this.setpoint, inlet: this.inlet, outlet: this.outlet, age: this.reportAge,
      held: this.sensorHeld, alarms: [...this.alarms].map(([name, ack]) => name + (ack ? " (ack)" : "")).join(" | ") };
  }

  save() {
    return { ...this, alarms: [...this.alarms] };
  }

  static restore(data) {
    const tank = new TankModel();
    if (!data || !Array.isArray(data.events) || !Array.isArray(data.alarms)
      || ![data.level, data.reported, data.setpoint, data.elapsed, data.reportAge].every(Number.isFinite)) return tank;
    Object.assign(tank, data);
    tank.alarms = new Map(data.alarms);
    return tank;
  }

  command(action) {
    const previous = this.setpoint;
    switch (action) {
      case "load":
        this.load = !this.load;
        this.log(this.load ? "Outlet demand raised to 8 L/s" : "Outlet demand restored to 5 L/s");
        break;
      case "inspect":
        this.inspection = this.snapshot();
        this.log("Local gauge checked");
        break;
      case "lower": this.setpoint = Math.max(20, this.setpoint - 5); break;
      case "raise": this.setpoint = Math.min(90, this.setpoint + 5); break;
      case "run": this.running = !this.running; this.log(this.running ? "Flow resumed" : "Flow paused"); break;
      case "sensor":
        if (this.sensorHeld && this.alarms.has("Stale reading")) {
          const checked = Boolean(this.inspection);
          const acknowledged = this.alarms.get("Stale reading");
          this.review = { checked, acknowledged, age: this.reportAge };
        } else this.review = null;
        this.sensorHeld = !this.sensorHeld;
        this.inspection = null;
        this.log(this.sensorHeld ? "Report frozen" : "Reporting restored");
        if (!this.sensorHeld) {
          this.sample();
          if (this.review) this.log(this.review.checked && this.review.acknowledged
            ? "Recovery verified" : "Recovery · incomplete checks");
        }
        break;
      case "acknowledge":
        for (const [alarm, acknowledged] of this.alarms) {
          if (acknowledged) continue;
          this.alarms.set(alarm, true);
          this.log(alarm + " · acknowledged");
        }
        break;
    }
    if (previous !== this.setpoint) this.log("Setpoint " + this.setpoint + "%");
  }

  setAlarm(name, active) {
    if (active === this.alarms.has(name)) return;
    if (active) this.alarms.set(name, false);
    else this.alarms.delete(name);
    this.log(name + (active ? " · active" : " · cleared"));
  }

  sample() {
    this.reported = this.level;
    this.reportAge = 0;
    this.setAlarm("High level", this.reported >= (this.alarms.has("High level") ? 73 : 75));
    this.setAlarm("Low level", this.reported <= (this.alarms.has("Low level") ? 32 : 30));
    this.setAlarm("Stale reading", false);
  }

  step(seconds) {
    // 100 L vessel, so each net litre changes the level by one percentage point.
    // Split a sampling interval at the exact freshness deadline.
    const untilAlarm = 1.5 - this.reportAge;
    if (this.sensorHeld && untilAlarm > 1e-9 && seconds > untilAlarm + 1e-9) {
      this.step(untilAlarm);
      this.step(seconds - untilAlarm);
      return;
    }
    this.elapsed += seconds;
    for (let remaining = seconds; remaining > 1e-9; remaining -= .02) {
      this.level += (this.inlet - this.outlet) * Math.min(.02, remaining);
    }
    if (this.sensorHeld) {
      this.reportAge += seconds;
      this.setAlarm("Stale reading", this.reportAge >= 1.5 - 1e-9);
    } else {
      this.sample();
    }
  }
}
