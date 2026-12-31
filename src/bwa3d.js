/* 3D 筊：自己用 WebGL 畫，不靠任何套件；只有擲的那一秒會連續重畫 */
function createBwa3D(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;

  /* 外形：新月形。中線往兩端翹 K，半寬 W，厚度 HT */
  const K = 0.42, W = 0.41, HT = 0.42, MID = 0.06, TIP = 0.5;
  const widthAt = (s) => W * Math.pow(Math.max(0, 1 - s * s), TIP);
  const pointAt = (s, u, dome) => {
    const w = widthAt(s);
    const z = dome ? HT * Math.pow(w / W, 0.8) * Math.sqrt(Math.max(0, 1 - u * u)) : 0;
    return [s * 1.04, K * s * s - MID + u * w, z - HT / 2];
  };

  const N = 80, M = 30;
  const data = [], index = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const clamp = (x, lim) => Math.max(-lim, Math.min(lim, x));
  for (const dome of [true, false]) {
    const base = data.length / 8;
    for (let i = 0; i <= N; i++) {
      const s = -Math.cos((Math.PI * i) / N);
      for (let j = 0; j <= M; j++) {
        const u = -Math.cos((Math.PI * j) / M);
        let n = [0, 0, -1];
        if (dome) {
          const sc = clamp(s, 0.995), uc = clamp(u, 0.995), e = 0.002;
          n = unit(cross(sub(pointAt(sc + e, uc, true), pointAt(sc - e, uc, true)), sub(pointAt(sc, uc + e, true), pointAt(sc, uc - e, true))));
        }
        data.push(...pointAt(s, u, dome), ...n, dome ? 0 : 1, widthAt(s) * (1 - Math.abs(u)));
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const a = base + i * (M + 1) + j, b = a + M + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const compile = (vs, fs) => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, 'precision mediump float;' + fs]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return prog;
  };

  const block = compile(`
    attribute vec3 p, n; attribute float side, edge;
    uniform mat3 uR; uniform vec3 uT; uniform mat4 uVP;
    varying vec3 vN, vW; varying float vSide, vEdge; varying vec2 vP;
    void main() {
      vW = uR * p + uT; vN = uR * n; vSide = side; vEdge = edge; vP = p.xy;
      gl_Position = uVP * vec4(vW, 1.0);
    }`, `
    uniform vec3 uEye;
    varying vec3 vN, vW; varying float vSide, vEdge; varying vec2 vP;
    void main() {
      vec3 n = normalize(vN), v = normalize(uEye - vW), l = normalize(vec3(-0.45, 0.35, 0.82));
      if (dot(n, v) < 0.0) n = -n;
      /* 傳統硃紅烤漆，兩面同色：平面靠平整的反光和一圈亮邊來分 */
      float face = vSide * smoothstep(0.04, 0.062, vEdge), rim = vSide - face;
      vec3 base = pow(vec3(0.77, 0.07, 0.06), vec3(2.2));
      base = mix(base, pow(vec3(0.88, 0.13, 0.09), vec3(2.2)), rim);
      base *= 1.0 - 0.2 * face;
      float gloss = 1.0 - 0.8 * vSide;
      float diff = max((dot(n, l) + 0.3) / 1.3, 0.0);
      vec3 amb = mix(vec3(0.16, 0.12, 0.11), vec3(0.40, 0.40, 0.42), n.z * 0.5 + 0.5);
      vec3 col = base * (amb + diff * 0.72);
      /* 烤漆反光：一個銳利亮點、一層柔光、一道窗光 */
      vec3 h = normalize(l + v), r = reflect(-v, n);
      col += vec3(1.0, 0.96, 0.92) * pow(max(dot(n, h), 0.0), 110.0) * (0.7 * gloss - 0.02 * face);
      col += vec3(1.0, 0.9, 0.85) * pow(max(dot(n, h), 0.0), 14.0) * (0.1 * gloss - 0.015);
      float band = exp(-pow((r.z - 0.72) / 0.09, 2.0)) * smoothstep(0.55, -0.35, r.x);
      col += vec3(1.0) * band * 0.2 * (1.0 - vSide);
      col += vec3(0.9, 0.55, 0.5) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.14;
      col += vec3(1.0, 0.3, 0.25) * face * 0.014 * exp(-pow((vP.x * 0.5 - vP.y + 0.05) / 0.2, 2.0));
      gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
    }`);

  const shade = compile(`
    attribute vec2 q; uniform mat4 uVP; uniform vec2 uC; varying vec2 vQ;
    void main() { vQ = q; gl_Position = uVP * vec4(q + uC, 0.0, 1.0); }`, `
    uniform float uYaw, uBlur, uAlpha, uSquash, uAir; varying vec2 vQ;
    void main() {
      float c = cos(uYaw), s = sin(uYaw);
      vec2 p = vec2(c * vQ.x + s * vQ.y, -s * vQ.x + c * vQ.y);
      float x = p.x / 1.04, f = max(1.0 - x * x, 0.0);
      float d = abs(p.y - (0.42 * x * x - 0.06) * uSquash) - 0.41 * pow(f, 0.5) * uSquash;
      float a = smoothstep(uBlur, -uBlur * 0.7, d) * smoothstep(1.0 + uBlur, 1.0 - uBlur, abs(x)) * uAlpha;
      a = mix(a, smoothstep(1.25, 0.15, length(vQ / vec2(0.95, 0.55))) * uAlpha, uAir);
      gl_FragColor = vec4(vec3(0.24, 0.10, 0.09) * a, a);
    }`);

  const buffer = (target, array) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, array, gl.STATIC_DRAW); return b; };
  const mesh = buffer(gl.ARRAY_BUFFER, new Float32Array(data));
  const tris = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index));
  const quad = buffer(gl.ARRAY_BUFFER, new Float32Array([-2.3, -2, 2.3, -2, -2.3, 2, 2.3, 2]));

  /* 鏡頭：從斜上方往下看 */
  const TILT = 0.66, DIST = 9, SEP = 1.22, DROP = 0.5;
  const eye = [0, -DIST * Math.sin(TILT), DIST * Math.cos(TILT)];
  function viewProjection(aspect) {
    const c = Math.cos(TILT), s = Math.sin(TILT);
    const fx = DIST / 2.68, fy = fx * aspect, near = 1, far = 30;
    const a = -(far + near) / (far - near), b = (-2 * far * near) / (far - near);
    /* 投影 × 鏡頭，直接寫成一個矩陣（以欄為主） */
    return new Float32Array([
      fx, 0, 0, 0,
      0, fy * c, -a * s, s,
      0, fy * s, a * c, -c,
      0, -fy * DROP, -a * DIST + b, DIST,
    ]);
  }

  /* 旋轉矩陣（以欄為主）：Rz(水平角) · Rx(晃動) · Ry(翻面) · Rx(翻滾) */
  const mul = (a, b) => { const r = []; for (let c = 0; c < 3; c++) for (let w = 0; w < 3; w++) r[c * 3 + w] = a[w] * b[c * 3] + a[3 + w] * b[c * 3 + 1] + a[6 + w] * b[c * 3 + 2]; return r; };
  const rx = (t) => [1, 0, 0, 0, Math.cos(t), Math.sin(t), 0, -Math.sin(t), Math.cos(t)];
  const ry = (t) => [Math.cos(t), 0, -Math.sin(t), 0, 1, 0, Math.sin(t), 0, Math.cos(t)];
  const rz = (t) => [Math.cos(t), Math.sin(t), 0, -Math.sin(t), Math.cos(t), 0, 0, 0, 1];

  function draw(pieces) {
    const win = canvas.ownerDocument.defaultView || window;
    const dpr = Math.min(win.devicePixelRatio || 1, 2);
    const wide = Math.round((canvas.clientWidth || 300) * dpr), tall = Math.round((canvas.clientHeight || 190) * dpr);
    if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
    gl.viewport(0, 0, wide, tall);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const vp = viewProjection(wide / tall);

    /* 影子：貼在桌面上，離桌面越高越淡越散 */
    gl.useProgram(shade);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const q = gl.getAttribLocation(shade, 'q');
    gl.enableVertexAttribArray(q);
    gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    const su = (name) => gl.getUniformLocation(shade, name);
    gl.uniformMatrix4fv(su('uVP'), false, vp);
    pieces.forEach((o, i) => {
      const height = Math.max(o.z, 0);
      gl.uniform2f(su('uC'), (i ? SEP : -SEP) + 0.04 + height * 0.2, -0.02 - height * 0.1);
      gl.uniform1f(su('uYaw'), o.yaw);
      gl.uniform1f(su('uBlur'), 0.2 + height * 0.12);
      gl.uniform1f(su('uAlpha'), 0.22 / (1 + height * 1.8));
      gl.uniform1f(su('uSquash'), 0.55 + 0.45 * Math.abs(Math.cos(o.tumble)));
      gl.uniform1f(su('uAir'), Math.min(height * 1.6, 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.disableVertexAttribArray(q);

    gl.useProgram(block);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tris);
    const attrs = [['p', 3, 0], ['n', 3, 12], ['side', 1, 24], ['edge', 1, 28]].map(([name, size, offset]) => {
      const at = gl.getAttribLocation(block, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, offset);
      return at;
    });
    const bu = (name) => gl.getUniformLocation(block, name);
    gl.uniformMatrix4fv(bu('uVP'), false, vp);
    gl.uniform3fv(bu('uEye'), eye);
    pieces.forEach((o, i) => {
      gl.uniformMatrix3fv(bu('uR'), false, new Float32Array(mul(rz(o.yaw), mul(rx(o.rock), mul(ry(o.flip), rx(o.tumble))))));
      gl.uniform3f(bu('uT'), i ? SEP : -SEP, 0, HT / 2 + o.z);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    });
    attrs.forEach((at) => gl.disableVertexAttribArray(at));
  }

  /* flats[i]：true＝平面朝上（原木色），false＝凸面朝上（紅色） */
  const landed = (flats, yaws) => flats.map((flat, i) => ({ z: 0, yaw: yaws[i], flip: flat ? Math.PI : 0, tumble: 0, rock: 0 }));
  /* 擲的過程：t 從 0 到 1；大部分時間在空中翻，最後落地彈一下、晃一晃 */
  function pose(t, from, to) {
    const air = Math.min(t / 0.72, 1), after = Math.max(t - 0.72, 0) / 0.28;
    const ease = 1 - Math.pow(1 - air, 1.6);
    return to.map((end, i) => {
      const start = from[i];
      const bounce = after ? 0.16 * Math.sin(Math.PI * Math.min(after / 0.55, 1)) : 0;
      return {
        z: after ? bounce : 4 * (0.88 + i * 0.1) * air * (1 - air),
        yaw: start.yaw + (end.yaw - start.yaw + (i ? -2 : 2) * Math.PI) * ease,
        flip: start.flip + (((end.flip - start.flip) % (2 * Math.PI)) + 2 * Math.PI) * ease,
        tumble: 2 * Math.PI * (i ? 2 : 1) * ease,
        /* 凸面著地的那一顆會左右晃幾下 */
        rock: after ? (end.flip ? 0.34 : 0.07) * Math.sin(after * 17) * Math.pow(1 - after, 2) : 0,
      };
    });
  }

  let current = landed([false, true], [0.14, -0.14]);
  let frame = 0, frameWindow = window;
  const stop = () => { if (frame) frameWindow.cancelAnimationFrame(frame); frame = 0; };
  return {
    draw, landed, pose,
    rest(flats = [false, true], yaws = [0.14, -0.14]) { stop(); current = landed(flats, yaws); draw(current); },
    toss(flats, yaws, done, duration = 1150) {
      stop();
      const from = current.map((o) => ({ ...o, z: 0, rock: 0, tumble: 0 })), to = landed(flats, yaws);
      frameWindow = canvas.ownerDocument.defaultView || window;
      let began = null;
      const step = (now) => {
        began ??= now;
        const t = Math.min((now - began) / duration, 1);
        draw(t < 1 ? pose(t, from, to) : to);
        if (t < 1) { frame = frameWindow.requestAnimationFrame(step); return; }
        frame = 0; current = to; done?.();
      };
      frame = frameWindow.requestAnimationFrame(step);
    },
    stop,
  };
}
