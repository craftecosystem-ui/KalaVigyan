BP.figure('fig-indigo-molecules', function (fig, kit) {
  'use strict';
  var DATA = '/monographs/sanganeri-hand-block-printing/figures/fig-indigo-molecules.json';
  var REST = { pitch: -0.55, yaw: 0.32 };
  var VIEW = { w: 328, h: 232, scale: 25 };
  var RADIUS = { H: 0.24, C: 0.36, O: 0.4, N: 0.4 };
  var stages = Array.prototype.slice.call(fig.querySelectorAll('.mm-stage'));
  var controls = fig.querySelector('.mm-ctl');
  var play = fig.querySelector('[data-play]');
  var status = fig.querySelector('[data-fig-status]');
  var viewers = [];
  var state = { paused: false, visible: false, started: false };

  function webgl() {
    try {
      var probe = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')));
    } catch (error) {
      return false;
    }
  }

  function colour(token) {
    var probe = document.createElement('span');
    probe.style.display = 'none';
    probe.style.color = 'var(' + token + ')';
    fig.appendChild(probe);
    var value = window.getComputedStyle(probe).color;
    fig.removeChild(probe);
    return value;
  }

  function font() {
    var family = window.getComputedStyle(fig).getPropertyValue('--font-ui');
    return family && family.trim() ? family.trim() : 'sans-serif';
  }

  function spinning() {
    return !state.paused && !kit.reduced() && state.visible;
  }

  function paintControls() {
    play.textContent = state.paused ? 'Play' : 'Pause';
    play.setAttribute('aria-pressed', String(!state.paused));
    if (status) status.setAttribute('aria-live', state.paused || kit.reduced() ? 'polite' : 'off');
    controls.hidden = kit.reduced() || !viewers.length;
  }

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function local(molecule) {
    var c = molecule.view.centre;
    var axes = molecule.view.axes;
    return molecule.atoms.map(function (atom) {
      var d = sub([atom[1], atom[2], atom[3]], c);
      return [dot(axes[0], d), dot(axes[1], d), dot(axes[2], d)];
    });
  }

  function textSprite(THREE, text, ink, size) {
    var canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    var g = canvas.getContext('2d');
    g.fillStyle = ink;
    g.font = '600 76px ' + font();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 68);
    var texture = new THREE.CanvasTexture(canvas);
    var material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    var sprite = new THREE.Sprite(material);
    sprite.scale.set(size, size, 1);
    sprite.renderOrder = 10;
    return sprite;
  }

  function build(THREE, stage, molecule) {
    var canvas = document.createElement('canvas');
    canvas.className = 'mm-gl';
    canvas.setAttribute('aria-hidden', 'true');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    var scale = Number(stage.getAttribute('data-scale')) || VIEW.scale;
    var halfW = VIEW.w / scale / 2;
    var halfH = VIEW.h / scale / 2;
    var camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, -50, 50);
    camera.position.set(0, 0, 20);
    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x808080, 1.6));
    var sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-4, 6, 10);
    scene.add(sun);

    var spin = new THREE.Group();
    var rest = new THREE.Group();
    rest.rotation.set(REST.pitch, REST.yaw, 0);
    spin.add(rest);
    scene.add(spin);

    var points = local(molecule);
    var materials = {};
    function material(el) {
      if (!materials[el]) materials[el] = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
      return materials[el];
    }
    var bondMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 });
    var sphere = new THREE.SphereGeometry(1, 28, 18);
    var tube = new THREE.CylinderGeometry(1, 1, 1, 14);
    var up = new THREE.Vector3(0, 1, 0);

    molecule.atoms.forEach(function (atom, index) {
      var mesh = new THREE.Mesh(sphere, material(atom[0]));
      var r = RADIUS[atom[0]] || 0.36;
      mesh.scale.set(r, r, r);
      mesh.position.set(points[index][0], points[index][1], points[index][2]);
      rest.add(mesh);
    });

    function stick(a, b, radius) {
      var from = new THREE.Vector3(a[0], a[1], a[2]);
      var to = new THREE.Vector3(b[0], b[1], b[2]);
      var along = to.clone().sub(from);
      var mesh = new THREE.Mesh(tube, bondMaterial);
      mesh.scale.set(radius, along.length(), radius);
      mesh.position.copy(from).add(along.clone().multiplyScalar(0.5));
      mesh.quaternion.setFromUnitVectors(up, along.normalize());
      rest.add(mesh);
    }

    molecule.bonds.forEach(function (bond) {
      var a = points[bond[0]];
      var b = points[bond[1]];
      var hydrogen = molecule.atoms[bond[0]][0] === 'H' || molecule.atoms[bond[1]][0] === 'H';
      if (bond[2] === 2) {
        var d = sub(b, a);
        var perp = unit([-d[1], d[0], 0]);
        [1, -1].forEach(function (side) {
          var o = [perp[0] * 0.13 * side, perp[1] * 0.13 * side, 0];
          stick([a[0] + o[0], a[1] + o[1], a[2]], [b[0] + o[0], b[1] + o[1], b[2]], 0.06);
        });
      } else stick(a, b, hydrogen ? 0.06 : 0.09);
    });

    var dashes = [];
    (molecule.hbonds || []).forEach(function (pair) {
      var a = points[pair[0]];
      var b = points[pair[1]];
      var geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2])]);
      var line = new THREE.Line(geometry, new THREE.LineDashedMaterial({ dashSize: 0.08, gapSize: 0.14 }));
      line.computeLineDistances();
      rest.add(line);
      dashes.push(line);
    });

    var neighbours = molecule.atoms.map(function () { return []; });
    molecule.bonds.forEach(function (bond) { neighbours[bond[0]].push(bond[1]); neighbours[bond[1]].push(bond[0]); });
    var letters = [];
    var numbers = [];

    function sprites() {
      letters.concat(numbers).forEach(function (entry) {
        rest.remove(entry.sprite);
        entry.sprite.material.map.dispose();
        entry.sprite.material.dispose();
      });
      letters = [];
      numbers = [];
      var letterInk = colour('--mol-letter');
      var numberInk = colour('--ink-1');
      molecule.atoms.forEach(function (atom, index) {
        if (atom[0] === 'C' || atom[0] === 'H') return;
        var sprite = textSprite(THREE, atom[0], letterInk, 0.52);
        sprite.position.set(points[index][0], points[index][1], points[index][2]);
        rest.add(sprite);
        letters.push({ sprite: sprite });
      });
      Object.keys(molecule.positions).forEach(function (name) {
        var index = molecule.positions[name];
        var o = points[index];
        var carbon = neighbours[index].filter(function (j) { return molecule.atoms[j][0] === 'C'; })[0];
        var hydrogen = neighbours[index].filter(function (j) { return molecule.atoms[j][0] === 'H'; })[0];
        var d = sub(o, points[carbon]);
        d = [d[0] * 2, d[1] * 2, d[2] * 2];
        if (hydrogen !== undefined) d = sub(d, sub(points[hydrogen], o));
        d = unit(d);
        var sprite = textSprite(THREE, name, numberInk, 0.62);
        sprite.position.set(o[0] + d[0] * 0.8, o[1] + d[1] * 0.8, o[2] + d[2] * 0.8);
        rest.add(sprite);
        numbers.push({ sprite: sprite });
      });
    }

    function recolour() {
      Object.keys(materials).forEach(function (el) { materials[el].color.set(colour('--atom-' + el.toLowerCase())); });
      bondMaterial.color.set(colour('--mol-bond'));
      dashes.forEach(function (line) { line.material.color.set(colour('--ink-2')); });
      sprites();
    }

    var dragging = false;
    var hovering = false;
    var from = { x: 0, y: 0, spin: 0, tilt: 0 };
    var running = false;
    var last = 0;
    var drawn = false;

    function render() {
      renderer.render(scene, camera);
      if (!drawn) {
        drawn = true;
        stage.setAttribute('data-gl', 'on');
      }
    }

    function moving() {
      return spinning() && !hovering && !dragging;
    }

    function frame(time) {
      var dt = last ? Math.min(time - last, 64) : 16;
      last = time;
      if (moving()) spin.rotation.y += dt * 0.00035;
      render();
      if (moving() || dragging) window.requestAnimationFrame(frame);
      else {
        running = false;
        last = 0;
      }
    }

    function kick() {
      if (running) return;
      running = true;
      window.requestAnimationFrame(frame);
    }

    function size() {
      var width = stage.clientWidth;
      if (!width) return;
      renderer.setSize(width, Math.round(width * VIEW.h / VIEW.w), false);
      kick();
    }

    canvas.addEventListener('pointerdown', function (event) {
      dragging = true;
      from = { x: event.clientX, y: event.clientY, spin: spin.rotation.y, tilt: spin.rotation.x };
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { dragging = true; }
      kick();
    });
    canvas.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      spin.rotation.y = from.spin + (event.clientX - from.x) * 0.012;
      spin.rotation.x = Math.max(-1.2, Math.min(1.2, from.tilt + (event.clientY - from.y) * 0.01));
      kick();
    });
    function release() {
      dragging = false;
      kick();
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerenter', function () { hovering = true; });
    canvas.addEventListener('pointerleave', function () { hovering = false; kick(); });

    recolour();
    stage.appendChild(canvas);
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(stage);
    else window.addEventListener('resize', size);
    return { kick: kick, recolour: function () { recolour(); kick(); } };
  }

  function recolourAll() {
    viewers.forEach(function (viewer) { viewer.recolour(); });
  }

  function start() {
    if (state.started) return;
    state.started = true;
    if (!webgl() || !window.fetch) return;
    Promise.all([kit.need('three'), window.fetch(DATA).then(function (answer) { return answer.ok ? answer.json() : null; })]).then(function (got) {
      var data = got[1];
      if (!window.THREE || !data || !data.molecules) return;
      stages.forEach(function (stage) {
        var molecule = data.molecules[stage.getAttribute('data-mol')];
        if (!molecule) return;
        try {
          viewers.push(build(window.THREE, stage, molecule));
        } catch (error) {
          stage.removeAttribute('data-gl');
        }
      });
      paintControls();
      if ('MutationObserver' in window) new MutationObserver(recolourAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-high-contrast'] });
      if (window.matchMedia) {
        var scheme = window.matchMedia('(prefers-color-scheme: dark)');
        if (scheme.addEventListener) scheme.addEventListener('change', recolourAll);
      }
    }, function () {
      viewers = [];
    });
  }

  function kickAll() {
    viewers.forEach(function (viewer) { viewer.kick(); });
  }

  play.addEventListener('click', function () {
    state.paused = !state.paused;
    paintControls();
    kit.say(state.paused ? viewers.length > 1 ? 'Paused: both molecules rest where they are. Drag either to turn it.' : 'Paused: the molecule rests where it is. Drag it to turn it.' : viewers.length > 1 ? 'Playing: both molecules turn slowly.' : 'Playing: the molecule turns slowly.');
    kickAll();
  });

  kit.seen(function (inView) {
    state.visible = inView;
    if (inView) {
      start();
      kickAll();
    }
  });

  kit.onMotion(function () {
    paintControls();
    kickAll();
  });
});
