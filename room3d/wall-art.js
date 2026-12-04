const artwork = {
  music: { title: "The listening room", detail: "IU  /  BRUNO MARS", caption: "Music & performance", color: "#e6b1e8", style: "record" },
  performance: { title: "Music, in practice", detail: "ABRSM PERFORMANCE GRADE 6", caption: "Performance · listening · interpretation", color: "#deb987", style: "score" },
  acoustics: { title: "EchoFlow", detail: "ACOUSTICS & MACHINE LEARNING", caption: "Flow → sound → features → estimate", color: "#79d3e1", style: "signal" },
  controls: { title: "Process systems", detail: "DYNAMICS & CONTROL", caption: "Setpoint → controller → plant → measurement", color: "#88d4bd", style: "loop" },
  security: { title: "Trust the signal", detail: "CYBER-PHYSICAL SYSTEMS & OT", caption: "Sense → verify → alert", color: "#e6b68d", style: "loop" },
  capture: { title: "Carbon capture", detail: "PILOT PLANT RESEARCH INTEREST", caption: "Absorption · regeneration · measurement integrity", color: "#9fcfd5", style: "columns" },
  agents: { title: "Industry 4.0", detail: "ENGINEERING WITH AI AGENTS", caption: "Model → test → review", color: "#a7b8f4", style: "loop" },
  identity: { title: "Joel Choy", detail: "IMPERIAL COLLEGE LONDON", caption: "Chemical engineering · Hong Kong → London", color: "#e8c992", style: "signal" }
};

export const wallPanels = [
  { art: "music", x: -7.14, z: 1.8, angle: Math.PI / 2, scale: 0.45 },
  { art: "performance", x: -5.68, z: 11.18, angle: Math.PI / 2, scale: 0.70 },
  { art: "acoustics", x: -7.14, z: -0.88, angle: Math.PI / 2, scale: 0.82 },
  { art: "controls", x: -7.14, z: -4.22, angle: Math.PI / 2, scale: 0.69 },
  { art: "security", x: -7.13, z: -7.27, angle: Math.PI / 2, scale: 0.60 },
  { art: "capture", x: -4.5, z: 8.94, angle: Math.PI, scale: 0.70 },
  { art: "agents", x: -6.83, z: 8.94, angle: Math.PI, scale: 0.47 },
  { art: "identity", x: 4.5, z: 8.94, angle: Math.PI, scale: 0.48 }
];

export function drawWallArt(context, width, height, art) {
  const { title, detail, caption, color, style } = artwork[art];
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#182539");
  gradient.addColorStop(1, "#090f1c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(17, 17, width - 34, height - 34);
  context.fillStyle = color;
  context.font = "bold 23px monospace";
  context.fillText(detail, 40, 61, width - 80);
  context.fillStyle = "#f3f5fc";
  context.font = "bold 66px sans-serif";
  context.fillText(title, 38, 140, width - 76);
  context.strokeStyle = color;
  context.fillStyle = color;
  drawMotif(context, style, width);
  context.fillStyle = "#e4eaf3";
  context.font = "26px sans-serif";
  context.fillText(caption, 40, height - 42, width - 80);
}

function drawMotif(context, style, width) {
  const center = width / 2;
  context.lineWidth = 3;
  if (style === "record") {
    for (const [x, radius] of [[center - 117, 79], [center + 117, 63]]) {
      for (let ring = 12; ring <= radius; ring += 9) {
        context.beginPath();
        context.arc(x, 246, ring, 0, 2 * Math.PI);
        context.stroke();
      }
    }
  } else if (style === "score") {
    for (let line = 0; line < 5; line += 1) context.fillRect(75, 205 + line * 20, width - 150, 2);
    for (const [index, note] of [4, 2, 5, 3, 6, 4, 7, 5].entries()) {
      const x = 114 + index * (width - 228) / 7;
      const y = 305 - note * 10;
      context.beginPath();
      context.ellipse(x, y, 11, 8, -0.4, 0, 2 * Math.PI);
      context.fill();
      context.fillRect(x + 9, y - 44, 3, 44);
    }
  } else if (style === "signal") {
    context.globalAlpha = 0.3;
    for (let y = 191; y <= 311; y += 24) context.fillRect(48, y, width - 96, 1);
    context.globalAlpha = 1;
    context.beginPath();
    context.moveTo(48, 251);
    for (let x = 49; x <= width - 48; x += 2) {
      const t = (x - 48) / (width - 96);
      const y = 251 + Math.sin(Math.PI * t) * (26 * Math.sin(82 * t) + 34 * Math.sin(19 * t));
      context.lineTo(x, y);
    }
    context.stroke();
  } else if (style === "columns") {
    context.strokeRect(center - 154, 188, 68, 126);
    context.strokeRect(center + 86, 188, 68, 126);
    context.strokeRect(center - 27, 222, 54, 54);
    for (const y of [232, 266]) {
      context.fillRect(center - 86, y, 59, 2);
      context.fillRect(center + 27, y, 59, 2);
    }
    for (const x of [center - 150, center + 90]) {
      for (const y of [214, 236, 258, 280]) context.fillRect(x, y, 60, 2);
    }
  } else {
    for (const x of [90, center - 65, width - 220]) context.strokeRect(x, 210, 130, 63);
    for (const x of [220, center + 65]) {
      context.fillRect(x, 240, center - 285, 3);
      context.beginPath();
      context.moveTo(x + center - 296, 230);
      context.lineTo(x + center - 285, 241);
      context.lineTo(x + center - 296, 252);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(width - 155, 273);
    context.lineTo(width - 155, 316);
    context.lineTo(155, 316);
    context.lineTo(155, 273);
    context.stroke();
  }
}
