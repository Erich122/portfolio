const { cos, sin, PI, hypot } = Math,
  tau = 2 * PI;
const cross = ([x, y, z]: number[], [a, b, c]: number[]) => [
  y * c - z * b,
  z * a - x * c,
  x * b - y * a,
];
const normal = (v: number[]) => v.map((n) => n / hypot(...v));
const rings = 128,
  sides = 28;
export function buildMesh(shape: number) {
  const mesh: number[][] = [];
  for (let i = 0; i < rings; i++) {
    const t = (tau * i) / rings;
    const n = shape === 1 ? 4 : 2;
    const p = shape
      ? [2.48 * cos(t), 2.48 * sin(t), 1.2 * sin(n * t)]
      : [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.12 * sin(3 * t)];
    const tangent = normal(
      shape
        ? [-2.48 * sin(t), 2.48 * cos(t), 1.2 * n * cos(n * t)]
        : [
            cos(t) + 4 * cos(2 * t),
            -sin(t) + 4 * sin(2 * t),
            -3.36 * cos(3 * t),
          ],
    );
    const u = normal(cross(tangent, [0, 0, 1])),
      v = cross(tangent, u);
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides;
      const radius = shape === 2 ? 1 + 0.38 * cos(5 * t) : 0.68;
      mesh.push(p.map((q, k) => q + radius * (cos(a) * u[k] + sin(a) * v[k])));
    }
  }
  return mesh;
}
export function paint(
  ctx: CanvasRenderingContext2D,
  mesh: number[][],
  w: number,
  h: number,
  xAngle: number,
  yAngle: number,
) {
  const roll = -0.34;
  const zoom = Math.min(w / 7.6, h / 7.8);
  const points = mesh.map(([x, y, z]) => {
    const a = x * cos(yAngle) + z * sin(yAngle),
      b = z * cos(yAngle) - x * sin(yAngle);
    const c = y * cos(xAngle) - b * sin(xAngle);
    return [
      a * cos(roll) - c * sin(roll),
      c * cos(roll) + a * sin(roll),
      y * sin(xAngle) + b * cos(xAngle),
    ];
  });
  const faces: [number[], number[], number[], number[], number][] = [];
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  points.forEach(([x, y, z], i) => {
    left = Math.min(x, left);
    right = Math.max(x, right);
    top = Math.min(y, top);
    bottom = Math.max(y, bottom);
    const next = i % sides === sides - 1 ? i - sides + 1 : i + 1;
    const a = points[i],
      b = points[next],
      c = points[(next + sides) % mesh.length],
      d = points[(i + sides) % mesh.length];
    if ((b[0] - x) * (d[1] - y) - (d[0] - x) * (b[1] - y) > 0)
      faces.push([a, b, c, d, z + b[2] + c[2] + d[2]]);
  });
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.strokeStyle = "#638480";
  ctx.lineWidth = 1;
  for (const x of [-w * 0.42, w * 0.42])
    for (const y of [-h * 0.36, h * 0.36]) {
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
  ctx.scale(zoom, zoom);
  ctx.translate(-(left + right) / 2, -(top + bottom) / 2);
  ctx.lineWidth = 0.94 / zoom;
  ctx.fillStyle = "#0a1a1f";
  ctx.lineJoin = "round";
  faces.sort((a, b) => a[4] - b[4]);
  for (const [a, b, c, d, depth] of faces) {
    const light = Math.round(55 + depth * 1.7);
    ctx.strokeStyle =
      "hsl(" + Math.round(171 + a[0] * 7) + " 88% " + light + "%)";
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
export function orbital(
  c: CanvasRenderingContext2D,
  yaw: number,
  pitch: number,
  phase: number,
  hue: number,
  light: number,
) {
  function sphere(x: number, y: number, r: number, color: number) {
    const grad = c.createRadialGradient(x - 0.32 * r, y - 0.38 * r, 0, x, y, r);
    for (const [k, l] of [
      [0, 100],
      [0.25, 76],
      [0.64, 48],
      [0.94, 15],
      [1, 60],
    ])
      grad.addColorStop(
        k,
        "hsl(" + color + " 90% " + l * (0.42 + 0.75 * light) + "%)",
      );
    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fill();
  }
  function draw() {
    c.fillStyle = "#070e16";
    c.fillRect(0, 0, 1000, 460);
    const tint = "hsl(" + hue + " 100% 62%)";
    const halo = c.createRadialGradient(500, 230, 8, 500, 230, 290);
    halo.addColorStop(
      0,
      "hsla(" + hue + ",90%,55%," + (0.08 + 0.45 * light) + ")",
    );
    halo.addColorStop(1, "transparent");
    c.fillStyle = halo;
    c.fillRect(0, 0, 1000, 460);
    for (let i = 1; i < 145; i++) {
      c.fillStyle = i % 8 ? "#355163" : tint;
      c.fillRect((i * 193) % 1000, (i * i * 73) % 460, 2, 2);
    }
    const objects = [
      {
        z: 0,
        run: () => {
          c.shadowColor = tint;
          c.shadowBlur = light * 55;
          sphere(500, 230, 69, hue);
          c.shadowBlur = 0;
        },
      },
    ];
    for (let ring = 0; ring < 3; ring++) {
      let prev: [number, number] | undefined;
      const r = 115 + ring * 43,
        a = pitch + ring * 1.08 + phase * (ring + 1) * 0.27,
        b = yaw + ring * 0.93 + phase * 0.28;
      for (let i = 0; i <= 144; i++) {
        const t = (i * PI) / 72,
          dx = r * cos(t),
          dy = r * sin(t) * cos(a),
          z = r * sin(t) * sin(a);
        const s = 940 / (940 - z),
          x = 500 + s * (dx * cos(b) - dy * sin(b)),
          y = 230 + s * (dx * sin(b) + dy * cos(b));
        const start = prev;
        if (start)
          objects.push({
            z,
            run: () => {
              c.lineCap = "round";
              c.beginPath();
              c.moveTo(...start);
              c.lineTo(x, y);
              c.lineWidth = 12 * s;
              c.strokeStyle = "#172837";
              c.stroke();
              c.lineWidth = 8 * s;
              c.strokeStyle =
                "hsl(" +
                (ring === 1 ? hue : 195) +
                " " +
                (ring === 1 ? 98 : 22) +
                "% " +
                (16 + (1 + cos(t + b)) * 23 + light * 25) +
                "%)";
              c.stroke();
              c.lineWidth = 2 * s;
              c.strokeStyle = ring === 1 ? "#fff5cd" : "#b8d3dd";
              c.stroke();
            },
          });
        if (i === 18 + ring * 34)
          objects.push({ z: z + 10, run: () => sphere(x, y, 15 * s, hue) });
        prev = [x, y];
      }
    }
    objects.sort((a, b) => a.z - b.z).forEach((obj) => obj.run());
  }
  draw();
}
