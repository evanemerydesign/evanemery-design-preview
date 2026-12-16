/* Opening scene: two six-axis arms hold one surface between them, after FIN.0.
   Joint positions are solved each frame (yaw + two-link inverse kinematics),
   and the angles printed under the scene are the solved values. */
(() => {
  const box = document.querySelector(".cell-scene"); if (!box || !window.THREE) return;
  const T = THREE, canvas = box.querySelector("canvas"), V = (x, y, z) => new T.Vector3(x, y, z);
  let gl; try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
  box.classList.add("live");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.outputEncoding = T.sRGBEncoding;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 60);
  scene.add(new T.HemisphereLight(0xffffff, 0xb8a860, .85));
  const sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(-3, 8, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); scene.add(sun);

  // floor: 0.25 grid with a heavier 1.0 rule
  const g1 = new T.GridHelper(24, 96, 0x161616, 0x161616), g2 = new T.GridHelper(24, 24, 0x161616, 0x161616);
  [[g1, .12], [g2, .34]].forEach(([g, o]) => { g.material.transparent = true; g.material.opacity = o; g.material.depthWrite = false; scene.add(g); });
  const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.ShadowMaterial({ opacity: .3, color: 0x161616 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.004; floor.receiveShadow = true; scene.add(floor);

  const skin = c => new T.MeshLambertMaterial({ color: new T.Color(c).convertSRGBToLinear(), flatShading: true }), INK = new T.LineBasicMaterial({ color: 0x161616 });
  const part = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.add(new T.LineSegments(new T.EdgesGeometry(geo, 24), INK)); scene.add(m); return m; };
  const UP = V(0, 1, 0), L1 = 1.5, L2 = 1.45, SH = .86, OFF = .24, TOOL = .42, BAR = 1.05;
  function arm(x, dir) {
    const o = skin(0x2e2e2e), w = skin(0xfbf9f4), k = skin(0x161616), B = V(x, 0, 0);
    const base = part(new T.CylinderGeometry(.42, .5, .22, 12), k); base.position.set(x, .11, 0);
    const col = part(new T.CylinderGeometry(.3, .38, .5, 10), o); col.position.set(x, .47, 0);
    const a = part(new T.CylinderGeometry(.17, .25, 1, 8), o), b = part(new T.CylinderGeometry(.11, .19, 1, 8), o), t = part(new T.CylinderGeometry(.08, .1, 1, 8), w);
    const j = [[.3, .62], [.23, .5], [.15, .34]].map(([r, l]) => part(new T.CylinderGeometry(r, r, l, 18), w));
    const bar = part(new T.BoxGeometry(.07, BAR * 2, .07), k);
    const q = new T.Quaternion(), span = (m, p, e) => { const d = e.clone().sub(p); m.scale.y = d.length(); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
    return (target, aim, barDir) => {
      const wrist = target.clone().addScaledVector(aim, -TOOL), yaw = Math.atan2(wrist.z - B.z, (wrist.x - B.x));
      const f = V(Math.cos(yaw), 0, Math.sin(yaw)), hinge = V(-f.z, 0, f.x), s = B.clone().addScaledVector(f, OFF).setY(SH);
      const h = wrist.clone().sub(s), r = h.dot(f), y = h.y, D = Math.min(Math.hypot(r, y), L1 + L2 - .02);
      const A = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), a1 = Math.atan2(y, r) + A, E = Math.acos((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2));
      const el = s.clone().addScaledVector(f, Math.cos(a1) * L1).addScaledVector(UP, Math.sin(a1) * L1);
      col.quaternion.setFromAxisAngle(UP, -yaw); span(a, s, el); span(b, el, wrist); span(t, wrist, target);
      [s, el, wrist].forEach((p, i) => { j[i].position.copy(p); j[i].quaternion.setFromUnitVectors(UP, hinge); });
      bar.position.copy(target); bar.quaternion.setFromUnitVectors(UP, barDir);
      const deg = v => v * 180 / Math.PI; let y0 = deg(yaw) - (dir < 0 ? 180 : 0); y0 = ((y0 + 540) % 360) - 180;
      return [y0, deg(a1) - 90, 180 - deg(E)];
    };
  }
  const left = arm(-2.75, 1), right = arm(2.75, -1);

  // the surface: warp and weft as a real mesh, coloured by which way it faces
  const NU = 72, NV = 30, geo = new T.PlaneGeometry(1, 1, NU, NV), P = geo.attributes.position;
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, extensions: { derivatives: true },
    vertexShader: "varying vec2 u;varying vec3 n;void main(){u=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;varying vec3 n;
      float line(float v,float c){float x=v*c;float w=fwidth(x);return 1.-smoothstep(w*.6,w*1.5,abs(fract(x-.5)-.5));}
      void main(){vec3 m=normalize(n);float a=.5+.5*dot(m,normalize(vec3(.35,.8,.5)));
      vec3 c=mix(vec3(.66,.64,.59),vec3(.86,.84,.79),smoothstep(.1,.4,a));c=mix(c,vec3(.95,.93,.89),smoothstep(.42,.64,a));c=mix(c,vec3(.984,.976,.957),smoothstep(.76,.95,a));
      float l=max(line(u.x,36.),line(u.y,15.));gl_FragColor=vec4(mix(c,vec3(.086),l*.75),1.);}` });
  const cloth = new T.Mesh(geo, mat); cloth.castShadow = true; cloth.frustumCulled = false; scene.add(cloth);
  const a0 = V(), b0 = V(), c1 = V(), c2 = V();
  function drape(pl, al, bl, pr, ar, br, t) {
    for (let j = 0, i = 0; j <= NV; j++) { const v = (.5 - j / NV) * 2 * BAR;
      a0.copy(pl).addScaledVector(bl, v); b0.copy(pr).addScaledVector(br, v); const k = a0.distanceTo(b0) * .42;
      c1.copy(a0).addScaledVector(al, k); c2.copy(b0).addScaledVector(ar, k);
      for (let q = 0; q <= NU; q++, i++) { const s = q / NU, r = 1 - s, A = r*r*r, B = 3*r*r*s, C = 3*r*s*s, D = s*s*s, e = Math.sin(Math.PI * s), w = e * .07 * Math.sin(s * 9 + v * 2.4 - t * 1.6);
        P.setXYZ(i, A*a0.x+B*c1.x+C*c2.x+D*b0.x, A*a0.y+B*c1.y+C*c2.y+D*b0.y - e*.1 + w, A*a0.z+B*c1.z+C*c2.z+D*b0.z + w*1.6); } }
    P.needsUpdate = true; geo.computeVertexNormals();
  }

  const out = [...document.querySelectorAll("[data-axis]")], aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  function pose(t) {
    cur.x += (aim.x - cur.x) * .07; cur.y += (aim.y - cur.y) * .07;
    const pl = V(-1.12 + .16*Math.sin(t*.5), 1.72 + .38*Math.sin(t*.62), .42*Math.sin(t*.41)), pr = V(1.12 + .16*Math.sin(t*.37+1) + cur.x*.28, 1.72 + .32*Math.sin(t*.53+2.2) - cur.y*.75, .42*Math.sin(t*.47+1.5) + cur.x*.55);
    const al = V(1, .38*Math.sin(t*.7), .35*Math.cos(t*.43)).normalize(), ar = V(-1, .38*Math.sin(t*.58+1) + cur.y*.35, .35*Math.sin(t*.5) ).normalize();
    const roll = (n, r) => { const u = V(0, Math.cos(r), Math.sin(r)); return u.addScaledVector(n, -u.dot(n)).normalize(); };
    const bl = roll(al, .85 + .6*Math.sin(t*.45)), br = roll(ar, .55 + .6*Math.cos(t*.39) + cur.x*.9);
    const n = [...left(pl, al, bl), ...right(pr, ar, br)]; drape(pl, al, bl, pr, ar, br, t);
    out.forEach((o, i) => { o.textContent = (n[i] < 0 ? "−" : "+") + Math.abs(n[i]).toFixed(1).padStart(5, "0") + "°"; });
    gl.render(scene, cam);
  }
  function size() {
    const w = box.clientWidth, h = box.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h;
    const tan = Math.tan(cam.fov * Math.PI / 360), d = Math.max(3.3 / (tan * cam.aspect), 1.52 / tan) + .5;
    cam.position.set(d * .2, 1.5 + d * .2, d * .96); cam.lookAt(0, 1.36, 0); cam.updateProjectionMatrix();
  }
  let t = 2.2, last = 0, on = true, raf = 0;
  const tick = now => { raf = 0; t += still ? 0 : Math.min(.05, (now - last) / 1000 || 0); last = now; pose(t); if (on && (!still || Math.abs(aim.x-cur.x)+Math.abs(aim.y-cur.y) > .004)) raf = requestAnimationFrame(tick); };
  const go = () => { if (!raf && on) raf = requestAnimationFrame(tick); };
  box.addEventListener("pointermove", e => { const r = box.getBoundingClientRect(); aim.x = ((e.clientX - r.left) / r.width) * 2 - 1; aim.y = ((e.clientY - r.top) / r.height) * 2 - 1; go(); });
  box.addEventListener("pointerleave", () => { aim.x = aim.y = 0; go(); });
  new ResizeObserver(() => { size(); pose(t); }).observe(box);
  new IntersectionObserver(e => { on = e[0].isIntersecting; go(); }).observe(box);
  size(); pose(t); go();
})();
