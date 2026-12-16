/* Draw-result presentation only. No reward generation or dispatch logic lives here. */
(function(root) {
  "use strict";
  let displayed = null;
  let pendingKey = null;
  let displayedLocale = null;
  const tr = text => root.GameI18n?.text(text) ?? text;

  function nameOf(part, Sim) {
    if (!part) return "";
    const def = part.type === "head" ? Sim.getHead(part.id) :
      part.type === "body" ? Sim.getBody(part.id) :
      part.type === "leg" ? Sim.getLeg(part.id) :
      part.type === "wing" ? Sim.getWing(part.id) : null;
    // Translate each catalog name separately, then remove decorative rarity/species prefixes.
    // The reward artwork and tier badge already communicate the part family.
    return tr(def?.name || "未知部件").replace(/^[^\p{L}\p{N}]+/u, "").trim();
  }

  function isWhole(outcome) {
    return Boolean(outcome.wholePrize || outcome.tier === "whole" || outcome.symbol === "整机大奖");
  }

  function tierBadgeInfo(outcome, whole) {
    if (whole) return { cls: "whole", text: "整机" };
    if (outcome.tier === "golden_dragon") return { cls: "golden_dragon", text: "黄金龙" };
    if (outcome.tier === "gold") return { cls: "gold", text: "黄金" };
    if (outcome.tier === "wing") return { cls: "wing", text: "翅膀" };
    if (outcome.pityTriggered) return { cls: "pity", text: "保底" };
    return null;
  }

  function drawReward(canvas, outcome, Sim, Sprites) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (outcome.kind === "empty") {
      ctx.fillStyle = "#6c7c99";
      ctx.font = "bold 46px Microsoft YaHei, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText((globalThis.GameI18n?.text || (text=>text))("—"), canvas.width / 2, canvas.height / 2);
      return;
    }
    // Oversized golems and parts are first painted on a roomy transparent
    // stage. The actual nontransparent footprint is then fitted into the card.
    // This protects tall heads, wide bodies, wings, and legs from cropping.
    const source = document.createElement("canvas");
    source.width = 720; source.height = 720;
    const c = source.getContext("2d");
    if (isWhole(outcome)) {
      const e = outcome.entry || outcome.monster;
      if (!e?.headId || !e?.bodyId || !e?.legId) return;
      const meta = Sim.computeMonsterMeta(e.headId, e.bodyId, e.legId);
      const preview = {headId:e.headId, bodyId:e.bodyId, legId:e.legId,
        headHp:meta.maxHeadHp, bodyHp:meta.maxBodyHp, legHp:meta.maxLegHp, facing:1};
      Sprites.drawModularMonster(c, 360, 560, 1.25, preview, 0, meta.stability);
    } else if (outcome.award) {
      Sprites.drawPartIcon(c, outcome.award.type, outcome.award.id, 360, 350, 1.55, 0);
    } else {
      return;
    }
    const pixels = c.getImageData(0, 0, source.width, source.height).data;
    let x0 = source.width, y0 = source.height, x1 = -1, y1 = -1;
    for (let y = 0; y < source.height; y += 2) {
      for (let x = 0; x < source.width; x += 2) {
        if (pixels[(y * source.width + x) * 4 + 3] < 9) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    if (x1 < x0 || y1 < y0) return;
    x0 = Math.max(0, x0 - 6); y0 = Math.max(0, y0 - 6);
    x1 = Math.min(source.width, x1 + 8); y1 = Math.min(source.height, y1 + 8);
    const w = x1 - x0, h = y1 - y0;
    const fit = Math.min((canvas.width - 24) / w, (canvas.height - 16) / h);
    ctx.drawImage(source, x0, y0, w, h,
      (canvas.width - w * fit) / 2, (canvas.height - h * fit) / 2, w * fit, h * fit);
  }

  function applyLayoutClass(list, count) {
    list.classList.toggle("single", count === 1);
    list.classList.toggle("five-row", count > 1 && count <= 5);
  }

  // Custom immediate tooltip, outside the clipped/scrollable reward tray.
  let tooltip = null;
  function hideTooltip() {
    if (tooltip) tooltip.hidden = true;
  }
  function showTooltip(text, x, y, isDetail) {
    if (!tooltip) {
      tooltip = document.createElement("div");
      tooltip.id = "spinRewardTooltip";
      tooltip.setAttribute("role", "tooltip");
      tooltip.hidden = true;
      document.body.append(tooltip);
      window.addEventListener("blur", hideTooltip);
      window.addEventListener("scroll", hideTooltip, true);
      const modal = document.getElementById("spinModal");
      if (modal) new MutationObserver(() => {
        if (!modal.classList.contains("open")) hideTooltip();
      }).observe(modal, {attributes:true, attributeFilter:["class"]});
    }
    tooltip.textContent = text;
    tooltip.classList.toggle("is-detail", Boolean(isDetail));
    tooltip.hidden = false;
    const w = tooltip.offsetWidth, h = tooltip.offsetHeight;
    tooltip.style.left = Math.max(8, Math.min(x + 14, window.innerWidth - w - 8)) + "px";
    tooltip.style.top = Math.max(8, y + 16 + h > window.innerHeight - 8 ? y - h - 12 : y + 16) + "px";
  }
  function attachTooltip(card, getText, isDetail) {
    card.setAttribute("aria-label", getText());
    card.tabIndex = 0;
    const atPointer = e => showTooltip(getText(), e.clientX, e.clientY, isDetail);
    card.addEventListener("pointerenter", atPointer);
    card.addEventListener("pointermove", atPointer);
    card.addEventListener("pointerleave", hideTooltip);
    card.addEventListener("focus", () => {
      const r = card.getBoundingClientRect();
      showTooltip(getText(), r.left + r.width / 2, r.bottom, isDetail);
    });
    card.addEventListener("blur", hideTooltip);
  }

  function renderPending(count, statusText) {
    const list = document.getElementById("homeSpinRewards");
    const summary = document.getElementById("spinRewardSummary");
    if (!list || !summary) return;
    const key = String(statusText || count);
    summary.textContent = statusText || `炼成中 · ${count || 1} 抽`;
    if (pendingKey === key && displayed === null && !list.childElementCount) return;
    displayed = null;
    pendingKey = key;
    hideTooltip();
    list.replaceChildren();
    applyLayoutClass(list, 0);
  }

  function render(result, Sim, Sprites) {
    const list = document.getElementById("homeSpinRewards");
    const summary = document.getElementById("spinRewardSummary");
    if (!list || !summary || !result?.outcomes) return;
    const outcomes = result.outcomes;
    const winners = outcomes.map((outcome,index) => ({outcome,index})).filter(({outcome}) => outcome.kind !== "empty" && (isWhole(outcome) || outcome.award));
    const locale = root.GameI18n?.locale || "zh";
    if (displayed === result && displayedLocale === locale && list.childElementCount === winners.length) return;
    displayedLocale = locale;
    displayed = result;
    pendingKey = null;
    hideTooltip();
    list.replaceChildren();
    applyLayoutClass(list, winners.length);
    const partCount = outcomes.filter(o => o.award).length;
    const wholeCount = outcomes.filter(isWhole).length;
    summary.textContent = `${outcomes.length}抽 · ${partCount}部件 · ${wholeCount}整机`;
    winners.forEach(({outcome, index}, winnerIndex) => {
      const whole = isWhole(outcome);
      const tierCls = whole ? " whole" :
        outcome.tier === "golden_dragon" ? " rare tier-golden-dragon" :
        outcome.tier === "gold" ? " rare tier-gold" :
        outcome.tier === "wing" ? " tier-wing" : "";
      const card = document.createElement("div");
      card.className = "spin-reward-card" + tierCls;
      card.style.setProperty("--card-idx", String(Math.min(winnerIndex, 9)));
      card.setAttribute("role", "listitem");

      const top = document.createElement("div");
      top.className = "spin-reward-card-top";
      const number = document.createElement("span");
      number.className = "spin-reward-index";
      number.textContent = "#" + (index + 1);
      top.append(number);
      const badge = tierBadgeInfo(outcome, whole);
      if (badge) {
        const pill = document.createElement("span");
        pill.className = "spin-reward-badge " + badge.cls;
        pill.textContent = badge.text;
        top.append(pill);
      }

      const artwork = document.createElement("canvas");
      artwork.width = 208; artwork.height = 176;
      artwork.setAttribute("aria-hidden", "true");
      const e = outcome.entry || outcome.monster;
      const shortName = whole ? tr("整机大奖") : nameOf(outcome.award, Sim);
      const isDetail = Boolean(whole && e?.headId && e?.bodyId && e?.legId);
      const tooltipText = () => isDetail ?
        tr("整机：").trimEnd() + " " + ["head", "body", "leg", ...(e.wingId ? ["wing"] : [])].map((k) => nameOf({type:k, id:e[k + "Id"]}, Sim)).join(" + ") :
        shortName;
      attachTooltip(card, tooltipText, isDetail);

      const stage = document.createElement("div");
      stage.className = "spin-reward-stage";
      stage.append(artwork);

      const label = document.createElement("div");
      label.className = "spin-reward-name";
      label.textContent = shortName;

      card.append(top, stage, label);
      list.append(card);
      drawReward(artwork, outcome, Sim, Sprites);
    });
  }

  root.SpinRewardUI = {render, renderPending};
})(window);
