/* L'orbe de l'assistant : des milliers de points d'or calculés par la carte graphique.
   Orbe.suivre(element) la place au centre d'un élément de la page ; Orbe.mode : repos, ecoute, reflechit, parle. */
window.Orbe = (() => {
  const O = { mode: 'repos', niveau: 0, cible: null, echelle: .42, alpha: 1 };
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const toile = document.createElement('canvas');
  toile.id = 'toile'; toile.setAttribute('aria-hidden', 'true');
  document.body.prepend(toile);
  const gl = toile.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  O.suivre = (el, opts = {}) => { O.cible = el; O.echelle = opts.echelle ?? .42; O.alpha = opts.alpha ?? 1; O.eveil?.(); };
  O.parler = (ms = 2400) => {
    O.mode = 'parle'; O.eveil?.();
    const debut = performance.now();
    (function bat() {
      const t = (performance.now() - debut) / 1000;
      O.niveau = Math.max(0, .22 + .2 * Math.sin(t * 11) * Math.sin(t * 3.3) + .08 * Math.sin(t * 23));
      if (performance.now() - debut < ms && O.mode === 'parle') requestAnimationFrame(bat); else { O.niveau = 0; if (O.mode === 'parle') O.mode = 'repos'; }
    })();
  };
  if (!gl) return O;
  const SOMMETS = `
attribute vec4 a;
uniform float t, taille, alpha;
uniform vec4 m;
uniform vec2 ech, centre, tour;
varying vec3 teinte;
varying float eclat;
void main() {
  vec3 p = a.xyz;
  float s = a.w, r = length(p);
  vec3 d = p / r;
  float k = .016 * sin(t * .9 + d.y * 2.5) + .010 * sin(t * .65 + d.x * 4.);
  k += m.x * (.035 * sin(t * 2.) + .06 * sin(d.y * 8. + t * 3.2));
  float onde = .5 * sin(d.y * 9. - t * 7.) + .35 * sin(atan(d.z, d.x) * 6. + t * 4.) + .3 * sin(d.x * 13. + t * 9.);
  k += m.z * ((.03 + m.w * .34) * onde + m.w * .13);
  p += p * k;
  vec3 q = d * 2.3 + s * 2.;
  vec3 f = vec3(sin(q.y * 1.9 + t * 1.15) + cos(q.z * 2.7 - t * .85),
                sin(q.z * 2.1 + t * 1.) + cos(q.x * 2.9 + t * 1.2),
                sin(q.x * 2.3 - t * 1.05) + cos(q.y * 2.5 + t * .8));
  float fuite = step(.62, s) * pow(.5 + .5 * sin(t * (.6 + s * .9) + s * 60.), 3.);
  p += m.y * (f * (.09 + .13 * s) + d * fuite * .32);
  float c = cos(tour.x), n = sin(tour.x);
  p.xz = mat2(c, -n, n, c) * p.xz;
  c = cos(tour.y); n = sin(tour.y);
  p.yz = mat2(c, -n, n, c) * p.yz;
  float z = 3.4 / (3.4 - p.z);
  gl_Position = vec4(centre + p.xy * ech * z, 0., 1.);
  float avant = smoothstep(-1.1, 1.1, p.z);
  gl_PointSize = taille * (.55 + .75 * avant) * (.8 + .5 * s) * z * (1. + m.z * m.w * .5);
  vec3 base = mix(vec3(.42, .25, .07), vec3(.98, .76, .36), avant);
  vec3 vert = vec3(1., .90, .66);
  vec3 or_ = mix(vec3(.80, .36, .10), vec3(1., .66, .30), avant);
  vec3 clair = mix(vec3(.72, .48, .18), vec3(1., .96, .84), avant * (.5 + .5 * m.w));
  teinte = mix(base, vert, m.x * .75);
  teinte = mix(teinte, mix(base, or_, step(.3, s)), m.y);
  teinte = mix(teinte, clair, m.z);
  float scintille = .88 + .12 * sin(t * .9 + s * 40.);
  eclat = alpha * scintille * (.16 + .62 * avant) * (r < .7 ? .75 : 1.);
}`;
  const POINTS = `
precision mediump float;
varying vec3 teinte;
varying float eclat;
void main() {
  float o = smoothstep(.5, .08, length(gl_PointCoord - .5)) * eclat;
  gl_FragColor = vec4(teinte * o, o);
}`;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, POINTS]].forEach(([type, src]) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  });
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return O;
  gl.useProgram(prog);
  const petit = innerWidth < 760;
  const total = petit ? 6000 : 11000, surface = Math.round(total * .8);
  const pts = new Float32Array(total * 4);
  for (let i = 0; i < total; i++) {   // spirale de Fibonacci, et un noyau plus dense
    const noyau = i >= surface, j = noyau ? i - surface : i, nb = noyau ? total - surface : surface;
    const y = 1 - 2 * (j + .5) / nb, r = Math.sqrt(1 - y * y), an = j * 2.399963;
    const rayon = noyau ? .16 + .38 * Math.random() ** .7 : 1 - .05 * Math.random() ** 3;
    pts.set([Math.cos(an) * r * rayon, y * rayon, Math.sin(an) * r * rayon, Math.random()], i * 4);
  }
  for (let i = total - 1; i > 0; i--) {   // mélangés : on peut n'en dessiner qu'une partie
    const j = Math.floor(Math.random() * (i + 1));
    for (let k = 0; k < 4; k++) [pts[i * 4 + k], pts[j * 4 + k]] = [pts[j * 4 + k], pts[i * 4 + k]];
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  const att = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(att);
  gl.vertexAttribPointer(att, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const u = Object.fromEntries(['t', 'taille', 'alpha', 'm', 'ech', 'centre', 'tour'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const poids = { ecoute: 0, reflechit: 0, parle: 0 };
  let temps = 0, tour = .5, avant = performance.now(), volume = 0, tourne = false, pos = null;

  function tailler() {
    const dpr = Math.min(devicePixelRatio, 2);
    toile.width = Math.round(innerWidth * dpr); toile.height = Math.round(innerHeight * dpr);
  }
  function viser() {
    const el = O.cible;
    if (!el) return { x: .5, y: .5, r: .2, a: 0 };
    const b = el.getBoundingClientRect();
    return { x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight,
             r: Math.min(b.width, b.height) * O.echelle / Math.min(innerWidth, innerHeight), a: O.alpha };
  }
  function image(ms) {
    const dt = Math.min((ms - avant) / 1000, .05); avant = ms;
    let actif = false;
    for (const k in poids) {
      const but = O.mode === k ? 1 : 0;
      poids[k] += (but - poids[k]) * Math.min(dt * 3.5, 1);
      if (Math.abs(but - poids[k]) > .002) actif = true; else poids[k] = but;
    }
    const c = viser();
    if (!pos) pos = { ...c };
    pos.x = c.x; pos.y = c.y;   // suit le défilement sans retard
    for (const k of ['r', 'a']) {
      pos[k] += (c[k] - pos[k]) * Math.min(dt * 4, 1);
      if (Math.abs(c[k] - pos[k]) > .0005) actif = true;
    }
    volume += ((O.mode === 'parle' ? O.niveau : 0) - volume) * Math.min(dt * 16, 1);
    temps += dt;
    if (!calme.matches) tour += dt * (.06 + poids.ecoute * .12 + poids.reflechit * .22 + poids.parle * .2);
    const L = toile.width, H = toile.height, R = pos.r * Math.min(L, H);
    gl.viewport(0, 0, L, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const visible = pos.a > .01 && pos.y > -.6 && pos.y < 1.6;
    if (visible) {
      gl.uniform1f(u.t, temps);
      gl.uniform1f(u.alpha, pos.a);
      gl.uniform1f(u.taille, Math.max(1.5 * Math.min(devicePixelRatio, 2), R * (petit ? .021 : .0165)));
      const mesure = calme.matches ? .25 : 1;
      gl.uniform4f(u.m, poids.ecoute * mesure, poids.reflechit * mesure, poids.parle * mesure, volume);
      gl.uniform2f(u.ech, R * 2 / L, R * 2 / H);
      gl.uniform2f(u.centre, pos.x * 2 - 1, 1 - pos.y * 2);
      gl.uniform2f(u.tour, tour, .32);
      const part = Math.min(1, Math.max(.25, (R / (220 * Math.min(devicePixelRatio, 2))) ** 1.4));
      gl.drawArrays(gl.POINTS, 0, Math.round(total * part));
    }
    tourne = !document.hidden && (actif || (!calme.matches && visible));
    if (tourne) requestAnimationFrame(image);
  }
  O.eveil = () => { if (tourne) return; tourne = true; avant = performance.now(); requestAnimationFrame(image); };
  addEventListener('resize', () => { tailler(); O.eveil(); });
  addEventListener('scroll', () => O.eveil(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) O.eveil(); });
  tailler(); O.eveil();
  return O;
})();
