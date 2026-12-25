const contactForm = document.querySelector(".contact-form");
const formStatus = document.querySelector("#form-status");
const copyStatus = document.querySelector("#copy-status");
const copyEmailButton = document.querySelector("[data-copy-email]");
const currentYear = document.querySelector("#current-year");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = [...document.querySelectorAll("main section[id]")];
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
const assistantStorageKey = "portfolioAssistantMessages";
const assistantEndpoint = "/.netlify/functions/portfolio-chat";

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = navLinks.find((item) => item.hash === `#${entry.target.id}`);

        if (entry.isIntersecting) {
          link?.setAttribute("aria-current", "location");
        } else {
          link?.removeAttribute("aria-current");
        }
      });
    },
    { rootMargin: "-45% 0px -54% 0px" }
  );

  sections.forEach((section) => sectionObserver.observe(section));
}

// The state drives the progress bar above the message.
function setFormStatus(message, state) {
  if (formStatus) {
    formStatus.textContent = message;
    formStatus.dataset.state = state;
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
      setFormStatus("Add a message before sending.", "error");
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
      setFormStatus(
        "The form couldn’t send, so your email app should open with this message. Send it from there.",
        "error"
      );
    };

    const encodedFormData = new URLSearchParams(new FormData(contactForm)).toString();

    setFormStatus("Sending message…", "sending");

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
        setFormStatus("Message sent. I’ll reply by email.", "sent");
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
      if (copyStatus) {
        copyStatus.textContent = `${emailTarget} copied.`;
      }
    } catch (error) {
      if (copyStatus) {
        copyStatus.textContent = `Copy failed. You can still email ${emailTarget}.`;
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

  assistantToggle.addEventListener("click", () => {
    if (assistantPanel.hidden) {
      openAssistantPanel(true);
      return;
    }

    closeAssistantPanel();
  });

  assistantCloseButton?.addEventListener("click", () => {
    closeAssistantPanel();
    assistantToggle.focus({ preventScroll: true });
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
      assistantToggle.focus({ preventScroll: true });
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
    setAssistantStatus("Finding an answer…");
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
      setAssistantStatus("");
    } catch (error) {
      const fallbackResponse = await buildLocalAssistantReply(normalizedQuestion);
      appendAssistantMessage("assistant", fallbackResponse.answer);
      setAssistantStatus(
        "Live AI is unavailable, so this answer comes from saved portfolio facts."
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
        message.role === "assistant" ? "Assistant" : "You";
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
      typingRole.textContent = "Assistant";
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

      if (includesAny(normalizedQuestion, ["project", "research", "paper", "publication"])) {
        return {
          answer: [
            ...portfolioKnowledge.projects.map(({ name, summary }) => `${name}: ${summary}`),
            `He also has ${portfolioKnowledge.research.length} research papers on AI and computer vision for sustainability.`,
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
          "I couldn’t load an answer. The Experience, Projects and Skills sections have the same details, or you can email Udit.",
      };
    }
  }

  function includesAny(text, matches) {
    return matches.some((match) => text.includes(match));
  }
}
