for (const section of document.querySelectorAll("[data-section-controls]")) {
  const tabList = section.querySelector("[data-switches]");
  const tabs = Array.from(tabList.querySelectorAll("button[aria-controls]"));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  if (!tabs.length || panels.some((panel) => !panel || !section.contains(panel))) continue;

  tabList.setAttribute("role", "tablist");
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    panels[index].tabIndex = 0;
  });

  function selectTab(index) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
  }

  tabList.addEventListener("click", (event) => {
    const index = tabs.indexOf(event.target.closest("button"));
    if (index !== -1) selectTab(index);
  });

  tabList.addEventListener("keydown", (event) => {
    const index = tabs.indexOf(event.target);
    if (index === -1) return;
    const last = tabs.length - 1;
    const destinations = { ArrowLeft: (index + last) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: last };
    const destination = destinations[event.key];
    if (!Number.isInteger(destination)) return;
    event.preventDefault();
    selectTab(destination);
    tabs[destination].focus();
  });

  selectTab(0);
  tabList.hidden = false;
}
