export function detectDataSaver() {
  const conn = navigator.connection |

| navigator.mozConnection |
| navigator.webkitConnection;
  if (!conn) return false;
  return Boolean(conn.saveData |

| conn.effectiveType === "2g" |
| conn.effectiveType === "3g");
}

export function bindPlayerControls(videoEl, options) {
  const { videoId, captionText, onQualifiedView } = options;

  let watchedSeconds = 0;
  let viewRecorded = false;
  let ccVisible = false;

  const captionBox = document.getElementById("captionOverlay");
  const speedSelect = document.getElementById("speedSelect");
  const qualitySelect = document.getElementById("qualitySelect");
  const ccBtn = document.getElementById("ccBtn");
  const miniBtn = document.getElementById("miniBtn");

  if (speedSelect) {
    speedSelect.addEventListener("change", () => {
      videoEl.playbackRate = Number(speedSelect.value);
    });
  }

  if (qualitySelect && detectDataSaver()) {
    qualitySelect.value = "360p";
  }

  if (ccBtn && captionBox) {
    ccBtn.addEventListener("click", () => {
      ccVisible = !ccVisible;
      captionBox.textContent = ccVisible ? `CC: ${captionText}` : "";
      captionBox.classList.toggle("hidden", !ccVisible);
    });
  }

  if (miniBtn) {
    miniBtn.addEventListener("click", () => {
      videoEl.classList.toggle("mini-player");
    });
  }

  const intervalId = setInterval(() => {
    if (viewRecorded) {
      clearInterval(intervalId);
      return;
    }
    if (!videoEl.paused && !videoEl.ended && videoEl.currentTime > 0) {
      watchedSeconds += 1;
      if (watchedSeconds >= 30) {
        viewRecorded = true;
        clearInterval(intervalId);

        const cooldownKey = `starhub_view_ts_${videoId}`;
        const lastTime = Number(localStorage.getItem(cooldownKey) |

| "0");
        const now = Date.now();
        if (now - lastTime > 60 * 60 * 1000) {
          localStorage.setItem(cooldownKey, String(now));
          onQualifiedView(videoId);
        }
      }
    }
  }, 1000);

  return () => {
    clearInterval(intervalId);
    videoEl.classList.remove("mini-player");
  };
}
