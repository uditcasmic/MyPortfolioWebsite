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
  const rows = [...runner.querySelectorAll("[data-check]")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const minimumContrast = 4.5;

  const pass = (detail) => ({ ok: true, detail });
  const fail = (detail) => ({ ok: false, detail });

  const checks = {
    async resume() {
      const link = document.querySelector("[data-resume]");
      const response = await fetch(link.href, { method: "HEAD", cache: "no-store" });
      const type = response.headers.get("content-type") || "";

      return response.ok && type.includes("pdf")
        ? pass("PDF found")
        : fail(`Got ${response.status} ${type}`);
    },

    links() {
      const links = [...document.querySelectorAll('a[href^="#"]')];
      const broken = links.find((link) => !document.getElementById(link.hash.slice(1)));

      return broken
        ? fail(`“${broken.textContent.trim()}” goes to ${broken.hash}, which doesn’t exist`)
        : pass(`${links.length} links work`);
    },

    layout() {
      const { scrollWidth, clientWidth } = document.documentElement;

      return scrollWidth > clientWidth
        ? fail(`${scrollWidth - clientWidth}px too wide`)
        : pass(`Fits ${clientWidth}px`);
    },

    labels() {
      const fields = [
        ...document.querySelectorAll(
          '.contact-form input:not([type="hidden"], [tabindex="-1"]), .contact-form textarea'
        ),
      ];
      const unlabelled = fields.find((field) => !field.labels.length);

      return unlabelled
        ? fail(`The ${unlabelled.name} field has no label`)
        : pass(`${fields.length} fields labelled`);
    },

    contrast() {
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
            `“${lowestElement.textContent.trim().slice(0, 18).trim()}…” is ${shown}:1, needs ${minimumContrast}:1`
          )
        : pass(`Lowest is ${shown}:1`);
    },

    async data() {
      const response = await fetch("/data/portfolio-context.json", { cache: "no-store" });
      const facts = await response.json();

      return facts.identity?.name && facts.experience?.length
        ? pass("Facts loaded")
        : fail("Facts are incomplete");
    },
  };

  const projectsLink = document.querySelector('.site-nav a[href="#projects"]');
  const emailLabel = document.querySelector('.contact-form label[for="email"]');
  const lead = document.querySelector(".hero-lead");

  const bugs = [
    {
      plant: () => lead.classList.add("bug-faded"),
      fix: () => lead.classList.remove("bug-faded"),
    },
    {
      plant: () => projectsLink.setAttribute("href", "#projetcs"),
      fix: () => projectsLink.setAttribute("href", "#projects"),
    },
    {
      plant: () => emailLabel.removeAttribute("for"),
      fix: () => emailLabel.setAttribute("for", "email"),
    },
  ];
  let bugIndex = 0;
  let plantedBug = null;

  runButton.addEventListener("click", runChecks);

  bugButton.addEventListener("click", () => {
    if (plantedBug) {
      plantedBug.fix();
      plantedBug = null;
    } else {
      plantedBug = bugs[bugIndex];
      plantedBug.plant();
      bugIndex = (bugIndex + 1) % bugs.length;
    }

    bugButton.textContent = plantedBug ? "Fix the bug" : "Plant a bug";
    reset(
      plantedBug
        ? "Bug planted. Run the checks to find it."
        : "Bug fixed. Run the checks to confirm."
    );
  });

  function reset(message) {
    runner.dataset.state = "idle";
    fill.style.transform = "scaleX(0)";
    summary.textContent = message;
    rows.forEach((row) => setRow(row, "idle", "Not run"));
  }

  function setRow(row, state, detail) {
    row.dataset.state = state;
    row.querySelector(".check-detail").textContent = detail;
  }

  async function runChecks() {
    // aria-disabled keeps keyboard focus on the button while the run is in progress.
    if (runner.dataset.state === "running") {
      return;
    }

    reset("Running checks…");
    runner.dataset.state = "running";
    runButton.setAttribute("aria-disabled", "true");
    bugButton.disabled = true;

    let failures = 0;

    for (const [index, row] of rows.entries()) {
      setRow(row, "running", "Running");
      await pause(reduceMotion.matches ? 0 : 220);

      let result;

      try {
        result = await checks[row.dataset.check]();
      } catch (error) {
        result = fail("Couldn’t load the file");
      }

      failures += result.ok ? 0 : 1;
      runner.classList.toggle("has-failure", failures > 0);
      setRow(row, result.ok ? "pass" : "fail", `${result.ok ? "Passed" : "Failed"}: ${result.detail}`);
      fill.style.transform = `scaleX(${(index + 1) / rows.length})`;
    }

    runner.dataset.state = failures ? "fail" : "pass";
    summary.textContent = failures
      ? `${failures} of ${rows.length} checks failed`
      : `All ${rows.length} checks passed`;
    runButton.removeAttribute("aria-disabled");
    bugButton.disabled = false;
  }

  function pause(duration) {
    return new Promise((resolve) => window.setTimeout(resolve, duration));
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
