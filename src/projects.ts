export const github = "https://github.com/Erich122",
  email = "erichrazvandobre@gmail.com";
export const projects = [
  {
    id: "aether",
    name: "Aether",
    area: "Graphics",
    tools: ["C++17", "OpenGL", "GLSL"],
    summary:
      "An interactive scene editor for exploring light, materials and real-time shaders.",
    question: "How can a 3D editor make a shader change easy to see?",
    story:
      "Aether puts the viewport and material inspector side by side. Changing a surface or moving the light updates the scene immediately. The editor can also import OBJ, glTF and GLB models.",
    approach:
      "The renderer draws a shadow map from the light and a reflection from a mirrored camera. The main pass combines them, then a post-processing shader adds bloom. The floor reflection works for a plane, while curved surfaces use approximate highlights.",
    test: "A graphics check loads sample models, saves and reloads a scene, and tests recovery after an invalid shader. The browser study below uses a smaller Canvas renderer to demonstrate rotation and lighting.",
    images: [
      ["editor.png", "Orbital Study with the material inspector open"],
      ["models.png", "Two imported models in the Twins scene"],
    ],
  },
  {
    id: "spectra",
    name: "Spectra",
    area: "Systems",
    tools: ["Python", "C#", "Windows API"],
    summary:
      "A Windows resource monitor with a compact overlay and process-level CPU rankings.",
    question: "How can a monitor stay responsive while hardware sensors wait?",
    story:
      "Spectra keeps a rolling history of 60 readings and can shrink to a five-value overlay. A separate view groups processes by executable name to show which applications are using CPU time.",
    approach:
      "Python compares Windows time counters between samples and gets GPU data through NVIDIA’s NVML. A C# helper reads temperatures through LibreHardwareMonitor. A background thread waits for that reply so the window can keep drawing.",
    test: "Five tests cover CPU math, missing sensors, process grouping, the ranking limit and window layout. The dash in the screenshot shows a missing CPU temperature. The interactive chart uses synthetic data and never reads your device.",
    images: [
      ["dashboard.png", "Spectra dashboard with CPU, GPU and RAM history"],
    ],
  },
  {
    id: "portfolio",
    name: "Interactive portfolio",
    area: "Web",
    tools: ["React", "TypeScript", "Tailwind CSS", "Framer Motion"],
    summary:
      "A browser playground for exploring graphics and systems projects without installing them.",
    question: "How can a visitor try a desktop project from a phone?",
    story:
      "A screenshot shows the layout but leaves the behavior to the imagination. This site pairs original screenshots with browser studies that isolate a single interaction, such as changing the light on a rotating object.",
    approach:
      "React manages the controls. Canvas draws a tube around a parametric curve and sorts its faces by depth. The chart uses SVG, so its lines stay sharp as the viewport changes. The server validates messages and keeps the inbox outside the public directory.",
    test: "The 3D views can be rotated with arrow keys or a pointer. Animations pause out of view, and visitors who prefer reduced motion can start rotation manually.",
    images: [["study.svg", "Wireframe study for the interactive homepage"]],
  },
] as const;
export type Project = (typeof projects)[number];
