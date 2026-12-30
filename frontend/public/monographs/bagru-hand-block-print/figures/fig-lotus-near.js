BP.figure('fig-lotus-near', function (fig, kit) {
  'use strict';
  return kit.need('zoom').then(function () { window.BP.zoom(fig, kit); });
});
