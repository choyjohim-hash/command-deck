"use strict";

{
  const archive = document.querySelector(".achievement-dialog");
  const records = Array.from(archive.querySelectorAll("[data-achievement]"));

  function openAchievements(id) {
    for (const record of records) record.hidden = !!id && record.dataset.achievement !== id;
    archive.classList.toggle("single-achievement", !!id);
    archive.showModal();
  }

  for (const button of document.querySelectorAll("[data-achievement-open]")) {
    button.addEventListener("click", () => openAchievements());
  }
  document.addEventListener("portfolio-exhibit-open", (event) => openAchievements(event.detail));
}
