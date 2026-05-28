(() => {
  window.__ymCollector?.destroy?.();

  const state = {
    tracks: new Map(),
    running: true
  };

  const safeText = el => el?.textContent?.trim() || "";

  const rows = () => [
    ...document.querySelectorAll(".CommonTrack_root__i6shE")
  ];

  const extractTracks = () => {
    rows().forEach(row => {
      const title = safeText(row.querySelector(".Meta_title__GGBnH"));
      if (!title) return;

      const artists = [...row.querySelectorAll(".Meta_artistCaption__JESZi")]
        .map(safeText)
        .filter(Boolean)
        .join(", ");

      const href = row.querySelector('a[href*="/track/"]')?.getAttribute("href") || "";

      const id =
        href.match(/track\/(\d+)/)?.[1] ||
        `${artists}-${title}`;

      if (!state.tracks.has(id)) {
        state.tracks.set(id, { id, title, artists });
      }
    });

    render();
  };

  const findScroller = () =>
    document.querySelector("[data-virtuoso-scroller='true']") ||
    document.querySelector("[data-virtuoso-scroller=true]") ||
    document.scrollingElement ||
    document.documentElement;

  const autoScroll = async () => {
    const scroller = findScroller();
    let lastCount = -1;
    let stuck = 0;

    while (state.running && stuck < 20) {
      extractTracks();

      if (state.tracks.size === lastCount) stuck++;
      else stuck = 0;

      lastCount = state.tracks.size;

      scroller.scrollTop += Math.round(window.innerHeight * 0.8);
      await new Promise(r => setTimeout(r, 700));
    }

    extractTracks();
    state.running = false;
    render("Ready to download");
  };

  const formatTracks = () => {
    const arr = [...state.tracks.values()];

    const txt = arr
      .map(t => t.artists ? `${t.artists} - ${t.title}` : t.title)
      .join("\n");

    const csv =
      "Artist,Title\n" +
      arr.map(t => {
        const a = String(t.artists || "").replace(/"/g, '""');
        const title = String(t.title || "").replace(/"/g, '""');
        return `"${a}","${title}"`;
      }).join("\n");

    return { txt, csv };
  };

  const download = (content, name, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const injectStyles = () => {
    document.getElementById("ym-scraper-styles")?.remove();

    const style = document.createElement("style");
    style.id = "ym-scraper-styles";
    style.textContent = `
      #ym-scraper {
        position: fixed;
        top: 24px;
        right: 24px;
        z-index: 999999;
        width: 280px;
        background: #0e0e0e;
        border: 1px solid #222;
        border-radius: 12px;
        padding: 16px;
        font-family: monospace;
        color: #aaa;
      }
      #ym-scraper .count {
        font-size: 34px;
        color: white;
        margin: 8px 0;
      }
      #ym-scraper button {
        width: 100%;
        margin-top: 8px;
        padding: 9px;
        background: transparent;
        color: #ccc;
        border: 1px solid #333;
        border-radius: 8px;
        cursor: pointer;
      }
      #ym-scraper button.main {
        color: #c8f560;
        border-color: #c8f560;
      }
    `;

    document.head.appendChild(style);
  };

  const render = (status = "Scroll or auto collect") => {
    let panel = document.getElementById("ym-scraper");

    if (!panel) {
      panel = document.createElement("div");
      panel.id = "ym-scraper";
      document.body.appendChild(panel);
    }

    panel.innerHTML = `
      <div>Track Collector</div>
      <div class="count">${state.tracks.size}</div>
      <div>${status}</div>

      ${
        state.running
          ? `
            <button class="main" id="ym-auto">Auto collect</button>
            <button id="ym-scan">Scan visible</button>
            <button id="ym-finish">Finish</button>
          `
          : `
            <button class="main" id="ym-txt">Download TXT</button>
            <button id="ym-csv">Download CSV</button>
            <button id="ym-close">Close</button>
          `
      }
    `;

    if (state.running) {
      document.getElementById("ym-auto").onclick = autoScroll;
      document.getElementById("ym-scan").onclick = extractTracks;
      document.getElementById("ym-finish").onclick = () => {
        extractTracks();
        state.running = false;
        render("Ready to download");
      };
    } else {
      document.getElementById("ym-txt").onclick = () =>
        download(formatTracks().txt, "tracks.txt", "text/plain;charset=utf-8");

      document.getElementById("ym-csv").onclick = () =>
        download(formatTracks().csv, "tracks.csv", "text/csv;charset=utf-8");

      document.getElementById("ym-close").onclick = () =>
        window.__ymCollector.destroy();
    }
  };

  const destroy = () => {
    state.running = false;
    document.getElementById("ym-scraper")?.remove();
    document.getElementById("ym-scraper-styles")?.remove();
    delete window.__ymCollector;
  };

  window.__ymCollector = {
    state,
    extractTracks,
    destroy
  };

  injectStyles();
  extractTracks();
  render("Started");
})();
