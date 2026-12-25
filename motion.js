// Page motion. Everything is visible without this file; the "motion" class on <html>
// turns on the starting states, and is only added when the visitor allows motion.
(() => {
  const root = document.documentElement;
  const allowsMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  drawAccuracyDots(document.querySelector("[data-dots]"));

  if (!allowsMotion || !("IntersectionObserver" in window)) {
    root.classList.add("settled");
    document.querySelectorAll(".timeline .entry").forEach((entry) => {
      entry.classList.add("is-reached");
      entry.style.setProperty("--progress", "1");
    });
    return;
  }

  root.classList.add("motion");

  // Opening: wait briefly for the font, because the headline animates its width.
  const fontReady = document.fonts?.load ? document.fonts.load('700 1em "Archivo"') : null;

  Promise.race([fontReady, new Promise((resolve) => window.setTimeout(resolve, 1200))])
    .catch(() => {})
    .then(() => {
      root.classList.add("intro");
      widen(document.querySelector("h1"), "118%");
      // Drop the opening styles once they have played, so nothing can replay them.
      window.setTimeout(() => root.classList.replace("intro", "settled"), 1200);
    });

  onceVisible(".split h2, .cta h2", (heading) => widen(heading, "112%"));
  onceVisible(".result", (result) => {
    result.classList.add("is-drawn");
    countUp(result.querySelector("[data-count]"));
  });
  onceVisible(".figure, .skills > div", (item) => item.classList.add("is-drawn"));

  trackScroll();

  function onceVisible(selector, show) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry) => {
            observer.unobserve(entry.target);
            entry.target.classList.remove("is-waiting");
            show(entry.target);
          });
      },
      { rootMargin: "0px 0px -12% 0px" }
    );

    document.querySelectorAll(selector).forEach((element) => {
      element.classList.add("is-waiting");
      observer.observe(element);
    });
  }

  // Stretches a heading from the font's narrowest width to its normal one. Lines are fixed
  // first so the text can't re-wrap mid-way, then the plain text is put back.
  function widen(heading, width) {
    if (!heading) {
      return;
    }

    const text = heading.textContent.trim().replace(/\s+/g, " ");
    const words = text.split(" ").map((word) => {
      const span = document.createElement("span");
      span.textContent = word;
      return span;
    });

    heading.replaceChildren(...words.flatMap((word) => [word, " "]));

    const lines = [];
    let lastTop = null;

    words.forEach((word) => {
      if (word.offsetTop !== lastTop) {
        lines.push([]);
        lastTop = word.offsetTop;
      }

      lines[lines.length - 1].push(word.textContent);
    });

    const spans = lines.map((line) => {
      const span = document.createElement("span");
      span.className = "line";
      span.textContent = line.join(" ");
      return span;
    });

    heading.replaceChildren(...spans.flatMap((span) => [span, " "]));

    const animations = spans.map((span, index) =>
      span.animate(
        [
          { fontStretch: "62%", opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { fontStretch: width, opacity: 1 },
        ],
        {
          duration: 950,
          delay: index * 110,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "both",
        }
      )
    );

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      heading.textContent = text;
    });
  }

  function countUp(element) {
    const end = Number(element.dataset.count);
    const duration = 1000;
    const start = performance.now();

    const update = (now) => {
      const progress = Math.min(Math.max((now - start) / duration, 0), 1);
      element.textContent = Math.round(end * (1 - (1 - progress) ** 3));

      if (progress < 1) {
        window.requestAnimationFrame(update);
      }
    };

    update(start);
  }

  // Fills the header line and the experience timeline as the page scrolls.
  function trackScroll() {
    const entries = [...document.querySelectorAll(".timeline .entry")];
    let queued = false;

    const update = () => {
      queued = false;

      const distance = root.scrollHeight - root.clientHeight;
      const scrolled = distance > 0 ? Math.min(window.scrollY / distance, 1) : 0;
      // Moves to the bottom of the window by the end, so the last entry is always reached.
      const readingLine = window.innerHeight * (0.62 + 0.38 * scrolled);

      root.style.setProperty("--scroll", String(scrolled));

      entries.forEach((entry) => {
        const { top, height } = entry.getBoundingClientRect();
        const progress = Math.min(Math.max((readingLine - top) / height, 0), 1);

        entry.style.setProperty("--progress", String(progress));
        entry.classList.toggle("is-reached", progress > 0);
      });
    };

    const queue = () => {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  }

  // 100 dots with 77 filled, for the model's 77% accuracy.
  function drawAccuracyDots(group) {
    if (!group) {
      return;
    }

    const filled = Number(group.dataset.dots);

    const addDot = (index, className) => {
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");

      dot.setAttribute("cx", String(10 + (index % 10) * 20));
      dot.setAttribute("cy", String(10 + Math.floor(index / 10) * 20));
      dot.setAttribute("r", "6");
      dot.setAttribute("class", className);
      dot.style.setProperty("--index", String(index));
      group.append(dot);
    };

    for (let index = 0; index < 100; index += 1) {
      addDot(index, "dot");

      if (index < filled) {
        addDot(index, "dot dot-filled");
      }
    }
  }
})();
