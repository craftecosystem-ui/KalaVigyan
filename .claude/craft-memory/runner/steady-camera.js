(function steadyCamera() {
  const LEAST_PX = 50;
  const held = (event) => {
    if (window.innerWidth < LEAST_PX) event.stopImmediatePropagation();
  };
  const asked = window.matchMedia.bind(window);
  window.matchMedia = (query) => {
    const list = asked(query);
    list.addEventListener("change", held);
    return list;
  };
  window.addEventListener("resize", held, true);
})();
