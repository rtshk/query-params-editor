chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "LIVE_UPDATE_URL") {
    try {
      window.history.replaceState({}, "", msg.url);
    } catch (err) {
      console.error("URL update failed", err);
    }
  }
});
