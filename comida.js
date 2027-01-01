/* ==========================================================================
   Café Petropolys — Comida voladora de la portada
   Al cargar la página, una ráfaga de comida en caricatura 3D cruza la portada
   UNA vez, a toda velocidad, y al terminar se borra todo.
   - Usa tres.min.js (se descarga aparte, sin frenar la página).
   - Se activa solo con la clase "motion" (visitante sin "reducir movimiento").
   - Si el equipo no puede con 3D, no aparece nada y la portada queda normal.
   Para quitar el efecto: borrar este archivo, tres.min.js y el <script> de
   comida.js en index.html.
   ========================================================================== */
(function () {
  "use strict";
  var portada = document.getElementById("inicio"), T;
  if (!portada || !document.documentElement.classList.contains("motion")) return;
  if (navigator.connection && navigator.connection.saveData) return;

  // ==========================================================================
  // Las piezas: cada comida se arma con formas redondas y sale como una sola malla con sus colores
  // ==========================================================================
  var PI = Math.PI, TAU = PI * 2;
  function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function lim(v) { return Math.max(0, Math.min(1, v)); }
  function suave(t) { t = lim(t); return t * t * (3 - 2 * t); }
  function mez(a, b, t) { return a + (b - a) * t; }

  function Taller() { this.p = []; this.n = []; this.c = []; }
  // pone una forma: color fijo o función(x, y, z, nx, ny, nz) que devuelve color
  Taller.prototype.pon = function (geo, color, o) {
    o = o || {}; var g = geo.index ? geo.toNonIndexed() : geo, m = new T.Object3D(), k = o.k == null ? 1 : o.k;
    var p = g.attributes.position, n = g.attributes.normal, i, col = new T.Color(), f = typeof color === 'function', v = new T.Vector3(), w = new T.Vector3();
    m.position.set(o.x || 0, o.y || 0, o.z || 0); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.orden || 'XYZ'); if (k.length) m.scale.set(k[0], k[1], k[2]); else m.scale.setScalar(k); m.updateMatrix(); var nm = new T.Matrix3().getNormalMatrix(m.matrix);
    if (!f) col.set(color);
    for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); if (f) col.set(color(v.x, v.y, v.z, w.x, w.y, w.z)); v.applyMatrix4(m.matrix); w.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(w.x, w.y, w.z); this.c.push(col.r, col.g, col.b); }
    return this;
  };
  Taller.prototype.malla = function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.center(); g.computeBoundingSphere(); var k = 1 / g.boundingSphere.radius; g.scale(k, k, k); return g; };

  function mezcla(a, b, t) { var x = new T.Color(a), y = new T.Color(b); return x.lerp(y, lim(t)); }
  function torno(q, seg, onda) { // perfil suave girado; onda(ángulo, u) agranda o encoge el radio
    var c = new T.SplineCurve(q.map(function (v) { return new T.Vector2(v[0], v[1]); })), pts = c.getPoints(q.length * 5); pts.forEach(function (v) { v.x = Math.max(.0001, v.x); }); var g = new T.LatheGeometry(pts, seg || 40);
    if (onda) { var p = g.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i), k = onda(Math.atan2(z, x), p.getY(i)); p.setXYZ(i, x * k, p.getY(i), z * k); } } g.computeVertexNormals(); return g;
  }
  function bola(r, bulto, s) { var g = new T.SphereGeometry(r, 22, 16); if (bulto) { var p = g.attributes.position, q = azar(s || 7), a = q() * 9, b = q() * 9, c = q() * 9; for (var i = 0; i < p.count; i++) { var x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = r * (1 + bulto * (Math.sin(x * 4 + a) * Math.cos(y * 4.4 + b) + .6 * Math.sin(z * 6 + c + x * 2))); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); } return g; }
  function tubo(q, r, n, cierra) { var c = new T.CatmullRomCurve3(q.map(function (v) { return new T.Vector3(v[0], v[1], v[2] || 0); }), !!cierra, 'centripetal'); return new T.TubeGeometry(c, n || 24, r, 9, !!cierra); }
  function aro(R, r, arco) { return new T.TorusGeometry(R, r, 10, 34, arco || TAU); }
  function caja(a, b, c, r) { return new T.RoundedBoxGeometry(a, b, c, 4, r); }
  function hoja(R, y, onda, veces, grueso, s) { // lechuga: disco con la orilla ondulada, cerrado por arriba y por abajo
    var U = 8, V = 72, p = [], ix = [], q = azar(s || 3), f = q() * 6, i, j, l; for (l = 0; l < 2; l++) for (i = 0; i <= U; i++) for (j = 0; j <= V; j++) { var a = j / V * TAU, u = i / U, r = R * u * (1 + .06 * Math.sin(a * 3 + f)), h = onda * Math.pow(u, 3) * Math.sin(a * veces + f) + onda * .4 * Math.pow(u, 3) * Math.sin(a * veces * 1.7); p.push(Math.cos(a) * r, y + h + (l ? -grueso : 0) * (1 - Math.pow(u, 6)), Math.sin(a) * r); }
    for (l = 0; l < 2; l++) for (i = 0; i < U; i++) for (j = 0; j < V; j++) { var b = l * (U + 1) * (V + 1) + i * (V + 1) + j, d = b + V + 1; if (l) ix.push(b, d, b + 1, b + 1, d, d + 1); else ix.push(b, b + 1, d, b + 1, d + 1, d); } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function placa(pts, f, b) { var s = new T.Shape(); s.setFromPoints(new T.SplineCurve(pts.concat([pts[0]]).map(function (v) { return new T.Vector2(v[0], v[1]); })).getPoints(pts.length * 6).slice(0, -1)); var g = new T.ExtrudeGeometry(s, { depth: f - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 6 }); g.translate(0, 0, -(f - 2 * b) / 2); return T.toCreasedNormals(g, 1.1); }

  var ROSA = '#e8417f', VERDE = '#4fae3a', CARNE = '#c9562b';
  function cebolla(t, x, y, z, R, rx, ry, rz) { t.pon(aro(R, R * .17, PI * 1.25), ROSA, { x: x, y: y, z: z, rx: rx, ry: ry, rz: rz }); }

  var PLATILLOS = {
    taco: function () {
      var t = new Taller(), q = azar(41), i, U = 10, V = 44, p = [], ix = [], l, j, f = .055, R = 1.12;
      function sitio(r, a, d) { var x = r * Math.cos(a), s = r * Math.sin(a), sg = s < 0 ? -1 : 1, e = Math.abs(s), r0 = .27, L = r0 * 1.35, y, z, ny, nz; if (e < L) { var w = e / r0; z = Math.sin(w) * r0; y = -Math.cos(w) * r0; ny = -Math.cos(w); nz = Math.sin(w); } else { var w0 = L / r0; z = Math.sin(w0) * r0 + (e - L) * Math.cos(w0); y = -Math.cos(w0) * r0 + (e - L) * Math.sin(w0); ny = -Math.cos(w0); nz = Math.sin(w0); } return [x, y + ny * d, (z + nz * d) * sg]; }
      for (l = 0; l < 2; l++) for (i = 0; i <= U; i++) for (j = 0; j <= V * 2; j++) { var a = j / (V * 2) * TAU, u = i / U, rr = R * u * (1 + .012 * Math.sin(a * 7)); p.push.apply(p, sitio(rr, a, (l ? -f : f) * Math.sqrt(1 - Math.pow(u, 8)))); }
      for (l = 0; l < 2; l++) for (i = 0; i < U; i++) for (j = 0; j < V * 2; j++) { var b = l * (U + 1) * (V * 2 + 1) + i * (V * 2 + 1) + j, d = b + V * 2 + 1; if (l) ix.push(b, b + 1, d, b + 1, d + 1, d); else ix.push(b, d, b + 1, b + 1, d, d + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
      t.pon(g, function (x, y, z) { return mezcla('#ffd05a', '#d98a26', Math.pow(lim(.5 + .5 * Math.sin(x * 7 + 1.3) * Math.sin(y * 8 + z * 3)), 5) * .9); });
      t.pon(hoja(.9, 0, .1, 9, .05, 5), VERDE, { y: .52, k: [1.02, 1, .42] });
      for (i = 0; i < 13; i++) { var X = -.84 + i * .14; t.pon(bola(.17, .12, i + 3), i % 3 ? CARNE : '#a83f1e', { x: X, y: .36 + .28 * Math.sqrt(1 - X * X * .95) - .05 + q() * .06, z: (q() - .5) * .3, k: [1.15, .85, 1], rz: q() * 3 }); }
      for (i = 0; i < 6; i++) { var x2 = -.62 + i * .25; cebolla(t, x2, .5 + .24 * Math.sqrt(1 - x2 * x2), (i % 2 ? .1 : -.08), .15, .5 * (i % 2 ? 1 : -1), .4, q() * 5); }
      for (i = 0; i < 5; i++) { var x3 = -.55 + i * .28; t.pon(caja(.13, .13, .13, .03), '#fff3d6', { x: x3, y: .62 + .2 * Math.sqrt(1 - x3 * x3), z: (i % 2 ? -.12 : .1), rx: q() * 3, ry: q() * 3 }); } return t.malla();
    },
    hamburguesa: function () {
      var t = new Taller(), q = azar(12), i, pan = function (x, y, z, nx, ny) { return mezcla('#ffd693', '#e8892b', lim(.25 + ny * .95)); };
      t.pon(torno([[0, -.62], [.7, -.62], [.93, -.52], [.95, -.36], [.86, -.27], [0, -.27]], 44), '#f0a245');
      t.pon(torno([[0, -.2], [.86, -.2], [.99, -.1], [.99, .02], [.86, .12], [0, .12]], 56, function (a, y) { return 1 + .022 * Math.sin(a * 13) + .016 * Math.sin(a * 23 + y * 20); }), '#7a3a1d');
      var c = new T.PlaneGeometry(1.72, 1.72, 26, 26), p = c.attributes.position; c.rotateX(-PI / 2); for (i = 0; i < p.count; i++) { var r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, r > .92 ? -Math.pow(r - .92, 1.15) * 1.15 : 0); } c.computeVertexNormals(); t.pon(c, '#ffc21a', { y: .165, ry: .5 }); var c2 = c.clone(); c2.index.array.reverse(); c2.computeVertexNormals(); t.pon(c2, '#f2a90a', { y: .125, ry: .5 });
      t.pon(new T.CylinderGeometry(.8, .8, .13, 40), '#e8392b', { y: .24 }); t.pon(aro(.8, .065), '#e8392b', { y: .24, rx: PI / 2 });
      t.pon(hoja(1.1, 0, .13, 8, .06, 9), function (x, y, z) { return mezcla('#3f9c32', '#8fd14f', Math.hypot(x, z) - .1); }, { y: .36 });
      t.pon(torno([[0, .38], [.86, .38], [.98, .46], [.96, .66], [.74, .93], [.4, 1.07], [0, 1.1]], 48), pan);
      for (i = 0; i < 30; i++) { var a = i * 2.4, u = Math.sqrt((i + .5) / 30) * .82, y = u < .4 ? 1.1 - u * u * .2 : u < .74 ? 1.07 - (u - .4) * .41 - .04 * (u - .4) : .93 - (u - .74) * 1.1; y += .012; t.pon(bola(.056), '#fff4d8', { x: Math.cos(a) * u, z: Math.sin(a) * u, y: y, k: [1.35, .55, .8], ry: q() * 6, rz: -Math.cos(a) * u * .7, rx: Math.sin(a) * u * .7 }); } return t.malla();
    },
    huevo: function () {
      var t = new Taller(), f = function (a) { return 1 + .11 * Math.sin(a * 3 + .6) + .075 * Math.sin(a * 5 + 2) + .03 * Math.sin(a * 8); };
      t.pon(torno([[0, -.1], [.85, -.1], [1.0, -.05], [1.0, .02], [.85, .1], [.5, .14], [0, .15]], 90, f), function (x, y, z) { return mezcla('#ffffff', '#f3d9a4', (Math.hypot(x, z) - .93) * 5); });
      t.pon(bola(.44), '#ffab12', { x: .08, y: .13, z: .05, k: [1, .68, 1] }); t.pon(bola(.09), '#fff6d8', { x: -.08, y: .395, z: -.1, k: [1.5, .35, .8], ry: .7, rz: .35, rx: -.3 }); return t.malla();
    },
    hotcakes: function () {
      var t = new Taller(), i, tono = function (x, y, z, nx, ny) { return mezcla('#ffd98e', '#c8742c', Math.pow(Math.abs(ny), 3) * 1.1); };
      [[0, 0, 1], [.06, .05, .97], [-.05, -.03, .94]].forEach(function (d, i) { t.pon(torno([[0, -.13], [.82, -.13], [.97, -.07], [1, 0], [.97, .07], [.82, .13], [0, .13]], 48, function (a) { return 1 + .014 * Math.sin(a * 3 + i * 2); }), tono, { x: d[0], z: d[1], y: i * .27, k: [d[2], 1, d[2]] }); });
      t.pon(torno([[0, 0], [.52, 0], [.62, .03], [.6, .07], [.4, .09], [0, .09]], 80, function (a) { return 1 + .16 * Math.sin(a * 4 + .5) + .08 * Math.sin(a * 7); }), '#b8560f', { y: .66 });
      for (i = 0; i < 5; i++) { var a = .4 + i * 1.27, l = [.5, .3, .42, .58, .34][i]; t.pon(tubo([[Math.cos(a) * .55, .7, Math.sin(a) * .55], [Math.cos(a) * .88, .69, Math.sin(a) * .88], [Math.cos(a) * 1.0, .58, Math.sin(a) * 1.0], [Math.cos(a) * 1.03, .62 - l, Math.sin(a) * 1.03]], .075, 20), '#b8560f'); t.pon(bola(.1), '#b8560f', { x: Math.cos(a) * 1.03, y: .6 - l, z: Math.sin(a) * 1.03, k: [.9, 1.25, .9] }); }
      t.pon(caja(.42, .17, .42, .05), '#ffe88a', { y: .83, ry: .5, rz: .06 }); return t.malla();
    },
    cafe: function () {
      var t = new Taller(), taza = '#fff9ef', na = '#ff800d';
      t.pon(torno([[0, -.7], [.34, -.7], [.42, -.62], [.62, -.4], [.78, 0], [.84, .5], [.86, .56], [.8, .58], [.77, .5], [.71, .1], [.55, -.3], [0, -.42]], 52), function (x, y, z) { return y > -.02 && y < .2 && Math.hypot(x, z) > .74 ? na : taza; });
      t.pon(new T.CylinderGeometry(.77, .74, .06, 44), '#5b2a14', { y: .45 }); t.pon(aro(.72, .035), '#a8693a', { y: .475, rx: PI / 2, k: [1, 1, .5] });
      t.pon(tubo([[0, 0], [.17, .13], [.33, .03], [.26, -.2], [0, -.4], [-.26, -.2], [-.33, .03], [-.17, .13]], .055, 60, true), '#f3d7ac', { y: .485, z: .09, rx: -PI / 2, k: [1, 1, .35] });
      t.pon(tubo([[.76, .34], [1.05, .4], [1.24, .16], [1.12, -.16], [.66, -.26]], .095, 30), taza);
      t.pon(torno([[0, -.8], [.5, -.8], [.9, -.74], [1.2, -.62], [1.22, -.57], [1.16, -.58], [.88, -.68], [.45, -.72], [0, -.72]], 52), function (x, y, z) { return Math.hypot(x, z) > 1.06 ? na : taza; }); return t.malla();
    },
    papa: function () { var t = new Taller(), q = azar(5); [[0, 0, 0, .1], [.3, -.12, .16, -.35], [-.3, .06, .1, .42]].forEach(function (d, i) { var g = new T.RoundedBoxGeometry(.27, 1.9 - i * .25, .27, 3, .06), p = g.attributes.position; g.translate(0, 0, 0); t.pon(g, function (x, y) { return mezcla('#ffd23e', '#e39a1c', (Math.abs(y) - .62) * 1.6); }, { x: d[0], y: d[1], z: d[2], rz: d[3], ry: q() }); }); return t.malla(); },
    chile: function () {
      var t = new Taller(); t.pon(torno([[0, -1.02], [.1, -.95], [.27, -.7], [.5, -.3], [.62, .1], [.58, .42], [.36, .6], [0, .58]], 60, function (a, y) { return 1 + .07 * Math.sin(a * 4 + y * 1.5) * lim((y + 1) * 1.4) + .02 * Math.sin(y * 13); }), function (x, y) { return mezcla('#ff3d12', '#ff8a12', (y + 1) * .75); });
      t.pon(torno([[0, .66], [.1, .66], [.26, .6], [.34, .5], [.3, .5], [0, .56]], 40, function (a) { return 1 + .22 * Math.sin(a * 5); }), '#3f9c32'); t.pon(tubo([[0, .6], [.02, .82], [.14, 1.04]], .065, 14), '#3f9c32'); t.pon(bola(.066), '#5fbf45', { x: .14, y: 1.04 }); return t.malla();
    },
    limon: function () {
      var t = new Taller(), i; t.pon(torno([[0, -.13], [.88, -.13], [.98, -.09], [1, 0], [.98, .09], [.88, .13], [0, .13]], 56), function (x, y, z) { var r = Math.hypot(x, z); return r > .9 ? '#4fae3a' : '#f4fbd5'; });
      for (var l = -1; l < 2; l += 2) for (i = 0; i < 8; i++) { var a = (i + .5) / 8 * TAU, w = .33; t.pon(placa([[.14, 0], [.45, -.17], [.74, -.26], [.8, 0], [.74, .26], [.45, .17]], .09, .035), '#a9da3f', { rx: -PI / 2, y: l * .125, rz: a }); } return t.malla();
    },
    panucho: function () {
      var t = new Taller(), q = azar(23), i, a, r; t.pon(torno([[0, -.12], [.8, -.13], [.97, -.08], [1, 0], [.95, .07], [.8, .09], [0, .09]], 60, function (a) { return 1 + .015 * Math.sin(a * 6); }), function (x, y, z) { return mezcla('#ffc64d', '#cf7f22', Math.pow(lim(.5 + .5 * Math.sin(x * 6 + 2) * Math.sin(z * 7)), 4)); });
      t.pon(torno([[0, .07], [.72, .07], [.8, .11], [.72, .16], [0, .17]], 60, function (a) { return 1 + .05 * Math.sin(a * 7); }), '#4a2018'); t.pon(hoja(.76, 0, .07, 9, .04, 8), VERDE, { y: .2 });
      for (i = 0; i < 17; i++) { a = i * 2.4; r = Math.sqrt(i / 17) * .58; t.pon(bola(.17, .12, i + 9), i % 3 ? CARNE : '#e0824a', { x: Math.cos(a) * r, z: Math.sin(a) * r, y: .3 + (1 - r) * .13, k: [1.35, .7, .8], ry: q() * 6 }); }
      for (i = 0; i < 6; i++) { a = i * 1.05 + .3; r = .36; cebolla(t, Math.cos(a) * r, .5, Math.sin(a) * r, .18, PI / 2 + (q() - .5) * .7, 0, q() * 6); }
      t.pon(placa([[-.36, -.02], [-.14, .15], [.15, .16], [.37, 0], [.13, -.02], [-.13, -.03]], .13, .045), function (x, y) { return mezcla('#e9e27a', '#69a93a', (y - .02) * 8); }, { y: .56, rx: -PI / 2 + .25, rz: .5, k: 1.15 }); return t.malla();
    },
    agua: function () {
      var t = new Taller(), i; t.pon(torno([[0, -1], [.44, -1], [.5, -.95], [.6, 0], [.68, .72], [.6, .74], [0, .72]], 48), function (x, y) { return y < -.86 ? '#ffd7e3' : mezcla('#b8124f', '#f0386f', (y + .9) * .6); });
      t.pon(aro(.695, .05), '#ffe6ee', { y: .84, rx: PI / 2 }); t.pon(new T.CylinderGeometry(.7, .68, .14, 48, 1, true), '#ffc3d5', { y: .78 });
      [[-.24, .76, .2, .4], [.2, .78, .24, 1.1], [-.05, .8, -.25, .2]].forEach(function (d) { t.pon(caja(.34, .34, .34, .07), '#fff0f5', { x: d[0], y: d[1], z: d[2], ry: d[3], rx: .4 }); });
      t.pon(new T.CylinderGeometry(.065, .065, 1.3, 14), function (x, y) { return Math.sin(y * 17) > 0 ? '#ff800d' : '#fff9ef'; }, { x: .24, y: 1.12, z: -.12, rz: -.24 });
      t.pon(new T.CylinderGeometry(.36, .36, .1, 34), function (x, y, z) { return Math.hypot(x, z) > .3 ? '#4fae3a' : '#c6e86a'; }, { x: -.62, y: .92, rx: PI / 2, rz: 0, ry: .3 }); return t.malla();
    },
    aguacate: function () {
      var t = new Taller(), q = [[0, 1.05], [.3, .92], [.42, .55], [.62, .1], [.7, -.35], [.5, -.78], [0, -.95], [-.5, -.78], [-.7, -.35], [-.62, .1], [-.42, .55], [-.3, .92]], m = function (k) { return q.map(function (v) { return [v[0] * k, (v[1] + .1) * k - .1]; }); };
      t.pon(placa(q, .62, .26), '#2f6b2c', { z: -.12 }); t.pon(placa(m(.93), .12, .04), '#8cc63f', { z: .17 }); t.pon(placa(m(.8), .12, .04), '#e8ec8a', { z: .2 }); t.pon(bola(.33), '#8a4a20', { y: -.3, z: .26 }); t.pon(bola(.07), '#d79a68', { x: -.12, y: -.17, z: .54, k: [1, 1.4, .4], rz: .6 }); return t.malla();
    },
    jitomate: function () {
      var t = new Taller(); t.pon(torno([[0, -.72], [.4, -.74], [.82, -.45], [.96, 0], [.82, .44], [.42, .68], [.12, .6], [0, .55]], 60, function (a, y) { return 1 + .04 * Math.cos(a * 5); }), '#ee3a26');
      for (var i = 0; i < 5; i++) t.pon(placa([[.02, -.09], [.3, -.12], [.62, 0], [.3, .12], [.02, .09]], .09, .035), '#3f9c32', { y: .67, rx: -PI / 2, rz: i * TAU / 5, }); t.pon(tubo([[0, .6], [.02, .8], [.09, .95]], .06, 10), '#3f9c32'); return t.malla();
    },
    flan: function () {
      var t = new Taller(), i; t.pon(torno([[0, -.6], [.86, -.6], [.98, -.52], [.95, -.35], [.78, .4], [.7, .5], [0, .52]], 52), function (x, y) { return mezcla('#f7b733', '#ffe08a', (y + .6) * .9); }); t.pon(torno([[0, .46], [.72, .44], [.8, .48], [.74, .58], [.5, .61], [0, .58]], 60, function (a) { return 1 + .03 * Math.sin(a * 5); }), '#b04a0c');
      for (i = 0; i < 9; i++) { var a = i / 9 * TAU, l = [.5, .28, .42, .22, .55, .3, .4, .24, .46][i]; t.pon(tubo([[Math.cos(a) * .72, .53, Math.sin(a) * .72], [Math.cos(a) * .82, .4, Math.sin(a) * .82], [Math.cos(a) * (.83 + l * .22), .4 - l, Math.sin(a) * (.83 + l * .22)]], .085, 14), '#b04a0c'); t.pon(bola(.1), '#b04a0c', { x: Math.cos(a) * (.83 + l * .22), y: .39 - l, z: Math.sin(a) * (.83 + l * .22), k: [.95, 1.2, .95] }); }
      t.pon(torno([[0, -.7], [.7, -.7], [1.25, -.62], [1.35, -.52], [1.28, -.52], [.9, -.6], [0, -.6]], 52), '#fff9ef'); return t.malla();
    },
    tocino: function () {
      var t = new Taller(), U = 60, V = 12, p = [], ix = [], i, j; for (i = 0; i <= U; i++) for (j = 0; j < V; j++) { var x = (i / U - .5) * 2.1, a = j / V * TAU, ca = Math.cos(a), sa = Math.sin(a), pu = Math.min(1, Math.min(i, U - i) / 2 + .02), z = Math.sign(ca) * Math.pow(Math.abs(ca), .35) * .34 * (.82 + .18 * pu), y = Math.sin(x * 6.2) * .17 + sa * .05 * pu; p.push(x, y, z + Math.sin(x * 2.3) * .08); }
      for (i = 0; i < U; i++) for (j = 0; j < V; j++) { var b = i * V + j, c = i * V + (j + 1) % V; ix.push(b, b + V, c, c, b + V, c + V); } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g = g.toNonIndexed(); 
      t.pon(g, function (x, y, z) { var f = z - Math.sin(x * 2.3) * .08; return Math.abs(f + .02) < .075 || f > .29 ? '#ffd9b8' : '#c33a22'; }); return t.malla();
    },
    grano: function () { var t = new Taller(), g = new T.SphereGeometry(1, 30, 22), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = .13 * Math.sin(x * 2.4), w = z > 0 ? Math.exp(-Math.pow((y - s) / .13, 2)) * .34 * z : 0; p.setXYZ(i, x, y * .72, z * (z > 0 ? .4 : .58) - w); } g.computeVertexNormals(); t.pon(g, function (x, y, z) { return mezcla('#7a3b1a', '#2e1108', z > 0 ? Math.exp(-Math.pow((y / .72 - .13 * Math.sin(x * 2.4)) / .14, 2)) : 0); }); return t.malla(); },
    cilantro: function () { var t = new Taller(); [[0, .3, 0, 1], [-.42, .02, .95, .82], [.42, .02, -.95, .82]].forEach(function (d) { t.pon(placa([[0, -.42], [.22, -.2], [.42, -.12], [.36, .08], [.5, .26], [.26, .3], [.16, .52], [0, .42], [-.16, .52], [-.26, .3], [-.5, .26], [-.36, .08], [-.42, -.12], [-.22, -.2]], .1, .04), function (x, y) { return mezcla('#3f9c32', '#7cc84a', y + .4); }, { x: d[0], y: d[1], rz: d[2], k: d[3] }); }); t.pon(tubo([[0, 0], [.02, -.45], [-.05, -.95]], .045, 12), '#5cae3c'); return t.malla(); },
    aroCebolla: function () { var t = new Taller(); t.pon(aro(.8, .13), ROSA, { k: [1, 1, 1.5] }); t.pon(aro(.66, .07), '#ffd3e2', { k: [1, 1, 2.4] }); return t.malla(); }
  };
  // luz de estudio y materiales (el segundo es el contorno de caricatura)
  function estudio(ren, esc) {
    var s = new T.Scene(); s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: '#8f8078', side: T.BackSide })));
    [['#ffffff', 10, 3, 0, 9, 3, 3.4], ['#fff1dc', 3, 9, -9, 2, 4, 2.6], ['#ffb870', 2, 8, 9, 0, -3, 2.6], ['#ffffff', 5, 5, 3, 4, 9, 1.8]].forEach(function (q) { var m = new T.MeshBasicMaterial({ color: q[0] }), l = new T.Mesh(new T.BoxGeometry(q[1], q[2], .1), m); m.color.multiplyScalar(q[6]); l.position.set(q[3], q[4], q[5]); l.lookAt(0, 0, 0); s.add(l); });
    var pm = new T.PMREMGenerator(ren); esc.environment = pm.fromScene(s, .03).texture; pm.dispose(); esc.environmentIntensity = .62; ren.toneMapping = T.NoToneMapping;
    esc.add(new T.HemisphereLight('#fff6e8', '#a2705a', 1.15)); var l = new T.DirectionalLight('#fffaf0', 1.7); l.position.set(-4, 7, 8); esc.add(l); var r = new T.DirectionalLight('#ffb35c', 1.1); r.position.set(7, 1, -5); esc.add(r);
  }
  function materiales() {
    var a = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0 }), b = new T.MeshBasicMaterial({ color: '#2b0e0c', side: T.BackSide });
    b.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normalize(normal)*.032;').replace('#include <common>', '#include <common>\n#ifndef USE_ENVMAP\n#endif'); }; return [a, b];
  }

  // ==========================================================================
  // El vuelo: una sola ráfaga, veloz, y se acaba
  // ==========================================================================
  var ALTO = 10, DIST = ALTO / 2 / Math.tan(13 * PI / 180); // la portada mide 10 unidades de alto
  // estas se mecen (el café no se tira); las demás dan vueltas
  var MECE = { hamburguesa: 1, hotcakes: 1, cafe: 1, flan: 1, agua: 1, taco: 1, panucho: 1 };
  var GRANDES = ["taco", "hamburguesa", "cafe", "huevo", "chile", "hotcakes", "panucho", "limon", "agua", "aguacate", "flan", "papa", "jitomate", "tocino"];
  var CHICAS = ["grano", "cilantro", "aroCebolla", "grano", "limon", "grano", "cilantro"];
  var q = azar(2024), mallas = {}, mats, W, H, movil, atras, frente;
  function entre(a, b) { return a + (b - a) * q(); }

  // atrás = entre la foto y el texto; frente = por encima de todo. z positiva = más cerca de la cámara
  function Capa(z) {
    var c = this.c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:" + z + ";opacity:var(--hero-fade,1)";
    this.ren = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.esc = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, 1, 80); this.cam.position.z = DIST; estudio(this.ren, this.esc);
    this.esc.fog = new T.Fog("#2a1511", DIST - 1, DIST + 17); this.vuelan = [];
  }
  Capa.prototype.mide = function () { this.ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); this.ren.setSize(W, H, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); };
  Capa.prototype.pinta = function () { this.ren.render(this.esc, this.cam); };
  Capa.prototype.cierra = function () { this.c.remove(); this.ren.dispose(); if (this.ren.forceContextLoss) this.ren.forceContextLoss(); };

  // el mismo camino que hacía el viento: ola por abajo del texto y subida a la derecha (0 arriba, 1 abajo)
  function carril(x, l) {
    if (movil) return .9 - .36 * suave((x - .2) / .9) + l * .12;
    return .84 - .07 * Math.sin(x * 5.2) - .66 * suave((x - .48) / .6) + l * mez(.14, .36, suave((x - .25) / .75));
  }
  function lanza(capa, tipo, o) {
    var m = new T.Mesh(mallas[tipo], mats[0]); m.add(new T.Mesh(mallas[tipo], mats[1])); m.scale.setScalar(o.r); m.visible = false;
    m.userData = { t: -o.espera, dura: o.dura, r: o.r, z: o.z, l: o.l, y: o.y, mece: MECE[tipo], a: entre(-.5, .5), b: entre(-.6, .6), c: entre(-.35, .35), va: entre(3, 6.5) * (q() < .5 ? -1 : 1), vb: entre(1.6, 3.4) * (q() < .5 ? -1 : 1), f: q() * TAU };
    capa.esc.add(m); capa.vuelan.push(m);
  }
  function mueve(capa, dt) {
    for (var i = capa.vuelan.length - 1; i >= 0; i--) {
      var m = capa.vuelan[i], d = m.userData, s = (d.t += dt) / d.dura; if (s <= 0) continue;
      if (s >= 1) { capa.esc.remove(m); capa.vuelan.splice(i, 1); continue; }
      var esc = (DIST - d.z) / DIST, ancho = ALTO * esc * W / H, x = (s - .5) * (ancho + d.r * 3.4), xn = x / ancho + .5;
      var yf = d.y == null ? carril(xn, d.l) : d.y - .16 * Math.sin(xn * PI) + d.l * (xn - .5);
      m.visible = true; m.position.set(x, (.5 - yf) * ALTO * esc, d.z);
      if (d.mece) m.rotation.set(.5 + d.c * .5 + Math.sin(s * 5 + d.f) * .18, d.b + s * d.vb * .8, d.c + (.5 - s) * .9);
      else m.rotation.set(.55 + d.a + Math.sin(s * d.va * .8 + d.f) * .75, d.b + Math.sin(s * d.vb + d.f) * .8, d.f + s * d.va);
    }
  }
  function rafaga() {
    var i, n = movil ? 13 : Math.max(18, Math.min(28, Math.round(W / H * 9))), k = movil ? .72 : 1, capa = movil ? frente : atras, lapso = movil ? 1.7 : 1.9;
    for (i = 0; i < n; i++) lanza(capa, GRANDES[i % GRANDES.length], { r: entre(.82, 1.14) * k, z: entre(-3.5, 1.5), l: [-.75, .35, -.2, .8, -.5, .1][i % 6] + entre(-.12, .12), dura: movil ? entre(1.05, 1.4) : entre(1.35, 1.8), espera: i / n * lapso });
    for (i = 0; i < (movil ? 12 : 30); i++) lanza(capa, CHICAS[i % CHICAS.length], { r: entre(.2, .38) * k, z: entre(-3, 3), l: entre(-1.1, 1.1), dura: entre(1, 1.7), espera: entre(0, lapso) });
    for (i = 0; i < (movil ? 3 : 7); i++) lanza(atras, GRANDES[(i * 3 + 1) % GRANDES.length], { r: entre(.8, 1), z: entre(-13, -9), y: entre(.1, .6), l: entre(-.5, .1), dura: entre(1.7, 2.2), espera: i * .24 });
    if (!movil) [["chile", .25, .98, -.25, .82], ["taco", .75, .97, -.75, 1.05], ["limon", 1.2, 1, -.45, .8], ["huevo", 1.65, .95, -.7, .9]].forEach(function (d) { lanza(frente, d[0], { r: d[4] * 1.1, z: 8, y: d[2], l: d[3], dura: 1.05, espera: d[1] }); });
  }

  function mide() { var r = portada.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); movil = W < 700; if (atras) atras.mide(); if (frente) frente.mide(); }
  function arranca() {
    T = window.THREE; if (!T) return; mide();
    try { atras = new Capa(-1); frente = new Capa(3); mats = materiales(); } catch (e) { return; }
    // se arma una pieza por turno para no trabar la página
    var lista = Object.keys(PLATILLOS), n = 0;
    (function arma() { if (n < lista.length) { mallas[lista[n]] = PLATILLOS[lista[n]](); n++; setTimeout(arma, 0); } else vuela(); })();
  }
  function vuela() {
    if (window.scrollY > window.innerHeight * .4) return; // ya bajó: no estorbar
    var velo = portada.querySelector(".hero-overlay"), antes = 0, capas = [atras, frente];
    velo.parentNode.insertBefore(atras.c, velo.nextSibling); portada.appendChild(frente.c); mide(); rafaga();
    capas.forEach(function (c) { c.vuelan.forEach(function (m) { m.visible = true; m.position.set(0, 99, 0); }); c.pinta(); c.vuelan.forEach(function (m) { m.visible = false; }); }); // calienta la tarjeta gráfica fuera de cuadro
    function cuadro(ms) {
      var dt = antes ? Math.min(.1, (ms - antes) / 1000) : .016; antes = ms;
      capas = capas.filter(function (c) { mueve(c, dt); if (c.vuelan.length) { c.pinta(); return true; } c.cierra(); return false; });
      if (capas.length) requestAnimationFrame(cuadro); else { window.removeEventListener("resize", mide); atras = frente = null; }
    }
    window.addEventListener("resize", mide); requestAnimationFrame(cuadro);
  }
  function carga() { if (window.scrollY > window.innerHeight * .4) return; var s = document.createElement("script"); s.src = "tres.min.js"; s.async = true; s.onload = arranca; document.body.appendChild(s); }
  // si está la animación de entrada, la comida espera a que suba el telón
  function empieza() { if (document.documentElement.classList.contains("con-intro")) window.addEventListener("petropolys:intro-fin", carga, { once: true }); else carga(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", empieza); else empieza();
})();
