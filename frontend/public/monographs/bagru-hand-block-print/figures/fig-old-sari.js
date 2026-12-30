BP.figure('fig-old-sari', function (fig, kit) {
  'use strict';
  return kit.need('zoom').then(function () { window.BP.zoom(fig, kit); });
});
