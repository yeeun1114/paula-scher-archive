(() => {
  const body = document.body;
  const hero = document.querySelector("#hero");
  const world = document.querySelector("#poster-world");
  const glassCursor = document.querySelector("#glass-cursor");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && glassCursor) {
    body.classList.add("has-glass-cursor");
    body.append(glassCursor);
    const cursorRadius = 44;
    const hideCursor = () => {
      glassCursor.classList.add("is-leaving");
      glassCursor.classList.remove("is-visible", "is-large");
    };
    window.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const x = Math.max(cursorRadius, Math.min(innerWidth - cursorRadius, event.clientX));
      const y = Math.max(cursorRadius, Math.min(innerHeight - cursorRadius, event.clientY));
      glassCursor.style.setProperty("--cursor-x", `${x}px`);
      glassCursor.style.setProperty("--cursor-y", `${y}px`);
      const target = event.target instanceof Element ? event.target : null;
      glassCursor.classList.toggle("is-large", Boolean(target?.closest("button,a,img,.poster-card")));
      glassCursor.classList.remove("is-leaving");
      glassCursor.classList.add("is-visible");
    });
    window.addEventListener("pointerout", (event) => { if (!event.relatedTarget) hideCursor(); });
    window.addEventListener("blur", hideCursor);
  }
  const names = ["The Public Theater", "Bring in ’Da Noise, Bring in ’Da Funk", "Henry V", "As You Like It", "The Diva Is Dismissed", "Atlantic Theater Company", "Best in Jazz", "CBS Records Album Covers", "Citibank", "Tiffany & Co.", "Microsoft Windows 8", "Bloomberg", "Museum of Modern Art", "The New School", "Quad Cinema", "NJPAC", "The High Line", "Queens Metropolitan Campus", "Philadelphia Museum of Art", "Jazz at Lincoln Center"];
  const fallback = document.createElement("div");
  fallback.className = "poster-fallback";
  fallback.setAttribute("aria-label", "Poster archive");
  const cards = [];
  for (let index = 0; index < 20; index += 1) {
    const card = document.createElement("div");
    card.className = "poster-card";
    card.setAttribute("role", "img");
    card.setAttribute("aria-label", `${String(index + 1).padStart(2, "0")}: ${names[index % 20]}`);
    const image = document.createElement("img");
    image.src = `assets/img/posters/poster-${String(index % 20 + 1).padStart(2, "0")}.jpg`;
    image.alt = "";
    image.loading = "lazy";
    card.append(image);
    fallback.append(card);
    cards.push({ element: card, rise: 0, velocity: 0, target: 0 });
  }
  world.append(fallback);
  const title = document.querySelector("#wordmark");
  function fitTitle() {
    title.style.fontSize = "";
    if (innerWidth < 768) return;
    const style = getComputedStyle(title);
    const natural = title.scrollWidth;
    const available = title.parentElement.clientWidth;
    if (natural > available) title.style.fontSize = `${parseFloat(style.fontSize) * available / natural * .985}px`;
  }
  function mobileCardWidth() {
    return Math.max(92, Math.min(innerWidth * .2, 188));
  }
  const mobilePitch = () => Math.max(22, innerWidth * .066);
  function layoutCards() {
    const mobile = matchMedia("(max-width: 767px)").matches;
    const width = innerWidth;
    const cardWidth = mobile ? mobileCardWidth() : Math.max(240, Math.min(width * .28, 320));
    document.documentElement.style.setProperty("--card-width", `${cardWidth}px`);
    document.documentElement.style.setProperty("--card-height", `${cardWidth * 4 / 3}px`);
    cards.forEach(({ element }, i) => {
      const t = i / 20;
      const x = mobile
        ? -cardWidth * .18 + i * mobilePitch()
        : -cardWidth * .02 + width * (.06 * i + .028 * i * i / 38);
      const scale = mobile
        ? .62 + t * .6
        : innerHeight * (.32 + .15 * t) / (cardWidth * 4 / 3);
      const y = mobile
        ? innerHeight * .12 + (i / 20) * innerHeight * .98
        : innerHeight * (.30 + .62 * t) - cardWidth * 4 / 3 * (1 - scale);
      element.dataset.slot = String(i);
      element.style.setProperty("--x", `${x}px`);
      element.style.setProperty("--y", `${y}px`);
      element.style.setProperty("--scale", String(scale));
      element.style.setProperty("--yaw", `${-7 + t * 14}deg`);
      element.style.setProperty("--tilt", `${-4 + Math.sin(i * .47) * 1.5}deg`);
      element.style.setProperty("--depth", String(i + 1));
    });
    fitTitle();
  }
  layoutCards();
  addEventListener("resize", layoutCards);
  requestAnimationFrame(() => {
    body.classList.remove("archive-loading");
    body.classList.add("title-entered");
  });

  let revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    world.classList.add("is-revealed");
    window.dispatchEvent(new CustomEvent("paula:reveal"));
  }
  hero.addEventListener("pointermove", reveal, { once: true });
  hero.addEventListener("pointerenter", reveal, { once: true });
  window.addEventListener("paula:move", reveal);

  let pointer = { x: -9999, y: -9999 };
  let fallbackShift = 0, fallbackVelocity = 0;
  const fallbackCycle = () => mobilePitch() * 20;
  let fallbackDragging = false, fallbackPointerId = null, fallbackLastX = 0, fallbackLastTime = 0;
  hero.addEventListener("pointerdown", (event) => {
    if (!event.target.closest?.(".poster-card")) return;
    fallbackDragging = true;
    fallbackPointerId = event.pointerId;
    fallbackLastX = event.clientX;
    fallbackLastTime = performance.now();
    hero.setPointerCapture?.(event.pointerId);
  });
  hero.addEventListener("pointermove", (event) => {
    if (!fallbackDragging || event.pointerId !== fallbackPointerId) return;
    const now = performance.now();
    const dx = event.clientX - fallbackLastX;
    const elapsed = Math.max(.016, (now - fallbackLastTime) / 1000);
    fallbackShift -= dx;
    fallbackVelocity = Math.max(-900, Math.min(900, -dx / elapsed));
    fallbackLastX = event.clientX;
    fallbackLastTime = now;
  });
  const endFallbackDrag = (event) => {
    if (event.pointerId !== fallbackPointerId) return;
    fallbackDragging = false;
    fallbackPointerId = null;
  };
  hero.addEventListener("pointerup", endFallbackDrag);
  hero.addEventListener("pointercancel", endFallbackDrag);
  addEventListener("paula:move", (event) => { fallbackVelocity -= event.detail.deltaX * innerWidth * .35; });
  hero.addEventListener("pointermove", (event) => { pointer = { x: event.clientX, y: event.clientY }; });
  hero.addEventListener("pointerleave", () => { pointer = { x: -9999, y: -9999 }; });
  addEventListener("paula:move", (event) => { if (Math.abs(event.detail.deltaX) > .002) reveal(); });
  let previous = performance.now();
  function animate(now) {
    const dt = Math.min((now - previous) / 1000, .05);
    previous = now;
    if (!matchMedia("(min-width: 768px)").matches) {
      fallbackShift = ((fallbackShift + (fallbackVelocity - (reduced ? 0 : 10)) * dt) % fallbackCycle() + fallbackCycle()) % fallbackCycle();
      fallbackVelocity *= Math.pow(.12, dt);
      let nearest = -1, distance = Infinity;
      const pitch = mobilePitch();
      const cardWidth = mobileCardWidth();
      const startX = -cardWidth * .18;
      const startY = innerHeight * .12;
      const lineHeight = innerHeight * .98;
      cards.forEach((card, i) => {
        const linePosition = ((i * pitch - fallbackShift) % fallbackCycle() + fallbackCycle()) % fallbackCycle();
        const progress = linePosition / fallbackCycle();
        card.element.style.setProperty("--x", `${startX + linePosition}px`);
        card.element.style.setProperty("--y", `${startY + progress * lineHeight}px`);
        card.element.style.setProperty("--scale", `${.62 + progress * .6}`);
        const rect = card.element.getBoundingClientRect();
        const d = Math.hypot(pointer.x - (rect.left + rect.width / 2), pointer.y - (rect.top + rect.height / 2));
        if (d < distance) { nearest = i; distance = d; }
      });
      cards.forEach((card, i) => {
        const rect = card.element.getBoundingClientRect();
        const isHovered = !reduced && i === nearest && distance < rect.width * .55;
        card.target = isHovered ? rect.height * .50 : 0;
        const steps = Math.max(1, Math.ceil(dt / (1 / 120))), step = dt / steps;
        for (let k = 0; k < steps; k++) { card.velocity += ((card.target - card.rise) * 120 - card.velocity * 14) * step; card.rise += card.velocity * step; }
        card.element.style.setProperty("--rise", `${card.rise}px`);
      });
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  const quote = document.querySelector("#quote");
  if (matchMedia("(hover: hover)").matches) {
    quote.addEventListener("pointerenter", () => quote.classList.add("is-clear"));
    quote.addEventListener("pointerleave", () => quote.classList.remove("is-clear"));
  } else {
    const quoteObserver = new IntersectionObserver(([entry]) => quote.classList.toggle("is-clear", entry.intersectionRatio >= .6), { threshold: [.6] });
    quoteObserver.observe(quote);
  }

  const events = [
    ["1970–1980", "CBS Records Album Covers", 8], ["1984", "Koppel & Scher", 7], ["1991", "Pentagram", 14], ["1995", "The Public Theater", 1], ["1998", "Citibank", 9],
    ["2002", "MAPS", 12], ["2003", "Henry V", 3], ["2009", "The High Line", 15], ["2012", "Windows 8", 11], ["2017–Now", "Public Theater", 2]
  ];
  const timeline = document.querySelector("#timeline-track");
  const timelineViewport = document.querySelector(".timeline-viewport");
  const repetitions = 3;
  for (let repeat = 0; repeat < repetitions; repeat += 1) {
    events.forEach((event) => {
      const article = document.createElement("article");
      article.className = "timeline-card";
      article.innerHTML = `<p class="year"></p><p class="event"></p><div class="dot" aria-hidden="true"></div><img loading="lazy" alt="">`;
      article.querySelector(".year").textContent = event[0];
      article.querySelector(".event").textContent = event[1];
      const image = article.querySelector("img");
      image.src = `assets/img/posters/poster-${String(event[2]).padStart(2, "0")}.jpg`;
      image.alt = `${event[1]} poster`;
      timeline.append(article);
    });
  }
  let timelineOffset = 0, timelineVelocity = 0, hoverDirection = 0, lastTimeline = performance.now();
  const pitch = () => matchMedia("(max-width: 767px)").matches ? 176 : 248;
  const cycle = () => events.length * pitch();
  timelineViewport.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) { event.preventDefault(); timelineVelocity += event.deltaY * .025; }
    else timelineVelocity -= event.deltaX * .025;
  }, { passive: false });
  timelineViewport.addEventListener("pointermove", (event) => {
    const rect = timelineViewport.getBoundingClientRect();
    hoverDirection = event.clientX - rect.left < rect.width * .15 ? -1 : event.clientX - rect.left > rect.width * .85 ? 1 : 0;
  });
  timelineViewport.addEventListener("pointerleave", () => { hoverDirection = 0; });
  function animateTimeline(now) {
    const dt = Math.min((now - lastTimeline) / 1000, .05);
    lastTimeline = now;
    if (!reduced) {
      const targetVelocity = hoverDirection === -1 ? 120 : hoverDirection === 1 ? -120 : -16;
      timelineVelocity += (targetVelocity - timelineVelocity) * (1 - Math.exp(-dt * 5));
    } else timelineVelocity = 0;
    timelineOffset = ((timelineOffset + timelineVelocity * dt) % cycle() + cycle()) % cycle();
    timeline.style.transform = `translate3d(${-timelineOffset}px,0,0)`;
    requestAnimationFrame(animateTimeline);
  }
  requestAnimationFrame(animateTimeline);
  addEventListener("resize", () => { timelineOffset %= cycle(); });

  const numbersSection = document.querySelector("#numbers");
  const titleRevealObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    numbersSection.classList.add("is-title-revealed");
    titleRevealObserver.disconnect();
  }, { rootMargin: "0px 0px -15% 0px", threshold: 0 });
  titleRevealObserver.observe(numbersSection);

  const stats = [...document.querySelectorAll(".stat-number")];
  let counted = false;
  const statsObserver = new IntersectionObserver(([entry]) => {
    if (counted || entry.intersectionRatio < .4) return;
    counted = true;
    stats.forEach((node, index) => {
      const target = Number(node.dataset.value), suffix = node.dataset.suffix || "";
      if (reduced) { node.textContent = `${target}${suffix}`; return; }
      const startAt = performance.now() + index * 200;
      const duration = 900;
      const tick = (now) => {
        if (now < startAt) { requestAnimationFrame(tick); return; }
        const t = Math.min(1, (now - startAt) / duration);
        const eased = 1 - (1 - t) ** 3;
        node.textContent = `${Math.round(target * eased)}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    statsObserver.disconnect();
  }, { threshold: [.4] });
  statsObserver.observe(document.querySelector("#numbers"));
})();
