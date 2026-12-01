class TankModel {
  constructor() {
    this.setpoint = 55;
    this.level = 55;
    this.reported = 55;
    this.running = true;
    this.sensorHeld = false;
    this.reportAge = 0;
    this.alarms = new Map();
  }

  command(action) {
    switch (action) {
      case "lower": this.setpoint = Math.max(20, this.setpoint - 5); break;
      case "raise": this.setpoint = Math.min(90, this.setpoint + 5); break;
      case "run": this.running = !this.running; break;
      case "sensor":
        this.sensorHeld = !this.sensorHeld;
        if (!this.sensorHeld) this.sample();
        break;
      case "acknowledge":
        for (const alarm of this.alarms.keys()) this.alarms.set(alarm, true);
        break;
    }
  }

  setAlarm(name, active) {
    if (!active) this.alarms.delete(name);
    else if (!this.alarms.has(name)) this.alarms.set(name, false);
  }

  sample() {
    this.reported = this.level;
    this.reportAge = 0;
    this.setAlarm("High level", this.reported >= (this.alarms.has("High level") ? 73 : 75));
    this.setAlarm("Low level", this.reported <= (this.alarms.has("Low level") ? 32 : 30));
    this.setAlarm("Stale reading", false);
  }

  step(seconds) {
    if (this.running) {
      this.level += (this.setpoint - this.level) * -Math.expm1(-seconds / 3.1);
    }
    if (this.sensorHeld) {
      this.reportAge += seconds;
      this.setAlarm("Stale reading", this.reportAge >= 1.5);
    } else {
      this.sample();
    }
  }
}
