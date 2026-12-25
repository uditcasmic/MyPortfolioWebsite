// "Test this page": real checks against the live DOM, plus bugs a visitor can plant.
(() => {
  const runner = document.querySelector("[data-runner]");

  if (!runner) {
    return;
  }

  const fill = runner.querySelector("[data-runner-fill]");
  const summary = runner.querySelector("[data-runner-summary]");
  const runButton = runner.querySelector("[data-run]");
  const bugButton = runner.querySelector("[data-bug]");
  const bugLabel = runner.querySelector("[data-bug-label]");
  const crawler = document.querySelector("[data-crawler]");
  const rows = [...runner.querySelectorAll("[data-check]")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const minimumContrast = 4.5;

  const pass = (detail) => ({ ok: true, detail });
  const fail = (detail, element = null) => ({ ok: false, detail, element });

  // Each check names the part of the page it looks at, so the probe can point to it.
  const checks = {
    resume: {
      target: () => document.querySelector("[data-resume]"),
      async run() {
        const link = document.querySelector("[data-resume]");
        const response = await fetchHead(link.href);
        const type = response.headers.get("content-type") || "";

        return response.ok && type.includes("pdf")
          ? pass("PDF found")
          : fail(`Got ${response.status} ${type}`, link);
      },
    },

    links: {
      target: () => document.querySelector(".site-nav"),
      async run() {
        const links = [...document.querySelectorAll('a[href^="/"], a[href^="#"]')];
        const requests = new Map();
        const works = await Promise.all(links.map((link) => linkWorks(link, requests)));
        const broken = links[works.indexOf(false)];

        return broken
          ? fail(
              `“${broken.textContent.trim()}” goes to ${broken.getAttribute("href")}, which doesn’t exist`,
              broken
            )
          : pass(`${links.length} links work`);
      },
    },

    layout: {
      target: () => document.documentElement,
      run() {
        const { scrollWidth, clientWidth } = document.documentElement;
        const widest = [...document.querySelectorAll("main *")].find(
          (element) => element.getBoundingClientRect().right > clientWidth + 1
        );

        return scrollWidth > clientWidth
          ? fail(`${scrollWidth - clientWidth}px too wide`, widest)
          : pass(`Fits ${clientWidth}px`);
      },
    },

    // The form is on another page, so this reads that page instead of the current one.
    labels: {
      target: () => document.querySelector('.site-nav a[href="/contact/"]'),
      async run() {
        const response = await fetch("/contact/", { cache: "no-store" });
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        const fields = [
          ...page.querySelectorAll(
            '.contact-form input:not([type="hidden"], [tabindex="-1"]), .contact-form textarea'
          ),
        ];
        const unlabelled = fields.find((field) => !field.labels.length);

        if (!fields.length) {
          return fail("The form is missing");
        }

        return unlabelled
          ? fail(`The ${unlabelled.name} field has no label`)
          : pass(`${fields.length} fields labelled`);
      },
    },

    contrast: {
      target: () => document.querySelector(".hero-copy"),
      run() {
        let lowest = Infinity;
        let lowestElement = null;

        document.body.querySelectorAll("*").forEach((element) => {
          const hasText = [...element.childNodes].some(
            (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
          );

          if (!hasText || !element.getClientRects().length || element.matches("script, :disabled")) {
            return;
          }

          const ratio = contrastRatio(
            parseColor(getComputedStyle(element).color),
            backgroundOf(element)
          );

          if (ratio < lowest) {
            lowest = ratio;
            lowestElement = element;
          }
        });

        // Round down so a failing 4.49 is never shown as 4.5.
        const shown = (Math.floor(lowest * 10) / 10).toFixed(1);

        return lowest < minimumContrast
          ? fail(
              `“${lowestElement.textContent.trim().slice(0, 18).trim()}…” is ${shown}:1, needs ${minimumContrast}:1`,
              lowestElement
            )
          : pass(`Lowest is ${shown}:1`);
      },
    },

    data: {
      target: () => document.querySelector("[data-assistant-toggle]"),
      async run() {
        const response = await fetch("/data/portfolio-context.json", { cache: "no-store" });
        const facts = await response.json();

        return facts.identity?.name && facts.experience?.length
          ? pass("Facts loaded")
          : fail("Facts are incomplete");
      },
    },
  };

  const projectsLink = document.querySelector('.site-nav a[href="/projects/"]');
  const results = document.querySelector(".results");
  const lead = document.querySelector(".hero-lead");

  const bugs = [
    {
      home: lead,
      plant: () => lead.classList.add("bug-faded"),
      fix: () => lead.classList.remove("bug-faded"),
    },
    {
      home: projectsLink,
      plant: () => projectsLink.setAttribute("href", "/projetcs/"),
      fix: () => projectsLink.setAttribute("href", "/projects/"),
    },
    {
      home: results,
      plant: () => results.classList.add("bug-wide"),
      fix: () => results.classList.remove("bug-wide"),
    },
  ];
  let bugIndex = 0;
  let plantedBug = null;
  let caughtElement = null;
  let isBusy = false;
  let visitorHasStarted = false;

  const probe = createProbe();

  runButton.addEventListener("click", () => {
    visitorHasStarted = true;
    void runChecks();
  });
  bugButton.addEventListener("click", () => {
    visitorHasStarted = true;
    void toggleBug();
  });

  runOnceWhenSeen();

  // Shows visitors what the panel does without them having to click.
  function runOnceWhenSeen() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        observer.disconnect();
        window.setTimeout(() => {
          if (!visitorHasStarted) {
            void runChecks({ announce: false });
          }
        }, 1300);
      },
      { threshold: 0.5 }
    );

    observer.observe(runner);
  }

  // Several links share an address, so each address is only requested once.
  async function linkWorks(link, requests) {
    if (link.getAttribute("href").startsWith("#")) {
      return Boolean(document.getElementById(link.hash.slice(1)));
    }

    if (!requests.has(link.href)) {
      requests.set(link.href, fetchHead(link.href));
    }

    return (await requests.get(link.href)).ok;
  }

  // One retry, so a dropped connection isn't reported as a broken page.
  async function fetchHead(url) {
    const options = { method: "HEAD", cache: "no-store" };

    try {
      return await fetch(url, options);
    } catch (error) {
      return fetch(url, options);
    }
  }

  async function toggleBug() {
    // aria-disabled keeps keyboard focus on the button, so clicks have to be ignored here.
    if (isBusy) {
      return;
    }

    setBusy(true);

    if (plantedBug) {
      const { home, fix } = plantedBug;

      plantedBug = null;
      reset("Bug fixed. Run the checks to confirm.");
      fix();
      await crawl(home, bugButton);
      bugLabel.textContent = "Plant a bug";
    } else {
      const bug = bugs[bugIndex];

      bugIndex = (bugIndex + 1) % bugs.length;
      reset("A bug is on its way…");
      await crawl(bugButton, bug.home);
      bug.plant();
      plantedBug = bug;
      bugLabel.textContent = "Fix the bug";
      summary.textContent = "Bug planted. Run the checks to find it.";
    }

    runButton.classList.add("is-nudged");
    setBusy(false);
  }

  async function runChecks({ announce = true } = {}) {
    if (isBusy) {
      return;
    }

    setBusy(true);
    summary.setAttribute("aria-live", announce ? "polite" : "off");
    runButton.classList.remove("is-nudged");
    reset("Running checks…");
    runner.dataset.state = "running";

    let failures = 0;

    for (const [index, row] of rows.entries()) {
      const check = checks[row.dataset.check];
      let result;

      setRow(row, "running", "Running");
      probe.moveTo(check.target());
      await pause(300);

      try {
        result = await check.run();
      } catch (error) {
        result = fail("Couldn’t load the file");
      }

      failures += result.ok ? 0 : 1;
      runner.classList.toggle("has-failure", failures > 0);
      setRow(row, result.ok ? "pass" : "fail", `${result.ok ? "Passed" : "Failed"}: ${result.detail}`);
      fill.style.transform = `scaleX(${(index + 1) / rows.length})`;

      if (result.element) {
        catchBug(row, result.element);
        probe.moveTo(result.element);
      }

      probe.mark(result.ok ? "pass" : "fail", result.detail);
      await pause(result.ok ? 180 : 700);
    }

    probe.hide();
    runner.dataset.state = failures ? "fail" : "pass";
    summary.textContent = failures
      ? `${failures} of ${rows.length} checks failed`
      : `All ${rows.length} checks passed`;
    setBusy(false);
  }

  function reset(message) {
    caughtElement?.classList.remove("is-caught");
    caughtElement = null;
    runner.dataset.state = "idle";
    runner.classList.remove("has-failure");
    fill.style.transform = "scaleX(0)";
    summary.textContent = message;
    rows.forEach((row) => {
      row.querySelector("[data-show]")?.remove();
      setRow(row, "idle", "Not run");
    });
  }

  function setBusy(value) {
    isBusy = value;
    [runButton, bugButton].forEach((button) => {
      if (value) {
        button.setAttribute("aria-disabled", "true");
      } else {
        button.removeAttribute("aria-disabled");
      }
    });
  }

  function setRow(row, state, detail) {
    row.dataset.state = state;
    row.querySelector(".check-detail").textContent = detail;
  }

  function catchBug(row, element) {
    const button = document.createElement("button");

    caughtElement = element;
    element.classList.add("is-caught");

    button.type = "button";
    button.className = "text-button";
    button.dataset.show = "";
    button.textContent = "Show me";
    button.addEventListener("click", () => {
      if (!isInView(element)) {
        element.scrollIntoView({
          block: "center",
          behavior: reduceMotion.matches ? "auto" : "smooth",
        });
      }

      // Restart the shake so the outline is easy to spot.
      element.classList.remove("is-caught");
      void element.offsetWidth;
      element.classList.add("is-caught");
    });
    row.append(button);
  }

  function isInView(element) {
    const { top, bottom } = element.getBoundingClientRect();
    return top >= 0 && bottom <= window.innerHeight;
  }

  function pause(duration) {
    return new Promise((resolve) =>
      window.setTimeout(resolve, reduceMotion.matches ? 0 : duration)
    );
  }

  // The box that moves over the page and frames whatever is being tested.
  function createProbe() {
    const box = document.createElement("div");
    const label = document.createElement("span");
    let target = null;
    let current = null;
    let frame = 0;
    let lastTime = 0;

    box.className = "probe";
    box.setAttribute("aria-hidden", "true");
    box.append(label);
    document.body.append(box);

    const measure = () => {
      if (target === document.documentElement) {
        return { x: 6, y: 6, width: target.clientWidth - 12, height: window.innerHeight - 12 };
      }

      const rect = target.getBoundingClientRect();
      return { x: rect.x - 8, y: rect.y - 8, width: rect.width + 16, height: rect.height + 16 };
    };

    const draw = (now) => {
      const goal = measure();
      const onScreen = goal.y < window.innerHeight && goal.y + goal.height > 0;
      const ease = 1 - Math.exp(-Math.min(now - lastTime, 64) / 55);

      lastTime = now;
      box.classList.toggle("is-on", onScreen);

      if (onScreen) {
        current = current || goal;
        Object.keys(goal).forEach((key) => {
          current[key] += (goal[key] - current[key]) * ease;
        });
        box.style.transform = `translate(${current.x}px, ${current.y}px)`;
        box.style.width = `${current.width}px`;
        box.style.height = `${current.height}px`;
        label.dataset.place = goal.y > 36 ? "above" : goal.height > 200 ? "inside" : "below";
      }

      frame = window.requestAnimationFrame(draw);
    };

    return {
      moveTo(element) {
        if (reduceMotion.matches || !element) {
          return;
        }

        target = element;
        box.dataset.state = "running";
        label.textContent = "Checking";

        if (!frame) {
          lastTime = performance.now();
          frame = window.requestAnimationFrame(draw);
        }
      },
      mark(state, detail) {
        box.dataset.state = state;
        label.textContent = detail;
      },
      hide() {
        window.cancelAnimationFrame(frame);
        frame = 0;
        current = null;
        box.classList.remove("is-on");
      },
    };
  }

  // Walks the bug along a wobbly curve, turning it to face the way it is going.
  async function crawl(from, to) {
    if (reduceMotion.matches || !crawler) {
      return;
    }

    const start = centerOf(from);
    const end = centerOf(to);
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const distance = Math.hypot(deltaX, deltaY) || 1;
    const across = { x: -deltaY / distance, y: deltaX / distance };
    const steps = 36;

    const pointAt = (progress) => {
      const envelope = Math.sin(Math.PI * progress);
      const sway = envelope * (distance * 0.16 + 12 * Math.sin(progress * Math.PI * 7));

      return {
        x: start.x + deltaX * progress + across.x * sway,
        y: start.y + deltaY * progress + across.y * sway,
      };
    };

    let lastAngle = null;
    const keyframes = Array.from({ length: steps + 1 }, (_, index) => {
      const progress = index / steps;
      const point = pointAt(progress);
      const before = pointAt(Math.max(progress - 0.01, 0));
      const after = pointAt(Math.min(progress + 0.01, 1));
      let angle = Math.atan2(after.y - before.y, after.x - before.x) + Math.PI / 2;

      // Keep each turn under half a circle so the bug never spins the long way round.
      while (lastAngle !== null && angle - lastAngle > Math.PI) {
        angle -= Math.PI * 2;
      }
      while (lastAngle !== null && angle - lastAngle < -Math.PI) {
        angle += Math.PI * 2;
      }
      lastAngle = angle;

      const scale = Math.min(1, progress * 8, (1 - progress) * 8);
      return {
        transform: `translate(${point.x}px, ${point.y}px) rotate(${angle}rad) scale(${scale})`,
      };
    });

    crawler.classList.add("is-crawling");

    try {
      await crawler.animate(keyframes, {
        duration: Math.min(Math.max(distance * 2.2, 900), 1700),
        easing: "ease-in-out",
      }).finished;
    } finally {
      crawler.classList.remove("is-crawling");
    }
  }

  // If the spot is off screen, the bug walks off the nearest edge instead.
  function centerOf(element) {
    const rect = element.getBoundingClientRect();

    return {
      x: rect.x + rect.width / 2,
      y: Math.min(Math.max(rect.y + rect.height / 2, -30), window.innerHeight + 30),
    };
  }

  function parseColor(value) {
    const [red, green, blue, alpha = 1] = value.match(/[\d.]+/g).map(Number);
    return { rgb: [red, green, blue], alpha };
  }

  function backgroundOf(element) {
    for (let node = element; node; node = node.parentElement) {
      const color = parseColor(getComputedStyle(node).backgroundColor);

      if (color.alpha === 1) {
        return color;
      }
    }

    return { rgb: [255, 255, 255], alpha: 1 };
  }

  function luminance({ rgb }) {
    const [red, green, blue] = rgb.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }

  function contrastRatio(first, second) {
    const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
    return (light + 0.05) / (dark + 0.05);
  }
})();
