(function () {
  try {
    if (typeof window === "undefined" || typeof navigator === "undefined") {
      return;
    }

    // Service workers require a secure context (HTTPS, localhost, or 127.0.0.1).
    if (!window.isSecureContext || !("serviceWorker" in navigator)) {
      return;
    }

    var register = function () {
      try {
        navigator.serviceWorker
          .register("/sw.js", { scope: "/", updateViaCache: "none" })
          .then(function (registration) {
            // Re-check for a newer service worker when returning to an open tab or installed app.
            if (typeof document !== "undefined") {
              document.addEventListener("visibilitychange", function () {
                if (
                  document.visibilityState === "visible" &&
                  registration &&
                  typeof registration.update === "function"
                ) {
                  registration.update().catch(function () {});
                }
              });
            }
          })
          .catch(function () {
            // Fail silently if registration is blocked or unsupported.
          });
      } catch (_) {
        // Fail silently on unexpected browser errors.
      }
    };

    if (typeof document !== "undefined" && document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  } catch (_) {
    // Fail silently when browser APIs are unavailable.
  }
})();
