import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  Menu,
  X,
  Maximize2,
  Mail,
} from "lucide-react";
import { Sculpture, Spectra } from "./Demos";
import { Form } from "./Form";
import { Legal, legalPages } from "./Legal";
import { projects, github, email, type Project } from "./projects";
function Nav() {
  const [open, setOpen] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const update = () => setScrolled(scrollY > 28);
    update();
    addEventListener("scroll", update);
    return () => removeEventListener("scroll", update);
  }, []);
  return (
    <header
      className={scrolled ? "scrolled" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="wrap flex items-center justify-between">
        <a href="#home" className="brand" onClick={() => setOpen(false)}>
          <img src="assets/mark.svg" alt="" width="34" height="31" />
          Erich
        </a>
        <button
          className="md:hidden p-2"
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="links"
          ref={trigger}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="links" className={open ? "expanded" : ""} aria-label="Main">
          {["Projects", "About", "Contact"].map((n) => (
            <a
              key={n}
              onClick={() => setOpen(false)}
              href={"#" + n.toLowerCase()}
            >
              {n}
            </a>
          ))}
          <a className="outlineLink" href={github}>
            GitHub <ArrowUpRight size={17} />
          </a>
        </nav>
      </div>
    </header>
  );
}
function Hero() {
  const { scrollY } = useScroll(),
    reduce = useReducedMotion(),
    y = useTransform(scrollY, [0, 680], [0, 85]);
  return (
    <section className="hero wrap" aria-label="Introduction">
      <motion.div aria-hidden className="aura" style={{ y: reduce ? 0 : y }} />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
      >
        <div className="eyebrow">Graphics &amp; systems</div>
        <h1>
          Hi, I’m Erich<span>.</span>
        </h1>
        <p>
          I’m a computer engineering student at ACS building real-time graphics
          tools and hardware monitors.
        </p>
        <div className="flex items-center flex-wrap gap-6 mt-8">
          <a className="primary" href="#projects">
            Explore projects <ArrowDown size={17} />
          </a>
          <a className="textlink" href="#contact">
            Get in touch <ArrowUpRight size={17} />
          </a>
        </div>
      </motion.div>
      <Sculpture />
    </section>
  );
}
function Gallery() {
  const [filter, set] = useState("All");
  const shown = projects.filter((p) => filter === "All" || p.area === filter);
  return (
    <section id="projects" className="blockSection wrap">
      <div className="flex flex-wrap justify-between items-center gap-5 mb-8">
        <h2>Selected projects</h2>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter projects"
        >
          {["All", "Graphics", "Systems", "Web"].map((f) => (
            <button
              key={f}
              className="chip"
              aria-pressed={filter === f}
              onClick={() => set(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {shown.length} projects shown
      </span>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {shown.map((p) => (
            <motion.article
              key={p.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              whileHover={{ y: -5 }}
              className="panel card"
            >
              <a className="flex flex-col h-full" href={"#/projects/" + p.id}>
                <div className={"cover " + p.id}>
                  <img
                    src={"assets/" + p.images[0][0]}
                    alt={p.images[0][1]}
                    loading="lazy"
                  />
                </div>
                <div className="p-6 flex flex-col grow">
                  <div className="flex justify-between items-center">
                    <h3>{p.name}</h3>
                    <ArrowUpRight className="text-mint shrink-0" size={22} />
                  </div>
                  <p className="mt-3 mb-5 text-[15px]">{p.summary}</p>
                  <div className="tags mt-auto">
                    {p.tools.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                  <span className="textlink mt-6 text-mint">
                    Case study &amp; demo <ArrowRight size={17} />
                  </span>
                </div>
              </a>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
function About() {
  return (
    <>
      <section id="about" className="wrap blockSection split">
        <div>
          <div className="eyebrow">About me</div>
          <h2>
            From counters
            <br />
            to pixels.
          </h2>
        </div>
        <div>
          <p className="text-xl text-white mb-5">
            I’m Erich, a first-year CTI student at ACS. I’m interested in how
            hardware and software work together.
          </p>
          <p>
            A game can report 41% CPU usage while the processor reaches 95°C.
            Seeing those numbers together made me curious about what a monitor
            actually measures. Spectra explores that question. Aether takes me
            to the other side of the screen, where geometry and light become an
            image.
          </p>
          <p className="mt-5 text-sm">
            I use OpenAI Codex extensively for implementation, tests and
            documentation. These projects are part of how I’m learning.
          </p>
          <h3 className="mt-9 mb-4">Tools I’m learning</h3>
          {projects.map((p) => (
            <div
              key={p.id}
              className="py-4 border-t border-edge flex gap-3 flex-wrap items-center"
            >
              <b className="w-24">{p.area}</b>
              <div className="tags">
                {p.tools.map((t, i) => (
                  <motion.span
                    key={t}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.07 }}
                  >
                    {t}
                  </motion.span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap blockSection split" id="contact">
        <div>
          <div className="eyebrow">Contact</div>
          <h2>Get in touch.</h2>
          <p className="mb-7">
            Have a question about a project or an internship opportunity? I’d
            love to hear from you.
          </p>
          <a className="textlink break-all" href={"mailto:" + email}>
            <Mail size={18} />
            {email}
          </a>
          <br />
          <a href={github} className="mt-4 textlink">
            GitHub / Erich122 <ArrowUpRight size={16} />
          </a>
        </div>
        <Form />
      </section>
    </>
  );
}
function Photos({ p }: { p: Project }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, set] = useState(0),
    n = p.images.length;
  const step = (d: number) => set((v) => (v + d + n) % n);
  return (
    <>
      <div
        className="grid gap-4 my-8"
        style={{
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))",
        }}
      >
        {p.images.map(([file, alt], i) => (
          <button
            key={file}
            className="relative rounded-xl overflow-hidden"
            aria-label={"Enlarge " + alt}
            onClick={() => {
              set(i);
              ref.current?.showModal();
            }}
          >
            <img src={"assets/" + file} alt={alt} className="w-full" />
            <Maximize2
              className="absolute bottom-3 right-3 p-2 bg-ink rounded-lg"
              size={36}
            />
          </button>
        ))}
      </div>
      <dialog
        ref={ref}
        aria-label={p.name + " gallery"}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <div className="flex justify-between items-center p-3 gap-3">
          <span aria-live="polite">{p.images[index][1]}</span>
          <button
            aria-label="Close image"
            className="control"
            onClick={() => ref.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <img
          className="mx-auto max-h-[68dvh] object-contain"
          src={"assets/" + p.images[index][0]}
          alt={p.images[index][1]}
        />
        {n > 1 && (
          <div className="flex gap-4 justify-center items-center p-3">
            <button
              className="control"
              aria-label="Previous image"
              onClick={() => step(-1)}
            >
              <ArrowLeft />
            </button>
            {index + 1} / {n}
            <button
              className="control"
              aria-label="Next image"
              onClick={() => step(1)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
function CaseStudy({ p }: { p: Project }) {
  const next =
    projects[(projects.findIndex((v) => v.id === p.id) + 1) % projects.length];
  return (
    <motion.article
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="wrap max-w-[920px] py-12 md:py-20"
    >
      <a className="textlink mb-10" href="#projects">
        <ArrowLeft size={17} />
        All projects
      </a>
      <div className="eyebrow">{p.area} / Case study</div>
      <h1>{p.name}</h1>
      <p className="text-xl max-w-2xl mb-6">{p.summary}</p>
      <div className="tags">
        {p.tools.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <h3 className="mt-12 mb-3">
        {p.id === "spectra" ? "Simulated workload demo" : "Interactive study"}
      </h3>
      <p className="mb-5">
        {p.id === "spectra"
          ? "Switch workloads or scrub the timeline to inspect a sample. No device data is collected."
          : "Drag to rotate, or focus the canvas and use the arrow keys."}
      </p>
      <div className="panel overflow-hidden">
        {p.id === "spectra" ? (
          <Spectra />
        ) : (
          <Sculpture studio={p.id === "aether"} />
        )}
      </div>
      <h2 className="mt-16 mb-5">{p.question}</h2>
      <p>{p.story}</p>
      <Photos p={p} />
      <h3>Implementation</h3>
      <p className="mt-3 mb-8">{p.approach}</p>
      <h3>Checks and tradeoffs</h3>
      <p className="mt-3">{p.test}</p>
      <div className="mt-12 flex justify-between flex-wrap gap-6">
        {
          <a
            href={github + "/" + (p.id === "portfolio" ? "portfolio" : p.name)}
            className="primary"
          >
            Source on GitHub
            <ArrowUpRight size={18} />
          </a>
        }
        <a className="textlink" href={"#/projects/" + next.id}>
          Next · {next.name}
          <ArrowRight size={18} />
        </a>
      </div>
    </motion.article>
  );
}
function App() {
  const [hash, setHash] = useState(location.hash);
  const current = projects.find((p) => hash === "#/projects/" + p.id);
  const legal = legalPages.find((page) => page.hash === hash);
  useEffect(() => {
    const fn = () => setHash(location.hash);
    addEventListener("hashchange", fn);
    return () => removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    document.title = legal
      ? legal.title + " — Erich Dobre"
      : current
        ? current.name + " — Erich"
        : "Erich — Graphics & systems";
    const id = requestAnimationFrame(() => {
      const target = legal
        ? document.querySelector("main")!
        : document.getElementById(hash.slice(1)) ||
          document.getElementById("home")!;
      if (hash) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      target.scrollIntoView({
        behavior: current || legal ? "instant" : "auto",
      });
    });
    return () => cancelAnimationFrame(id);
  }, [hash, current, legal]);
  return (
    <MotionConfig reducedMotion="user">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        {legal ? (
          <Legal page={legal} />
        ) : current ? (
          <CaseStudy key={current.id} p={current} />
        ) : (
          <>
            <Hero />
            <Gallery />
            <About />
          </>
        )}
      </main>
      <footer className="wrap border-t border-edge flex flex-wrap items-center gap-x-6 gap-y-4 py-8 text-sm text-fog">
        <span className="mr-auto">
          © {new Date().getFullYear()} Erich Dobre
        </span>
        {legalPages.map((page) => (
          <a
            key={page.hash}
            className="hover:text-mint"
            href={page.hash}
            aria-current={page === legal ? "page" : undefined}
          >
            {page.title}
          </a>
        ))}
        <a href="#home" className="textlink">
          Home <ArrowUp size={16} />
        </a>
      </footer>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
