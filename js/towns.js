/* The "Cities and towns" tab, first built for Question D (her approval 2026-11-18: "Use it, D approved"; placement "B, tabs").
   Question D wording is from Artifact WxVNXaEjpBMiTJ6T4qAGkA v6.
   The pure functions at the top are exported for the Node tests; the TownArea class is the page. */
(function (root) {
  const C = () => (typeof ExplorerCore !== "undefined" ? ExplorerCore : root.ExplorerCore);
  const townSearch = opts => (typeof TownSearch !== "undefined" ? TownSearch : root.TownSearch)(opts);
  const ONE_VARIABLE = ["One variable at a time:", " choose a variable in step 2, and the map shows it. The comparison table shows it for your cities. In step 3, add other variables to the table for context."];
  const NOTE = {
    title: "What is in this tab, and why some of it is not in the “Census tracts” tab",
    intro: "The “Census tracts” tab shows census tracts. Each tract is a stand-in (proxy) for a neighborhood within a city. Some data for Question D are published only for whole cities and towns, so they are in this tab instead. Compare these numbers city with city, or with the state. Do not compare them with the “Census tracts” tab.",
    items: [
      ["Teen birth rate", ", from the Massachusetts Department of Public Health. Published for every city and town, but not for census tracts. That is why it is not in the “Census tracts” tab."],
      ["Crowded homes and age of homes", ", from the U.S. Census Bureau. The same numbers as the “Census tracts” tab, added up for each whole city or town."],
      ["Depression, mental distress, loneliness, lack of support, housing insecurity and utility shut-off threat", ", from the Centers for Disease Control and Prevention (CDC). CDC publishes these for 58 Massachusetts cities, Chelsea among them, but not for the other 293 towns. On the map, the towns CDC does not cover are grey. If you add one to your table, it says “Not published by CDC.”"],
      ONE_VARIABLE
    ]
  };
  const TEEN_LABEL = "Teen birth rate per 1,000, 2013–2022";
  const HOUSING = ["pct_crowded", "pct_renter_crowded", "pct_built_1979_or_earlier", "pct_renter_built_1979_or_earlier", "pct_owner_built_1979_or_earlier"];
  const PLACES_ROWS = [["DEPRESSION", "Depression among adults, %"], ["MHLTH", "Frequent mental distress among adults, %"], ["LONELINESS", "Loneliness among adults, %"],
    ["EMOTIONSPT", "Lack of social and emotional support among adults, %"], ["HOUSINSECU", "Housing insecurity in the past 12 months among adults, %"],
    ["SHUTUTILITY", "Utility services threat in the past 12 months among adults, %"]];
  const HOME = "Chelsea";
  const OTHER_TOWN_FILL = "#e3e6e5";
  // Her asks 2026-11-25: each city in the comparison table is outlined in its own color, matched in the table and
  // the legend, and the colors contrast with one another (blue, lime green, magenta, black first). None is orange,
  // red or yellow, so they stand apart from the town colors and the yellow highlight.
  const CITY_COLORS = ["#1d4ed8", "#84cc16", "#c026d3", "#111827", "#06b6d4", "#7c3aed"];
  const cityColor = i => CITY_COLORS[i % CITY_COLORS.length];

  /** [value, "(low, high)"] for a Census housing layer, its 95% interval from the published 90% margin. */
  function housingCell(field, props, key) {
    if (!props || props[key] == null) return ["–"];
    const r = C().acsRange(field, props, key);
    return r && r.ci ? [props[key].toFixed(field.decimals), r.ci] : [props[key].toFixed(field.decimals)];
  }
  function teenCell(props) {
    if (props.teen_rate != null) return [props.teen_rate.toFixed(1)];
    return [props.teen_status === "hidden" ? "Hidden (1 to 4 births)" : "Not in the DPH file"];
  }
  function placesCell(props, id, isState) {
    if (isState) return ["No state value from CDC"];
    const v = props && props.places && props.places[id];
    return v ? [v[0].toFixed(1), `(${v[1].toFixed(1)}, ${v[2].toFixed(1)})`] : ["Not published by CDC"];
  }
  /** Show Massachusetts on its own at first, then only when the student asks for it. */
  function stateShown(cols, showState) { return !cols.length || !!showState; }

  /** Quantile breaks, 5 classes, over the towns that have a value. */
  const townValue = (props, key) => PLACES_ROWS.some(([id]) => id === key) ? props.places?.[key]?.[0] : props[key];
  function townBreaks(features, key) {
    const br = C().breaks(features.map(f => townValue(f.properties, key)), "quantile", 5);
    return br[0] === br[br.length - 1] ? br : [...new Set(br)];
  }

  /** Relative standard error, using the published 90% margin. */
  function unreliable(field, props, key) {
    const v = props && props[key];
    return v == null || v === 0 || (props[field.moe] / 1.645) / v > 0.30;
  }
  function workCell(field, props, key) {
    const parts = housingCell(field, props, key);
    return unreliable(field, props, key) ? [...parts, "Not reliable"] : parts;
  }

  const CONFIGS = {
    d: {
      note: NOTE, defaultKey: "teen_rate", ramp: "Oranges",
      groups: [
        ["Teen births · Massachusetts Department of Public Health", [["teen_rate", TEEN_LABEL]]],
        ["Housing · U.S. Census Bureau, American Community Survey", HOUSING.map(k => [k])],
        ["Mental health and hardship · CDC PLACES (cities only)", PLACES_ROWS]
      ],
      cell: (field, props, key, isState) => key === "teen_rate" ? (isState ? [props.teen_rate.toFixed(1)] : teenCell(props)) :
        field ? housingCell(field, props, key) : placesCell(props, key, isState),
      breaks: townBreaks,
      mapClass(p, key, field, br) {
        const c = C().classOf(townValue(p, key), br);
        return c < 0 && key === "teen_rate" && p.teen_status === "hidden" ? "hatch" : c;
      },
      legendTitle: (key, field, label) => key === "teen_rate" ? "Teen birth rate per 1,000 females aged 15 to 19, 2013–2022" :
        field ? label : label + ", 2023",
      legendMissing: (key, field) => key === "teen_rate" ?
        [["hatch", "Hidden (1 to 4 births)"], ["#c9cecc", "Not in the DPH file"]] : [["#c9cecc", field ? "No value" : "Not published by CDC"]],
      summary: "The data in this tab: teen births, housing for each city or town, and CDC measures for cities"
    },
    b: {
      note: {
        title: "What is in this tab, and why it is not on the census tract map",
        intro: "A new federal rule begins in January 2027. Many adults aged 19 to 64 who get MassHealth will have to show 80 hours a month of work or other approved activities, at least half-time school, or income of about $580 a month, unless they are exempt. No survey asks whether a person meets this rule, so this tab uses a proxy: a measure that stands in for something we cannot measure directly.",
        items: [
          ["The proxy:", " adults aged 19 to 64 who have Medicaid and did not work full-time, year-round. Full-time, year-round means 35 or more hours a week for 50 or more weeks, which is well past 80 hours a month. Adults with Medicaid who worked less than that could be affected."],
          ["Why whole cities?", " In some census tracts, the survey reached too few people for a dependable number. A whole city includes more people, so the numbers are steadier."],
          ["How to compare:", " compare these numbers city to city. Do not compare them with the “Census tracts” tab."],
          ONE_VARIABLE
        ]
      },
      defaultKey: "pct_medicaid_not_ftyr", ramp: "Purples",
      groups: [
        ["Could be affected by the work rule · adults 19 to 64", [
          ["pct_medicaid_not_ftyr"], ["pct_medicaid_nowork"], ["pct_medicaid_parttime"]]],
        ["Insurance before the rule · adults 19 to 64", [["pct_medicaid_19_64"], ["pct_private_19_64"], ["pct_uninsured_19_64"]]],
        ["Possible barriers to keeping coverage · households", [["pct_limited_english"], ["pct_no_internet"]]]
      ],
      cell: workCell,
      breaks: (features, key, field) => townBreaks(features.filter(f => !unreliable(field, f.properties, key)), key),
      mapClass: (p, key, field, br) => unreliable(field, p, key) ? "hatch" : C().classOf(p[key], br),
      legendTitle: (key, field) => key === "pct_limited_english" ? "Limited English-speaking households, %" :
        key === "pct_no_internet" ? "No internet access at home, % of households" : field.label.replace(/, %$/, "") + ", % of adults 19 to 64",
      legendMissing: () => [["hatch", "Estimate not reliable"]],
      summary: "The data in this tab: who could be affected by the MassHealth work rule, insurance before the rule, and possible barriers to keeping coverage"
    }
  };

  /** Names and sources for "Layers already added", in the variable picker's order. */
  function layerRows(config, fields, places) {
    return config.groups.flatMap(([, rows]) => rows.map(([key, label]) => {
      if (key === "teen_rate") return [config.legendTitle(key, fields[key], label),
        "Massachusetts Department of Public Health (DPH), Birth Outcomes Data of Massachusetts Residents, 2013–2022, city or town"];
      const field = fields[key];
      if (field) return [config.legendTitle(key, field, label ?? field.label), `${field.src}, city or town`];
      return [label, `Centers for Disease Control and Prevention (CDC) PLACES 2025 (${places[key].year} estimates), city`];
    }));
  }

  const rowKeys = config => config.groups.flatMap(([, rows]) => rows.map(([key]) => key));
  const INTERVAL_NOTE = "Numbers in parentheses are 95% confidence intervals.";
  const imageDefaults = () => ({ title: "", map: true, others: false, table: true, question: true, intervals: true, rows: [], leaveOut: [] });
  const defaultImageTitle = (name, cols) => {
    const cities = cols.length === 1 ? cols[0] : cols.slice(0, -1).join(", ") + " and " + cols[cols.length - 1];
    return name.replace(/, %$/, "") + ": " + (cols.length ? cities : "Massachusetts cities and towns");
  };
  const canSaveImage = image => image.map || image.table;
  const contextRows = (config, key, rows) => rowKeys(config).filter(k => k !== key && rows.includes(k));
  const imageRows = (config, key, image) => image.table ? [key, ...contextRows(config, key, image.rows).filter(k => !image.leaveOut?.includes(k))] : [];
  function imageSelectAll(config, key, rows) {
    const other = rowKeys(config).filter(k => k !== key);
    return C().selectAllState(other.filter(k => !rows.includes(k)).length, other.length);
  }
  function imageSources(config, key, map, rows) {
    const acs = "U.S. Census Bureau, American Community Survey ";
    const keys = map ? [key, ...rows] : rows;
    const parts = config === CONFIGS.b ? [keys.length && acs + "2020–2024"] : [
      keys.some(k => HOUSING.includes(k)) && acs + "2019–2023",
      keys.includes("teen_rate") && "Massachusetts Department of Public Health, 2013–2022",
      PLACES_ROWS.some(([k]) => keys.includes(k)) && "CDC PLACES 2025"
    ];
    const used = parts.filter(Boolean);
    return !used.length ? "" : used.length === 1 ? `Source: ${used[0]}.` : C().sourceLine(used);
  }
  function tableBlocks(cols) {
    const blocks = [];
    for (let i = 0; i < cols.length; i += 6) blocks.push(cols.slice(i, i + 6));
    return blocks;
  }

  function townHatch(g) {
    const tile = document.createElement("canvas"); tile.width = tile.height = 6;
    const pen = tile.getContext("2d");
    pen.fillStyle = "#ececec"; pen.fillRect(0, 0, 6, 6);
    pen.fillStyle = "#b5b5b5"; pen.fillRect(0, 0, 1, 6); pen.fillRect(5, 0, 1, 6);
    const hatch = g.createPattern(tile, "repeat");
    hatch.setTransform(new DOMMatrix().rotate(45));
    return hatch;
  }

  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cell = parts => parts.map((p, i) => i ? `<br><span class="ci">${esc(p)}</span>` : esc(p)).join("");

  class TownArea {
    /** doc: the question's town file. */
    constructor(el, doc, config = CONFIGS.d) {
      this.el = el; this.doc = doc; this.config = config; this.key = config.defaultKey; this.ramp = config.ramp; this.image = imageDefaults(); this.cols = []; this.showState = false; this.pick = null;
      this.by = Object.fromEntries(doc.features.map(f => [f.properties.NAME, f]));
      this.build();
    }

    label(key) { return this.rowLabel(...this.config.groups.flatMap(([, rows]) => rows).find(([k]) => k === key)); }

    build() {
      const { note } = this.config;
      this.el.innerHTML = `<div class="tnote"><p class="tnote-h">${esc(note.title)}</p><p>${esc(note.intro)}</p><ul>${note.items.map(([b, r]) => `<li><b>${esc(b)}</b>${esc(r)}</li>`).join("")}</ul></div>
        <div class="xp">
          <div class="xpanel">
            <button type="button" class="btn ghost startover" data-k="tstart">↺ Start over</button>
            <details open><summary><span class="num">1</span> Choose your cities<button type="button" class="rlink" data-reset="cities">Reset</button></summary>
              <div class="ctl">
                <div class="chips"></div>
                <div data-k="add"></div>
                <label class="check tstate"><input type="checkbox" data-k="state"> <span>Show Massachusetts in the table</span></label>
              </div>
            </details>
            <details><summary><span class="num">2</span> Choose one variable<button type="button" class="rlink" data-reset="variable">Reset</button></summary>
              <div class="ctl">
                <label>Color the towns by<select data-k="measure">${this.measureOptions()}</select></label>
                <div><div class="lbl" id="town-map-colors">Map colors</div><div class="ramps" role="group" aria-labelledby="town-map-colors">${Object.keys(C().RAMPS).map(r => `<button type="button" data-r="${r}" aria-pressed="${r === this.ramp}" aria-label="${r}">${C().rampColors(r, 5).map(c => `<i style="background:${c}"></i>`).join("")}</button>`).join("")}</div></div>
              </div>
            </details>
            <details><summary><span class="num">3</span> Add other variables for context<button type="button" class="rlink" data-reset="context">Reset</button></summary><div class="ctl tcontext"></div></details>
            <details><summary><span class="num">4</span> Save your image</summary><div class="ctl timage"></div></details>
          </div>
          <div class="xmapcol">
            <div class="xmap tmap" role="region" aria-label="Map of Massachusetts cities and towns"></div>
            <aside class="xstrip"><div class="xlegend tlegend"></div></aside>
          </div>
        </div>
        <h3 class="th">Your comparison table</h3>
        <div class="tcomparison"></div>
        <p class="muted small">Add your comparison cities and towns in step 1. Click a city or town on the map, or its name in the table, to highlight it in both.</p>`;
      this.el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { this.ramp = b.dataset.r; this.draw(); });
      this.renderImagePanel(); this.renderContextPanel();
      this.steps = [...this.el.querySelectorAll(".xpanel details")];
      this.steps.forEach(step => {
        step.querySelector("summary").onclick = e => {
          e.preventDefault();
          const open = !step.open;
          this.steps.forEach(d => { d.open = d === step && open; });
        };
      });
      this.el.querySelector("[data-reset=cities]").onclick = e => { e.preventDefault(); e.stopPropagation(); this.resetCities(); };
      this.el.querySelector("[data-reset=variable]").onclick = e => { e.preventDefault(); e.stopPropagation(); this.ramp = this.config.ramp; this.chooseVariable(this.config.defaultKey); };
      this.el.querySelector("[data-reset=context]").onclick = e => { e.preventDefault(); e.stopPropagation(); this.resetContext(); };
      this.el.querySelector("[data-k=measure]").onchange = e => this.chooseVariable(e.target.value);
      this.el.querySelector("[data-k=tstart]").onclick = () => this.startOver();
      this.el.querySelector("[data-k=state]").onchange = e => { this.showState = e.target.checked; this.renderTable(); };
      this.legendEl = this.el.querySelector(".tlegend");
      const mapEl = this.el.querySelector(".tmap");
      this.svg = L.svg();
      this.map = L.map(mapEl, { renderer: this.svg, zoomSnap: 0.25 });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, attribution: "Basemap: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community" }).addTo(this.map);
      // A click on a city or town also highlights it in the table (her ask 2026-11-20).
      this.layer = L.geoJSON(this.doc, { onEachFeature: (f, l) => { l.bindPopup(() => this.popup(f), { maxWidth: 260 }); l.on("click", () => this.select(f.properties.NAME)); } }).addTo(this.map);
      this.casing = L.geoJSON(null, { interactive: false }).addTo(this.map);
      this.outlines = L.geoJSON(null, { interactive: false }).addTo(this.map);
      this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] });
      // Hatching for towns with hidden or unreliable estimates: an SVG pattern in the map's own <svg>.
      this.svg._container.insertAdjacentHTML("afterbegin", `<defs><pattern id="thatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ececec"/><line x1="0" y1="0" x2="0" y2="6" stroke="#b5b5b5" stroke-width="2"/></pattern></defs>`);
      this.map.on("popupopen", e => { const b = e.popup.getElement().querySelector("[data-addtown]"); if (b) b.onclick = () => { this.map.closePopup(); this.add(b.dataset.addtown); }; });
      this.draw(); this.renderTable();
      // The tab has just been shown: fit again once the browser has laid out the map's real size.
      requestAnimationFrame(() => { this.map.invalidateSize(); this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] }); });
    }

    rowLabel(key, label) { return label ?? this.doc.fields[key].label; }

    measureOptions() {
      return this.config.groups.map(([name, rows]) => `<optgroup label="${esc(name)}">${rows.map(([key, label]) =>
        `<option value="${key}"${key === this.key ? " selected" : ""}>${esc(this.rowLabel(key, label))}</option>`).join("")}</optgroup>`).join("");
    }

    contextGroups() {
      return this.config.groups.map(([name, rows]) => [name, rows.filter(([key]) => key !== this.key)]).filter(([, rows]) => rows.length);
    }

    chooseVariable(key) {
      this.key = key;
      this.el.querySelector("[data-k=measure]").value = key;
      this.map.closePopup();
      this.renderContextPanel(); this.draw(); this.renderTable();
    }

    renderContextPanel() {
      const panel = this.el.querySelector(".tcontext");
      const groups = this.contextGroups().map(([name, rows]) => `<p class="small"><b>${esc(name)}</b></p>` + rows.map(([key, label]) =>
        `<label class="check"><input type="checkbox" data-point="${key}"><span>${esc(this.rowLabel(key, label))}</span></label>`).join("")).join("");
      panel.innerHTML = `<p class="muted small">Tick the ones that help explain your map. They join your table and your image.</p>
        <fieldset class="olbox" aria-label="Other variables for context">
          <label class="selall"><input type="checkbox" data-k="all-points"><span>Select all</span></label>
          ${groups}
        </fieldset>`;
      panel.querySelector("[data-k=all-points]").onchange = e => {
        const kept = this.image.rows.filter(key => key === this.key);
        this.image.rows = e.target.checked ? [...kept, ...rowKeys(this.config).filter(key => key !== this.key)] : kept;
        if (!e.target.checked) this.image.leaveOut = this.image.leaveOut.filter(key => key === this.key);
        this.syncContext(); this.renderTable();
      };
      panel.querySelectorAll("[data-point]").forEach(box => box.onchange = () => {
        const key = box.dataset.point;
        this.image.rows = box.checked ? [...this.image.rows, key] : this.image.rows.filter(k => k !== key);
        if (!box.checked) this.image.leaveOut = this.image.leaveOut.filter(k => k !== key);
        this.syncContext(); this.renderTable();
      });
      this.syncContext();
    }

    syncContext() {
      const panel = this.el.querySelector(".tcontext"), all = panel.querySelector("[data-k=all-points]");
      panel.querySelectorAll("[data-point]").forEach(box => { box.checked = this.image.rows.includes(box.dataset.point); });
      const { checked, indeterminate } = imageSelectAll(this.config, this.key, this.image.rows);
      all.checked = checked; all.indeterminate = indeterminate;
      this.syncImage();
    }

    resetContext() {
      this.image.rows = []; this.image.leaveOut = [];
      this.syncContext(); this.renderTable();
    }

    renderImagePanel() {
      const check = (name, text) => `<label class="check"><input type="checkbox" data-k="${name}"><span>${text}</span></label>`;
      const panel = this.el.querySelector(".timage"), q = key => panel.querySelector(`[data-k=${key}]`);
      panel.innerHTML = `<label>Image title<input type="text" data-k="title"></label>
        <fieldset class="olbox"><legend>Show in the image</legend>
          ${check("map", "Map and legend")}${check("others", "Map colors for surrounding cities and towns")}
          ${check("table", "Comparison table")}
          ${check("question", "Your research question")}${check("intervals", "95% confidence intervals")}
        </fieldset>
        <div data-k="image-rows"></div>
        <button type="button" class="btn" data-k="save">Save image</button>
        <p class="muted small" data-k="save-help" hidden>Tick the map or the comparison table first.</p>`;
      q("title").oninput = e => { this.image.title = e.target.value; };
      ["map", "others", "table", "question", "intervals"].forEach(key => q(key).onchange = e => { this.image[key] = e.target.checked; this.syncImage(); });
      q("save").onclick = () => this.previewImage();
      this.syncImage();
    }

    syncImage() {
      const panel = this.el.querySelector(".timage"), q = key => panel.querySelector(`[data-k=${key}]`);
      q("title").value = this.image.title;
      ["map", "others", "table", "question", "intervals"].forEach(key => { q(key).checked = this.image[key]; });
      q("others").disabled = !this.image.map;
      const list = q("image-rows"), keys = contextRows(this.config, this.key, this.image.rows);
      const { table, leaveOut } = this.image;
      list.innerHTML = keys.length ? `<fieldset class="olbox"><legend>Other variables in the image</legend>
        ${keys.map(key => `<label class="check"><input type="checkbox" data-image-row="${esc(key)}"${leaveOut.includes(key) ? "" : " checked"}${table ? "" : " disabled"}><span>${esc(this.label(key))}</span></label>`).join("")}
        <p class="muted small">${table ? "Untick any you want to leave out of the image. They stay in your table." :
          "Tick the comparison table to include these."}</p>
        </fieldset>` : '<p class="muted small">No other variables ticked yet.</p>';
      list.querySelectorAll("[data-image-row]").forEach(box => box.onchange = () => {
        const key = box.dataset.imageRow;
        this.image.leaveOut = box.checked ? this.image.leaveOut.filter(k => k !== key) : [...this.image.leaveOut, key];
      });
      q("save").disabled = !canSaveImage(this.image); q("save-help").hidden = !q("save").disabled;
    }

    previewImage() {
      const { previewImage, saveImage } = root.ExplorerImage;
      const title = this.image.title.trim() || defaultImageTitle(this.label(this.key), this.cols);
      const rq = this.image.question ? (document.querySelector("#tp-rq")?.value || "").trim() : "";
      previewImage(this.renderImage(title, rq), "town-image-preview", "Check your image before you save it",
        "Preview of the saved image", cv => saveImage(cv, title));
    }

    renderImage(title, rq) {
      const { lines } = root.ExplorerImage;
      const font = (weight, size) => `${weight} ${size}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
      const W = 1100, left = 24, width = W - 2 * left;
      const cv = document.createElement("canvas"), g = cv.getContext("2d");
      const paint = [];
      const write = (text, x, y, w, f, lh, color = "#1d2522") => {
        const wrapped = lines(g, text, w, f);
        paint.push(() => {
          g.font = f; g.fillStyle = color;
          wrapped.forEach((line, i) => g.fillText(line, x, y + i * lh, w));
        });
        return y + wrapped.length * lh;
      };
      const swatch = (x, y, color, outline = false) => paint.push(() => {
        g.fillStyle = outline ? "#fff" : color === "hatch" ? hatch : color;
        g.fillRect(x, y, 26, 18);
        if (outline) { g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(x, y, 26, 18); }
      });
      const { map, intervals } = this.image, rows = imageRows(this.config, this.key, this.image);
      let y = write(title, left, 43, width, font("bold", 29), 35);
      if (rq) y = write(`Research question: ${rq}`, left, y, width, font("italic", 17), 22) + 8;

      let hatch;
      if (map) {
        const { fill, title, keys, count } = this.mapColors();
        const greyOthers = this.cols.length > 0 && !this.image.others;
        const imageFill = f => greyOthers && !this.cols.includes(f.properties.NAME) ? OTHER_TOWN_FILL : fill(f);
        const selectedFills = new Set(this.cols.map(name => fill(this.by[name])));
        const box = [left, y - 10, 740, 600], x = left + 762, legendWidth = W - left - x;
        paint.push(() => {
          hatch = townHatch(g);
          this.drawImageMap(g, box, imageFill, hatch, font);
        });
        let ly = write(title, x, y + 16, legendWidth, font("bold", 16), 20) + 8;
        keys.forEach(([color, label], i) => {
          if (greyOthers && i >= count && !selectedFills.has(color)) return;
          swatch(x, ly - 14, color);
          ly = write(label, x + 36, ly, legendWidth - 36, font("", 15), 19) + 8;
        });
        this.cols.forEach((name, i) => {
          swatch(x, ly - 14, cityColor(i), true);
          ly = write(name, x + 36, ly, legendWidth - 36, font("", 15), 19) + 8;
        });
        if (greyOthers) {
          swatch(x, ly - 14, OTHER_TOWN_FILL);
          ly = write("Surrounding cities and towns (not compared)", x + 36, ly, legendWidth - 36, font("", 15), 19) + 8;
        }
        ly = write(this.classNote(count), x, ly, legendWidth, font("", 13), 18);
        y = Math.max(box[1] + box[3], ly) + 38;
      }

      let hasIntervals = false;
      if (rows.length) {
        const cols = this.tableCities();
        const labelWidth = 270, gap = 12, padding = 8;
        const textBlock = (text, w, f, lh) => {
          const wrapped = lines(g, text, w, f);
          return {
            height: wrapped.length * lh,
            width: () => Math.min(w, Math.max(0, ...wrapped.map(line => g.measureText(line).width))),
            draw: (x, top, align = "center") => paint.push(() => {
              g.font = f; g.fillStyle = "#1d2522"; g.textAlign = align; g.textBaseline = "middle";
              wrapped.forEach((line, i) => g.fillText(line, x, top + (i + 0.5) * lh, w));
              g.textAlign = "start"; g.textBaseline = "alphabetic";
            })
          };
        };
        tableBlocks(cols).forEach(block => {
          const colWidth = (width - labelWidth) / block.length, w = colWidth - gap;
          const center = i => left + labelWidth + (i + 0.5) * colWidth;
          const rule = top => paint.push(() => { g.fillStyle = "#d8dedb"; g.fillRect(left, top, width, 1); });
          const headers = block.map(({ name, color }) => {
            const offset = color ? 34 : 0;
            const text = textBlock(name, w - offset, font("bold", 15), 19);
            return { text, color, offset, nameWidth: text.width() };
          });
          const headerHeight = Math.max(...headers.map(({ text }) => text.height));
          headers.forEach(({ text, color, offset, nameWidth }, i) => {
            const x = center(i);
            if (color) swatch(x - (offset + nameWidth) / 2, y + headerHeight / 2 - 9, color, true);
            text.draw(x + offset / 2, y + (headerHeight - text.height) / 2);
          });
          y += headerHeight + padding;
          rows.forEach((key, index) => {
            const main = index === 0;
            if (index === 1) {
              rule(y);
              y = write("Other variables for context", left, y + 20, width, font("bold", 14), 18);
            }
            const field = this.doc.fields[key], valueFont = font(main ? "bold" : "", 15);
            const inset = main ? padding : 0;
            const label = textBlock(this.label(key), labelWidth - gap - inset, valueFont, 19);
            const cells = block.map(({ props, isState }) => {
              const [value, ...notes] = this.config.cell(field, props, key, isState);
              const parts = [textBlock(value, w, valueFont, 19)];
              notes.forEach(note => {
                const ci = note.startsWith("(");
                if (ci && !intervals) return;
                if (ci) hasIntervals = true;
                parts.push(textBlock(note, w, font("", 13), 17));
              });
              return { parts, height: parts.reduce((sum, part) => sum + part.height, 0) };
            });
            const height = Math.max(label.height, ...cells.map(cell => cell.height)) + 2 * padding;
            const middle = y + height / 2;
            if (main) {
              const top = y;
              paint.push(() => { g.fillStyle = "#f1f3f2"; g.fillRect(left, top, width, height); });
            }
            label.draw(left + inset, middle - label.height / 2, "left");
            cells.forEach(({ parts, height }, i) => {
              let top = middle - height / 2;
              parts.forEach(part => { part.draw(center(i), top); top += part.height; });
            });
            y += height;
          });
          y += 28;
        });
      }
      if (hasIntervals) y = write(INTERVAL_NOTE, left, y, width, font("", 13), 18, "#444");
      y = write(imageSources(this.config, this.key, map, rows), left, y, width, font("", 13), 18, "#444");
      cv.width = W; cv.height = y + 12;
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, cv.height);
      paint.forEach(draw => draw());
      return cv;
    }

    drawImageMap(g, box, fill, hatch, font) {
      const cities = this.cols.map(name => this.by[name]), features = this.doc.features;
      const [x, y, w, h] = box, fitHeight = h - 104;
      const bb = turf.bbox(turf.featureCollection(cities.length ? cities : features));
      const projection = C().fitProjection(bb, w, fitHeight);
      const P = point => { const [px, py] = projection.project(point); return [x + px, y + py]; };
      const path = f => new Path2D(C().pathFor(f.geometry, P));
      g.save(); g.beginPath(); g.rect(...box); g.clip();
      g.fillStyle = "#f3f4f3"; g.fillRect(...box);
      features.forEach(f => {
        const p = path(f), color = fill(f);
        g.fillStyle = color === "hatch" ? hatch : color;
        g.fill(p, "evenodd");
        g.strokeStyle = color === OTHER_TOWN_FILL ? "#c3c9c6" : "#fff"; g.lineWidth = 0.5; g.stroke(p);
      });
      const outlines = cities.map(path);
      g.strokeStyle = "#fff"; g.lineWidth = 5.5;
      outlines.forEach(p => g.stroke(p));
      g.lineWidth = 3.5;
      outlines.forEach((p, i) => { g.strokeStyle = cityColor(i); g.stroke(p); });
      g.font = font("bold", 15); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      const labels = [];
      cities.forEach(f => {
        const name = f.properties.NAME, [px, py] = P(turf.pointOnFeature(f).geometry.coordinates);
        const half = g.measureText(name).width / 2 + 4;
        const nx = Math.max(x + half, Math.min(x + w - half, px));
        const top = y + 10, bottom = y + fitHeight - 10;
        let ny = Math.max(top, Math.min(bottom, py));
        // Try the city itself first, then the closest free line above or below it.
        const candidates = [ny];
        for (let dy = 20; dy <= fitHeight; dy += 20) candidates.push(ny - dy, ny + dy);
        ny = candidates.find(cy => cy >= top && cy <= bottom &&
          labels.every(label => Math.abs(label.x - nx) >= label.half + half || Math.abs(label.y - cy) >= 20));
        labels.push({ x: nx, y: ny, half });
        g.lineWidth = 4; g.strokeStyle = "#fff"; g.fillStyle = "#1d2522";
        g.strokeText(name, nx, ny); g.fillText(name, nx, ny);
      });
      g.restore();
      root.ExplorerImage.drawNorthScale(g, box, projection.sc, font);
    }

    popup(f) {
      const p = f.properties, k = this.key, v = this.config.cell(this.doc.fields[k], p, k);
      const inTable = this.cols.includes(p.NAME);
      return `<div class="pp"><div class="pph">${esc(p.NAME)}</div><div class="small">${esc(this.label(k))}: <b>${cell(v)}</b></div>
        <div class="row" style="margin-top:6px">${inTable ? `<span class="muted small">In your comparison table</span>` : `<button class="btn" type="button" data-addtown="${esc(p.NAME)}">Add to the comparison table</button>`}</div></div>`;
    }

    mapColors() {
      const cfg = this.config, k = this.key, field = this.doc.fields[k], br = cfg.breaks(this.doc.features, k, field);
      const pal = C().rampColors(this.ramp, Math.max(1, br.length - 1));
      const fill = f => {
        const c = cfg.mapClass(f.properties, k, field, br);
        return c >= 0 ? pal[c] : c === "hatch" ? "hatch" : "#c9cecc";
      };
      const fmt = v => v.toFixed(1);
      const classes = br.slice(1).map((v, i) => [pal[i], `${fmt(br[i])} – ${fmt(v)}`]);
      return { fill, title: cfg.legendTitle(k, field, this.label(k)), keys: [...classes, ...cfg.legendMissing(k, field)], count: classes.length };
    }

    classNote(count) { return count ? `Quantiles, ${count} ${count === 1 ? "class" : "classes"}` : ""; }

    draw() {
      const { fill, title, keys, count } = this.mapColors();
      this.el.querySelectorAll("[data-r]").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === this.ramp));
      this.layer.setStyle(f => {
        const color = fill(f);
        return { fillColor: color === "hatch" ? "url(#thatch)" : color, fillOpacity: color === "hatch" || color === "#c9cecc" ? 1 : 0.88, color: "#fff", weight: 0.5 };
      });
      this.casing.clearLayers(); this.outlines.clearLayers();
      const outline = (name, color, weight, dashArray = null) => {
        const f = this.by[name];
        if (!f) return;
        this.casing.addLayer(L.geoJSON(f, { interactive: false, style: { fill: false, color: "#fff", weight: weight + 2 } }));
        this.outlines.addLayer(L.geoJSON(f, { interactive: false, style: { fill: false, color, weight, dashArray } }));
      };
      const showHome = !this.cols.length && this.pick === null;
      if (showHome) outline(HOME, "#1d2522", 2.6);
      this.cols.forEach((name, i) => { if (name !== this.pick) outline(name, cityColor(i), 3.5); });
      if (this.pick) {
        const ci = this.cols.indexOf(this.pick);
        if (ci >= 0) outline(this.pick, cityColor(ci), 6);
        else outline(this.pick, "#111", 4, "7 5");
      }
      this.casing.bringToFront(); this.outlines.bringToFront();
      this.legendEl.innerHTML = `<div class="lt">${esc(title)}</div>` + keys.map(([color, label]) =>
        `<div>${color === "hatch" ? '<i class="sw hatch"></i>' : `<i class="sw" style="background:${color}"></i>`}${esc(label)}</div>`).join("") +
        this.cols.map((name, i) => `<div><i class="sw" style="background:#fff;border:2.5px solid ${cityColor(i)}"></i>${esc(name)}</div>`).join("") +
        (showHome ? `<div><i class="sw" style="background:#fff;border:2px solid #1d2522"></i>${HOME}</div>` : "") + `<div class="lsrc">${this.classNote(count)}</div>`;
    }

    /** Highlight one city or town on the map and in the table. */
    select(name, toggle) {
      this.pick = toggle && this.pick === name ? null : name;
      this.draw(); this.markTable();
    }

    markTable() {
      this.el.querySelectorAll(".ttable [data-col]").forEach(c => c.classList.toggle("on", c.dataset.col === this.pick));
      const box = this.el.querySelector(".ttable"), first = box.querySelector("thead th.on");
      if (first) box.scrollLeft += first.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2 + first.offsetWidth / 2;
    }

    add(name) { if (this.by[name] && !this.cols.includes(name)) { this.cols.push(name); if (this.pick === name) this.pick = null; this.draw(); this.renderTable(); this.zoomToCols(); } }
    remove(name) { this.cols = this.cols.filter(c => c !== name); if (this.pick === name) this.pick = null; this.draw(); this.renderTable(); this.zoomToCols(); }

    /** Her ask 2026-11-25: back to how the tab opens: the default measure, no cities, all of Massachusetts. */
    startOver() {
      this.ramp = this.config.ramp; this.image = imageDefaults();
      this.resetSteps(); this.resetCities(); this.chooseVariable(this.config.defaultKey);
    }

    resetSteps() {
      this.steps.forEach((step, i) => { step.open = i === 0; });
    }

    resetCities() {
      this.cols = []; this.showState = false; this.pick = null; this.map.closePopup();
      this.draw(); this.renderTable(); this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] });
    }

    /** Her ask 2026-11-25: the map zooms to the cities in the table, widening as more are added, and goes back to
        all of Massachusetts when the table has none. */
    zoomToCols() {
      const picked = this.cols.length ? L.featureGroup(this.layer.getLayers().filter(l => this.cols.includes(l.feature.properties.NAME))) : this.layer;
      this.map.fitBounds(picked.getBounds(), { padding: [12, 12], maxZoom: 13 });
    }

    tableCities() {
      const cols = this.cols.map((name, i) => ({ name, color: cityColor(i), props: this.by[name].properties }));
      if (stateShown(this.cols, this.showState)) cols.push({ name: "Massachusetts", props: this.doc.state, isState: true });
      return cols;
    }

    cityName({ name, color, isState }) {
      return isState ? name : `<i class="tsw" style="border-color:${color}"></i><span class="tpick" role="button" tabindex="0">${esc(name)}</span>`;
    }

    comparisonTable(cols) {
      const attr = col => col.isState ? "" : ` data-col="${esc(col.name)}"`;
      const head = `<tr><th scope="col"><span class="sr">Variable</span></th>${cols.map(col => `<th scope="col"${attr(col)}>${this.cityName(col)}</th>`).join("")}</tr>`;
      let hasIntervals = false;
      const row = (key, main = false) => `<tr${main ? ' class="main"' : ""}><th scope="row">${esc(this.label(key))}</th>${cols.map(col => {
        const parts = this.config.cell(this.doc.fields[key], col.props, key, col.isState);
        if (parts.slice(1).some(p => p.startsWith("("))) hasIntervals = true;
        return `<td${attr(col)}>${cell(parts)}</td>`;
      }).join("")}</tr>`;
      const other = contextRows(this.config, this.key, this.image.rows);
      const body = row(this.key, true) + `<tr class="grp"><td colspan="${cols.length + 1}">${other.length ?
        "<b>Other variables for context</b>" : '<span class="muted">Tick other variables in step 3 to add them here.</span>'}</td></tr>` +
        other.map(key => row(key)).join("");
      const heading = this.cols.length ? "" : '<div class="muted small">Add Chelsea and your comparison cities in step 1.</div>';
      return `${heading}<div class="tscroll ttable"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>
        ${hasIntervals ? `<p class="muted small">${INTERVAL_NOTE}</p>` : ""}`;
    }

    renderTable() {
      const cols = this.tableCities();
      this.el.querySelector(".tcomparison").innerHTML = this.comparisonTable(cols);
      this.el.querySelector(".chips").innerHTML = cols.filter(col => !col.isState).map(({ name, color }) =>
        `<span class="chip"><i class="tsw" style="border-color:${color}"></i>${esc(name)}<button type="button" data-rm="${esc(name)}" aria-label="Remove ${esc(name)}">×</button></span>`).join("");
      this.el.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => this.remove(b.dataset.rm));
      this.el.querySelectorAll(".tpick").forEach(b => {
        const go = () => this.select(b.closest("[data-col]").dataset.col, true);
        b.onclick = go; b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
      });
      this.markTable();
      this.el.querySelector("[data-k=title]").placeholder = defaultImageTitle(this.label(this.key), this.cols);
      const box = this.el.querySelector("[data-k=state]");
      box.closest("label").hidden = !this.cols.length; box.checked = this.showState;
      this.el.querySelector("[data-k=others]").closest("label").hidden = !this.cols.length;
      // Her ask 2026-12-07: type a city's name instead of scrolling the list (the same box as the Census tracts tab).
      this.el.querySelector("[data-k=add]").replaceChildren(townSearch({ names: Object.keys(this.by).filter(t => !this.cols.includes(t)).sort(),
        label: "Add a comparison city", placeholder: "Type a city or town to compare…", onPick: t => this.add(t) }));
    }
  }

  const api = { NOTE, TEEN_LABEL, PLACES_ROWS, CITY_COLORS, cityColor, housingCell, teenCell, placesCell, stateShown, townBreaks, TownArea, CONFIGS, layerRows, imageDefaults, imageRows, defaultImageTitle, imageSelectAll, imageSources, tableBlocks, canSaveImage };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TownArea = api;
})(typeof self !== "undefined" ? self : this);
