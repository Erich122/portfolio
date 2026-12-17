import { useEffect, useMemo, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { paint, buildMesh, orbital } from "./geometry";
const shapes = ["Trefoil knot", "Wave ring", "Ripple torus"];
export function Sculpture({ studio = false }: { studio?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[] | null>(null);
  const rotation = useRef([0.35, -0.35, 0]);
  const visible = useInView(ref),
    reduced = useReducedMotion();
  const [auto, setAuto] = useState(!reduced),
    [index, setIndex] = useState(0),
    [power, setPower] = useState(70);
  const mesh = useMemo(() => (studio ? [] : buildMesh(index)), [index, studio]);
  const refresh = useRef(() => {});
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      last = 0;
    function render() {
      const [x, y, t] = rotation.current;
      if (studio) orbital(ctx!, y, x, t, [37, 185, 276][index], power / 100);
      else paint(ctx!, mesh, canvas.clientWidth, canvas.clientHeight, x, y);
    }
    refresh.current = render;
    function size() {
      if (!studio) {
        const scale = Math.min(devicePixelRatio, 2);
        canvas.width = canvas.clientWidth * scale;
        canvas.height = canvas.clientHeight * scale;
        ctx!.setTransform(scale, 0, 0, scale, 0, 0);
      }
      render();
    }
    function tick(t: number) {
      if (t - last > 40) {
        rotation.current[studio ? 2 : 1] +=
          Math.min(t - last, 60) * (studio ? 0.0008 : 0.00018);
        last = t;
        render();
      }
      frame = requestAnimationFrame(tick);
    }
    size();
    const observer = new ResizeObserver(size);
    observer.observe(canvas);
    if (visible && auto) frame = requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [mesh, studio, index, power, auto, visible]);
  function turn(dx: number, dy: number) {
    setAuto(false);
    rotation.current[0] += dy * 0.013;
    rotation.current[1] += dx * 0.013;
    refresh.current();
  }
  const toggle = (
    <button
      className="control"
      aria-label={auto ? "Pause rotation" : "Start rotation"}
      onClick={() => setAuto(!auto)}
    >
      {auto ? <Pause size={15} /> : <Play size={15} />}
    </button>
  );
  return (
    <figure className={studio ? "studio" : "sculpture"}>
      <canvas
        width="1000"
        height="460"
        ref={ref}
        tabIndex={0}
        aria-label={
          (studio ? "Orbital study" : shapes[index]) +
          ". Drag to rotate or use arrow keys."
        }
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
          setAuto(false);
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            turn(e.clientX - drag.current[0], e.clientY - drag.current[1]);
            drag.current = [e.clientX, e.clientY];
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (
            ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
          ) {
            e.preventDefault();
            turn(
              e.key === "ArrowRight" ? 12 : e.key === "ArrowLeft" ? -12 : 0,
              e.key === "ArrowUp" ? -12 : e.key === "ArrowDown" ? 12 : 0,
            );
          }
        }}
      />
      {studio ? (
        <figcaption className="flex flex-wrap gap-2 items-center p-4">
          {["Amber", "Ice", "Violet"].map((m, i) => (
            <button
              className="chip"
              key={m}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              {m}
            </button>
          ))}
          {toggle}
          <button
            className="control"
            aria-label="Reset scene"
            onClick={() => {
              rotation.current = [0.35, -0.35, 0];
              setPower(70);
              setAuto(!reduced);
              setIndex(0);
              refresh.current();
            }}
          >
            <RotateCcw size={16} />
          </button>
          <label className="range">
            Light intensity
            <input
              type="range"
              value={power}
              onChange={(e) => setPower(+e.target.value)}
            />
            {power}%
          </label>
        </figcaption>
      ) : (
        <figcaption className="flex items-center justify-center gap-2">
          <button
            className="control"
            aria-label="Previous shape"
            onClick={() => setIndex((index + 2) % 3)}
          >
            <ArrowLeft size={16} />
          </button>
          <span
            className="w-32 text-center text-xs font-mono text-fog uppercase tracking-widest"
            aria-live="polite"
          >
            {shapes[index]}
          </span>
          <button
            className="control"
            aria-label="Next shape"
            onClick={() => setIndex((index + 1) % 3)}
          >
            <ArrowRight size={16} />
          </button>
          {toggle}
        </figcaption>
      )}
    </figure>
  );
}
function sample(mode: number, t: number) {
  return [
    [7, 3, 28],
    [45, 93, 61],
    [91, 68, 79],
  ][mode].map((v, i) =>
    Math.round(
      Math.max(
        0,
        Math.min(
          100,
          v +
            (i === 2 ? 2 : 6) *
              (Math.sin(0.43 * t + i) + 0.6 * Math.cos(1.41 * t + 2 * i)),
        ),
      ),
    ),
  );
}
export function Spectra() {
  const ref = useRef<HTMLDivElement>(null),
    visible = useInView(ref),
    reduced = useReducedMotion();
  const [mode, setMode] = useState(1),
    [live, setLive] = useState(!reduced),
    [time, setTime] = useState(0),
    [i, setI] = useState(59);
  useEffect(() => {
    if (live && visible) {
      const t = setInterval(() => setTime((n) => n + 1), 1000);
      return () => clearInterval(t);
    }
  }, [live, visible]);
  const rows = Array.from({ length: 60 }, (_, j) => sample(mode, time + j));
  const colors = ["#80ffcf", "#c499fe", "#70bdff"];
  return (
    <div ref={ref} className="p-5">
      <div className="flex items-center flex-wrap gap-2">
        {["Idle", "Gaming", "Rendering"].map((m, j) => (
          <button
            key={m}
            className="chip"
            aria-pressed={mode === j}
            onClick={() => {
              setMode(j);
              setI(59);
            }}
          >
            {m}
          </button>
        ))}
        <button
          className="chip ml-auto"
          onClick={() => {
            setI(59);
            setLive(!live);
          }}
        >
          {live ? "Pause" : "Resume"}
        </button>
      </div>
      <div className="grid grid-cols-3 my-6">
        {["CPU", "GPU", "RAM"].map((m, j) => (
          <div key={m}>
            {m}
            <strong style={{ color: colors[j] }} className="block text-3xl">
              {rows[i][j]}%
            </strong>
          </div>
        ))}
      </div>
      <svg
        viewBox="-2 -3 594 166"
        aria-label="Simulated CPU, GPU and memory activity over 60 samples"
        role="img"
      >
        {[0, 40, 80, 120, 160].map((n) => (
          <path key={n} d={"M0 " + n + "h590"} stroke="#293946" />
        ))}
        <path d={"M" + i * 10 + " 0v160"} stroke="#abb8c7" />
        {colors.map((c, j) => (
          <g key={c}>
            <polyline
              stroke={c}
              strokeWidth="2"
              fill="none"
              points={rows
                .map((r, n) => n * 10 + "," + (160 - r[j] * 1.6))
                .join(" ")}
            />
            <circle fill={c} cx={i * 10} cy={160 - rows[i][j] * 1.6} r="3" />
          </g>
        ))}
      </svg>
      <label className="range mt-4">
        History
        <input
          type="range"
          min="0"
          max="59"
          value={i}
          onChange={(e) => {
            setLive(false);
            setI(+e.target.value);
          }}
        />
        {i === 59 ? "Latest" : 59 - i + "s ago"}
      </label>
    </div>
  );
}
