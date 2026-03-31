const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = [...document.querySelectorAll("main section[id]")];
const rotatingWord = document.querySelector(".rotating-word");
const stats = [...document.querySelectorAll("[data-count]")];
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const staggerGroups = [
  ...document.querySelectorAll(
    ".hero-actions, .hero-details, .stat-grid, .skill-tags, .project-tags, .contact-points, .utility-actions"
  ),
];
const contactForm = document.querySelector(".contact-form");
const formStatus = document.querySelector("#form-status");
const copyEmailButton = document.querySelector("[data-copy-email]");
const currentYear = document.querySelector("#current-year");
const headerInner = document.querySelector(".header-inner");
const motionCards = [
  ...document.querySelectorAll(
    ".profile-card, .value-card, .skills-card, .project-card, .credential-card, .utility-card"
  ),
];
const assistantShell = document.querySelector("[data-assistant-shell]");
const assistantToggle = document.querySelector("[data-assistant-toggle]");
const assistantPanel = document.querySelector("[data-assistant-panel]");
const assistantCloseButton = document.querySelector("[data-assistant-close]");
const assistantForm = document.querySelector("[data-assistant-form]");
const assistantInput = document.querySelector("[data-assistant-input]");
const assistantMessagesContainer = document.querySelector("[data-assistant-messages]");
const assistantStatus = document.querySelector("[data-assistant-status]");
const assistantPromptButtons = [
  ...document.querySelectorAll("[data-assistant-prompt]"),
];
const motionQuery =
  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
const canAnimate = !motionQuery?.matches;
const canTilt =
  canAnimate &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const assistantStorageKey = "portfolioAssistantMessages";
const assistantEndpoint = "/.netlify/functions/portfolio-chat";

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

const updateHeaderState = () => {
  if (!header) {
    updateScrollProgress();
    return;
  }

  header.classList.toggle("is-scrolled", window.scrollY > 12);
  updateScrollProgress();
};

const updateScrollProgress = () => {
  const scrollableHeight =
    document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;

  document.documentElement.style.setProperty(
    "--scroll-progress",
    String(Math.min(Math.max(progress, 0), 1))
  );
};

const toggleMenu = (forceOpen) => {
  if (!navToggle || !siteNav) {
    return;
  }

  const isOpen =
    typeof forceOpen === "boolean"
      ? forceOpen
      : navToggle.getAttribute("aria-expanded") !== "true";

  navToggle.setAttribute("aria-expanded", String(isOpen));
  siteNav.classList.toggle("is-open", isOpen);
  document.body.classList.toggle("menu-open", isOpen);
};

if (navToggle) {
  navToggle.addEventListener("click", () => toggleMenu());
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    toggleMenu(false);
  }
});

document.addEventListener("click", (event) => {
  if (!headerInner || !siteNav?.classList.contains("is-open")) {
    return;
  }

  if (!headerInner.contains(event.target)) {
    toggleMenu(false);
  }
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => toggleMenu(false));
});

window.addEventListener("scroll", updateHeaderState, { passive: true });
updateHeaderState();

const revealGroupIndexes = new Map();
revealItems.forEach((item) => {
  const group = item.closest("section, .utility-shell") || document.body;
  const revealIndex = revealGroupIndexes.get(group) || 0;

  item.style.setProperty("--reveal-delay", `${revealIndex * 70}ms`);
  revealGroupIndexes.set(group, revealIndex + 1);
});

staggerGroups.forEach((group) => {
  group.style.setProperty(
    "--stagger-offset",
    group.matches(".hero-actions, .hero-details, .stat-grid") ? "140ms" : "90ms"
  );

  [...group.children].forEach((item, index) => {
    item.classList.add("stagger-item");
    item.style.setProperty("--item-index", String(index));
  });
});

motionCards.forEach((card) => {
  card.classList.add("motion-card");
});

if (canTilt) {
  motionCards.forEach((card) => {
    let frameId = 0;

    const resetCard = () => {
      window.cancelAnimationFrame(frameId);
      card.classList.remove("is-tilting");
      card.style.setProperty("--tilt-rotate-x", "0deg");
      card.style.setProperty("--tilt-rotate-y", "0deg");
      card.style.setProperty("--glow-x", "50%");
      card.style.setProperty("--glow-y", "50%");
    };

    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const offsetX = event.clientX - rect.left;
      const offsetY = event.clientY - rect.top;
      const percentX = Math.min(Math.max(offsetX / rect.width, 0), 1);
      const percentY = Math.min(Math.max(offsetY / rect.height, 0), 1);
      const rotateY = (percentX - 0.5) * 10;
      const rotateX = (0.5 - percentY) * 10;

      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(() => {
        card.classList.add("is-tilting");
        card.style.setProperty("--tilt-rotate-x", `${rotateX.toFixed(2)}deg`);
        card.style.setProperty("--tilt-rotate-y", `${rotateY.toFixed(2)}deg`);
        card.style.setProperty("--glow-x", `${(percentX * 100).toFixed(1)}%`);
        card.style.setProperty("--glow-y", `${(percentY * 100).toFixed(1)}%`);
      });
    });

    card.addEventListener("pointerleave", resetCard);
    card.addEventListener("pointercancel", resetCard);
    card.addEventListener("blur", resetCard, true);
  });
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -30px 0px",
    }
  );

  revealItems.forEach((item) => revealObserver.observe(item));

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        navLinks.forEach((link) => {
          const isActive = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("is-active", isActive);

          if (isActive) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    },
    {
      threshold: 0.2,
      rootMargin: "-40% 0px -45% 0px",
    }
  );

  sections.forEach((section) => sectionObserver.observe(section));

  const statsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        animateCount(entry.target);
        statsObserver.unobserve(entry.target);
      });
    },
    {
      threshold: 0.7,
    }
  );

  stats.forEach((stat) => statsObserver.observe(stat));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
  stats.forEach((stat) => animateCount(stat));
}

function animateCount(element) {
  const endValue = Number(element.dataset.count || 0);
  const suffix = element.dataset.suffix || "";
  const duration = 1400;
  const start = performance.now();

  const updateValue = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(endValue * eased);

    element.textContent = `${current.toLocaleString()}${suffix}`;

    if (progress < 1) {
      requestAnimationFrame(updateValue);
    }
  };

  requestAnimationFrame(updateValue);
}

if (rotatingWord) {
  const words = (rotatingWord.dataset.words || "")
    .split("|")
    .map((word) => word.trim())
    .filter(Boolean);

  if (words.length > 0) {
    let wordIndex = 0;
    rotatingWord.textContent = words[wordIndex];

    if (canAnimate && words.length > 1) {
      window.setInterval(() => {
        rotatingWord.classList.add("is-changing");

        window.setTimeout(() => {
          wordIndex = (wordIndex + 1) % words.length;
          rotatingWord.textContent = words[wordIndex];
          rotatingWord.classList.remove("is-changing");
        }, 180);
      }, 2400);
    }
  }
}

if (contactForm) {
  const nameField = contactForm.elements.namedItem("name");
  const emailField = contactForm.elements.namedItem("email");
  const messageField = contactForm.elements.namedItem("message");
  const submitButton = contactForm.querySelector('button[type="submit"]');

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (
      !(nameField instanceof HTMLInputElement) ||
      !(emailField instanceof HTMLInputElement) ||
      !(messageField instanceof HTMLTextAreaElement)
    ) {
      return;
    }

    const emailTarget = contactForm.dataset.email || "uditks01@gmail.com";
    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const message = messageField.value.trim();

    if (!message) {
      formStatus.textContent = "Add a short message so your email draft has context.";
      return;
    }

    const subject = encodeURIComponent(
      `Portfolio inquiry${name ? ` from ${name}` : ""}`
    );
    const body = encodeURIComponent(
      [
        "Hello,",
        "",
        message,
        "",
        name ? `Name: ${name}` : null,
        email ? `Email: ${email}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    );

    const fallbackMailto = () => {
      window.location.href = `mailto:${emailTarget}?subject=${subject}&body=${body}`;
      formStatus.textContent = "Your email app should open with a prefilled draft.";
    };

    const encodedFormData = new URLSearchParams(new FormData(contactForm)).toString();

    if (formStatus) {
      formStatus.textContent = "Sending your message...";
    }

    if (submitButton instanceof HTMLButtonElement) {
      submitButton.disabled = true;
    }

    fetch("/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: encodedFormData,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Netlify form submission failed");
        }

        contactForm.reset();
        if (formStatus) {
          formStatus.textContent = "Thanks, your message was submitted successfully.";
        }
      })
      .catch(() => {
        fallbackMailto();
      })
      .finally(() => {
        if (submitButton instanceof HTMLButtonElement) {
          submitButton.disabled = false;
        }
      });
  });
}

if (copyEmailButton) {
  copyEmailButton.addEventListener("click", async () => {
    const emailTarget = contactForm?.dataset.email || "uditks01@gmail.com";

    try {
      await navigator.clipboard.writeText(emailTarget);
      if (formStatus) {
        formStatus.textContent = `${emailTarget} copied to your clipboard.`;
      }
    } catch (error) {
      if (formStatus) {
        formStatus.textContent = `Copy failed. You can still email ${emailTarget}.`;
      }
    }
  });
}

if (
  assistantShell &&
  assistantToggle &&
  assistantPanel &&
  assistantMessagesContainer &&
  assistantStatus
) {
  const assistantWelcomeMessage = {
    role: "assistant",
    content:
      "Hi, I’m Udit’s portfolio assistant. Ask me about his QA automation experience, tools, qualifications, education, or availability.",
  };
  let assistantConversation = loadAssistantConversation();
  let assistantCloseTimer = 0;
  let assistantIsLoading = false;
  let portfolioKnowledgeCache = null;

  renderAssistantMessages();
  setAssistantStatus(
    "Live AI works on deploy. Local previews fall back to grounded portfolio answers."
  );

  assistantToggle.addEventListener("click", () => {
    if (assistantPanel.hidden) {
      openAssistantPanel(true);
      return;
    }

    closeAssistantPanel();
  });

  assistantCloseButton?.addEventListener("click", () => {
    closeAssistantPanel();
  });

  assistantPromptButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const prompt = button.dataset.assistantPrompt || "";
      void submitAssistantQuestion(prompt);
    });
  });

  assistantForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!(assistantInput instanceof HTMLTextAreaElement)) {
      return;
    }

    await submitAssistantQuestion(assistantInput.value);
  });

  assistantInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      assistantForm?.requestSubmit();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !assistantPanel.hidden) {
      closeAssistantPanel();
    }
  });

  document.addEventListener("click", (event) => {
    if (assistantPanel.hidden) {
      return;
    }

    if (!assistantShell.contains(event.target)) {
      closeAssistantPanel();
    }
  });

  async function submitAssistantQuestion(question) {
    const normalizedQuestion = question.trim();

    if (!normalizedQuestion || assistantIsLoading) {
      return;
    }

    openAssistantPanel(false);
    appendAssistantMessage("user", normalizedQuestion);

    if (assistantInput instanceof HTMLTextAreaElement) {
      assistantInput.value = "";
      assistantInput.focus({ preventScroll: true });
    }

    assistantIsLoading = true;
    renderAssistantMessages();
    setAssistantStatus("Thinking through Udit's portfolio...");
    toggleAssistantFormDisabled(true);

    try {
      const response = await fetch(assistantEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: assistantConversation.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || typeof payload.answer !== "string") {
        throw new Error(payload.message || "The live assistant is unavailable.");
      }

      appendAssistantMessage("assistant", payload.answer.trim());
      setAssistantStatus("Live AI is answering from the grounded portfolio knowledge base.");
    } catch (error) {
      const fallbackResponse = await buildLocalAssistantReply(normalizedQuestion);
      appendAssistantMessage("assistant", fallbackResponse.answer);
      setAssistantStatus(
        "Preview mode is active right now. Add OPENAI_API_KEY in Netlify to enable live AI."
      );
    } finally {
      assistantIsLoading = false;
      renderAssistantMessages();
      toggleAssistantFormDisabled(false);
    }
  }

  function openAssistantPanel(shouldFocusInput) {
    window.clearTimeout(assistantCloseTimer);
    assistantPanel.hidden = false;
    assistantToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("assistant-open");

    window.requestAnimationFrame(() => {
      assistantPanel.classList.add("is-open");
    });

    if (shouldFocusInput && assistantInput instanceof HTMLTextAreaElement) {
      assistantInput.focus({ preventScroll: true });
    }
  }

  function closeAssistantPanel() {
    assistantPanel.classList.remove("is-open");
    assistantToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("assistant-open");

    assistantCloseTimer = window.setTimeout(() => {
      assistantPanel.hidden = true;
    }, 220);
  }

  function loadAssistantConversation() {
    const fallbackConversation = [assistantWelcomeMessage];

    try {
      const storedConversation = window.sessionStorage.getItem(assistantStorageKey);

      if (!storedConversation) {
        return fallbackConversation;
      }

      const parsedConversation = JSON.parse(storedConversation);

      if (!Array.isArray(parsedConversation) || !parsedConversation.length) {
        return fallbackConversation;
      }

      const restoredConversation = parsedConversation
        .filter(
          (message) =>
            message &&
            (message.role === "assistant" || message.role === "user") &&
            typeof message.content === "string"
        )
        .map((message) => ({
          role: message.role,
          content: message.content.trim(),
        }))
        .filter((message) => message.content)
        .slice(-8);

      return restoredConversation.length ? restoredConversation : fallbackConversation;
    } catch (error) {
      return fallbackConversation;
    }
  }

  function saveAssistantConversation() {
    try {
      window.sessionStorage.setItem(
        assistantStorageKey,
        JSON.stringify(assistantConversation.slice(-8))
      );
    } catch (error) {
      // Ignore storage failures in private browsing or restricted contexts.
    }
  }

  function appendAssistantMessage(role, content) {
    assistantConversation = [
      ...assistantConversation,
      {
        role,
        content,
      },
    ].slice(-8);

    saveAssistantConversation();
    renderAssistantMessages();
  }

  function renderAssistantMessages() {
    assistantMessagesContainer.innerHTML = "";

    assistantConversation.forEach((message) => {
      const messageElement = document.createElement("article");
      const roleElement = document.createElement("p");
      const contentElement = document.createElement("p");

      messageElement.className = `assistant-message assistant-message-${message.role}`;
      roleElement.className = "assistant-message-role";
      contentElement.className = "assistant-message-copy";

      roleElement.textContent =
        message.role === "assistant" ? "Portfolio Assistant" : "You";
      contentElement.textContent = message.content;

      messageElement.append(roleElement, contentElement);
      assistantMessagesContainer.append(messageElement);
    });

    if (assistantIsLoading) {
      const typingElement = document.createElement("article");
      const typingRole = document.createElement("p");
      const typingContent = document.createElement("p");
      const typingDots = document.createElement("span");

      typingElement.className =
        "assistant-message assistant-message-assistant assistant-message-typing";
      typingRole.className = "assistant-message-role";
      typingContent.className = "assistant-message-copy";
      typingDots.className = "assistant-typing";
      typingDots.innerHTML = "<span></span><span></span><span></span>";
      typingRole.textContent = "Portfolio Assistant";
      typingContent.append(typingDots);
      typingElement.append(typingRole, typingContent);
      assistantMessagesContainer.append(typingElement);
    }

    assistantMessagesContainer.scrollTop = assistantMessagesContainer.scrollHeight;
  }

  function setAssistantStatus(message, state = "default") {
    assistantStatus.textContent = message;
    assistantStatus.dataset.state = state;
  }

  function toggleAssistantFormDisabled(isDisabled) {
    const submitButton = assistantForm?.querySelector('button[type="submit"]');

    if (assistantInput instanceof HTMLTextAreaElement) {
      assistantInput.disabled = isDisabled;
    }

    if (submitButton instanceof HTMLButtonElement) {
      submitButton.disabled = isDisabled;
    }
  }

  async function getPortfolioKnowledge() {
    if (portfolioKnowledgeCache) {
      return portfolioKnowledgeCache;
    }

    const response = await fetch("/data/portfolio-context.json", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to load portfolio knowledge.");
    }

    portfolioKnowledgeCache = await response.json();
    return portfolioKnowledgeCache;
  }

  async function buildLocalAssistantReply(question) {
    try {
      const portfolioKnowledge = await getPortfolioKnowledge();
      const normalizedQuestion = question.toLowerCase();
      const flattenedSkills = Object.entries(portfolioKnowledge.skills).flatMap(
        ([category, values]) =>
          values.map((value) => ({
            category,
            value,
          }))
      );
      const matchedSkills = flattenedSkills.filter(({ value }) =>
        normalizedQuestion.includes(value.toLowerCase())
      );

      if (includesAny(normalizedQuestion, ["experience", "background", "career", "years"])) {
        return {
          answer: [
            `${portfolioKnowledge.identity.name} has ${portfolioKnowledge.overview.years_experience} years of professional experience focused on QA automation and software quality engineering.`,
            `He is currently working as ${portfolioKnowledge.experience[0].role} at ${portfolioKnowledge.experience[0].company} (${portfolioKnowledge.experience[0].period}) and previously completed a Full Stack Web Developer internship at ${portfolioKnowledge.experience[1].company} from June 2023 to August 2023.`,
          ].join(" "),
        };
      }

      if (
        includesAny(normalizedQuestion, [
          "qualification",
          "education",
          "degree",
          "college",
          "cgpa",
          "study",
        ])
      ) {
        return {
          answer: [
            `${portfolioKnowledge.identity.name} completed a ${portfolioKnowledge.education.degree} from ${portfolioKnowledge.education.institution}.`,
            `That degree ran from ${portfolioKnowledge.education.period} and the portfolio lists a CGPA of ${portfolioKnowledge.education.cgpa}.`,
            `His coursework included ${portfolioKnowledge.education.coursework
              .slice(0, 4)
              .join(", ")}.`,
          ].join(" "),
        };
      }

      if (matchedSkills.length) {
        const uniqueSkills = [...new Set(matchedSkills.map(({ value }) => value))].slice(0, 6);

        return {
          answer: [
            `Yes. ${portfolioKnowledge.identity.name}'s portfolio specifically lists ${uniqueSkills.join(", ")}.`,
            "His hands-on work spans automation frameworks, API testing, CI/CD quality workflows, and supporting tools across both QA and full stack contexts.",
          ].join(" "),
        };
      }

      if (
        includesAny(normalizedQuestion, [
          "skill",
          "tools",
          "framework",
          "stack",
          "playwright",
          "selenium",
          "cypress",
          "appium",
          "rest assured",
          "api",
          "jenkins",
          "browserstack",
        ])
      ) {
        return {
          answer: [
            `${portfolioKnowledge.identity.name} works across tools such as ${portfolioKnowledge.skills.automation_and_testing
              .slice(0, 4)
              .join(", ")}, plus API and CI/CD tools like ${portfolioKnowledge.skills.api_ci_cd_and_platforms
              .slice(0, 5)
              .join(", ")}.`,
            `His languages and foundations include ${portfolioKnowledge.skills.languages_and_foundations
              .slice(0, 5)
              .join(", ")}.`,
          ].join(" "),
        };
      }

      if (
        includesAny(normalizedQuestion, [
          "impact",
          "achievement",
          "result",
          "metrics",
          "automated",
          "manual",
          "release",
          "project",
        ])
      ) {
        return {
          answer: [
            "Some of the strongest portfolio highlights are:",
            `${portfolioKnowledge.impact_highlights[0]}, ${portfolioKnowledge.impact_highlights[1]}, and ${portfolioKnowledge.impact_highlights[2]}.`,
            `The portfolio also notes ${portfolioKnowledge.experience[0].summary}`,
          ].join(" "),
        };
      }

      if (
        includesAny(normalizedQuestion, [
          "hire",
          "available",
          "contact",
          "interview",
          "reach",
          "email",
          "phone",
        ])
      ) {
        return {
          answer: [
            `${portfolioKnowledge.identity.name} is open to ${portfolioKnowledge.overview.open_to
              .slice(0, 3)
              .join(", ")}.`,
            `You can reach him at ${portfolioKnowledge.contact.email} or ${portfolioKnowledge.contact.phone}.`,
          ].join(" "),
        };
      }

      return {
        answer: [
          portfolioKnowledge.overview.short_intro,
          `${portfolioKnowledge.identity.name} is currently ${portfolioKnowledge.overview.current_role}, and his portfolio emphasizes automation frameworks, API testing, CI/CD integration, cross-browser validation, and strong release quality outcomes.`,
        ].join(" "),
      };
    } catch (error) {
      return {
        answer:
          "The assistant is set up, but the live API is not available in this preview. You can still explore the Experience, Skills, and Contact sections for the same portfolio details.",
      };
    }
  }

  function includesAny(text, matches) {
    return matches.some((match) => text.includes(match));
  }
}
