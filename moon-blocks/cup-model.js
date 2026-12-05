const createCupModel = (() => {
  const lengthSteps = 44;
  const curveSteps = 24;
  const elevation = Math.PI * 0.29;
  const viewSin = Math.sin(elevation);
  const viewCos = Math.cos(elevation);
  const vertices = [];
  const triangles = [];

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    uniform mat3 uRotation;
    uniform vec3 uOrigin;
    uniform vec2 uSize;
    varying vec3 vNormal;
    varying vec3 vLocal;
    varying float vBack;

    void main() {
      vec3 view = uRotation * aPosition + uOrigin;
      gl_Position = vec4(2.0 * view.xy / uSize, -view.z / 2000.0, 1.0);
      vNormal = uRotation * aNormal;
      vLocal = aPosition;
      vBack = step(-0.99, aNormal.z);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    varying vec3 vNormal;
    varying vec3 vLocal;
    varying float vBack;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 key = normalize(vec3(-0.49, 0.68, 0.55));
      vec3 softbox = normalize(key + vec3(0.0, 0.0, 1.0));
      float diffuse = max(0.0, dot(normal, key));
      float sky = max(0.0, normal.y * 0.5 + 0.5);
      float gloss = max(0.0, dot(normal, softbox));
      float gleam = pow(gloss, 14.0) * 0.24 + pow(gloss, 48.0) * 0.23;
      float fiber = vLocal.y + 0.48 * vLocal.z
                  + 2.5 * sin(vLocal.x * 0.032 + vLocal.y * 0.067)
                  + 1.1 * sin(vLocal.x * 0.079 - vLocal.y * 0.11);
      float rings = sin(fiber * 0.72 + 0.65 * sin(fiber * 0.21));
      float pores = sin(fiber * 2.05 + 0.44 * sin(vLocal.x * 0.23));
      float density = 0.84 + 0.16 * sin(vLocal.x * 0.038 + fiber * 0.21);
      float pigment = 0.96 + density * (0.10 * rings + 0.05 * pores);
      vec3 red = mix(vec3(0.70, 0.102, 0.080), vec3(0.75, 0.071, 0.058), vBack);
      vec3 color = red * pigment * (0.32 + 0.63 * diffuse + 0.19 * sky);
      color += vec3(1.0, 0.74, 0.62) * gleam * mix(0.18, 1.0, vBack) * (0.76 + 0.24 * pigment);
      float rim = mix(1.0, 0.76 + 0.24 * smoothstep(0.0, 2.1, vLocal.z), vBack);
      gl_FragColor = vec4(color * rim, 1.0);
    }
  `;

  function surface(t, theta) {
    const crossSection = Math.sin(Math.PI * t);
    const endTaper = Math.cos(Math.PI * t);
    // A slower centerline taper and elliptical cross section give both ends a broad radius.
    const middle = 55;
    const middleHalfWidth = 40;
    const center = (middle + 4 * endTaper) * crossSection ** 1.63;
    const halfWidth = (middleHalfWidth + 2 * endTaper) * crossSection;
    const outer = center + halfWidth;
    const level = Math.min(1, outer / (middle + middleHalfWidth));
    // Round out the outer arc between the tips and crown, with zero change in slope at either end.
    const fullness = 144 * (level * (1 - level)) ** 2;
    const across = (1 - Math.cos(theta)) * 0.5;
    const crown = 38 * crossSection;
    return [
      -99 * endTaper,
      center - halfWidth + (2 * halfWidth + fullness) * across,
      crown * Math.sin(theta) * (1 + 0.19 * Math.cos(theta)),
    ];
  }

  function normalAt(t, theta) {
    if (t === 0 || t === 1) return [t === 0 ? -1 : 1, 0, 0];
    const s = Math.min(0.999, Math.max(0.001, t));
    const [x0, y0, z0] = surface(s - 0.0005, theta);
    const [x1, y1, z1] = surface(s + 0.0005, theta);
    const [a0, b0, c0] = surface(s, theta - 0.0005);
    const [a1, b1, c1] = surface(s, theta + 0.0005);
    const x = (y1 - y0) * (c1 - c0) - (z1 - z0) * (b1 - b0);
    const y = (z1 - z0) * (a1 - a0) - (x1 - x0) * (c1 - c0);
    const z = (x1 - x0) * (b1 - b0) - (y1 - y0) * (a1 - a0);
    const length = Math.hypot(x, y, z);
    return [x / length, y / length, z / length];
  }

  function addSurface(columns, buildVertex) {
    const offset = vertices.length / 6;
    for (let length = 0; length <= lengthSteps; length++) {
      for (let column = 0; column <= columns; column++) {
        vertices.push(...buildVertex(length / lengthSteps, column / columns));
        if (length === lengthSteps || column === columns) continue;
        const left = offset + length * (columns + 1) + column;
        const right = left + columns + 1;
        triangles.push(left, right, right + 1, left, right + 1, left + 1);
      }
    }
  }

  addSurface(curveSteps, (t, v) => {
    const theta = Math.PI * v;
    return [...surface(t, theta), ...normalAt(t, theta)];
  });
  addSurface(1, (t, v) => {
    const [x, y] = surface(t, Math.PI * v);
    return [x, y, 0, 0, 0, -1];
  });

  function placement(pose, index, width, height) {
    const handed = index === 0 ? 1 : -1;
    const yaw = -pose.angle;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cr = Math.cos(pose.roll);
    const sr = Math.sin(pose.roll);
    const rotation = [
      cy, viewSin * sy, -viewCos * sy,
      -sy * cr * handed, (viewSin * cy * cr + viewCos * sr) * handed,
      (-viewCos * cy * cr + viewSin * sr) * handed,
      sy * sr, -viewSin * cy * sr + viewCos * cr, viewCos * cy * sr + viewSin * cr,
    ];

    let bottom = 0;
    if (pose.support) {
      for (let i = 0; i < vertices.length; i += 6) {
        bottom = Math.min(bottom, sr * handed * vertices[i + 1] + cr * vertices[i + 2]);
      }
    }
    const floorRise = -bottom * pose.support;
    return {
      rotation,
      origin: [
        pose.x - width * 0.5,
        height * 0.5 - pose.y + pose.lift + floorRise * viewCos,
        (pose.y - 313) * viewCos / viewSin + pose.lift * viewSin / viewCos + floorRise * viewSin,
      ],
    };
  }

  function makeGpuRenderer() {
    const layer = document.createElement('canvas');
    const gl = layer.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return null;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    for (const [name, offset] of [['aPosition', 0], ['aNormal', 12]]) {
      const attribute = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 24, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);

    const size = gl.getUniformLocation(program, 'uSize');
    const origin = gl.getUniformLocation(program, 'uOrigin');
    const rotation = gl.getUniformLocation(program, 'uRotation');

    return (context, placements, width, height) => {
      if (gl.isContextLost()) return false;
      if (layer.width !== context.canvas.width || layer.height !== context.canvas.height) {
        layer.width = context.canvas.width;
        layer.height = context.canvas.height;
      }
      gl.viewport(0, 0, layer.width, layer.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(size, width, height);
      for (const pose of placements) {
        gl.uniformMatrix3fv(rotation, false, pose.rotation);
        gl.uniform3fv(origin, pose.origin);
        gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
      }
      context.drawImage(layer, 0, 0, width, height);
      return true;
    };
  }

  function paintCanvas(context, placements, width, height) {
    const visible = [];
    for (const { rotation: r, origin } of placements) {
      const projected = [];
      for (let i = 0; i < vertices.length; i += 6) {
        const [x, y, z, nx, ny, nz] = vertices.slice(i, i + 6);
        const normalX = r[0] * nx + r[3] * ny + r[6] * nz;
        const normalY = r[1] * nx + r[4] * ny + r[7] * nz;
        const normalZ = r[2] * nx + r[5] * ny + r[8] * nz;
        const light = Math.max(0, -0.49 * normalX + 0.68 * normalY + 0.55 * normalZ);
        const gloss = Math.max(0, -0.26 * normalX + 0.37 * normalY + 0.89 * normalZ) ** 15;
        const fiber = y + 0.48 * z + 2.5 * Math.sin(x * 0.032 + y * 0.067);
        const grain = 0.96 + 0.11 * Math.sin(fiber * 0.72 + 0.65 * Math.sin(fiber * 0.21));
        projected.push({
          x: width * 0.5 + origin[0] + r[0] * x + r[3] * y + r[6] * z,
          y: height * 0.5 - origin[1] - r[1] * x - r[4] * y - r[7] * z,
          z: origin[2] + r[2] * x + r[5] * y + r[8] * z,
          normalZ,
          light: (0.4 + 0.66 * light) * grain,
          gloss: gloss * (nz < 0 ? 0.1 : 0.36),
        });
      }
      for (let i = 0; i < triangles.length; i += 3) {
        const a = projected[triangles[i]];
        const b = projected[triangles[i + 1]];
        const c = projected[triangles[i + 2]];
        if (a.normalZ + b.normalZ + c.normalZ <= 0) continue;
        visible.push({ a, b, c, depth: a.z + b.z + c.z });
      }
    }

    context.lineWidth = 0.65;
    for (const { a, b, c } of visible.sort((left, right) => left.depth - right.depth)) {
      const light = (a.light + b.light + c.light) / 3;
      const shine = (a.gloss + b.gloss + c.gloss) / 3;
      context.fillStyle = context.strokeStyle = `rgb(${190 * light + 255 * shine}, ${24 * light + 185 * shine}, ${19 * light + 155 * shine})`;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineTo(c.x, c.y);
      context.closePath();
      context.fill();
      context.stroke();
    }
  }

  return (context, width, height) => {
    const paintGpu = makeGpuRenderer();
    return (poses, headroom = 0) => {
      const renderHeight = height + headroom;
      const placements = poses.map((pose, index) => placement({ ...pose, y: pose.y + headroom }, index, width, renderHeight));
      context.save();
      context.translate(0, -headroom);
      if (!paintGpu?.(context, placements, width, renderHeight)) paintCanvas(context, placements, width, renderHeight);
      context.restore();
    };
  };
})();
