"use strict";

{
  const paragraph = document.querySelector(".intro-animation");
  const output = paragraph.querySelector(".intro-typing");
  const text = paragraph.querySelector("[data-intro-copy]").textContent;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;

  function finishIntro() {
    cancelAnimationFrame(frame);
    paragraph.classList.remove("is-typing");
    output.textContent = "";
  }

  if (!motion.matches && !location.hash) {
    const start = performance.now() + 260;
    paragraph.classList.add("is-typing");
    function type(now) {
      const length = Math.min(text.length, Math.max(0, Math.floor((now - start) / 16)));
      output.textContent = text.slice(0, length);
      if (length === text.length) finishIntro();
      else frame = requestAnimationFrame(type);
    }
    frame = requestAnimationFrame(type);
    document.querySelector("[data-enter-tour]").addEventListener("click", finishIntro, { once: true });
    window.addEventListener("hashchange", finishIntro, { once: true });
    motion.addEventListener("change", finishIntro, { once: true });
  }
}
