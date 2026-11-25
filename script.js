document.addEventListener("DOMContentLoaded", () => {

  // =================================
  // 1. GET HTML ELEMENTS
  // =================================

  const continueButton = document.getElementById("continueButton");

  const quickLinks = document.querySelectorAll(".quick-link");

  const browserPanel = document.getElementById("browserPanel");
  const browserToggleRow = document.getElementById("browserToggleRow");
  const browserToggleButton = document.getElementById("browserToggleButton");

  const backButton = document.getElementById("backButton");
  const forwardButton = document.getElementById("forwardButton");
  const refreshButton = document.getElementById("refreshButton");
  const homeResetButton = document.getElementById("homeResetButton");

  const addressForm = document.getElementById("addressForm");
  const addressInput = document.getElementById("addressInput");

  const openExternalButton = document.getElementById("openExternalButton");
  const fullscreenButton = document.getElementById("fullscreenButton");

  const viewerContainer = document.getElementById("viewerContainer");
  const viewerPlaceholder = document.getElementById("viewerPlaceholder");
  const websiteFrame = document.getElementById("websiteFrame");
  const viewerStatus = document.getElementById("viewerStatus");


  // =================================
  // 2. SAVED BROWSER DATA
  // =================================

  const STORAGE_KEY = "dinkyProgress";

  let history = [];
  let historyIndex = -1;
  let currentUrl = "";


  // =================================
  // 3. SAVE PROGRESS
  // =================================

  function saveProgress() {
    const progress = {
      history: history,
      historyIndex: historyIndex,
      lastUrl: currentUrl,
      savedAt: Date.now()
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      console.warn("Dinky could not save progress:", error);
    }
  }


  // =================================
  // 4. LOAD SAVED PROGRESS
  // =================================

  function loadProgress() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) return;

      const progress = JSON.parse(saved);

      if (Array.isArray(progress.history)) {
        history = progress.history.filter(url =>
          typeof url === "string" &&
          (url.startsWith("http://") || url.startsWith("https://"))
        );
      }

      if (Number.isInteger(progress.historyIndex)) {
        historyIndex = progress.historyIndex;
      }

      if (historyIndex < -1 || historyIndex >= history.length) {
        historyIndex = history.length - 1;
      }

      if (
        typeof progress.lastUrl === "string" &&
        (progress.lastUrl.startsWith("http://") ||
         progress.lastUrl.startsWith("https://"))
      ) {
        currentUrl = progress.lastUrl;
      }

      // Keep the current URL consistent with the saved history.
      if (historyIndex >= 0 && history[historyIndex]) {
        currentUrl = history[historyIndex];
      }

    } catch (error) {
      console.warn("Dinky could not load saved progress:", error);
    }
  }


  // =================================
  // 5. URL CHECKING
  // =================================

  function normalizeUrl(value) {
    let url = value.trim();

    if (!url) return null;

    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    try {
      const parsed = new URL(url);

      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return null;
      }

      return parsed.href;

    } catch (error) {
      return null;
    }
  }


  function looksLikeWebsite(value) {
    const text = value.trim();

    return (
      /^https?:\/\//i.test(text) ||
      /^[\w-]+(\.[\w-]+)+([/:?#].*)?$/i.test(text)
    );
  }


  // =================================
  // 6. UPDATE BUTTONS
  // =================================

  function updateButtons() {
    backButton.disabled = historyIndex <= 0;

    forwardButton.disabled =
      historyIndex < 0 || historyIndex >= history.length - 1;

    refreshButton.disabled = !currentUrl;

    openExternalButton.disabled = !currentUrl;

    addressInput.value = currentUrl || "";
  }


  // =================================
  // 7. BROWSER PANEL ANIMATION
  // =================================

  function setBrowserOpen(open) {
    if (open) {
      browserToggleRow.hidden = false;

      // Allow the arrow row to appear before opening the panel.
      requestAnimationFrame(() => {
        browserPanel.classList.add("browser-open");
        browserPanel.setAttribute("aria-hidden", "false");

        browserToggleButton.classList.add("arrow-up");
        browserToggleButton.setAttribute("aria-expanded", "true");
        browserToggleButton.setAttribute("aria-label", "Hide browser");
      });

    } else {
      browserPanel.classList.remove("browser-open");
      browserPanel.setAttribute("aria-hidden", "true");

      browserToggleButton.classList.remove("arrow-up");
      browserToggleButton.setAttribute("aria-expanded", "false");
      browserToggleButton.setAttribute("aria-label", "Show browser");
    }
  }


  browserToggleButton.addEventListener("click", () => {
    const isOpen = browserPanel.classList.contains("browser-open");

    setBrowserOpen(!isOpen);
  });


  // =================================
  // 8. NAVIGATE TO A WEBSITE
  // =================================

  function navigate(url, addToHistory = true) {
    const safeUrl = normalizeUrl(url);

    if (!safeUrl) {
      viewerStatus.textContent = "Please enter a valid website address.";
      return;
    }

    currentUrl = safeUrl;

    if (addToHistory) {
      // Remove forward history when visiting a new address.
      history = history.slice(0, historyIndex + 1);

      // Avoid adding the same URL twice in a row.
      if (history[history.length - 1] !== safeUrl) {
        history.push(safeUrl);
      }

      historyIndex = history.length - 1;
    }

    addressInput.value = safeUrl;

    viewerPlaceholder.hidden = true;
    websiteFrame.classList.add("frame-visible");

    viewerStatus.textContent = "Loading website...";

    websiteFrame.src = safeUrl;

    setBrowserOpen(true);
    saveProgress();
    updateButtons();
  }


  // =================================
  // 9. SEARCH OR OPEN ADDRESS
  // =================================

  addressForm.addEventListener("submit", event => {
    event.preventDefault();

    const enteredText = addressInput.value.trim();

    if (!enteredText) return;

    if (looksLikeWebsite(enteredText)) {
      const url = normalizeUrl(enteredText);

      if (url) {
        navigate(url);
        return;
      }
    }

    const searchUrl =
      "https://www.google.com/search?q=" +
      encodeURIComponent(enteredText);

    navigate(searchUrl);
  });


  // =================================
  // 10. SHORTCUT BUTTONS
  // =================================

  quickLinks.forEach(link => {
    link.addEventListener("click", () => {
      const url = link.dataset.url;

      // Play the shortcut pop animation again.
      link.classList.remove("pop");
      void link.offsetWidth;
      link.classList.add("pop");

      navigate(url);
    });
  });


  // =================================
  // 11. CONTINUE / RESTORE
  // =================================

  continueButton.addEventListener("click", () => {
    if (currentUrl) {
      navigate(currentUrl, false);
      return;
    }

    if (history.length > 0) {
      const savedUrl = history[historyIndex] || history[history.length - 1];

      if (savedUrl) {
        navigate(savedUrl, false);
        return;
      }
    }

    viewerStatus.textContent = "Nothing has been saved yet.";
  });


  // =================================
  // 12. BACK BUTTON
  // =================================

  backButton.addEventListener("click", () => {
    if (historyIndex <= 0) return;

    historyIndex--;
    currentUrl = history[historyIndex];

    navigate(currentUrl, false);
  });


  // =================================
  // 13. FORWARD BUTTON
  // =================================

  forwardButton.addEventListener("click", () => {
    if (historyIndex >= history.length - 1) return;

    historyIndex++;
    currentUrl = history[historyIndex];

    navigate(currentUrl, false);
  });


  // =================================
  // 14. REFRESH BUTTON
  // =================================

  refreshButton.addEventListener("click", () => {
    if (!currentUrl) return;

    viewerStatus.textContent = "Refreshing...";

    try {
      websiteFrame.contentWindow.location.reload();
    } catch (error) {
      websiteFrame.src = currentUrl;
    }
  });


  // =================================
  // 15. HOME BUTTON
  // =================================

  homeResetButton.addEventListener("click", () => {
    setBrowserOpen(false);

    viewerStatus.textContent = "Ready";

    // Keep the last website saved so Continue / Restore still works.
    updateButtons();
  });


  // =================================
  // 16. OPEN IN NEW TAB
  // =================================

  openExternalButton.addEventListener("click", () => {
    if (!currentUrl) return;

    window.open(currentUrl, "_blank", "noopener,noreferrer");
  });


  // =================================
  // 17. FULLSCREEN BUTTON
  // =================================

  fullscreenButton.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await viewerContainer.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      viewerStatus.textContent = "Fullscreen is not available here.";
    }
  });


  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement
      ? "✕ Exit Fullscreen"
      : "⛶ Fullscreen";
  });


  // =================================
  // 18. WEBSITE LOADING STATUS
  // =================================

  websiteFrame.addEventListener("load", () => {
    if (currentUrl) {
      viewerStatus.textContent =
        "Website loaded. If it does not appear, try Open Tab.";
    }
  });


  websiteFrame.addEventListener("error", () => {
    viewerStatus.textContent = "The website could not be loaded.";
  });


  // =================================
  // 19. SAVE WHEN LEAVING
  // =================================

  window.addEventListener("beforeunload", saveProgress);


  // =================================
  // 20. START DINKY
  // =================================

  loadProgress();

  // Always start with the browser panel hidden.
  browserPanel.classList.remove("browser-open");
  browserPanel.setAttribute("aria-hidden", "true");

  browserToggleRow.hidden = true;

  browserToggleButton.classList.remove("arrow-up");
  browserToggleButton.setAttribute("aria-expanded", "false");

  // Do not automatically open the previously visited website.
  websiteFrame.src = "about:blank";
  websiteFrame.classList.remove("frame-visible");
  viewerPlaceholder.hidden = false;

  updateButtons();

});
