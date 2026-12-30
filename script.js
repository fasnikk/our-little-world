(() => {
    "use strict";

    const app = document.querySelector("#app");
    const particleContainer = document.querySelector("#particles");
    const atmosphere = document.querySelector(".atmosphere");

    if (!app || !particleContainer) {
        return;
    }

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(pointer: fine) and (hover: hover)");

    const LAYER_CONFIGS = [
        {
            id: "far",
            className: "particles-layer particles-layer--far",
            particleClass: "particle particle--far",
            parallax: 5,
            symbols: [".", "·", "'", "`", ","],
            colors: ["#9a6475", "#aa5a70", "#8b5062", "#b37386"],
            size: [8.5, 11.5],
            mobileSize: [8, 10.5],
            brightness: [0.24, 0.44],
            duration: [21, 34],
            driftX: [-14, 16],
            driftY: [-26, -48],
            scaleFrom: [0.94, 0.99],
            scaleTo: [1.01, 1.05],
            twinkleChance: 0.42,
            glimmerRatio: 0.24,
            twinkleDuration: [4.2, 8.4],
            twinkleLow: [0.42, 0.68],
            avoidCenter: false,
            ratio: 0.46
        },
        {
            id: "mid",
            className: "particles-layer particles-layer--mid",
            particleClass: "particle particle--mid",
            parallax: 11,
            symbols: [".", "*", "+", ":", "·", "°", "'", ";"],
            colors: ["#d15c7b", "#c24c6b", "#de7994", "#b85c75"],
            size: [11, 14.5],
            mobileSize: [10, 13],
            brightness: [0.36, 0.64],
            duration: [13, 21],
            driftX: [-24, 28],
            driftY: [-52, -88],
            scaleFrom: [0.92, 0.98],
            scaleTo: [1.03, 1.08],
            twinkleChance: 0.48,
            glimmerRatio: 0.28,
            twinkleDuration: [3.4, 6.8],
            twinkleLow: [0.38, 0.66],
            avoidCenter: false,
            ratio: 0.36
        },
        {
            id: "near",
            className: "particles-layer particles-layer--near",
            particleClass: "particle particle--near",
            parallax: 18,
            symbols: ["*", "+", "°", "·", "."],
            colors: ["#e56c8e", "#f092ac", "#d94f74", "#f7b7c8"],
            size: [13.5, 18.5],
            mobileSize: [12, 16],
            brightness: [0.48, 0.78],
            duration: [9.5, 15.5],
            driftX: [-34, 38],
            driftY: [-78, -124],
            scaleFrom: [0.9, 0.96],
            scaleTo: [1.04, 1.12],
            twinkleChance: 0.58,
            glimmerRatio: 0.32,
            twinkleDuration: [2.8, 5.6],
            twinkleLow: [0.36, 0.62],
            avoidCenter: true,
            ratio: 0.18
        }
    ];

    const layerElements = new Map();
    let particleAnims = [];
    let currentTierKey = "";
    let resizeTimer = null;

    function cancelAnimList(list) {
        for (let i = 0; i < list.length; i++) {
            try {
                list[i].cancel();
            } catch (e) {}
        }
        list.length = 0;
    }

    function setAnimListPaused(list, paused) {
        for (let i = 0; i < list.length; i++) {
            try {
                if (paused) {
                    list[i].pause();
                } else {
                    list[i].play();
                }
            } catch (e) {}
        }
    }

    // Утилиты
    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function pick(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function isLowSpecDevice() {
        const cores = typeof navigator.hardwareConcurrency === "number"
            ? navigator.hardwareConcurrency
            : 8;
        const memory = typeof navigator.deviceMemory === "number"
            ? navigator.deviceMemory
            : 8;

        return (cores <= 4 && memory <= 4) || memory <= 2;
    }

    function getDensityTier() {
        const width = window.innerWidth;
        const isMobile = width <= 600;
        const isTablet = width > 600 && width <= 1024;
        const lowSpec = isLowSpecDevice();

        let total = 96;
        let tier = "desktop";

        if (isMobile) {
            total = 48;
            tier = "mobile";
        } else if (isTablet) {
            total = 72;
            tier = "tablet";
        }

        if (lowSpec) {
            total = Math.round(total * 0.75);
            tier += "-lite";
        }

        return { tier, isMobile, total };
    }

    // Равномерное распределение с мягким смещением
    function createPositions(count, avoidCenter) {
        const aspect = Math.max(0.5, Math.min(2.2, window.innerWidth / Math.max(1, window.innerHeight)));
        const cols = Math.max(2, Math.round(Math.sqrt(count * aspect)));
        const rows = Math.max(2, Math.ceil(count / cols));

        const cells = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                cells.push({ r, c });
            }
        }

        // Перемешивание Фишера–Йейтса
        for (let i = cells.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = cells[i];
            cells[i] = cells[j];
            cells[j] = tmp;
        }

        const positions = [];
        for (let i = 0; i < count; i++) {
            const cell = cells[i % cells.length];
            let x = ((cell.c + random(0.12, 0.88)) / cols) * 96 + 2;
            let y = ((cell.r + random(0.12, 0.88)) / rows) * 96 + 2;
            let centerDim = 1;

            if (avoidCenter) {
                const dx = x - 50;
                const dy = y - 49;
                const insideTitleZone = Math.abs(dx) < 22 && Math.abs(dy) < 14;
                if (insideTitleZone) {
                    // Мягко отводим крупные передние символы от заголовка
                    y = dy >= 0
                        ? Math.min(96, 65 + random(0, 26))
                        : Math.max(4, 32 - random(0, 26));
                    centerDim = 0.85;
                }
            }

            positions.push({ x, y, centerDim });
        }

        return positions;
    }

    function buildParticle(config, pos, isMobile, animQueue) {
        const el = document.createElement("span");
        const useAlt = Math.random() > 0.5;
        el.className = config.particleClass;

        const sizeRange = isMobile ? config.mobileSize : config.size;
        const duration = random(config.duration[0], config.duration[1]);
        const delay = -random(0, duration);
        const brightness = random(config.brightness[0], config.brightness[1]) * pos.centerDim;
        const driftX = random(config.driftX[0], config.driftX[1]);
        const driftY = random(config.driftY[0], config.driftY[1]);
        const scaleFrom = random(config.scaleFrom[0], config.scaleFrom[1]);
        const scaleTo = random(config.scaleTo[0], config.scaleTo[1]);

        el.style.left = `${pos.x.toFixed(2)}%`;
        el.style.top = `${pos.y.toFixed(2)}%`;
        el.style.fontSize = `${random(sizeRange[0], sizeRange[1]).toFixed(1)}px`;
        el.style.setProperty("--particle-color", pick(config.colors));
        el.style.setProperty("--brightness", brightness.toFixed(3));

        const reduceMotion = reducedMotionQuery.matches;
        const canAnimate = !reduceMotion && typeof el.animate === "function";

        if (canAnimate) {
            const keyframes = useAlt
                ? [
                    { opacity: 0, transform: `translate3d(0, 16px, 0) scale(${scaleFrom.toFixed(3)})`, offset: 0 },
                    { opacity: brightness, offset: 0.2 },
                    { opacity: +(brightness * 0.92).toFixed(3), transform: `translate3d(${(driftX * 0.35).toFixed(1)}px, ${(driftY * 0.42).toFixed(1)}px, 0) scale(1.02)`, offset: 0.46 },
                    { opacity: brightness, offset: 0.78 },
                    { opacity: 0, transform: `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0) scale(${scaleTo.toFixed(3)})`, offset: 1 }
                ]
                : [
                    { opacity: 0, transform: `translate3d(0, 18px, 0) scale(${scaleFrom.toFixed(3)})`, offset: 0 },
                    { opacity: brightness, offset: 0.18 },
                    { opacity: +(brightness * 0.88).toFixed(3), transform: `translate3d(${(driftX * 0.58).toFixed(1)}px, ${(driftY * 0.48).toFixed(1)}px, 0) scale(1)`, offset: 0.52 },
                    { opacity: brightness, offset: 0.82 },
                    { opacity: 0, transform: `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0) scale(${scaleTo.toFixed(3)})`, offset: 1 }
                ];
            animQueue.push({
                el,
                keyframes,
                options: {
                    duration: Math.round(duration * 1000),
                    delay: Math.round(delay * 1000),
                    iterations: Infinity,
                    easing: "ease-in-out"
                }
            });
        } else {
            el.style.opacity = brightness.toFixed(3);
        }

        const symbol = pick(config.symbols);

        if (Math.random() < config.twinkleChance) {
            const twinkle = document.createElement("span");
            const isGlimmer = Math.random() < config.glimmerRatio;
            twinkle.className = "particle-twinkle";
            twinkle.textContent = symbol;

            if (canAnimate) {
                const twinkleDuration = random(config.twinkleDuration[0], config.twinkleDuration[1]);
                const twinkleDelay = -random(0, twinkleDuration);
                const twinkleLow = random(config.twinkleLow[0], config.twinkleLow[1]);

                const twKeyframes = isGlimmer
                    ? [
                        { opacity: twinkleLow, offset: 0 },
                        { opacity: twinkleLow, offset: 0.34 },
                        { opacity: 0.72, offset: 0.44 },
                        { opacity: 1, offset: 0.5 },
                        { opacity: 0.56, offset: 0.57 },
                        { opacity: twinkleLow, offset: 0.72 },
                        { opacity: twinkleLow, offset: 1 }
                    ]
                    : [
                        { opacity: twinkleLow, offset: 0 },
                        { opacity: 1, offset: 0.22 },
                        { opacity: Math.min(1, +(twinkleLow + 0.14).toFixed(3)), offset: 0.41 },
                        { opacity: 0.92, offset: 0.63 },
                        { opacity: +(twinkleLow * 0.85).toFixed(3), offset: 0.81 },
                        { opacity: twinkleLow, offset: 1 }
                    ];

                animQueue.push({
                    el: twinkle,
                    keyframes: twKeyframes,
                    options: {
                        duration: Math.round(twinkleDuration * 1000),
                        delay: Math.round(twinkleDelay * 1000),
                        iterations: Infinity,
                        easing: "ease-in-out"
                    }
                });
            }

            el.appendChild(twinkle);
        } else {
            el.textContent = symbol;
        }

        return el;
    }

    function renderParticles() {
        cancelAnimList(particleAnims);
        const { tier, isMobile, total } = getDensityTier();
        currentTierKey = tier;

        const rootFragment = document.createDocumentFragment();
        const animQueue = [];
        layerElements.clear();

        let allocated = 0;

        LAYER_CONFIGS.forEach((config, index) => {
            const layer = document.createElement("div");
            layer.className = config.className;

            const isLast = index === LAYER_CONFIGS.length - 1;
            const count = isLast
                ? Math.max(4, total - allocated)
                : Math.max(6, Math.round(total * config.ratio));
            allocated += count;

            const positions = createPositions(count, config.avoidCenter);
            const layerFragment = document.createDocumentFragment();

            for (let i = 0; i < count; i++) {
                layerFragment.appendChild(buildParticle(config, positions[i], isMobile, animQueue));
            }

            layer.appendChild(layerFragment);
            layerElements.set(config.id, layer);
            rootFragment.appendChild(layer);
        });

        particleContainer.replaceChildren(rootFragment);

        // Запускаем анимации через Web Animations API с числовыми значениями (0 RecalcStyle, GPU-композитор)
        for (let i = 0; i < animQueue.length; i++) {
            const item = animQueue[i];
            const anim = item.el.animate(item.keyframes, item.options);
            if (document.hidden) {
                anim.pause();
            }
            particleAnims.push(anim);
        }

        if (parallax.active) {
            LAYER_CONFIGS.forEach((config) => {
                const layer = layerElements.get(config.id);
                if (!layer) {
                    return;
                }
                const shiftX = -parallax.currentX * config.parallax;
                const shiftY = -parallax.currentY * config.parallax;
                layer.style.setProperty("--layer-x", `${shiftX.toFixed(2)}px`);
                layer.style.setProperty("--layer-y", `${shiftY.toFixed(2)}px`);
            });
        }
    }

    // Мягкий параллакс только для десктопа с точным курсором
    const parallax = {
        targetX: 0,
        targetY: 0,
        currentX: 0,
        currentY: 0,
        rafId: null,
        active: false
    };

    function applyParallaxFrame() {
        const ease = 0.045;
        parallax.currentX += (parallax.targetX - parallax.currentX) * ease;
        parallax.currentY += (parallax.targetY - parallax.currentY) * ease;

        if (atmosphere) {
            atmosphere.style.setProperty("--atmos-x", `${(-parallax.currentX * 7).toFixed(2)}px`);
            atmosphere.style.setProperty("--atmos-y", `${(-parallax.currentY * 7).toFixed(2)}px`);
        }

        LAYER_CONFIGS.forEach((config) => {
            const layer = layerElements.get(config.id);
            if (!layer) {
                return;
            }
            const shiftX = -parallax.currentX * config.parallax;
            const shiftY = -parallax.currentY * config.parallax;
            layer.style.setProperty("--layer-x", `${shiftX.toFixed(2)}px`);
            layer.style.setProperty("--layer-y", `${shiftY.toFixed(2)}px`);
        });

        const dx = Math.abs(parallax.targetX - parallax.currentX);
        const dy = Math.abs(parallax.targetY - parallax.currentY);

        if (dx > 0.002 || dy > 0.002) {
            parallax.rafId = window.requestAnimationFrame(applyParallaxFrame);
        } else {
            parallax.rafId = null;
        }
    }

    function scheduleParallax() {
        if (!parallax.active || document.hidden || parallax.rafId !== null) {
            return;
        }
        parallax.rafId = window.requestAnimationFrame(applyParallaxFrame);
    }

    function onPointerMove(event) {
        if (!parallax.active) {
            return;
        }
        const width = Math.max(1, window.innerWidth);
        const height = Math.max(1, window.innerHeight);

        parallax.targetX = Math.max(-1, Math.min(1, (event.clientX / width) * 2 - 1));
        parallax.targetY = Math.max(-1, Math.min(1, (event.clientY / height) * 2 - 1));
        scheduleParallax();
    }

    function onPointerLeave() {
        if (!parallax.active) {
            return;
        }
        parallax.targetX = 0;
        parallax.targetY = 0;
        scheduleParallax();
    }

    function stopParallax() {
        if (parallax.rafId !== null) {
            window.cancelAnimationFrame(parallax.rafId);
            parallax.rafId = null;
        }
        parallax.targetX = 0;
        parallax.targetY = 0;
        parallax.currentX = 0;
        parallax.currentY = 0;

        if (atmosphere) {
            atmosphere.style.setProperty("--atmos-x", "0px");
            atmosphere.style.setProperty("--atmos-y", "0px");
        }

        layerElements.forEach((layer) => {
            layer.style.setProperty("--layer-x", "0px");
            layer.style.setProperty("--layer-y", "0px");
        });
    }

    function syncParallaxState() {
        const shouldEnable = finePointerQuery.matches && !reducedMotionQuery.matches;
        renderParticles();
        if (shouldEnable === parallax.active) {
            return;
        }

        parallax.active = shouldEnable;

        if (shouldEnable) {
            window.addEventListener("pointermove", onPointerMove, { passive: true });
            document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });
            window.addEventListener("blur", onPointerLeave, { passive: true });
        } else {
            window.removeEventListener("pointermove", onPointerMove);
            document.documentElement.removeEventListener("pointerleave", onPointerLeave);
            window.removeEventListener("blur", onPointerLeave);
            stopParallax();
        }
    }

    // Экономия ресурсов в фоновой вкладке
    function onVisibilityChange() {
        const paused = document.hidden;
        const now = performance.now();
        if (paused) {
            app.classList.add("is-paused");
            if (parallax.rafId !== null) {
                window.cancelAnimationFrame(parallax.rafId);
                parallax.rafId = null;
            }
            if (typeof envelopeState !== "undefined" && envelopeState.revealRaf !== null) {
                window.cancelAnimationFrame(envelopeState.revealRaf);
                envelopeState.revealRaf = null;
                envelopeState.revealPausedAt = now;
            }
            if (typeof roseState !== "undefined" && roseState.rafId !== null) {
                window.cancelAnimationFrame(roseState.rafId);
                roseState.rafId = null;
                roseState.hiddenAt = now;
            }
            if (typeof memoriesState !== "undefined" && memoriesState.dissolveRaf !== null) {
                window.cancelAnimationFrame(memoriesState.dissolveRaf);
                memoriesState.dissolveRaf = null;
                memoriesState.dissolveHiddenAt = now;
            }
            if (typeof letterState !== "undefined") {
                if (letterState.ambientRaf !== null) {
                    window.cancelAnimationFrame(letterState.ambientRaf);
                    letterState.ambientRaf = null;
                }
                if (letterState.dissolveRaf !== null) {
                    window.cancelAnimationFrame(letterState.dissolveRaf);
                    letterState.dissolveRaf = null;
                    letterState.dissolveHiddenAt = now;
                }
            }
        } else {
            app.classList.remove("is-paused");
            if (typeof envelopeState !== "undefined" && envelopeState.resumeReveal) {
                envelopeState.resumeReveal(now);
            }
            if (typeof roseState !== "undefined" && roseState.resumeLoop) {
                roseState.resumeLoop(now);
            }
            if (typeof memoriesState !== "undefined" && memoriesState.resumeDissolve) {
                memoriesState.resumeDissolve(now);
            }
            if (typeof letterState !== "undefined") {
                if (letterState.resumeDissolve) {
                    letterState.resumeDissolve(now);
                }
                if (letterState.resumeAmbient) {
                    letterState.resumeAmbient(now);
                }
            }
        }
        setAnimListPaused(particleAnims, paused);
        if (typeof envelopeState !== "undefined") {
            setAnimListPaused(envelopeState.moteAnims, paused);
            setAnimListPaused(envelopeState.emberAnims, paused);
        }
        if (typeof roseState !== "undefined") {
            setAnimListPaused(roseState.moteAnims, paused);
        }
    }

    // Перестройка только при смене типа экрана (без мерцания от адресной строки на мобильных)
    function onResize() {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
            const { tier } = getDensityTier();
            if (tier !== currentTierKey) {
                renderParticles();
            }
        }, 220);
    }

    function addMediaListener(query, handler) {
        if (typeof query.addEventListener === "function") {
            query.addEventListener("change", handler);
        } else if (typeof query.addListener === "function") {
            query.addListener(handler);
        }
    }

    // Инициализация фона (renderParticles вызывается внутри syncParallaxState)
    syncParallaxState();

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", onResize, { passive: true });
    addMediaListener(reducedMotionQuery, syncParallaxState);
    addMediaListener(finePointerQuery, syncParallaxState);

    // =========================================================
    // ЭТАП 2 — КИНЕМАТОГРАФИЧЕСКИЙ ПОРТАЛ (ДВЕРИ, ЦЕПИ, ЗАМОК, ВИХРЬ, ПОГЛОЩЕНИЕ)
    // =========================================================
    const PASSWORD_CONFIG = {
        length: 4,
        secretCode: "2206",
        devMode: {
            enabled: false,
            testSuccessCode: null
        }
    };

    const ERROR_MESSAGES = [
        "Це не наша дата…",
        "Спробуй ще раз, кохана",
        "Пригадай той особливий день"
    ];

    const SUCCESS_MESSAGE = "Нарешті…";

    const lockScene = document.querySelector("#lockScene");
    const portalCamera = document.querySelector("#portalCamera");
    const portalMonolith = document.querySelector("#portalMonolith");
    const portalAperture = document.querySelector("#portalAperture");
    const portalVortexCanvas = document.querySelector("#portalVortexCanvas");
    const portalVortexCtx = portalVortexCanvas && typeof portalVortexCanvas.getContext === "function"
        ? portalVortexCanvas.getContext("2d", { alpha: true })
        : null;
    const portalFxCanvas = document.querySelector("#portalFxCanvas");
    const portalFxCtx = portalFxCanvas && typeof portalFxCanvas.getContext === "function"
        ? portalFxCanvas.getContext("2d", { alpha: true })
        : null;
    const portalFlash = document.querySelector("#portalFlash");
    const portalChainsSvg = document.querySelector("#portalChainsSvg");
    const portalChainsBack = document.querySelector("#portalChainsBack");
    const portalShacklesGroup = document.querySelector("#portalShackles");
    const portalChainsGroup = document.querySelector("#portalChainsGroup");
    const portalLock = document.querySelector("#portalLock");
    const lockAssembly = document.querySelector("#lockAssembly");
    const lockCover = document.querySelector("#lockCover");
    const portalHint = document.querySelector("#portalHint");
    const portalLintelGlyph = document.querySelector("#portalLintelGlyph");
    const portalThresholdCode = document.querySelector("#portalThresholdCode");
    const lockGearLeft = document.querySelector("#lockGearLeft");
    const lockGearRight = document.querySelector("#lockGearRight");
    const lockJewelElements = Array.from(document.querySelectorAll("#lockJewels .lock-jewel"));
    const portalDrumsContainer = document.querySelector("#portalDrums");
    const portalUnlockBtn = document.querySelector("#portalUnlockBtn");
    const pinFeedback = document.querySelector("#portalFeedback");
    const drumElements = portalDrumsContainer
        ? Array.from(portalDrumsContainer.querySelectorAll(".drum"))
        : [];
    const portalPillarLeft = lockScene ? lockScene.querySelector(".portal-pillar--left") : null;
    const portalPillarRight = lockScene ? lockScene.querySelector(".portal-pillar--right") : null;
    const portalLintel = lockScene ? lockScene.querySelector(".portal-lintel") : null;
    const portalThreshold = lockScene ? lockScene.querySelector(".portal-threshold") : null;

    if (!lockScene || !portalLock || !portalDrumsContainer || !pinFeedback || drumElements.length !== PASSWORD_CONFIG.length) {
        return;
    }

    const HINT_TEXT_SEALED = "Натисни на замок";
    const HINT_TEXT_OPEN = "Поверни барабани";
    const HINT_TEXT_READY = "Натисни «ВІДКРИТИ»";

    const GATE_STATUS_TEXT = {
        sealed: {
            lintel: "╔═══[ GATE :: SEALED ]═══╗",
            threshold: "╚══ // gate.sealed(true) ══╝"
        },
        "cover-open": {
            lintel: "╔═══[ LOCK :: OPENED ]═══╗",
            threshold: "╚══ // gate.code(await) ══╝"
        },
        "code-entered": {
            lintel: "╔═══[ CODE :: READY ]═══╗",
            threshold: "╚══ // gate.lever(ready) ══╝"
        },
        unlocking: {
            lintel: "╔═══[ GATE :: UNLOCKING ]═══╗",
            threshold: "╚══ // gate.sealed(false) ══╝"
        }
    };

    // Подключаем автоматический режим слабых устройств к V4-сцене
    const portalLowSpec = isLowSpecDevice();
    lockScene.classList.toggle("is-low-spec", portalLowSpec);

    // Асимметричная композиция 6 тяжёлых кованых цепей (back = глубже за передними, front = передний план с тенями)
    const PORTAL_CHAIN_DEFS = [
        // 0: Основная диагональная цепь сверху-слева → верхняя левая проушина замка (передний план)
        { x1: 28, y1: 154, x2: 104, y2: 274, links: 10, sag: 12, layer: "front", scale: 1.08, shackleEnd: true },
        // 1: Пересекающая цепь (скрещивается с цепью 0 на левой створке под углом!) (задний слой)
        { x1: 30, y1: 312, x2: 186, y2: 104, links: 15, sag: 14, layer: "back", scale: 0.96, shackleEnd: true },
        // 2: Тяжёлая правая верхняя цепь (асимметричная высота) → верхняя правая проушина замка
        { x1: 452, y1: 176, x2: 376, y2: 274, links: 9, sag: 11, layer: "front", scale: 1.08, shackleEnd: true },
        // 3: Нижняя левая якорная цепь → нижняя левая проушина замка
        { x1: 30, y1: 492, x2: 106, y2: 386, links: 10, sag: 13, layer: "front", scale: 1.06, shackleEnd: true },
        // 4: Пересекающая диагональная цепь на правой створке → порог (задний слой)
        { x1: 452, y1: 374, x2: 286, y2: 566, links: 14, sag: 15, layer: "back", scale: 0.96, shackleEnd: true },
        // 5: Нижняя правая якорная цепь → нижняя правая проушина замка
        { x1: 448, y1: 508, x2: 374, y2: 386, links: 10, sag: 11, layer: "front", scale: 1.06, shackleEnd: true }
    ];

    const PORTAL_VORTEX_CHARS = ["0", "1", "✦", "◈", "┼", "·", ":", "/", "{", "}", "×", "═"];
    const PORTAL_VORTEX_COLORS = [
        "#681230", "#8d1b42", "#b82a58", "#dd547e", "#f7a2bc", "#ffe6ef", "#fff5f9"
    ];
    // Квантованные шрифты портала (убирают сотни переключений ctx.font на кадр)
    const PORTAL_FONT_SPECS = [
        "600 9px Consolas, monospace",
        "600 12px Consolas, monospace",
        "600 15px Consolas, monospace",
        "600 18px Consolas, monospace"
    ];
    const PORTAL_WARP_FONT_SPECS = [
        "600 10px Consolas, monospace",
        "600 14px Consolas, monospace",
        "600 19px Consolas, monospace",
        "600 24px Consolas, monospace",
        "600 30px Consolas, monospace"
    ];

    const lockState = {
        digits: [0, 0, 0, 0],
        activeDrum: 0,
        gearAngle: 0,
        stage: "sealed",
        isCoverOpen: false,
        isCodeReady: false,
        isBusy: false,
        isUnlocked: false,
        errorIndex: 0,
        timers: [],
        unlockCallbacks: [],
        audioCtx: null,
        hintTimer: null,
        chainResizeTimer: null,
        chainViewBox: { w: 480, h: 620 },
        coreGradCanvas: null,
        coreGradKey: "",
        chainAnchors: [],
        // Состояние единого Canvas-цикла портала (idle-пыль + искры + вихрь + поглощение)
        raf: null,
        lastNow: 0,
        idleDustActive: false,
        dust: [],
        vortexActive: false,
        vortexPower: 0,
        vortexTargetPower: 0,
        vortexSpin: 0,
        vortexAngle: 0,
        absorbActive: false,
        absorbProgress: 0,
        absorbStart: 0,
        vortexParticles: [],
        sparks: [],
        warpStreaks: [],
        vortexW: 0,
        vortexH: 0,
        vortexDpr: 1,
        fxW: 0,
        fxH: 0,
        fxDpr: 1
    };

    function scheduleTimer(callback, delay) {
        const id = window.setTimeout(() => {
            lockState.timers = lockState.timers.filter((timerId) => timerId !== id);
            callback();
        }, delay);
        lockState.timers.push(id);
        return id;
    }

    function clearLockTimers() {
        lockState.timers.forEach((id) => window.clearTimeout(id));
        lockState.timers = [];
        if (lockState.hintTimer !== null) {
            window.clearTimeout(lockState.hintTimer);
            lockState.hintTimer = null;
        }
        if (lockState.chainResizeTimer !== null) {
            window.clearTimeout(lockState.chainResizeTimer);
            lockState.chainResizeTimer = null;
        }
    }

    // ---- Лёгкий синтез механических щелчков (Web Audio API, полностью опционально) ----

    function ensureAudioContext() {
        if (lockState.audioCtx) {
            if (lockState.audioCtx.state === "suspended") {
                lockState.audioCtx.resume().catch(() => {});
            }
            return lockState.audioCtx;
        }
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) {
            return null;
        }
        try {
            lockState.audioCtx = new Ctx();
        } catch (_err) {
            lockState.audioCtx = null;
        }
        return lockState.audioCtx;
    }

    function playMechSound(kind) {
        const ctx = ensureAudioContext();
        if (!ctx || ctx.state !== "running") {
            return;
        }
        try {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            if (kind === "tick") {
                osc.type = "triangle";
                osc.frequency.setValueAtTime(620, now);
                osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
                osc.start(now);
                osc.stop(now + 0.04);
            } else if (kind === "unlock") {
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(190, now);
                osc.frequency.exponentialRampToValueAtTime(72, now + 0.22);
                gain.gain.setValueAtTime(0.09, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.start(now);
                osc.stop(now + 0.25);
            } else if (kind === "snap") {
                osc.type = "square";
                osc.frequency.setValueAtTime(420, now);
                osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
                gain.gain.setValueAtTime(0.055, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.11);
            } else if (kind === "error") {
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(140, now);
                osc.frequency.linearRampToValueAtTime(96, now + 0.16);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.start(now);
                osc.stop(now + 0.19);
            }
        } catch (_err) {
            // Игнорируем ограничения автовоспроизведения
        }
    }

    // ---- Построение тяжёлых SVG-цепей с реальными звеньями ----

    function svgEl(tag, attrs) {
        const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
        if (attrs) {
            for (const [k, v] of Object.entries(attrs)) {
                el.setAttribute(k, String(v));
            }
        }
        return el;
    }

    function createWallShackle(x, y, scale) {
        const s = typeof scale === "number" ? scale : 1;
        const shackle = svgEl("g", {
            class: "portal-shackle",
            transform: s !== 1 ? `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})` : ""
        });
        if (s === 1) {
            shackle.removeAttribute("transform");
        }
        // Тень на колонне/пороге
        shackle.appendChild(svgEl("circle", {
            cx: x, cy: y + 3, r: 16,
            fill: "rgba(0,0,0,0.72)"
        }));
        // Восьмиугольная кованая крепёжная пластина
        const r = 14.5;
        const pts = [];
        for (let k = 0; k < 8; k++) {
            const a = (Math.PI / 8) + k * (Math.PI / 4);
            pts.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
        }
        shackle.appendChild(svgEl("polygon", {
            points: pts.join(" "),
            fill: "url(#shackleGrad)",
            stroke: "rgba(216,162,180,0.34)",
            "stroke-width": 1.1
        }));
        // 4 угловые заклёпки пластины
        const boltOffsets = [[-8.5, -6], [8.5, -6], [-8.5, 6], [8.5, 6]];
        boltOffsets.forEach(([ox, oy]) => {
            shackle.appendChild(svgEl("circle", {
                cx: (x + ox).toFixed(1),
                cy: (y + oy).toFixed(1),
                r: 1.5,
                fill: "#8e757e",
                stroke: "#090507",
                "stroke-width": 0.5
            }));
        });
        // Стальное кольцо-скоба с бликом
        shackle.appendChild(svgEl("circle", {
            cx: x, cy: y, r: 7.4,
            fill: "#0b0608",
            stroke: "url(#chainIronGrad)",
            "stroke-width": 3.4
        }));
        shackle.appendChild(svgEl("circle", {
            cx: x, cy: y, r: 4.1,
            fill: "#080406",
            stroke: "rgba(221,84,126,0.34)",
            "stroke-width": 0.75
        }));
        return shackle;
    }

    function pseudoHash(seed) {
        const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
        return s - Math.floor(s);
    }

    function computePortalChainGeometry() {
        if (!portalMonolith || !portalChainsSvg) {
            return { w: 480, h: 620, anchorScale: 1, defs: PORTAL_CHAIN_DEFS };
        }
        const mRect = portalMonolith.getBoundingClientRect();
        if (mRect.width < 60 || mRect.height < 80) {
            return { w: 480, h: 620, anchorScale: 1, defs: PORTAL_CHAIN_DEFS };
        }

        const w = Math.round(mRect.width);
        const h = Math.round(mRect.height);
        const baseScale = Math.max(0.72, Math.min(1.08, w / 480));
        const anchorScale = Math.max(0.72, Math.min(1.02, w / 460));

        // Вычисляем реальные края колонн, перемычки и порога в координатах монолита
        const leftPillarRect = portalPillarLeft ? portalPillarLeft.getBoundingClientRect() : null;
        const rightPillarRect = portalPillarRight ? portalPillarRight.getBoundingClientRect() : null;
        const lintelRect = portalLintel ? portalLintel.getBoundingClientRect() : null;
        const thresholdRect = portalThreshold ? portalThreshold.getBoundingClientRect() : null;

        const leftX = leftPillarRect ? (leftPillarRect.left - mRect.left + leftPillarRect.width * 0.56) : w * 0.056;
        const rightX = rightPillarRect ? (rightPillarRect.left - mRect.left + rightPillarRect.width * 0.44) : w * 0.944;
        const topY = lintelRect ? (lintelRect.bottom - mRect.top) : h * 0.152;
        const botY = thresholdRect ? (thresholdRect.top - mRect.top) : h * 0.938;
        const spanY = Math.max(120, botY - topY);

        // Координаты проушин замка вычисляем по неповёрнутому контейнеру lockAssembly + offset*,
        // чтобы лёгкое покачивание замка (is-sealed) не смещало якоря цепей
        let lugTL = { x: w * 0.217, y: h * 0.442 };
        let lugTR = { x: w * 0.783, y: h * 0.442 };
        let lugBL = { x: w * 0.221, y: h * 0.623 };
        let lugBR = { x: w * 0.779, y: h * 0.623 };

        if (lockAssembly) {
            const aRect = lockAssembly.getBoundingClientRect();
            const lockTop = aRect.top - mRect.top + portalLock.offsetTop;
            const lockLeft = aRect.left - mRect.left + portalLock.offsetLeft;
            const lockW = portalLock.offsetWidth;
            const lockH = portalLock.offsetHeight;
            if (lockW > 40 && lockH > 40) {
                const lugPad = w <= 375 ? 3 : 5;
                lugTL = { x: lockLeft - lugPad, y: lockTop + lockH * 0.22 };
                lugTR = { x: lockLeft + lockW + lugPad, y: lockTop + lockH * 0.22 };
                lugBL = { x: lockLeft - lugPad, y: lockTop + lockH * 0.78 };
                lugBR = { x: lockLeft + lockW + lugPad, y: lockTop + lockH * 0.78 };
            }
        }

        const rawDefs = [
            { x1: leftX, y1: topY + spanY * 0.12, x2: lugTL.x, y2: lugTL.y, sag: 12 * baseScale, layer: "front", scale: 1.08 * baseScale, shackleEnd: false },
            { x1: leftX, y1: topY + spanY * 0.46, x2: w * 0.388, y2: topY + 10, sag: 14 * baseScale, layer: "back", scale: 0.96 * baseScale, shackleEnd: true },
            { x1: rightX, y1: topY + spanY * 0.16, x2: lugTR.x, y2: lugTR.y, sag: 11 * baseScale, layer: "front", scale: 1.08 * baseScale, shackleEnd: false },
            { x1: leftX, y1: botY - spanY * 0.16, x2: lugBL.x, y2: lugBL.y, sag: 12 * baseScale, layer: "front", scale: 1.06 * baseScale, shackleEnd: false },
            { x1: rightX, y1: topY + spanY * 0.56, x2: w * 0.596, y2: botY - 8, sag: 14 * baseScale, layer: "back", scale: 0.96 * baseScale, shackleEnd: true },
            { x1: rightX, y1: botY - spanY * 0.13, x2: lugBR.x, y2: lugBR.y, sag: 11 * baseScale, layer: "front", scale: 1.06 * baseScale, shackleEnd: false }
        ];

        const defs = rawDefs.map((d) => {
            const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
            const step = Math.max(15, 20.5 * (d.scale || baseScale));
            return {
                x1: d.x1,
                y1: d.y1,
                x2: d.x2,
                y2: d.y2,
                links: Math.max(4, Math.min(20, Math.round(len / step))),
                sag: d.sag,
                layer: d.layer,
                scale: d.scale,
                shackleEnd: d.shackleEnd
            };
        });

        return { w, h, anchorScale, defs };
    }

    function buildPortalChains() {
        if (!portalShacklesGroup || !portalChainsGroup) {
            return;
        }
        const geom = computePortalChainGeometry();
        if (portalChainsSvg) {
            portalChainsSvg.setAttribute("viewBox", `0 0 ${geom.w} ${geom.h}`);
        }
        lockState.chainViewBox = { w: geom.w, h: geom.h };
        lockState.chainAnchors = geom.defs.map((d) => ({ x1: d.x1, y1: d.y1 }));

        if (portalChainsBack) {
            portalChainsBack.replaceChildren();
        }
        portalShacklesGroup.replaceChildren();
        portalChainsGroup.replaceChildren();

        geom.defs.forEach((def, chainIndex) => {
            const isBack = def.layer === "back";
            const targetGroup = isBack && portalChainsBack ? portalChainsBack : portalChainsGroup;
            const ironGrad = isBack ? "url(#chainIronDarkGrad)" : "url(#chainIronGrad)";
            const sc = def.scale || 1;

            // Кованые анкеры-скобы в начале (и в конце, если цепь крепится к раме/порогу)
            portalShacklesGroup.appendChild(createWallShackle(def.x1, def.y1, geom.anchorScale));
            if (def.shackleEnd && (chainIndex === 1 || chainIndex === 4)) {
                portalShacklesGroup.appendChild(createWallShackle(def.x2, def.y2, geom.anchorScale));
            }

            const chainG = svgEl("g", {
                class: `portal-chain ${isBack ? "portal-chain--back" : "portal-chain--front"}`,
                "data-chain": String(chainIndex)
            });

            const dx = def.x2 - def.x1;
            const dy = def.y2 - def.y1;
            const baseAngle = Math.atan2(dy, dx) * (180 / Math.PI);
            const sagAmount = typeof def.sag === "number" ? def.sag : 12;

            // Сначала рисуем звенья ребром, потом фронтальные — идеальное чередование с глубиной
            // Проход 1: все плоские звенья с тенью, внутренней стенкой и асимметричным бликом;
            // Проход 2: вдетые звенья ребром, проходящие сквозь отверстия соседних звеньев.
            const linkPoints = [];
            for (let i = 0; i < def.links; i++) {
                const t = def.links === 1 ? 0.5 : i / (def.links - 1);
                const sag = Math.sin(t * Math.PI) * sagAmount;
                const lx = def.x1 + dx * t;
                const ly = def.y1 + dy * t + sag;
                const slopeDeg = baseAngle + Math.cos(t * Math.PI) * (sagAmount * 0.65);
                const jitter = (pseudoHash(chainIndex * 31 + i) - 0.5) * 4.2;
                const wear = pseudoHash(chainIndex * 73 + i * 7);
                linkPoints.push({ lx, ly, slopeDeg: slopeDeg + jitter, wear, isFlat: i % 2 === 0, idx: i });
            }

            // Глубокие фронтальные звенья (овальные с видимой полой серединой и двойной фаской)
            linkPoints.filter((p) => p.isFlat).forEach((p) => {
                const linkG = svgEl("g", {
                    transform: `translate(${p.lx.toFixed(1)} ${p.ly.toFixed(1)}) rotate(${p.slopeDeg.toFixed(1)}) scale(${sc.toFixed(2)})`
                });

                // Падающая тень на поверхность врат/колонн
                linkG.appendChild(svgEl("rect", {
                    x: -14, y: -4.2, width: 28, height: 17.5, rx: 8.6,
                    fill: "none",
                    stroke: isBack ? "rgba(0,0,0,0.58)" : "rgba(0,0,0,0.8)",
                    "stroke-width": 7.2
                }));
                // Внешний тёмный кованый контур (отделяет звено от фона)
                linkG.appendChild(svgEl("rect", {
                    x: -14, y: -8.6, width: 28, height: 17.2, rx: 8.6,
                    fill: "none",
                    stroke: "#090507",
                    "stroke-width": 6.8
                }));
                // Основное металлическое тело овального звена
                linkG.appendChild(svgEl("rect", {
                    x: -14, y: -8.6, width: 28, height: 17.2, rx: 8.6,
                    fill: "none",
                    stroke: ironGrad,
                    "stroke-width": 5.2
                }));
                // Тёмная внутренняя стенка полого отверстия звена (объём!)
                linkG.appendChild(svgEl("rect", {
                    x: -10.8, y: -5.4, width: 21.6, height: 10.8, rx: 5.4,
                    fill: "none",
                    stroke: "rgba(4,2,3,0.88)",
                    "stroke-width": 1.6
                }));
                // Верхний неравномерный световой блик (у разных звеньев разная интенсивность!)
                const specOpacity = (isBack ? 0.28 : 0.44) + p.wear * 0.42;
                linkG.appendChild(svgEl("path", {
                    d: "M-8.5,-7.6 H7.5",
                    fill: "none",
                    stroke: "url(#chainSpecGrad)",
                    "stroke-width": 1.45,
                    "stroke-linecap": "round",
                    opacity: specOpacity.toFixed(2)
                }));
                // Слабый бордовый рефлекс снизу от свечения щели врат
                linkG.appendChild(svgEl("path", {
                    d: "M-7,7.8 H8",
                    fill: "none",
                    stroke: "url(#chainBounceGrad)",
                    "stroke-width": 1.35,
                    "stroke-linecap": "round",
                    opacity: isBack ? "0.42" : "0.72"
                }));
                // Микроскопический шов сварки/царапина на части звеньев
                if (p.wear > 0.45) {
                    linkG.appendChild(svgEl("line", {
                        x1: (p.wear * 6 - 3).toFixed(1), y1: -9.8,
                        x2: (p.wear * 6 - 2.2).toFixed(1), y2: -6.4,
                        stroke: "rgba(18,8,12,0.72)",
                        "stroke-width": 0.9
                    }));
                }

                chainG.appendChild(linkG);
            });

            // Вдетые звенья ребром (перекрывают середину плоских звеньев)
            linkPoints.filter((p) => !p.isFlat).forEach((p) => {
                const linkG = svgEl("g", {
                    transform: `translate(${p.lx.toFixed(1)} ${p.ly.toFixed(1)}) rotate(${p.slopeDeg.toFixed(1)}) scale(${sc.toFixed(2)})`
                });

                // Тень под ребром
                linkG.appendChild(svgEl("rect", {
                    x: -11.5, y: 0.4, width: 23, height: 7.4, rx: 3.7,
                    fill: "rgba(0,0,0,0.74)"
                }));
                // Чёрная обводка контакта
                linkG.appendChild(svgEl("rect", {
                    x: -12, y: -4.2, width: 24, height: 8.4, rx: 4.2,
                    fill: "#090507"
                }));
                // Тело звена в профиль
                linkG.appendChild(svgEl("rect", {
                    x: -11, y: -3.2, width: 22, height: 6.4, rx: 3.2,
                    fill: ironGrad,
                    stroke: isBack ? "rgba(196,156,170,0.2)" : "rgba(242,196,212,0.34)",
                    "stroke-width": 0.85
                }));
                // Продольный блик на гребне звена
                const hiOpacity = (isBack ? 0.24 : 0.42) + p.wear * 0.36;
                linkG.appendChild(svgEl("line", {
                    x1: -7.5, y1: -1.4, x2: 7.5, y2: -1.4,
                    stroke: `rgba(255,236,242,${hiOpacity.toFixed(2)})`,
                    "stroke-width": 1.15,
                    "stroke-linecap": "round"
                }));
                // Углубления-тени по бокам, где ребро входит в соседние овалы
                linkG.appendChild(svgEl("circle", { cx: -7.5, cy: 0, r: 1.4, fill: "rgba(0,0,0,0.68)" }));
                linkG.appendChild(svgEl("circle", { cx: 7.5, cy: 0, r: 1.4, fill: "rgba(0,0,0,0.68)" }));

                chainG.appendChild(linkG);
            });

            targetGroup.appendChild(chainG);
        });
    }

    function queryAllPortalChains() {
        const back = portalChainsBack ? Array.from(portalChainsBack.querySelectorAll(".portal-chain")) : [];
        const front = portalChainsGroup ? Array.from(portalChainsGroup.querySelectorAll(".portal-chain")) : [];
        return back.concat(front).sort((a, b) => Number(a.dataset.chain) - Number(b.dataset.chain));
    }

    function getShackleClientPoint(chainIndex) {
        const anchor = lockState.chainAnchors[chainIndex];
        const fallbackDef = PORTAL_CHAIN_DEFS[chainIndex] || PORTAL_CHAIN_DEFS[0];
        const vb = lockState.chainViewBox || { w: 480, h: 620 };
        const px = anchor ? anchor.x1 : fallbackDef.x1;
        const py = anchor ? anchor.y1 : fallbackDef.y1;
        if (!portalChainsSvg) {
            return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
        }
        const rect = portalChainsSvg.getBoundingClientRect();
        return {
            x: rect.left + (px / Math.max(1, vb.w)) * rect.width,
            y: rect.top + (py / Math.max(1, vb.h)) * rect.height
        };
    }

    // ---- Единый HiDPI Canvas-движок: вихрь за дверями + искры + поглощение ----

    function resizePortalCanvases() {
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

        if (portalVortexCanvas && portalAperture) {
            const rect = portalAperture.getBoundingClientRect();
            const w = Math.max(100, Math.round(rect.width));
            const h = Math.max(120, Math.round(rect.height));
            portalVortexCanvas.width = Math.round(w * dpr);
            portalVortexCanvas.height = Math.round(h * dpr);
            lockState.vortexW = w;
            lockState.vortexH = h;
            lockState.vortexDpr = dpr;
            lockState.coreGradKey = "";
        }

        if (portalFxCanvas) {
            const w = Math.max(300, window.innerWidth);
            const h = Math.max(400, window.innerHeight);
            portalFxCanvas.width = Math.round(w * dpr);
            portalFxCanvas.height = Math.round(h * dpr);
            lockState.fxW = w;
            lockState.fxH = h;
            lockState.fxDpr = dpr;
        }
    }

    function initVortexParticles() {
        const isMobile = window.innerWidth <= 600;
        const count = isMobile ? 360 : 560;
        const list = [];
        for (let i = 0; i < count; i++) {
            const depth = Math.random();
            const size = 7 + (1 - depth) * 11;
            const fontIdx = size < 10.5 ? 0 : (size < 13.5 ? 1 : (size < 16.5 ? 2 : 3));
            const colorIdx = Math.floor((1 - depth * 0.75) * (PORTAL_VORTEX_COLORS.length - 1));
            list.push({
                angle: Math.random() * Math.PI * 2,
                radius: 0.08 + Math.pow(depth, 0.72) * 1.12,
                speed: 0.35 + (1 - depth) * 1.45,
                ch: PORTAL_VORTEX_CHARS[i % PORTAL_VORTEX_CHARS.length],
                color: PORTAL_VORTEX_COLORS[colorIdx],
                colorIdx,
                fontIdx,
                size,
                alpha: 0.25 + (1 - depth * 0.55) * 0.75
            });
        }
        // Сортируем один раз по (размер, цвет) — минимум переключений состояния Canvas
        list.sort((a, b) => (a.fontIdx - b.fontIdx) || (a.colorIdx - b.colorIdx));
        lockState.vortexParticles = list;

        const warpCount = isMobile ? 120 : 210;
        const streaks = [];
        for (let i = 0; i < warpCount; i++) {
            const colorIdx = 3 + (i % 4);
            streaks.push({
                angle: Math.random() * Math.PI * 2,
                z: Math.random(),
                speed: 0.65 + Math.random() * 1.4,
                ch: PORTAL_VORTEX_CHARS[i % PORTAL_VORTEX_CHARS.length],
                color: PORTAL_VORTEX_COLORS[colorIdx],
                colorIdx,
                size: 9 + Math.random() * 10
            });
        }
        streaks.sort((a, b) => a.colorIdx - b.colorIdx);
        lockState.warpStreaks = streaks;
    }

    function ensurePortalCoreGradient(w, h) {
        const key = `${w}x${h}`;
        if (lockState.coreGradCanvas && lockState.coreGradKey === key) {
            return lockState.coreGradCanvas;
        }
        if (!lockState.coreGradCanvas) {
            lockState.coreGradCanvas = document.createElement("canvas");
        }
        const gc = lockState.coreGradCanvas;
        gc.width = w;
        gc.height = h;
        const gctx = gc.getContext("2d");
        if (gctx) {
            const cx = w * 0.5;
            const cy = h * 0.5;
            const maxR = Math.hypot(cx, cy) * 1.05;
            gctx.clearRect(0, 0, w, h);
            const coreGrad = gctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 0.92);
            coreGrad.addColorStop(0, "rgba(255, 244, 248, 0.96)");
            coreGrad.addColorStop(0.16, "rgba(247, 142, 178, 0.78)");
            coreGrad.addColorStop(0.40, "rgba(164, 26, 68, 0.52)");
            coreGrad.addColorStop(0.72, "rgba(58, 8, 24, 0.34)");
            coreGrad.addColorStop(1, "rgba(2, 1, 2, 0)");
            gctx.fillStyle = coreGrad;
            gctx.fillRect(0, 0, w, h);
        }
        lockState.coreGradKey = key;
        return gc;
    }

    function spawnChainSparks(x, y, count) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 260;
            lockState.sparks.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 65,
                life: 0.55 + Math.random() * 0.55,
                age: 0,
                ch: Math.random() > 0.35 ? "·" : PORTAL_VORTEX_CHARS[i % PORTAL_VORTEX_CHARS.length],
                color: i % 3 === 0 ? "#fff5f9" : (i % 2 === 0 ? "#f7a2bc" : "#dd547e"),
                size: 8 + Math.random() * 8
            });
        }
        ensurePortalLoop();
    }

    function stopPortalLoop() {
        if (lockState.raf !== null) {
            window.cancelAnimationFrame(lockState.raf);
            lockState.raf = null;
        }
        if (portalVortexCtx && portalVortexCanvas) {
            portalVortexCtx.save();
            portalVortexCtx.setTransform(1, 0, 0, 1, 0, 0);
            portalVortexCtx.clearRect(0, 0, portalVortexCanvas.width, portalVortexCanvas.height);
            portalVortexCtx.restore();
        }
        if (portalFxCtx && portalFxCanvas) {
            portalFxCtx.save();
            portalFxCtx.setTransform(1, 0, 0, 1, 0, 0);
            portalFxCtx.clearRect(0, 0, portalFxCanvas.width, portalFxCanvas.height);
            portalFxCtx.restore();
        }
    }

    function initSanctuaryDust() {
        const isMobile = window.innerWidth <= 600;
        const count = isMobile ? 26 : 48;
        const list = [];
        for (let i = 0; i < count; i++) {
            const isEmber = i % 7 === 0;
            list.push({
                x: Math.random(),
                y: Math.random(),
                vx: (Math.random() - 0.5) * (isEmber ? 0.012 : 0.008),
                vy: -(0.006 + Math.random() * (isEmber ? 0.022 : 0.012)),
                r: isEmber ? (1.2 + Math.random() * 1.4) : (0.7 + Math.random() * 1.1),
                phase: Math.random() * Math.PI * 2,
                speed: 0.7 + Math.random() * 1.4,
                isEmber,
                baseAlpha: isEmber ? (0.34 + Math.random() * 0.36) : (0.14 + Math.random() * 0.22)
            });
        }
        lockState.dust = list;
    }

    function ensurePortalLoop() {
        if (lockState.raf !== null) {
            return;
        }
        resizePortalCanvases();
        if (lockState.vortexParticles.length === 0) {
            initVortexParticles();
        }
        if (lockState.dust.length === 0) {
            initSanctuaryDust();
        }
        lockState.lastNow = performance.now();
        lockState.raf = window.requestAnimationFrame(tickPortal);
    }

    function tickPortal(now) {
        if (document.hidden) {
            lockState.raf = null;
            return;
        }

        const dt = Math.min(0.05, Math.max(0.001, (now - lockState.lastNow) / 1000));
        lockState.lastNow = now;

        // 1. Отрисовка многослойного цифрового вихря внутри проёма портала
        if (lockState.vortexActive && portalVortexCtx && lockState.vortexW > 0) {
            lockState.vortexPower += (lockState.vortexTargetPower - lockState.vortexPower) * Math.min(1, dt * 2.2);
            const spinMult = lockState.absorbActive ? 2.4 + lockState.absorbProgress * 5.2 : 1.0;
            lockState.vortexAngle += dt * 0.48 * spinMult;

            const w = lockState.vortexW;
            const h = lockState.vortexH;
            const dpr = lockState.vortexDpr;
            const cx = w * 0.5;
            const cy = h * 0.5;
            const maxR = Math.hypot(cx, cy) * 1.05;
            const pwr = lockState.vortexPower;

            portalVortexCtx.save();
            portalVortexCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            portalVortexCtx.fillStyle = `rgba(3, 1, 2, ${lockState.absorbActive ? 0.28 : 0.42})`;
            portalVortexCtx.fillRect(0, 0, w, h);

            // Кэшированный радиальный ореол в бесконечном центре (0 createRadialGradient в кадре)
            if (pwr > 0.01) {
                const coreCanvas = ensurePortalCoreGradient(w, h);
                portalVortexCtx.globalAlpha = Math.min(1, pwr);
                portalVortexCtx.drawImage(coreCanvas, 0, 0, w, h);
                portalVortexCtx.globalAlpha = 1;
            }

            // Вращающиеся бордово-розовые энергетические кольца глубины
            for (let r = 0; r < 5; r++) {
                const phase = ((now * 0.00028 * spinMult) + r / 5) % 1;
                const rad = 14 + phase * maxR * 0.82;
                portalVortexCtx.save();
                portalVortexCtx.translate(cx, cy);
                portalVortexCtx.rotate(lockState.vortexAngle * (r % 2 === 0 ? 1 : -0.7) + r);
                portalVortexCtx.strokeStyle = r % 2 === 0
                    ? `rgba(247, 162, 188, ${((1 - phase) * 0.34 * pwr).toFixed(3)})`
                    : `rgba(168, 32, 74, ${((1 - phase) * 0.42 * pwr).toFixed(3)})`;
                portalVortexCtx.lineWidth = 1.2 + (1 - phase) * 1.4;
                portalVortexCtx.setLineDash([14 + r * 8, 10 + r * 5]);
                portalVortexCtx.beginPath();
                portalVortexCtx.ellipse(0, 0, rad, rad * 0.86, 0, 0, Math.PI * 2);
                portalVortexCtx.stroke();
                portalVortexCtx.restore();
            }

            // Потоки светящихся цифр и символов вихря (отсортированы по fontIdx + colorIdx)
            portalVortexCtx.textAlign = "center";
            portalVortexCtx.textBaseline = "middle";
            const parts = lockState.vortexParticles;
            let lastFontIdx = -1;
            let lastColorIdx = -1;
            for (let i = 0; i < parts.length; i++) {
                const pt = parts[i];
                pt.angle += dt * pt.speed * (0.55 + (1 - pt.radius * 0.5)) * spinMult;
                pt.radius -= dt * (0.09 + (lockState.absorbActive ? 0.34 : 0)) * (0.6 + (1 - Math.min(1, pt.radius)));
                if (pt.radius < 0.03) {
                    pt.radius = 0.92 + Math.random() * 0.25;
                    pt.angle = Math.random() * Math.PI * 2;
                }
                const dist = pt.radius * maxR;
                const x = cx + Math.cos(pt.angle) * dist;
                const y = cy + Math.sin(pt.angle) * dist * 0.92;
                const fade = Math.min(1, pt.radius * 4.5) * Math.max(0.15, 1 - pt.radius * 0.72) * pwr;
                if (fade < 0.04) {
                    continue;
                }
                if (pt.fontIdx !== lastFontIdx) {
                    portalVortexCtx.font = PORTAL_FONT_SPECS[pt.fontIdx];
                    lastFontIdx = pt.fontIdx;
                }
                if (pt.colorIdx !== lastColorIdx) {
                    portalVortexCtx.fillStyle = pt.color;
                    lastColorIdx = pt.colorIdx;
                }
                portalVortexCtx.globalAlpha = fade * pt.alpha;
                portalVortexCtx.fillText(pt.ch, x, y);
            }
            portalVortexCtx.globalAlpha = 1;
            portalVortexCtx.restore();
        }

        // 2. Отрисовка атмосферной пыли, искр от цепей и 3D-туннеля поглощения на полноэкранном FX Canvas
        let fxBusy = false;
        const allowAmbientDust = lockState.idleDustActive
            && !reducedMotionQuery.matches
            && (!app.dataset.scene || app.dataset.scene === "lock")
            && !lockState.absorbActive;
        if (portalFxCtx && lockState.fxW > 0) {
            const fw = lockState.fxW;
            const fh = lockState.fxH;
            const fdpr = lockState.fxDpr;
            portalFxCtx.save();
            portalFxCtx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
            portalFxCtx.clearRect(0, 0, fw, fh);

            // Медленно дрейфующая пыль и редкие бордово-розовые огоньки святилища
            if (allowAmbientDust && lockState.dust.length > 0) {
                fxBusy = true;
                for (let i = 0; i < lockState.dust.length; i++) {
                    const d = lockState.dust[i];
                    d.x += d.vx * dt;
                    d.y += d.vy * dt;
                    d.phase += dt * d.speed;
                    if (d.y < -0.04) {
                        d.y = 1.04;
                        d.x = Math.random();
                    }
                    if (d.x < -0.04) d.x = 1.04;
                    if (d.x > 1.04) d.x = -0.04;

                    const twinkle = 0.55 + 0.45 * Math.sin(d.phase);
                    const a = d.baseAlpha * twinkle;
                    const px = d.x * fw;
                    const py = d.y * fh;
                    portalFxCtx.globalAlpha = a;
                    portalFxCtx.fillStyle = d.isEmber ? "#f7a2bc" : "#e8d2da";
                    portalFxCtx.beginPath();
                    portalFxCtx.arc(px, py, d.r, 0, Math.PI * 2);
                    portalFxCtx.fill();
                }
            }

            // Искры цепей (батч по шрифту и цвету)
            if (lockState.sparks.length > 0) {
                fxBusy = true;
                portalFxCtx.textAlign = "center";
                portalFxCtx.textBaseline = "middle";
                portalFxCtx.font = PORTAL_FONT_SPECS[1];
                let lastSparkColor = "";
                for (let i = lockState.sparks.length - 1; i >= 0; i--) {
                    const s = lockState.sparks[i];
                    s.age += dt;
                    if (s.age >= s.life) {
                        lockState.sparks.splice(i, 1);
                        continue;
                    }
                    s.vy += 460 * dt;
                    s.x += s.vx * dt;
                    s.y += s.vy * dt;
                    const a = 1 - s.age / s.life;
                    portalFxCtx.globalAlpha = a;
                    if (s.color !== lastSparkColor) {
                        portalFxCtx.fillStyle = s.color;
                        lastSparkColor = s.color;
                    }
                    portalFxCtx.fillText(s.ch, s.x, s.y);
                }
            }

            // Поток цифр и световых линий, пролетающих мимо камеры при поглощении
            if (lockState.absorbActive) {
                fxBusy = true;
                const elapsed = (now - lockState.absorbStart) / 1550;
                lockState.absorbProgress = Math.max(0, Math.min(1, elapsed));
                const p = lockState.absorbProgress;
                const cx = fw * 0.5;
                const cy = fh * 0.5;
                const maxDim = Math.hypot(cx, cy);

                portalFxCtx.textAlign = "center";
                portalFxCtx.textBaseline = "middle";
                const streaks = lockState.warpStreaks;
                let lastColorIdx = -1;
                let lastWarpFontIdx = -1;
                for (let i = 0; i < streaks.length; i++) {
                    const st = streaks[i];
                    st.z += dt * st.speed * (0.45 + p * 2.8);
                    if (st.z > 1.15) {
                        st.z = 0.02 + Math.random() * 0.08;
                        st.angle = Math.random() * Math.PI * 2;
                    }
                    const d0 = Math.pow(Math.max(0.01, st.z - 0.14), 2.15) * maxDim;
                    const d1 = Math.pow(st.z, 2.15) * maxDim;
                    const x0 = cx + Math.cos(st.angle) * d0;
                    const y0 = cy + Math.sin(st.angle) * d0;
                    const x1 = cx + Math.cos(st.angle) * d1;
                    const y1 = cy + Math.sin(st.angle) * d1;
                    const alpha = Math.min(1, st.z * 1.4) * Math.min(1, 0.28 + p * 1.1);

                    if (st.colorIdx !== lastColorIdx) {
                        portalFxCtx.strokeStyle = st.color;
                        portalFxCtx.fillStyle = st.color;
                        lastColorIdx = st.colorIdx;
                    }
                    // Световая черта движения вперёд
                    portalFxCtx.globalAlpha = alpha * 0.42;
                    portalFxCtx.lineWidth = 0.8 + st.z * 1.8;
                    portalFxCtx.beginPath();
                    portalFxCtx.moveTo(x0, y0);
                    portalFxCtx.lineTo(x1, y1);
                    portalFxCtx.stroke();

                    // Цифровой символ на переднем конце потока (квантованный шрифт)
                    const estSize = st.size * (0.7 + st.z * 1.65);
                    const wfIdx = estSize < 12 ? 0 : (estSize < 16.5 ? 1 : (estSize < 21.5 ? 2 : (estSize < 27 ? 3 : 4)));
                    if (wfIdx !== lastWarpFontIdx) {
                        portalFxCtx.font = PORTAL_WARP_FONT_SPECS[wfIdx];
                        lastWarpFontIdx = wfIdx;
                    }
                    portalFxCtx.globalAlpha = alpha * 0.95;
                    portalFxCtx.fillText(st.ch, x1, y1);
                }
            }

            portalFxCtx.globalAlpha = 1;
            portalFxCtx.restore();
        }

        if (lockState.vortexActive || fxBusy) {
            lockState.raf = window.requestAnimationFrame(tickPortal);
        } else {
            lockState.raf = null;
        }
    }

    // ---- Управление 4-барабанным механическим замком ----

    function getEnteredCode() {
        return lockState.digits.join("");
    }

    function updateJewelsUI(flashIndex) {
        lockJewelElements.forEach((el, i) => {
            el.classList.toggle("is-active", i === lockState.activeDrum || lockState.digits[i] !== 0);
            if (i === flashIndex) {
                el.classList.remove("is-flash");
                void el.offsetWidth;
                el.classList.add("is-flash");
                window.setTimeout(() => el.classList.remove("is-flash"), 240);
            }
        });
    }

    function nudgeLockGears(dir) {
        lockState.gearAngle += (dir >= 0 ? 18 : -18);
        if (lockGearLeft) {
            lockGearLeft.style.setProperty("--gear-angle", `${lockState.gearAngle}deg`);
        }
        if (lockGearRight) {
            lockGearRight.style.setProperty("--gear-angle", `${-lockState.gearAngle}deg`);
        }
    }

    function updateDrumUI(index, tickAnim, dir) {
        const drum = drumElements[index];
        if (!drum) {
            return;
        }
        const val = lockState.digits[index];
        const prevVal = (val + 9) % 10;
        const nextVal = (val + 1) % 10;

        const valEl = drum.querySelector(".drum-value");
        const prevEl = drum.querySelector(".drum-ghost--prev");
        const nextEl = drum.querySelector(".drum-ghost--next");
        const winEl = drum.querySelector(".drum-window");

        if (valEl) valEl.textContent = String(val);
        if (prevEl) prevEl.textContent = String(prevVal);
        if (nextEl) nextEl.textContent = String(nextVal);
        if (winEl) winEl.setAttribute("aria-valuenow", String(val));

        if (tickAnim) {
            drum.classList.remove("is-ticking", "is-ticking-up", "is-ticking-down", "is-pulsing");
            void drum.offsetWidth;
            drum.classList.add(dir < 0 ? "is-ticking-down" : "is-ticking-up", "is-pulsing");
            window.setTimeout(() => drum.classList.remove("is-pulsing"), 280);

            portalLock.classList.remove("is-kicking");
            void portalLock.offsetWidth;
            portalLock.classList.add("is-kicking");
            nudgeLockGears(dir < 0 ? -1 : 1);
            updateJewelsUI(index);
        } else {
            updateJewelsUI(-1);
        }
    }

    function updateAllDrums() {
        for (let i = 0; i < PASSWORD_CONFIG.length; i++) {
            updateDrumUI(i, false, 1);
        }
    }

    function setFeedback(text, type) {
        pinFeedback.textContent = text;
        pinFeedback.classList.toggle("is-success", type === "success");
        pinFeedback.classList.toggle("is-visible", Boolean(text));
    }

    function clearFeedback() {
        pinFeedback.classList.remove("is-visible");
        scheduleTimer(() => {
            if (!pinFeedback.classList.contains("is-visible")) {
                pinFeedback.textContent = "";
                pinFeedback.classList.remove("is-success");
            }
        }, 380);
    }

    function verifyPassword(code) {
        if (PASSWORD_CONFIG.devMode.enabled) {
            return code === PASSWORD_CONFIG.devMode.testSuccessCode;
        }
        if (typeof PASSWORD_CONFIG.secretCode !== "string" || !/^\d{4}$/.test(PASSWORD_CONFIG.secretCode)) {
            return false;
        }
        return code === PASSWORD_CONFIG.secretCode;
    }

    function setPortalHint(text) {
        if (!portalHint || portalHint.textContent === text) {
            return;
        }
        if (lockState.hintTimer !== null) {
            window.clearTimeout(lockState.hintTimer);
            lockState.hintTimer = null;
        }
        if (reducedMotionQuery.matches) {
            portalHint.textContent = text;
            portalHint.classList.remove("is-changing");
            return;
        }
        portalHint.classList.add("is-changing");
        lockState.hintTimer = window.setTimeout(() => {
            lockState.hintTimer = null;
            portalHint.textContent = text;
            portalHint.classList.remove("is-changing");
        }, 200);
    }

    function syncLockControlsAccessibility() {
        const interactiveDrums = lockState.isCoverOpen && !lockState.isUnlocked;
        drumElements.forEach((drum) => {
            const upBtn = drum.querySelector(".drum-btn--up");
            const downBtn = drum.querySelector(".drum-btn--down");
            const winEl = drum.querySelector(".drum-window");
            if (upBtn) upBtn.setAttribute("tabindex", interactiveDrums ? "0" : "-1");
            if (downBtn) downBtn.setAttribute("tabindex", interactiveDrums ? "0" : "-1");
            if (winEl) winEl.setAttribute("tabindex", interactiveDrums ? "0" : "-1");
        });
        if (lockCover) {
            lockCover.setAttribute("aria-expanded", lockState.isCoverOpen ? "true" : "false");
            lockCover.setAttribute("tabindex", lockState.isCoverOpen ? "-1" : "0");
            if (lockState.isCoverOpen) {
                lockCover.setAttribute("aria-hidden", "true");
            } else {
                lockCover.removeAttribute("aria-hidden");
            }
        }
        if (portalUnlockBtn) {
            const leverReady = lockState.isCoverOpen && lockState.isCodeReady && !lockState.isUnlocked;
            portalUnlockBtn.classList.toggle("is-ready", leverReady);
            portalUnlockBtn.setAttribute("aria-disabled", leverReady ? "false" : "true");
            portalUnlockBtn.setAttribute("tabindex", leverReady ? "0" : "-1");
        }
    }

    function syncGateStatusText(stage) {
        const entry = GATE_STATUS_TEXT[stage] || GATE_STATUS_TEXT.sealed;
        if (portalLintelGlyph) {
            portalLintelGlyph.textContent = entry.lintel;
        }
        if (portalThresholdCode) {
            portalThresholdCode.textContent = entry.threshold;
        }
    }

    function setLockStage(stage) {
        lockState.stage = stage;
        lockScene.dataset.lockState = stage;
        syncGateStatusText(stage);
    }

    function openLockCover() {
        if (lockState.isCoverOpen || lockState.isUnlocked || lockState.isBusy) {
            return;
        }
        lockState.isBusy = true;
        playMechSound("snap");

        // Короткий механический толчок висячего замка перед открытием крышки
        portalLock.classList.remove("is-sealed", "is-jolting");
        void portalLock.offsetWidth;
        portalLock.classList.add("is-jolting");

        const reduceMotion = reducedMotionQuery.matches;
        const openDelay = reduceMotion ? 0 : 100;
        const settleDelay = reduceMotion ? 120 : 420;

        scheduleTimer(() => {
            lockState.isCoverOpen = true;
            portalLock.classList.add("is-cover-open");
            setLockStage("cover-open");
            setPortalHint(HINT_TEXT_OPEN);
            syncLockControlsAccessibility();
        }, openDelay);

        scheduleTimer(() => {
            portalLock.classList.remove("is-jolting");
            lockState.isBusy = false;
            drumElements[lockState.activeDrum]?.querySelector(".drum-window")?.focus({ preventScroll: true });
        }, settleDelay);
    }

    function updateCodeReadyState() {
        if (!lockState.isCoverOpen || lockState.isUnlocked) {
            return;
        }
        const isCorrect = verifyPassword(getEnteredCode());
        lockState.isCodeReady = isCorrect;
        setLockStage(isCorrect ? "code-entered" : "cover-open");
        setPortalHint(isCorrect ? HINT_TEXT_READY : HINT_TEXT_OPEN);
        syncLockControlsAccessibility();
    }

    function setDrumDigit(index, newVal, skipAutoCheck, forcedDir) {
        if (!lockState.isCoverOpen || lockState.isBusy || lockState.isUnlocked) {
            return;
        }
        const oldVal = lockState.digits[index];
        const normalized = ((newVal % 10) + 10) % 10;
        if (oldVal === normalized) {
            return;
        }
        const dir = typeof forcedDir === "number" ? forcedDir : (normalized > oldVal ? 1 : -1);
        lockState.digits[index] = normalized;
        lockState.activeDrum = index;
        updateDrumUI(index, true, dir);
        playMechSound("tick");

        // V4: ворота НЕ открываются автоматически при вводе 2206 —
        // обновляем состояние code-entered и ждём нажатия физического рычага «ВІДКРИТИ».
        if (!skipAutoCheck || lockState.isCodeReady) {
            updateCodeReadyState();
        } else {
            lockState.isCodeReady = verifyPassword(getEnteredCode());
            syncLockControlsAccessibility();
        }
    }

    function stepDrum(index, delta) {
        setDrumDigit(index, lockState.digits[index] + delta, false, delta >= 0 ? 1 : -1);
    }

    function handleWrongPassword() {
        lockState.isBusy = true;
        playMechSound("error");

        const message = ERROR_MESSAGES[lockState.errorIndex % ERROR_MESSAGES.length];
        lockState.errorIndex += 1;

        portalLock.classList.remove("is-shaking");
        void portalLock.offsetWidth;
        portalLock.classList.add("is-shaking");
        setFeedback(message, "error");

        const chains = queryAllPortalChains();
        chains.forEach((chain) => {
            chain.classList.remove("is-rattling");
            void chain.getBoundingClientRect();
            chain.classList.add("is-rattling");
        });

        const reduceMotion = reducedMotionQuery.matches;
        scheduleTimer(() => {
            portalLock.classList.remove("is-shaking");
            chains.forEach((chain) => chain.classList.remove("is-rattling"));
        }, reduceMotion ? 80 : 520);

        scheduleTimer(() => {
            clearFeedback();
            lockState.isBusy = false;
        }, reduceMotion ? 650 : 1180);
    }

    function finalizeUnlockTransition() {
        lockState.idleDustActive = false;
        stopPortalLoop();
        app.dataset.scene = "unlocked";
        lockScene.classList.add("is-hidden");
        lockScene.setAttribute("aria-hidden", "true");

        const detail = { from: "lock", scene: "unlocked" };
        document.dispatchEvent(new CustomEvent("fmg:unlocked", { detail }));

        lockState.unlockCallbacks.forEach((callback) => {
            if (typeof callback === "function") {
                callback(detail);
            }
        });

        // Плавное затухание света поверх уже проявляющегося ASCII-конверта
        if (portalFlash) {
            scheduleTimer(() => {
                portalFlash.classList.remove("is-peak");
                portalFlash.classList.add("is-fading");
                scheduleTimer(() => {
                    portalFlash.classList.remove("is-fading");
                }, 900);
            }, 90);
        }
    }

    function handleCorrectPassword() {
        if (lockState.isUnlocked) {
            return;
        }
        lockState.isBusy = true;
        lockState.isUnlocked = true;
        setLockStage("unlocking");
        syncLockControlsAccessibility();

        const reduceMotion = reducedMotionQuery.matches;
        setFeedback(SUCCESS_MESSAGE, "success");
        playMechSound("unlock");

        // ФАЗА 1 — активация замка, вращение шестерён, световая волна
        portalLock.classList.add("is-unlocking");
        app.classList.add("is-unlocking");

        if (reduceMotion) {
            scheduleTimer(() => {
                portalLock.classList.add("is-retracted");
                lockScene.classList.add("is-doors-open");
                portalLock.classList.add("is-detached");
            }, 200);
            scheduleTimer(() => {
                finalizeUnlockTransition();
            }, 640);
            return;
        }

        // ФАЗА 1B — втягивание стальных ригелей-засовов
        scheduleTimer(() => {
            portalLock.classList.add("is-retracted");
            playMechSound("snap");
        }, 280);

        // ФАЗА 2 — последовательное натяжение, срыв с искрами и падение всех 6 цепей
        const chains = queryAllPortalChains();
        chains.forEach((chain, idx) => {
            const tensionAt = 420 + idx * 140;
            const dropAt = tensionAt + 190;
            scheduleTimer(() => {
                chain.classList.add("is-tensioning");
            }, tensionAt);
            scheduleTimer(() => {
                chain.classList.remove("is-tensioning");
                chain.classList.add("is-falling");
                const pt = getShackleClientPoint(idx);
                spawnChainSparks(pt.x, pt.y, 22);
                playMechSound("snap");
            }, dropAt);
        });

        // Освобождение центрального замка
        scheduleTimer(() => {
            portalLock.classList.add("is-detached");
        }, 1150);

        // ФАЗА 3 — тяжёлое 3D-открытие створок внутрь и пробуждение вихря
        scheduleTimer(() => {
            lockState.vortexActive = true;
            lockState.vortexTargetPower = 1;
            ensurePortalLoop();
            lockScene.classList.add("is-doors-open");
        }, 1520);

        // ФАЗА 4 — эффект поглощения (камера устремляется внутрь вихря)
        scheduleTimer(() => {
            lockState.absorbActive = true;
            lockState.absorbStart = performance.now();
            lockState.absorbProgress = 0;
            lockScene.classList.add("is-absorbing");
            ensurePortalLoop();
        }, 3180);

        // Пиковое свечение и бесшовный переход в существующую сцену конверта
        scheduleTimer(() => {
            if (portalFlash) {
                portalFlash.classList.remove("is-fading");
                portalFlash.classList.add("is-peak");
            }
        }, 4340);

        scheduleTimer(() => {
            finalizeUnlockTransition();
        }, 4780);
    }

    function triggerLeverPull() {
        if (!portalUnlockBtn) {
            return;
        }
        portalUnlockBtn.classList.remove("is-pulling");
        void portalUnlockBtn.offsetWidth;
        portalUnlockBtn.classList.add("is-pulling");
        scheduleTimer(() => {
            portalUnlockBtn.classList.remove("is-pulling");
        }, 220);
    }

    function submitPortalCode() {
        if (!lockState.isCoverOpen || lockState.isBusy || lockState.isUnlocked) {
            return;
        }
        triggerLeverPull();
        if (verifyPassword(getEnteredCode())) {
            handleCorrectPassword();
        } else {
            handleWrongPassword();
        }
    }

    // Нажатие на физическую защитную крышку висячего замка (Состояние 1 → Состояние 2)
    if (lockCover) {
        lockCover.addEventListener("click", () => {
            openLockCover();
        });
    }

    // Привязка событий к 4 барабанам (тап по ▲/▼, вертикальный свайп, колесо мыши, клавиатура)
    drumElements.forEach((drum, idx) => {
        const upBtn = drum.querySelector(".drum-btn--up");
        const downBtn = drum.querySelector(".drum-btn--down");
        const winEl = drum.querySelector(".drum-window");

        if (upBtn) {
            upBtn.addEventListener("click", () => stepDrum(idx, 1));
        }
        if (downBtn) {
            downBtn.addEventListener("click", () => stepDrum(idx, -1));
        }

        if (winEl) {
            let dragActive = false;
            let lastY = 0;
            let accumY = 0;

            winEl.addEventListener("pointerdown", (event) => {
                if (!lockState.isCoverOpen || lockState.isBusy || lockState.isUnlocked) {
                    return;
                }
                dragActive = true;
                lastY = event.clientY;
                accumY = 0;
                lockState.activeDrum = idx;
                winEl.setPointerCapture?.(event.pointerId);
            });

            winEl.addEventListener("pointermove", (event) => {
                if (!dragActive || !lockState.isCoverOpen || lockState.isBusy || lockState.isUnlocked) {
                    return;
                }
                const dy = lastY - event.clientY;
                lastY = event.clientY;
                accumY += dy;
                const stepPx = 22;
                while (Math.abs(accumY) >= stepPx) {
                    const dir = accumY > 0 ? 1 : -1;
                    stepDrum(idx, dir);
                    accumY -= dir * stepPx;
                }
            });

            const endDrag = () => {
                dragActive = false;
            };
            winEl.addEventListener("pointerup", endDrag);
            winEl.addEventListener("pointercancel", endDrag);

            winEl.addEventListener("wheel", (event) => {
                if (!lockState.isCoverOpen || lockState.isBusy || lockState.isUnlocked) {
                    return;
                }
                event.preventDefault();
                stepDrum(idx, event.deltaY < 0 ? 1 : -1);
            }, { passive: false });

            winEl.addEventListener("focus", () => {
                lockState.activeDrum = idx;
            });
        }
    });

    if (portalUnlockBtn) {
        portalUnlockBtn.addEventListener("click", () => {
            submitPortalCode();
        });
    }

    // Клавиатурное управление на компьютерах (полностью заблокировано, пока крышка закрыта)
    window.addEventListener("keydown", (event) => {
        if (lockState.isUnlocked || lockState.isBusy || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        if (app.dataset.scene && app.dataset.scene !== "lock") {
            return;
        }
        if (!lockState.isCoverOpen) {
            return;
        }

        if (/^\d$/.test(event.key)) {
            event.preventDefault();
            const cur = lockState.activeDrum;
            setDrumDigit(cur, Number(event.key), false);
            if (!lockState.isUnlocked && !lockState.isBusy && cur < PASSWORD_CONFIG.length - 1) {
                lockState.activeDrum = cur + 1;
                drumElements[cur + 1]?.querySelector(".drum-window")?.focus({ preventScroll: true });
            }
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            stepDrum(lockState.activeDrum, 1);
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            stepDrum(lockState.activeDrum, -1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            lockState.activeDrum = Math.min(PASSWORD_CONFIG.length - 1, lockState.activeDrum + 1);
            drumElements[lockState.activeDrum]?.querySelector(".drum-window")?.focus({ preventScroll: true });
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            lockState.activeDrum = Math.max(0, lockState.activeDrum - 1);
            drumElements[lockState.activeDrum]?.querySelector(".drum-window")?.focus({ preventScroll: true });
        } else if (event.key === "Backspace" || event.key === "Delete") {
            event.preventDefault();
            const cur = lockState.activeDrum;
            setDrumDigit(cur, 0, true);
            if (cur > 0) {
                lockState.activeDrum = cur - 1;
                drumElements[cur - 1]?.querySelector(".drum-window")?.focus({ preventScroll: true });
            }
        } else if (event.key === "Enter") {
            if (!verifyPassword(getEnteredCode())) {
                event.preventDefault();
                return;
            }
            event.preventDefault();
            submitPortalCode();
        }
    });

    window.addEventListener("resize", () => {
        if (lockState.raf !== null) {
            resizePortalCanvases();
        }
        if (!lockState.isUnlocked && (!app.dataset.scene || app.dataset.scene === "lock")) {
            if (lockState.chainResizeTimer !== null) {
                window.clearTimeout(lockState.chainResizeTimer);
            }
            lockState.chainResizeTimer = window.setTimeout(() => {
                lockState.chainResizeTimer = null;
                if (lockState.isUnlocked || !portalMonolith) {
                    return;
                }
                const rect = portalMonolith.getBoundingClientRect();
                const prev = lockState.chainViewBox;
                if (Math.abs(rect.width - prev.w) >= 2 || Math.abs(rect.height - prev.h) >= 2) {
                    buildPortalChains();
                }
            }, 140);
        }
    }, { passive: true });

    function resetLock() {
        clearLockTimers();
        stopPortalLoop();

        lockState.digits = [0, 0, 0, 0];
        lockState.activeDrum = 0;
        lockState.gearAngle = 0;
        lockState.isCoverOpen = false;
        lockState.isCodeReady = false;
        lockState.isBusy = false;
        lockState.isUnlocked = false;
        lockState.vortexActive = false;
        lockState.vortexPower = 0;
        lockState.vortexTargetPower = 0;
        lockState.absorbActive = false;
        lockState.absorbProgress = 0;
        lockState.sparks = [];
        lockState.idleDustActive = !reducedMotionQuery.matches;

        app.dataset.scene = "lock";
        app.classList.remove("is-unlocking");
        // Сбрасываем transform камеры поглощения и крышки мгновенно, чтобы buildPortalChains()
        // измерял реальные неискажённые координаты монолита после resetLock().
        if (portalCamera) portalCamera.style.transition = "none";
        if (lockCover) lockCover.style.transition = "none";
        lockScene.classList.remove("is-hidden", "is-doors-open", "is-absorbing");
        lockScene.classList.toggle("is-low-spec", isLowSpecDevice());
        lockScene.removeAttribute("aria-hidden");
        setLockStage("sealed");
        portalLock.classList.add("is-sealed");
        portalLock.classList.remove(
            "is-cover-open",
            "is-jolting",
            "is-shaking",
            "is-unlocking",
            "is-detached",
            "is-retracted",
            "is-kicking"
        );
        if (portalUnlockBtn) {
            portalUnlockBtn.classList.remove("is-ready", "is-pulling");
        }
        if (portalHint) {
            portalHint.classList.remove("is-changing");
            portalHint.textContent = HINT_TEXT_SEALED;
        }
        if (lockGearLeft) lockGearLeft.style.setProperty("--gear-angle", "0deg");
        if (lockGearRight) lockGearRight.style.setProperty("--gear-angle", "0deg");
        if (portalFlash) {
            portalFlash.classList.remove("is-peak", "is-fading");
        }
        pinFeedback.textContent = "";
        pinFeedback.classList.remove("is-visible", "is-success");

        void lockScene.offsetWidth;
        buildPortalChains();
        if (portalCamera) portalCamera.style.transition = "";
        if (lockCover) lockCover.style.transition = "";
        updateAllDrums();
        syncLockControlsAccessibility();
        if (lockState.idleDustActive) {
            ensurePortalLoop();
        }
    }

    // Публичный интерфейс для подключения следующих сцен (этапы 3–7)
    const envelopeOpenCallbacks = [];
    const envelopeOpenedCallbacks = [];
    const roseCompleteCallbacks = [];
    const memoriesReadyCallbacks = [];
    const memoriesCompleteCallbacks = [];

    window.FOR_MY_GIRL = {
        getScene() {
            return app.dataset.scene || "lock";
        },
        resetLock() {
            resetLetterScene();
            resetMemoriesScene();
            resetRoseScene();
            resetEnvelopeScene();
            resetLock();
        },
        onUnlocked(callback) {
            if (typeof callback === "function") {
                lockState.unlockCallbacks.push(callback);
            }
        },
        onEnvelopeOpen(callback) {
            if (typeof callback === "function") {
                envelopeOpenCallbacks.push(callback);
            }
        },
        onEnvelopeOpened(callback) {
            if (typeof callback === "function") {
                envelopeOpenedCallbacks.push(callback);
            }
        },
        onRoseComplete(callback) {
            if (typeof callback === "function") {
                roseCompleteCallbacks.push(callback);
            }
        },
        onMemoriesReady(callback) {
            if (typeof callback === "function") {
                memoriesReadyCallbacks.push(callback);
            }
        },
        onMemoriesComplete(callback) {
            if (typeof callback === "function") {
                memoriesCompleteCallbacks.push(callback);
            }
        },
        goToMemory(index) {
            return goToMemory(index, 1);
        },
        getMemoryState() {
            return {
                scene: app.dataset.scene || "lock",
                total: memoriesState.items.length,
                index: memoriesState.index,
                photoIndex: memoriesState.photoIndex,
                lightboxOpen: memoriesState.lightboxOpen
            };
        },
        reloadMemories() {
            loadMemoriesData();
            if (memoriesState.isShown) {
                renderCurrentMemory(0);
            }
            return memoriesState.items.length;
        },
        prepareNextScene() {
            // Хук для плавного ухода открытого конверта на этапе 5 (ASCII-роза)
            if (envelopeScene) {
                envelopeScene.classList.add("is-cradling");
            }
        },
        openLetter() {
            if (typeof activateLetterSceneImmediate === "function") {
                activateLetterSceneImmediate();
                return true;
            }
            return false;
        },
        getLetterState() {
            return typeof letterState !== "undefined"
                ? {
                    scene: app.dataset.scene || "lock",
                    isShown: letterState.isShown,
                    isTransitioning: letterState.isTransitioning,
                    isFullyRevealed: letterState.isFullyRevealed
                }
                : { scene: app.dataset.scene || "lock", isShown: false, isTransitioning: false, isFullyRevealed: false };
        }
    };

    buildPortalChains();
    updateAllDrums();
    syncLockControlsAccessibility();
    if (!reducedMotionQuery.matches) {
        lockState.idleDustActive = true;
        ensurePortalLoop();
    }
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && lockState.idleDustActive && (!app.dataset.scene || app.dataset.scene === "lock")) {
            ensurePortalLoop();
        }
    });

    // =========================================================
    // ЭТАП 3 — ASCII-КОНВЕРТ И СЕРДЦЕ (DARK ROMANTIC CODE ART, 57×23)
    // =========================================================

    const ENV_COLS = 57;
    const ENV_ROWS = 23;
    const ENV_CENTER_COL = 28;
    const ENV_APEX_ROW = 11;

    // Фрагменты декоративного кода для внутренней текстуры конверта
    const ENV_FLAP_LINES = [
        "01010101 const love = true; 10100110 01101001 11001010",
        "function createMemory() { return heart; } // for my girl",
        "let feeling = { warm: 1, glow: 0xFF, always: true };",
        "if (you.smile()) { universe.brighten(100%); } <> /\\",
        "01101100 01101111 01110110 01100101 @#$%&*+=~^ []{}",
        "for (let moment of forever) { keep(you); } 10101001",
        "const magic = [\"you\", \"us\", \"stars\"]; love += 1;",
        "while (stars.shine()) { dream(you); } 01010110",
        "return always(you); /* 0x2206 */ { * } <heart>",
        "async function open() { await glow(); } ~ ^ + =",
        "01011010 { love } 10010110 // dark romantic code",
        "✦ love.emit(\"light\") ✦"
    ];

    const ENV_BODY_LINES = [
        "01010101 10100110 const love = true; 01101001 10101100",
        "function createMemory() { yield star; } // @#$%&*+=~^",
        "let rose = new ASCII(\"for my girl\"); heart.beat();",
        "{ } [ ] ( ) < > / \\ | 01100101 10010101 love += 1;",
        "const destiny = [0, 1, 2, 6, 8, 9]; return you;",
        "if (heart === open) { petals.bloom(); } 10100110",
        "export const magic = () => \"always yours\"; ~ ^ * +",
        "01101101 01111001 01100111 01101001 01110010 01101100",
        "try { keepMoment(); } finally { love++; } { ◈ }",
        "css: { glow: soft; theme: dark-romantic; } 01010101",
        "html: <heart data-for=\"you\" data-glow=\"true\"/> 1010"
    ];

    // Текст, мягко просвечивающий внутри раскрытой полости конверта
    const ENV_INNER_CODE_LINES = [
        "01010101 10100110 const love = true; 01101001",
        "function createMemory() { return forever; }",
        "let bloom = () => { glow(rose, heart); };",
        "<heart> for my girl · 01101100 01101111 </heart>",
        "if (you.open()) { stars.rise(); love++; }",
        "const warmth = { soft: 1, rose: \"#f7a2bc\" };",
        "01101001 10010110 01010110 // always you",
        "return dream(us); ~ ^ * ✦ + = @ # $ %"
    ];

    // Детализированное сердце-печать из цифр, букв и символов (~110 символов, центр — col 28)
    const HEART_ROWS = [
        { row: 7,  startCol: 20, text: "   .###.   .###.   " },
        { row: 8,  startCol: 20, text: " .#01@98#.#89@10#. " },
        { row: 9,  startCol: 20, text: "(@2L6O5V*+*E9L2O@) " },
        { row: 10, startCol: 20, text: " #18%0+✦◈✧◈✦+0%81# " },
        { row: 11, startCol: 20, text: " (#9&2+⋆@*@⋆+2&9#) " },
        { row: 12, startCol: 20, text: "  \\#60+*8@8*+06#/  " },
        { row: 13, startCol: 20, text: "   \\#19=+✦+=91#/   " },
        { row: 14, startCol: 20, text: "    \\*52+++25*/    " },
        { row: 15, startCol: 20, text: "     \\#8+*+8#/     " },
        { row: 16, startCol: 20, text: "      \\*0@0*/      " },
        { row: 17, startCol: 20, text: "        \\✦/        " }
    ];

    const ENVELOPE_MOTES = [
        { x: 14, y: 24, ch: "·", size: 12, opacity: 0.45, dx: 6, dy: -12, dur: 8.5, delay: 0.1 },
        { x: 86, y: 22, ch: "*", size: 13, opacity: 0.52, dx: -7, dy: -14, dur: 9.8, delay: 0.2 },
        { x: 9, y: 54, ch: "✦", size: 9, opacity: 0.48, dx: 5, dy: -10, dur: 11.2, delay: 0.35 },
        { x: 91, y: 52, ch: "·", size: 14, opacity: 0.42, dx: -5, dy: -13, dur: 10.4, delay: 0.15 },
        { x: 20, y: 78, ch: "+", size: 11, opacity: 0.38, dx: 6, dy: -11, dur: 12.0, delay: 0.4 },
        { x: 80, y: 79, ch: "✦", size: 9, opacity: 0.44, dx: -6, dy: -10, dur: 10.8, delay: 0.3 },
        { x: 30, y: 15, ch: "·", size: 11, opacity: 0.36, dx: 4, dy: -9, dur: 9.2, delay: 0.25 },
        { x: 70, y: 16, ch: "·", size: 11, opacity: 0.38, dx: -4, dy: -9, dur: 9.6, delay: 0.45 },
        { x: 48, y: 11, ch: "°", size: 10, opacity: 0.32, dx: 5, dy: -8, dur: 11.6, delay: 0.5 },
        { x: 52, y: 88, ch: "·", size: 12, opacity: 0.34, dx: -5, dy: -10, dur: 10.2, delay: 0.35 }
    ];

    const ENVELOPE_EMBERS = [
        { x: 34, y: 92, ch: "·", size: 11, opacity: 0.72, dx: -14, dy: -82, dur: 3.1, delay: 0.45, color: "#f6b7ca" },
        { x: 42, y: 96, ch: "*", size: 10, opacity: 0.84, dx: -8, dy: -98, dur: 3.4, delay: 0.72, color: "#ffd8e5" },
        { x: 50, y: 94, ch: "✦", size: 9, opacity: 0.9, dx: 2, dy: -116, dur: 3.6, delay: 0.56, color: "#fff0f5" },
        { x: 58, y: 96, ch: "·", size: 12, opacity: 0.74, dx: 10, dy: -92, dur: 3.2, delay: 0.88, color: "#f2a2bc" },
        { x: 66, y: 92, ch: "°", size: 9, opacity: 0.68, dx: 16, dy: -78, dur: 3.5, delay: 1.05, color: "#e67496" },
        { x: 46, y: 90, ch: "·", size: 10, opacity: 0.76, dx: -12, dy: -108, dur: 3.8, delay: 1.25, color: "#ffd4e3" },
        { x: 54, y: 90, ch: "+", size: 9, opacity: 0.72, dx: 12, dy: -104, dur: 3.7, delay: 1.48, color: "#f0a1b7" },
        { x: 39, y: 94, ch: "✦", size: 8, opacity: 0.64, dx: -18, dy: -86, dur: 4.0, delay: 1.82, color: "#ffe6ef" },
        { x: 62, y: 94, ch: "*", size: 9, opacity: 0.68, dx: 18, dy: -88, dur: 3.9, delay: 2.08, color: "#f6b7ca" },
        { x: 50, y: 96, ch: "·", size: 11, opacity: 0.78, dx: -4, dy: -124, dur: 4.1, delay: 2.35, color: "#ffebf2" }
    ];

    const envelopeScene = document.querySelector("#envelopeScene");
    const envelopeMotes = document.querySelector("#envelopeMotes");
    const envelopeAura = document.querySelector("#envelopeAura");
    const envelopeTrigger = document.querySelector("#envelopeTrigger");
    const envelopeFlap = document.querySelector("#envelopeFlap");
    const envelopeFlapGrid = document.querySelector("#envelopeFlapGrid");
    const envelopeEmbers = document.querySelector("#envelopeEmbers");
    const envelopeInnerCode = document.querySelector("#envelopeInnerCode");
    const envelopeFrame = document.querySelector("#envelopeFrame");
    const envelopeHeart = document.querySelector("#envelopeHeart");
    const envelopeHint = document.querySelector("#envelopeHint");
    const envelopeIntrigue = document.querySelector("#envelopeIntrigue");
    const ENVELOPE_INTRIGUE_TEXT = "Цікаво, що ж там?";

    const envelopeState = {
        built: false,
        isShown: false,
        isReady: false,
        isOpening: false,
        isOpened: false,
        timers: [],
        revealRaf: null,
        revealStartTime: 0,
        revealPausedAt: 0,
        revealCursor: 0,
        resumeReveal: null,
        allCharNodes: [],
        revealBuckets: [],
        moteNodes: [],
        emberNodes: [],
        moteAnims: [],
        emberAnims: [],
        tiltRaf: null,
        targetTiltX: 0,
        targetTiltY: 0,
        currentTiltX: 0,
        currentTiltY: 0
    };

    function stopEnvelopeRevealLoop() {
        if (envelopeState.revealRaf !== null) {
            window.cancelAnimationFrame(envelopeState.revealRaf);
            envelopeState.revealRaf = null;
        }
    }

    function scheduleEnvelopeTimer(callback, delay) {
        const id = window.setTimeout(() => {
            envelopeState.timers = envelopeState.timers.filter((timerId) => timerId !== id);
            callback();
        }, delay);
        envelopeState.timers.push(id);
        return id;
    }

    function clearEnvelopeTimers() {
        envelopeState.timers.forEach((id) => window.clearTimeout(id));
        envelopeState.timers = [];
    }

    // Вычисление точной геометрии верхнего и нижнего треугольных сгибов (57×23)
    function getFlapHalfOffset(row) {
        // row 0 -> col 0 и 56; row 11 -> col 28 (острый носик клапана)
        return Math.round((row / ENV_APEX_ROW) * ENV_CENTER_COL);
    }

    function getLowerFoldLeftCol(row) {
        // row 12..21 -> раскрываются от центра (25..2) вниз к нижним углам
        return Math.max(1, Math.round(((ENV_ROWS - 1 - row) / (ENV_ROWS - 1 - ENV_APEX_ROW)) * (ENV_CENTER_COL - 3)));
    }

    function createEnvCharSpan(ch, row, col, cls, delay) {
        const span = document.createElement("span");
        span.className = cls;
        span.textContent = ch;
        span.style.gridRow = String(row + 1);
        span.style.gridColumn = String(col + 1);
        envelopeState.allCharNodes.push(span);
        envelopeState._pendingReveal.push({ el: span, delay });
        return span;
    }

    function buildEnvelopeDOM() {
        if (envelopeState.built || !envelopeFrame || !envelopeFlapGrid || !envelopeHeart || !envelopeMotes) {
            return;
        }

        envelopeState.allCharNodes = [];
        envelopeState._pendingReveal = [];
        const frameFragment = document.createDocumentFragment();
        const flapFragment = document.createDocumentFragment();

        for (let row = 0; row < ENV_ROWS; row++) {
            for (let col = 0; col < ENV_COLS; col++) {
                const distFromCenter = Math.abs(col - ENV_CENTER_COL);
                const isTop = row === 0;
                const isBottom = row === ENV_ROWS - 1;
                const isLeft = col === 0;
                const isRight = col === ENV_COLS - 1;
                const isCorner = (isTop || isBottom) && (isLeft || isRight);

                // 1. ВНЕШНЯЯ НЕПОДВИЖНАЯ РАМКА (всегда остаётся в #envelopeFrame)
                if (isCorner) {
                    const cornerCh = isTop
                        ? (isLeft ? "╔" : "╗")
                        : (isLeft ? "╚" : "╝");
                    frameFragment.appendChild(
                        createEnvCharSpan(cornerCh, row, col, "env-ch env-ch--border env-ch--seed", 260 + row * 12)
                    );
                    continue;
                }

                if (isTop) {
                    let ch = "═";
                    if (col === ENV_CENTER_COL) {
                        ch = "◈";
                    } else if (distFromCenter % 8 === 0) {
                        ch = "┼";
                    } else if (distFromCenter % 4 === 0) {
                        ch = (col % 8 === 0) ? "1" : "0";
                    }
                    const cls = ch === "◈" ? "env-ch env-ch--code-accent env-ch--h" : "env-ch env-ch--border env-ch--h";
                    frameFragment.appendChild(createEnvCharSpan(ch, row, col, cls, 380 + distFromCenter * 15));
                    continue;
                }

                if (isBottom) {
                    let ch = "═";
                    if (col === ENV_CENTER_COL) {
                        ch = "✦";
                    } else if (distFromCenter % 7 === 0) {
                        ch = "+";
                    } else if (distFromCenter % 5 === 0) {
                        ch = (col % 2 === 0) ? "0" : "1";
                    }
                    const cls = ch === "✦" ? "env-ch env-ch--code-accent env-ch--h" : "env-ch env-ch--border env-ch--h";
                    frameFragment.appendChild(createEnvCharSpan(ch, row, col, cls, 880 + (ENV_CENTER_COL - distFromCenter) * 15));
                    continue;
                }

                if (isLeft || isRight) {
                    let ch = "║";
                    if (row === ENV_APEX_ROW) {
                        ch = "◈";
                    } else if (row % 5 === 0) {
                        ch = "+";
                    } else if (row % 3 === 0) {
                        ch = isLeft ? "{" : "}";
                    }
                    const cls = ch === "◈" ? "env-ch env-ch--seed" : "env-ch env-ch--border";
                    frameFragment.appendChild(createEnvCharSpan(ch, row, col, cls, 480 + row * 32));
                    continue;
                }

                // 2. ВЕРХНИЙ ПОДВИЖНЫЙ 3D-КЛАПАН (СТРОГО внутри перевёрнутого треугольника row 1..11)
                if (row >= 1 && row <= ENV_APEX_ROW) {
                    const leftEdge = getFlapHalfOffset(row);
                    const rightEdge = ENV_COLS - 1 - leftEdge;

                    if (col >= leftEdge && col <= rightEdge) {
                        const isEdge = col === leftEdge || col === rightEdge || (row === ENV_APEX_ROW && Math.abs(col - ENV_CENTER_COL) <= 1);
                        const edgeDist = Math.min(col - leftEdge, rightEdge - col);

                        let ch;
                        let cls;
                        if (row === ENV_APEX_ROW && col === ENV_CENTER_COL) {
                            ch = "✦";
                            cls = "env-ch env-ch--code-accent";
                        } else if (col === leftEdge) {
                            ch = row % 3 === 0 ? "◈" : "\\";
                            cls = "env-ch env-ch--flap-edge";
                        } else if (col === rightEdge) {
                            ch = row % 3 === 0 ? "◈" : "/";
                            cls = "env-ch env-ch--flap-edge";
                        } else if (edgeDist === 1) {
                            // Чистый 1-символьный зазор вдоль диагонали для мгновенной читаемости клапана
                            ch = " ";
                        } else if (edgeDist === 2 && col > leftEdge + 1 && col < rightEdge - 1) {
                            ch = col < ENV_CENTER_COL ? "\\" : "/";
                            cls = "env-ch env-ch--flap";
                        } else {
                            // Плотная текстура кода на внутренней поверхности клапана
                            const src = ENV_FLAP_LINES[(row - 1) % ENV_FLAP_LINES.length];
                            ch = src[(col + row * 3) % src.length];
                            if (ch === " ") {
                                ch = ((col + row) % 3 === 0) ? "·" : " ";
                            }
                            if (ch !== " ") {
                                const isAccent = "✦◈*+@#".includes(ch);
                                const isBracket = "{}[]()<>\\/|=".includes(ch);
                                if (isAccent) {
                                    cls = "env-ch env-ch--seed";
                                } else if (isBracket || edgeDist <= 5) {
                                    cls = "env-ch env-ch--flap-code";
                                } else {
                                    cls = "env-ch env-ch--flap-deep";
                                }
                            }
                        }

                        if (ch && ch !== " ") {
                            const delay = 1040 + row * 56 + Math.round(edgeDist * 10);
                            flapFragment.appendChild(createEnvCharSpan(ch, row, col, cls, delay));
                        }
                        // Не дублируем символы клапана в неподвижный слой!
                        continue;
                    }
                }

                // 3. НЕПОДВИЖНОЕ ТЕЛО КОНВЕРТА (боковые треугольники + нижний конвертный сгиб)
                const lowerLeft = getLowerFoldLeftCol(row);
                const lowerRight = ENV_COLS - 1 - lowerLeft;
                const isOnLowerFold = row >= ENV_APEX_ROW + 1 && (col === lowerLeft || col === lowerRight);
                const isNearLowerFold = row >= ENV_APEX_ROW + 1 && (Math.abs(col - lowerLeft) === 1 || Math.abs(col - lowerRight) === 1);
                const isInsideBottomTri = row >= ENV_APEX_ROW + 1 && col > lowerLeft + 1 && col < lowerRight - 1;
                const isNearFlapOuter = row >= 1 && row <= ENV_APEX_ROW && (
                    col === getFlapHalfOffset(row) - 1 || col === ENV_COLS - getFlapHalfOffset(row)
                );
                const srcLine = ENV_BODY_LINES[(row * 2 + (isInsideBottomTri ? 1 : 0)) % ENV_BODY_LINES.length];

                if (isOnLowerFold) {
                    const foldCh = col === lowerLeft ? "/" : "\\";
                    const cls = (row % 4 === 0) ? "env-ch env-ch--flap-edge" : "env-ch env-ch--fold";
                    frameFragment.appendChild(createEnvCharSpan(foldCh, row, col, cls, 1280 + (row - ENV_APEX_ROW) * 48));
                } else if (isNearLowerFold || isNearFlapOuter) {
                    // Чёткий 1-символьный контурный просвет вдоль линий сгиба конверта
                    continue;
                } else if (isInsideBottomTri) {
                    // Нижний треугольник: чуть ярче, чтобы читалась классическая объёмная геометрия
                    const raw = srcLine[(col + row * 5) % srcLine.length];
                    const ch = raw === " " ? (((col + row) % 2 === 0) ? "·" : " ") : raw;
                    if (ch !== " ") {
                        const nearEdge = Math.min(col - lowerLeft, lowerRight - col) <= 3;
                        const cls = nearEdge
                            ? "env-ch env-ch--fold"
                            : ("0123456789@#&%*+=".includes(ch) ? "env-ch env-ch--body-mid" : "env-ch env-ch--body-code");
                        frameFragment.appendChild(createEnvCharSpan(ch, row, col, cls, 1340 + (ENV_ROWS - row) * 28 + Math.round(distFromCenter * 8)));
                    }
                } else {
                    // Боковые грани: спокойный тёмно-бордовый цифровой код для глубины
                    const raw = srcLine[(col * 2 + row * 3) % srcLine.length];
                    const ch = raw === " " ? " " : raw;
                    if (ch !== " " && (col + row) % 1 === 0) {
                        // Лёгкий контраст, чтобы края клапана и боковых сгибов мгновенно читались
                        const cls = "0123456789{}[]()<>".includes(ch)
                            ? "env-ch env-ch--body-code"
                            : "env-ch env-ch--body-dim";
                        frameFragment.appendChild(createEnvCharSpan(ch, row, col, cls, 740 + row * 32 + Math.round(distFromCenter * 6)));
                    }
                }
            }
        }

        envelopeFrame.replaceChildren(frameFragment);
        envelopeFlapGrid.replaceChildren(flapFragment);

        if (envelopeInnerCode) {
            envelopeInnerCode.textContent = ENV_INNER_CODE_LINES.join("\n");
        }

        if (envelopeEmbers) {
            envelopeState.emberNodes = [];
            const embersFragment = document.createDocumentFragment();
            ENVELOPE_EMBERS.forEach((ember) => {
                const el = document.createElement("span");
                el.className = "envelope-ember";
                el.textContent = ember.ch;
                el.style.left = `${ember.x}%`;
                el.style.top = `${ember.y}%`;
                el.style.fontSize = `${ember.size}px`;
                el.style.setProperty("--ember-color", ember.color);
                envelopeState.emberNodes.push({ el, data: ember });
                embersFragment.appendChild(el);
            });
            envelopeEmbers.replaceChildren(embersFragment);
        }

        const heartFragment = document.createDocumentFragment();
        HEART_ROWS.forEach((entry) => {
            for (let i = 0; i < entry.text.length; i++) {
                const ch = entry.text[i];
                if (ch === " ") {
                    continue;
                }
                const col = entry.startCol + i;
                const dist = Math.hypot((col - ENV_CENTER_COL) * 0.52, (entry.row - 10.6) * 0.95);
                const delay = 1980 + Math.round(dist * 120);

                const span = document.createElement("span");
                if ("✦✧⋆◈".includes(ch)) {
                    span.className = "heart-ch heart-ch--spark";
                } else if ("0123456789LOVElove+@&%=".includes(ch)) {
                    span.className = "heart-ch heart-ch--core";
                } else {
                    span.className = "heart-ch heart-ch--rim";
                }
                span.textContent = ch;
                span.style.gridRow = String(entry.row + 1);
                span.style.gridColumn = String(col + 1);
                envelopeState.allCharNodes.push(span);
                envelopeState._pendingReveal.push({ el: span, delay });
                heartFragment.appendChild(span);
            }
        });
        envelopeHeart.replaceChildren(heartFragment);

        // Группируем символы по временным корзинам (шаг 48 мс), чтобы исключить 2486 одновременных CSS-анимаций
        const bucketMap = new Map();
        const BUCKET_MS = 48;
        for (let i = 0; i < envelopeState._pendingReveal.length; i++) {
            const item = envelopeState._pendingReveal[i];
            const bucketTime = Math.floor(item.delay / BUCKET_MS) * BUCKET_MS;
            let list = bucketMap.get(bucketTime);
            if (!list) {
                list = [];
                bucketMap.set(bucketTime, list);
            }
            list.push(item.el);
        }
        envelopeState.revealBuckets = Array.from(bucketMap.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([time, nodes]) => ({ time, nodes }));
        envelopeState._pendingReveal = null;

        envelopeState.moteNodes = [];
        const motesFragment = document.createDocumentFragment();
        ENVELOPE_MOTES.forEach((mote) => {
            const el = document.createElement("span");
            el.className = "envelope-mote";
            el.textContent = mote.ch;
            el.style.left = `${mote.x}%`;
            el.style.top = `${mote.y}%`;
            el.style.fontSize = `${mote.size}px`;
            el.style.setProperty("--mote-opacity", String(mote.opacity));
            el.style.setProperty("--mote-delay", `${mote.delay}s`);
            envelopeState.moteNodes.push({ el, data: mote });
            motesFragment.appendChild(el);
        });
        envelopeMotes.replaceChildren(motesFragment);

        if (envelopeIntrigue) {
            const intrigueFrag = document.createDocumentFragment();
            Array.from(ENVELOPE_INTRIGUE_TEXT).forEach((ch, idx) => {
                const span = document.createElement("span");
                if (ch === " ") {
                    span.className = "envelope-intrigue-ch envelope-intrigue-ch--space";
                    span.textContent = "\u00A0";
                } else {
                    span.className = "envelope-intrigue-ch";
                    span.textContent = ch;
                }
                span.style.setProperty("--ich-delay", `${idx * 48}ms`);
                intrigueFrag.appendChild(span);
            });
            envelopeIntrigue.replaceChildren(intrigueFrag);
        }

        envelopeState.built = true;
    }

    function applyEnvelopeTiltFrame() {
        const ease = 0.08;
        envelopeState.currentTiltX += (envelopeState.targetTiltX - envelopeState.currentTiltX) * ease;
        envelopeState.currentTiltY += (envelopeState.targetTiltY - envelopeState.currentTiltY) * ease;

        if (envelopeTrigger) {
            envelopeTrigger.style.setProperty("--tilt-x", `${(envelopeState.currentTiltX * 3.2).toFixed(2)}deg`);
            envelopeTrigger.style.setProperty("--tilt-y", `${(-envelopeState.currentTiltY * 2.6).toFixed(2)}deg`);
            envelopeTrigger.style.setProperty("--shift-x", `${(envelopeState.currentTiltX * 4).toFixed(2)}px`);
            envelopeTrigger.style.setProperty("--shift-y", `${(envelopeState.currentTiltY * 3).toFixed(2)}px`);
        }

        const dx = Math.abs(envelopeState.targetTiltX - envelopeState.currentTiltX);
        const dy = Math.abs(envelopeState.targetTiltY - envelopeState.currentTiltY);

        if (dx > 0.005 || dy > 0.005) {
            envelopeState.tiltRaf = window.requestAnimationFrame(applyEnvelopeTiltFrame);
        } else {
            envelopeState.tiltRaf = null;
        }
    }

    function scheduleEnvelopeTilt() {
        if (
            !finePointerQuery.matches ||
            reducedMotionQuery.matches ||
            !envelopeState.isReady ||
            envelopeState.isOpening ||
            envelopeState.tiltRaf !== null
        ) {
            return;
        }
        envelopeState.tiltRaf = window.requestAnimationFrame(applyEnvelopeTiltFrame);
    }

    function resetEnvelopeTilt() {
        envelopeState.targetTiltX = 0;
        envelopeState.targetTiltY = 0;
        if (envelopeState.tiltRaf !== null) {
            window.cancelAnimationFrame(envelopeState.tiltRaf);
            envelopeState.tiltRaf = null;
        }
        envelopeState.currentTiltX = 0;
        envelopeState.currentTiltY = 0;
        if (envelopeTrigger) {
            envelopeTrigger.style.setProperty("--tilt-x", "0deg");
            envelopeTrigger.style.setProperty("--tilt-y", "0deg");
            envelopeTrigger.style.setProperty("--shift-x", "0px");
            envelopeTrigger.style.setProperty("--shift-y", "0px");
        }
    }

    function revealEnvelopeChars(reduceMotion) {
        stopEnvelopeRevealLoop();
        const buckets = envelopeState.revealBuckets;
        if (!buckets || buckets.length === 0) {
            return;
        }

        if (reduceMotion) {
            for (let i = 0; i < envelopeState.allCharNodes.length; i++) {
                envelopeState.allCharNodes[i].classList.add("is-visible");
            }
            return;
        }

        envelopeState.revealCursor = 0;
        envelopeState.revealStartTime = performance.now();
        envelopeState.revealPausedAt = 0;

        const step = (now) => {
            if (!envelopeState.isShown) {
                envelopeState.revealRaf = null;
                return;
            }
            if (document.hidden) {
                envelopeState.revealPausedAt = now;
                envelopeState.revealRaf = null;
                return;
            }

            const elapsed = now - envelopeState.revealStartTime;
            while (
                envelopeState.revealCursor < buckets.length &&
                buckets[envelopeState.revealCursor].time <= elapsed
            ) {
                const nodes = buckets[envelopeState.revealCursor].nodes;
                for (let j = 0; j < nodes.length; j++) {
                    nodes[j].classList.add("is-visible");
                }
                envelopeState.revealCursor += 1;
            }

            if (envelopeState.revealCursor < buckets.length) {
                envelopeState.revealRaf = window.requestAnimationFrame(step);
            } else {
                envelopeState.revealRaf = null;
                envelopeState.resumeReveal = null;
            }
        };

        envelopeState.resumeReveal = (now) => {
            if (!envelopeState.isShown || envelopeState.revealRaf !== null || envelopeState.revealCursor >= buckets.length) {
                return;
            }
            if (envelopeState.revealPausedAt > 0) {
                envelopeState.revealStartTime += (now - envelopeState.revealPausedAt);
                envelopeState.revealPausedAt = 0;
            }
            envelopeState.revealRaf = window.requestAnimationFrame(step);
        };

        if (document.hidden) {
            envelopeState.revealPausedAt = envelopeState.revealStartTime;
            return;
        }
        envelopeState.revealRaf = window.requestAnimationFrame(step);
    }

    function startEnvelopeScene() {
        if (!envelopeScene || !envelopeTrigger || !envelopeHeart || !envelopeHint || envelopeState.isShown) {
            return;
        }

        buildEnvelopeDOM();
        clearEnvelopeTimers();
        stopEnvelopeRevealLoop();

        envelopeState.isShown = true;
        envelopeState.isReady = false;
        envelopeState.isOpening = false;

        // Очищаем завершённый класс анимации экрана пароля, чтобы не держать старые анимации
        app.classList.remove("is-unlocking");
        app.dataset.scene = "envelope";
        envelopeScene.classList.add("is-active");
        envelopeScene.setAttribute("aria-hidden", "false");

        const reduceMotion = reducedMotionQuery.matches;

        // Запускаем появление частиц, свечения и посимвольного формирования корзинами
        void envelopeScene.offsetWidth;
        scheduleEnvelopeTimer(() => {
            envelopeScene.classList.add("is-motes-visible", "is-aura-visible");
            cancelAnimList(envelopeState.moteAnims);
            if (!reduceMotion && typeof Element.prototype.animate === "function") {
                envelopeState.moteNodes.forEach(({ el, data }) => {
                    const anim = el.animate(
                        [
                            { opacity: +(data.opacity * 0.72).toFixed(3), transform: "translate3d(0, 0, 0)", offset: 0 },
                            { opacity: data.opacity, transform: `translate3d(${data.dx}px, ${data.dy}px, 0)`, offset: 0.5 },
                            { opacity: +(data.opacity * 0.72).toFixed(3), transform: "translate3d(0, 0, 0)", offset: 1 }
                        ],
                        {
                            duration: Math.round(data.dur * 1000),
                            delay: Math.round(data.delay * 1000),
                            iterations: Infinity,
                            easing: "ease-in-out"
                        }
                    );
                    if (document.hidden) {
                        anim.pause();
                    }
                    envelopeState.moteAnims.push(anim);
                });
            }
            revealEnvelopeChars(reduceMotion);
        }, 40);

        const pulseDelay = reduceMotion ? 200 : 3220;
        const intrigueDelay = reduceMotion ? 180 : 3280;
        const hintDelay = reduceMotion ? 260 : 4180;

        scheduleEnvelopeTimer(() => {
            if (!reduceMotion) {
                envelopeHeart.classList.add("is-pulsing");
            }
        }, pulseDelay);

        scheduleEnvelopeTimer(() => {
            if (envelopeIntrigue) {
                envelopeIntrigue.classList.remove("is-fading");
                envelopeIntrigue.classList.add("is-visible");
                envelopeIntrigue.setAttribute("aria-hidden", "false");
            }
        }, intrigueDelay);

        scheduleEnvelopeTimer(() => {
            envelopeHint.classList.add("is-visible");
            envelopeHint.setAttribute("aria-hidden", "false");
            envelopeTrigger.setAttribute("aria-disabled", "false");
            envelopeState.isReady = true;
        }, hintDelay);
    }

    function triggerEnvelopeOpen() {
        if (
            !envelopeState.isReady ||
            envelopeState.isOpening ||
            envelopeState.isOpened ||
            !envelopeTrigger ||
            !envelopeHeart ||
            !envelopeHint ||
            !envelopeAura
        ) {
            return;
        }

        const reduceMotion = reducedMotionQuery.matches;

        envelopeState.isOpening = true;
        envelopeState.isReady = false;
        resetEnvelopeTilt();

        envelopeTrigger.setAttribute("aria-disabled", "true");
        envelopeHint.classList.remove("is-visible");
        envelopeHint.classList.add("is-fading");
        if (envelopeIntrigue) {
            envelopeIntrigue.classList.remove("is-visible");
            envelopeIntrigue.classList.add("is-fading");
            envelopeIntrigue.setAttribute("aria-hidden", "true");
        }

        // Шаг 1: короткий отклик на касание и вспышка сердца-печати
        envelopeTrigger.classList.add("is-tapped");
        envelopeHeart.classList.remove("is-pulsing");
        envelopeHeart.classList.add("is-brightened");

        // Событие начала открытия (совместимость с этапом 3)
        app.dataset.scene = "envelope-opening";
        const openDetail = { from: "envelope", scene: "envelope-opening" };
        document.dispatchEvent(new CustomEvent("fmg:envelope-open", { detail: openDetail }));
        envelopeOpenCallbacks.forEach((callback) => {
            if (typeof callback === "function") {
                callback(openDetail);
            }
        });

        // Шаг 2: плавное раскрытие верхнего клапана и пробуждение внутреннего свечения
        scheduleEnvelopeTimer(() => {
            envelopeTrigger.classList.remove("is-tapped");
            envelopeTrigger.classList.add("is-opening");
            envelopeAura.classList.add("is-surging");
            envelopeHeart.classList.add("is-releasing");
            cancelAnimList(envelopeState.emberAnims);
            if (!reduceMotion && typeof Element.prototype.animate === "function") {
                envelopeState.emberNodes.forEach(({ el, data }) => {
                    const anim = el.animate(
                        [
                            { opacity: 0, transform: "translate3d(0, 14px, 0) scale(0.5)", offset: 0 },
                            { opacity: data.opacity, transform: `translate3d(${(data.dx * 0.3).toFixed(1)}px, -12px, 0) scale(0.95)`, offset: 0.22 },
                            { opacity: +(data.opacity * 0.72).toFixed(3), transform: `translate3d(${(data.dx * 0.8).toFixed(1)}px, ${(data.dy * 0.78).toFixed(1)}px, 0) scale(1)`, offset: 0.72 },
                            { opacity: 0, transform: `translate3d(${data.dx}px, ${data.dy}px, 0) scale(0.72)`, offset: 1 }
                        ],
                        {
                            duration: Math.round(data.dur * 1000),
                            delay: Math.round(data.delay * 1000),
                            iterations: Infinity,
                            easing: "cubic-bezier(0.22, 1, 0.36, 1)"
                        }
                    );
                    if (document.hidden) {
                        anim.pause();
                    }
                    envelopeState.emberAnims.push(anim);
                });
            }
        }, reduceMotion ? 40 : 180);

        // Переводим клапан в задний слой ровно в середине поворота (без анимации z-index в CSS-keyframes)
        scheduleEnvelopeTimer(() => {
            if (envelopeFlap) {
                envelopeFlap.classList.add("is-behind");
            }
        }, reduceMotion ? 60 : 890);

        // Шаг 3: сердце растворяется в свечении открытого конверта
        scheduleEnvelopeTimer(() => {
            envelopeHeart.classList.remove("is-releasing");
            envelopeHeart.classList.add("is-released");
        }, reduceMotion ? 160 : 1180);

        // Шаг 4: клапан полностью открыт, внутренний свет готов к появлению ASCII-розы (этап 5)
        scheduleEnvelopeTimer(() => {
            envelopeState.isOpening = false;
            envelopeState.isOpened = true;

            envelopeTrigger.classList.remove("is-opening");
            envelopeTrigger.classList.add("is-opened");
            app.dataset.scene = "envelope-opened";

            const openedDetail = {
                from: "envelope-opening",
                scene: "envelope-opened",
                readyFor: "rose"
            };
            document.dispatchEvent(new CustomEvent("fmg:envelope-opened", { detail: openedDetail }));
            envelopeOpenedCallbacks.forEach((callback) => {
                if (typeof callback === "function") {
                    callback(openedDetail);
                }
            });
        }, reduceMotion ? 260 : 1960);
    }

    function resetEnvelopeScene() {
        clearEnvelopeTimers();
        stopEnvelopeRevealLoop();
        cancelAnimList(envelopeState.moteAnims);
        cancelAnimList(envelopeState.emberAnims);
        resetEnvelopeTilt();

        envelopeState.isShown = false;
        envelopeState.isReady = false;
        envelopeState.isOpening = false;
        envelopeState.isOpened = false;

        if (!envelopeScene) {
            return;
        }

        envelopeScene.classList.remove("is-active", "is-motes-visible", "is-aura-visible");
        envelopeScene.setAttribute("aria-hidden", "true");

        for (let i = 0; i < envelopeState.allCharNodes.length; i++) {
            envelopeState.allCharNodes[i].classList.remove("is-visible");
        }
        if (envelopeFlap) {
            envelopeFlap.classList.remove("is-behind");
        }
        if (envelopeHeart) {
            envelopeHeart.classList.remove("is-pulsing", "is-brightened", "is-releasing", "is-released");
        }
        if (envelopeAura) {
            envelopeAura.classList.remove("is-surging");
        }
        if (envelopeTrigger) {
            envelopeTrigger.classList.remove("is-tapped", "is-opening", "is-opened", "is-leaving");
            envelopeTrigger.setAttribute("aria-disabled", "true");
        }
        if (envelopeHint) {
            envelopeHint.classList.remove("is-visible", "is-fading");
            envelopeHint.setAttribute("aria-hidden", "true");
        }
        if (envelopeIntrigue) {
            envelopeIntrigue.classList.remove("is-visible", "is-fading");
            envelopeIntrigue.setAttribute("aria-hidden", "true");
        }
    }

    if (envelopeTrigger) {
        envelopeTrigger.addEventListener("pointermove", (event) => {
            if (!finePointerQuery.matches || reducedMotionQuery.matches || !envelopeState.isReady || envelopeState.isOpening) {
                return;
            }
            const rect = envelopeTrigger.getBoundingClientRect();
            const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
            const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
            envelopeState.targetTiltX = Math.max(-1, Math.min(1, nx));
            envelopeState.targetTiltY = Math.max(-1, Math.min(1, ny));
            scheduleEnvelopeTilt();
        }, { passive: true });

        envelopeTrigger.addEventListener("pointerleave", () => {
            if (!envelopeState.isReady || envelopeState.isOpening) {
                return;
            }
            envelopeState.targetTiltX = 0;
            envelopeState.targetTiltY = 0;
            scheduleEnvelopeTilt();
        }, { passive: true });

        envelopeTrigger.addEventListener("click", () => {
            triggerEnvelopeOpen();
        });
    }

    document.addEventListener("fmg:unlocked", () => {
        startEnvelopeScene();
    });

    // =========================================================
    // ЭТАП 5 — ASCII-РОЗА (ОБЪЁМНАЯ 3D-ГЕНЕРАЦИЯ ИЗ СИМВОЛОВ И ЦИФР)
    // =========================================================

    const ROSE_MOTES = [
        { x: 16, y: 16, ch: "✦", size: 11, opacity: 0.68, dx: -7, dy: -14, dur: 7.2, delay: 0.1, color: "#ffd8e5" },
        { x: 84, y: 17, ch: "·", size: 13, opacity: 0.58, dx: 8, dy: -12, dur: 8.2, delay: 0.25, color: "#f6b7ca" },
        { x: 10, y: 36, ch: "✧", size: 11, opacity: 0.52, dx: -6, dy: -10, dur: 9.0, delay: 0.35, color: "#e8789a" },
        { x: 90, y: 34, ch: "*", size: 12, opacity: 0.56, dx: 6, dy: -13, dur: 8.6, delay: 0.2, color: "#ffebf2" },
        { x: 20, y: 55, ch: "°", size: 9, opacity: 0.48, dx: -5, dy: -11, dur: 9.4, delay: 0.45, color: "#f2a2bc" },
        { x: 80, y: 53, ch: "✦", size: 10, opacity: 0.58, dx: 7, dy: -10, dur: 8.8, delay: 0.3, color: "#ffd4e3" },
        { x: 31, y: 10, ch: "⋆", size: 11, opacity: 0.48, dx: -4, dy: -9, dur: 7.8, delay: 0.5, color: "#f6b7ca" },
        { x: 69, y: 11, ch: "·", size: 12, opacity: 0.5, dx: 4, dy: -9, dur: 8.0, delay: 0.4, color: "#ffe6ef" },
        { x: 25, y: 70, ch: "·", size: 10, opacity: 0.44, dx: -5, dy: -8, dur: 9.6, delay: 0.55, color: "#e8789a" },
        { x: 75, y: 69, ch: "+", size: 9, opacity: 0.44, dx: 5, dy: -8, dur: 9.2, delay: 0.6, color: "#f0a1b7" },
        { x: 50, y: 7, ch: "°", size: 10, opacity: 0.54, dx: 2, dy: -10, dur: 10.2, delay: 0.35, color: "#fff0f5" },
        { x: 14, y: 74, ch: "✦", size: 8, opacity: 0.4, dx: -4, dy: -10, dur: 10.6, delay: 0.7, color: "#f6b7ca" },
        { x: 87, y: 74, ch: "◈", size: 8, opacity: 0.36, dx: 4, dy: -9, dur: 10.4, delay: 0.65, color: "#ffd8e5" },
        { x: 40, y: 13, ch: "·", size: 9, opacity: 0.46, dx: -3, dy: -8, dur: 8.9, delay: 0.2, color: "#ffd8e5" },
        { x: 61, y: 12, ch: "✦", size: 8, opacity: 0.5, dx: 3, dy: -9, dur: 8.4, delay: 0.42, color: "#fff0f5" }
    ];

    // Палитры яркости для бархатных лепестков (видимая бордовая фактура в тенях + сияющий блик кромки)
    const ROSE_PETAL_PALETTE = [
        "#48081e", "#5c0c26", "#721030", "#8a163b",
        "#a21d47", "#ba2655", "#cf3464", "#e04675",
        "#ec5d88", "#f3769c", "#f88fae", "#fba8c1",
        "#fcc0d3", "#fed6e3", "#ffe8f0", "#fff6fa"
    ];

    // Палитра для стебля, чашелистиков и резных листьев с прожилками
    const ROSE_LEAF_PALETTE = [
        "#182620", "#22362d", "#2f4a3d", "#3f6250",
        "#517b65", "#67967d", "#80b095", "#9ccab0",
        "#bce1ca", "#def2e6"
    ];

    // Символы шипов и световых искорок
    const ROSE_THORN_PALETTE = [
        "#5c1428", "#7c1c36", "#a12d4d", "#c64c6e", "#e57f9c"
    ];

    // Структурные наборы символов с цифрами 0–9 и спецсимволами пользователя
    const PETAL_SHADE_CHARS = [
        [".", ",", "'", ":", "1", ";"],
        [":", ";", "~", "^", "1", "7", ","],
        ["~", "^", ":", "2", "3", "7", ";", "\""],
        ["0", "1", "2", "3", "4", "5", "7", "=", "+"],
        ["0", "2", "3", "4", "5", "6", "8", "9", "&", "+"],
        ["6", "8", "9", "0", "$", "%", "&", "*", "#"],
        ["@", "#", "$", "%", "8", "9", "*", "+", "°"],
        ["✦", "✧", "⋆", "@", "◈", "°", "#", "*", "8"]
    ];
    const PETAL_RIM_CHARS = ["✦", "✧", "⋆", "*", "°", "@", "#", "8", "9", "0", "~", "^", "◈"];
    const LEAF_BODY_CHARS = [
        [".", ",", ":", ";", "'"],
        [":", ";", "~", "^", "1", "7"],
        ["0", "2", "3", "4", "5", "7", "="],
        ["0", "3", "4", "6", "8", "9", "&", "%"],
        ["$", "%", "&", "8", "9", "*", "+", "#"]
    ];
    const STEM_CHARS = ["1", "0", "7", "|", ":", ";", "(", ")", "◈", "~"];

    // Сетка символов 3D-буфера (высокая чёткость и плотность: ~1,700–2,400 чётких символов и цифр)
    const ROSE_GRID_COLS = 100;
    const ROSE_GRID_ROWS = 74;
    const ROSE_CHAR_ASPECT = 0.62;

    // Параметры непрерывной ботанической спирали Фибоначчи (28 широких округлых лепестков розы)
    const ROSE_PETAL_COUNT = 28;
    const ROSE_GOLDEN_ANGLE = 2.399963229728653;

    // Параметры ярусов не используются напрямую как редкие «лучи», но задают характер кривизны
    const ROSE_RING_SPECS = null;

    const ROSE_COMPLIMENT_LINES = [
        "Це троянда кохання...",
        "Кожна її частинка — це наші незабутні моменти."
    ];

    const roseScene = document.querySelector("#roseScene");
    const roseTheatreDim = document.querySelector("#roseTheatreDim");
    const roseMotes = document.querySelector("#roseMotes");
    const roseStage = document.querySelector("#roseStage");
    const roseCanvas = document.querySelector("#roseCanvas");
    const roseAssembly = document.querySelector("#roseAssembly");
    const roseStem = document.querySelector("#roseStem");
    const roseLeaves = document.querySelector("#roseLeaves");
    const roseHead = document.querySelector("#roseHead");
    const roseCompliment = document.querySelector("#roseCompliment");
    const roseComplimentText = document.querySelector("#roseComplimentText");
    const roseHint = document.querySelector("#roseHint");
    const roseContinueBtn = document.querySelector("#roseContinueBtn");
    const roseBloomLayers = roseHead ? Array.from(roseHead.querySelectorAll(".rose-bloom-state")) : [];

    const roseCtx = roseCanvas && typeof roseCanvas.getContext === "function"
        ? roseCanvas.getContext("2d", { alpha: true })
        : null;

    const roseState = {
        built: false,
        isShown: false,
        isReady: false,
        isTransitioning: false,
        timers: [],
        rafId: null,
        startTime: 0,
        hiddenAt: 0,
        resumeLoop: null,
        lastBloomState: -1,
        canvasWidth: 0,
        canvasHeight: 0,
        dpr: 1,
        cellW: 5,
        cellH: 8,
        offsetX: 0,
        offsetY: 0,
        fontSize: 8,
        fontSpec: '600 8px "Consolas", "Courier New", monospace',
        geo: null,
        zbuf: null,
        cbuf: null,
        kbuf: null,
        pbuf: null,
        lbuf: null,
        sbuf: null,
        buckets: null,
        bucketLens: null,
        charCache: Object.create(null),
        glowSprites: new Map(),
        glowAtlas: null,
        glowAtlasCtx: null,
        glowAtlasCursorX: 0,
        glowAtlasCursorY: 0,
        glowAtlasRowH: 0,
        gradCanvas: null,
        gradCanvasKey: "",
        gradBudKey: -1,
        gradBloomKey: -1,
        needsResize: true,
        moteNodes: [],
        moteAnims: []
    };

    const STEM_CODES = STEM_CHARS.map((ch) => ch.charCodeAt(0));
    const LEAF_BODY_CODES = LEAF_BODY_CHARS.map((row) => row.map((ch) => ch.charCodeAt(0)));
    const SEPAL_CODES = [49, 55, 126, 94, 58, 50]; // 1 7 ~ ^ : 2
    const CORE_SPARK_CODES = [0x2726, 0x2727, 0x25c8, 0x22c6, 64]; // ✦ ✧ ◈ ⋆ @
    const CORE_BODY_CODES = [64, 35, 56, 57, 48, 37, 36]; // @ # 8 9 0 % $
    let _prCol = 0;
    let _prRow = 0;
    let _prZ = 0;
    let _thX = 0;
    let _thY = 0;
    let _thZ = 0;

    function getRoseChar(code) {
        let ch = roseState.charCache[code];
        if (ch === undefined) {
            ch = String.fromCharCode(code);
            roseState.charCache[code] = ch;
        }
        return ch;
    }

    function getRoseGlowSprite(tag, color, blurPx, shadowColor, chCode) {
        const key = `${tag}:${chCode}`;
        let sprite = roseState.glowSprites.get(key);
        if (sprite) {
            return sprite;
        }
        const dpr = roseState.dpr;
        const pad = Math.ceil(blurPx * 1.15 + 1);
        const halfW = Math.ceil(Math.max(roseState.cellW, roseState.fontSize) * 0.62) + pad;
        const halfH = Math.ceil(Math.max(roseState.cellH, roseState.fontSize) * 0.62) + pad;
        const cssW = halfW * 2;
        const cssH = halfH * 2;
        const pxW = Math.max(1, Math.round(cssW * dpr));
        const pxH = Math.max(1, Math.round(cssH * dpr));

        // Единый текстурный атлас (1 текстура на GPU вместо десятков отдельных <canvas>)
        if (!roseState.glowAtlas) {
            const atlas = document.createElement("canvas");
            atlas.width = 1024;
            atlas.height = 1024;
            roseState.glowAtlas = atlas;
            roseState.glowAtlasCtx = atlas.getContext("2d");
            roseState.glowAtlasCursorX = 1;
            roseState.glowAtlasCursorY = 1;
            roseState.glowAtlasRowH = 0;
        }
        const atlas = roseState.glowAtlas;
        const actx = roseState.glowAtlasCtx;
        if (roseState.glowAtlasCursorX + pxW + 2 > atlas.width) {
            roseState.glowAtlasCursorX = 1;
            roseState.glowAtlasCursorY += roseState.glowAtlasRowH + 2;
            roseState.glowAtlasRowH = 0;
        }
        if (actx && roseState.glowAtlasCursorY + pxH + 2 <= atlas.height) {
            const sx = roseState.glowAtlasCursorX;
            const sy = roseState.glowAtlasCursorY;
            roseState.glowAtlasCursorX += pxW + 2;
            if (pxH > roseState.glowAtlasRowH) {
                roseState.glowAtlasRowH = pxH;
            }
            actx.save();
            actx.setTransform(dpr, 0, 0, dpr, sx, sy);
            actx.font = roseState.fontSpec;
            actx.textAlign = "center";
            actx.textBaseline = "middle";
            actx.fillStyle = color;
            actx.shadowColor = shadowColor;
            actx.shadowBlur = blurPx;
            actx.fillText(getRoseChar(chCode), halfW, halfH);
            actx.restore();
            sprite = { canvas: atlas, sx, sy, pxW, pxH, halfW, halfH, cssW, cssH, inAtlas: true };
        } else {
            // Запасной отдельный спрайт при переполнении атласа
            const canvas = document.createElement("canvas");
            canvas.width = pxW;
            canvas.height = pxH;
            const sctx = canvas.getContext("2d");
            if (sctx) {
                sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                sctx.font = roseState.fontSpec;
                sctx.textAlign = "center";
                sctx.textBaseline = "middle";
                sctx.fillStyle = color;
                sctx.shadowColor = shadowColor;
                sctx.shadowBlur = blurPx;
                sctx.fillText(getRoseChar(chCode), halfW, halfH);
            }
            sprite = { canvas, sx: 0, sy: 0, pxW, pxH, halfW, halfH, cssW, cssH, inAtlas: false };
        }
        roseState.glowSprites.set(key, sprite);
        return sprite;
    }

    // Многоразовые буферы координат лепестка (0 аллокаций объектов в цикле рендера)
    const _MAX_PETAL_U = 34;
    const _MAX_PETAL_V = 27;
    const _pgx = new Float32Array(_MAX_PETAL_U * _MAX_PETAL_V);
    const _pgy = new Float32Array(_MAX_PETAL_U * _MAX_PETAL_V);
    const _pgz = new Float32Array(_MAX_PETAL_U * _MAX_PETAL_V);
    const _pgcp = new Float32Array(_MAX_PETAL_U * _MAX_PETAL_V);
    const _vEdgeBaseChars = [58, 59, 46, 44, 124, 39];
    const _structLeftChars = [40, 91, 60, 47, 92];
    const _structRightChars = [41, 93, 62, 92, 47];
    const _petalRimCodes = PETAL_RIM_CHARS.map((ch) => ch.charCodeAt(0));
    const _petalShadeCodes = PETAL_SHADE_CHARS.map((row) => row.map((ch) => ch.charCodeAt(0)));
    const _digitScale0 = [49, 55, 52, 50];
    const _digitScale1 = [50, 51, 53, 52, 55, 48];
    const _digitScale2 = [48, 54, 57, 51, 53, 56];
    const _digitScale3 = [56, 57, 48, 54, 64];

    function scheduleRoseTimer(callback, delay) {
        const id = window.setTimeout(() => {
            roseState.timers = roseState.timers.filter((timerId) => timerId !== id);
            callback();
        }, delay);
        roseState.timers.push(id);
        return id;
    }

    function clearRoseTimers() {
        roseState.timers.forEach((id) => window.clearTimeout(id));
        roseState.timers = [];
    }

    function clamp01(value) {
        return value < 0 ? 0 : (value > 1 ? 1 : value);
    }

    function easeOutCubic(t) {
        const k = 1 - clamp01(t);
        return 1 - k * k * k;
    }

    function easeInOutCubic(t) {
        const x = clamp01(t);
        return x < 0.5
            ? 4 * x * x * x
            : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function roseHash(seed) {
        const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
    }

    // Детерминированное положение центрального стебля (мягкий S-изгиб)
    function getStemCenter(t) {
        // t = 0 у основания (выходит прямо из открытого конверта), t = 1 у чашелистиков под цветком
        const y = -16.4 + t * 18.0;
        const x = Math.sin(t * Math.PI * 1.15 - 0.3) * 0.95 - (1 - t) * 0.18;
        const z = -0.35 + Math.cos(t * Math.PI * 0.9) * 0.38;
        return { x, y, z };
    }

    // Скульптурный широкий округлый лепесток розы (непрерывная золотая спираль)
    function evalPetalPoint(petal, u, v, localBloom) {
        // Широкий округлый профиль садовой розы: узкая чашка -> пышные округлые плечи -> плавная арка верха
        const vEdge = Math.min(1, v * (1.0 - 0.14 * u * u));
        const widthEnv = Math.pow(Math.sin(Math.pow(v, 0.56) * Math.PI * 0.90), 0.52)
            * (0.28 + 0.72 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5))
            * petal.widthScale;

        // Мягкие волны на кромке внешних лепестков + классический отгиб середины края розы
        const ruffle = petal.ruffleAmp * Math.pow(vEdge, 2.0) * (
            Math.sin(u * petal.ruffleFreq + petal.phase) * 0.70 +
            Math.cos(u * (petal.ruffleFreq * 1.5 + 0.7) - petal.phase) * 0.30
        );
        const centerPoint = Math.pow(vEdge, 3.0) * Math.exp(-u * u * 6.5) * (0.16 + 0.46 * localBloom) * petal.frac;

        // Наклон чаши и плавное раскрытие лепестка
        const tilt = petal.tiltClosed + (petal.tiltOpen - petal.tiltClosed) * localBloom;
        const curl = petal.curlClosed + (petal.curlOpen - petal.curlClosed) * localBloom;
        const h = petal.height * (0.76 + 0.24 * localBloom);

        // Выпуклый бокал + изящный загнутый наружу верхний край
        const rBase = petal.baseRadius * (0.58 + 0.42 * localBloom);
        const rCupProfile = Math.sin(Math.pow(vEdge, 0.78) * Math.PI * 0.54);
        const lipRoll = Math.pow(Math.max(0, vEdge - 0.62) / 0.38, 1.85) * curl;

        // Поперечное охватывающее скругление (широкие перекрывающиеся дуги — НЕ иголки и НЕ лучи!)
        const span = petal.halfSpan * (0.86 + 0.22 * localBloom) * widthEnv;
        const thetaLocal = u * span + vEdge * petal.twist * (0.82 + 0.18 * (1 - localBloom));
        const rRaw = rBase + rCupProfile * h * Math.sin(tilt) + lipRoll * 0.85 + centerPoint * 0.42;
        const cupWrap = (1 - Math.cos(u * Math.PI * 0.42)) * petal.cupDepth * (0.30 + 0.70 * (1 - vEdge * 0.35));
        const rFinal = Math.max(0.14, rRaw - cupWrap * (0.65 + 0.35 * (1 - localBloom)));

        // Высота формирует пышный высокий бокал с мягко ниспадающим наружным валиком
        const yLocal =
            petal.yBase +
            vEdge * h * Math.cos(tilt * 0.78) -
            lipRoll * 0.28 +
            ruffle * 0.38 -
            centerPoint * 0.16;

        const worldAngle = petal.angle + thetaLocal;
        const x = Math.sin(worldAngle) * rFinal + ruffle * Math.cos(worldAngle) * 0.36;
        const z = Math.cos(worldAngle) * rFinal - ruffle * Math.sin(worldAngle) * 0.36;

        return { x, y: yLocal, z, widthEnv, lipRoll, centerPoint, ruffle, vEdge };
    }

    // Генерация всех ботанических элементов один раз
    function initRoseGeometry() {
        if (roseState.geo) {
            return roseState.geo;
        }

        // 28 широких перекрывающихся лепестков по истинной спирали золотого угла (137.508°)
        const petals = [];
        for (let i = 0; i < ROSE_PETAL_COUNT; i++) {
            const frac = i / (ROSE_PETAL_COUNT - 1); // 0 = центр бутона, 1 = внешний край
            const s1 = roseHash(i * 3.1 + 1.7);
            const s2 = roseHash(i * 5.3 + 4.2);
            const s3 = roseHash(i * 7.7 + 9.1);
            const angle = i * ROSE_GOLDEN_ANGLE + 0.55 + (s1 - 0.5) * 0.14;

            petals.push({
                index: i,
                frac,
                angle,
                baseRadius: 0.22 + Math.pow(frac, 1.05) * 2.35,
                yBase: -0.95 - frac * 1.15 + Math.pow(frac, 2.0) * 0.35,
                height: (3.25 + Math.pow(frac, 0.85) * 4.55) * (0.94 + s2 * 0.12),
                halfSpan: 0.94 + frac * 0.24,
                widthScale: 0.94 + s3 * 0.12,
                tiltClosed: 0.06 + Math.pow(frac, 1.1) * 0.28,
                tiltOpen: 0.15 + Math.pow(frac, 0.95) * 0.92,
                cupDepth: 0.42 + frac * 0.68,
                curlClosed: 0.08 + frac * 0.20,
                curlOpen: 0.22 + Math.pow(frac, 1.15) * 1.38,
                twist: 0.88 * (1 - frac * 0.72),
                ruffleAmp: 0.06 + Math.pow(frac, 1.42) * 0.34,
                ruffleFreq: 2.8 + frac * 1.7,
                phase: s1 * Math.PI * 2,
                seed: (i + 1) * 0.43,
                // Внешние лепестки раскрываются чуть раньше внутренних, как у живой розы
                bloomStart: (1 - frac) * 0.34,
                bloomEnd: 0.74 + (1 - frac) * 0.26,
                uSteps: Math.round(18 + frac * 14),
                vSteps: Math.round(15 + frac * 10),
                layerBoost: (1 - frac) * 0.14 - frac * 0.08
            });
        }

        // Плотное сияющее спиральное ядро в самом центре цветка
        const corePoints = [];
        const coreCount = 180;
        for (let i = 0; i < coreCount; i++) {
            const frac = i / coreCount;
            const spiralAngle = i * ROSE_GOLDEN_ANGLE;
            const rad = 0.04 + Math.pow(frac, 0.72) * 0.92;
            const y = 1.95 - frac * 1.45 + Math.sin(spiralAngle * 2.0) * 0.08;
            corePoints.push({
                x: Math.sin(spiralAngle) * rad,
                y,
                z: Math.cos(spiralAngle) * rad,
                frac,
                spiralAngle,
                seed: roseHash(i * 1.37 + 9.2)
            });
        }

        // Стебель (3D цилиндр с мягким S-изгибом и продольным градиентом)
        const stemPoints = [];
        const stemRings = 62;
        const stemSides = 12;
        for (let i = 0; i <= stemRings; i++) {
            const t = i / stemRings;
            const c = getStemCenter(t);
            // Стебель слегка толще у основания чашелистиков
            const radius = 0.62 + (1 - t) * 0.14 + Math.pow(Math.max(0, t - 0.80) / 0.20, 1.5) * 0.56;
            for (let j = 0; j < stemSides; j++) {
                const a = (j / stemSides) * Math.PI * 2;
                stemPoints.push({
                    x: c.x + Math.sin(a) * radius,
                    y: c.y,
                    z: c.z + Math.cos(a) * radius,
                    nx: Math.sin(a),
                    nz: Math.cos(a),
                    t,
                    a
                });
            }
        }

        // 3 изящных изогнутых шипа
        const thornSpecs = [
            { t: 0.72, dir: 1, len: 1.55, curve: 0.55 },
            { t: 0.44, dir: -1, len: 1.65, curve: -0.60 },
            { t: 0.20, dir: 1, len: 1.45, curve: 0.50 }
        ];
        const thornPoints = [];
        thornSpecs.forEach((ts) => {
            const base = getStemCenter(ts.t);
            for (let i = 0; i <= 10; i++) {
                const u = i / 10;
                const w = (1 - u) * 0.42;
                for (let s = -1; s <= 1; s++) {
                    thornPoints.push({
                        x: base.x + ts.dir * (0.62 + u * ts.len),
                        y: base.y + Math.pow(u, 1.5) * 0.36 + s * w * 0.55,
                        z: base.z + 0.18 + Math.abs(ts.curve) * 0.12 * u,
                        t: ts.t,
                        u,
                        dir: ts.dir
                    });
                }
            }
        });

        // Чашелистики (5 изящных заострённых лепестков чашечки, обнимающих низ бутона)
        const sepalPoints = [];
        const sepalCount = 5;
        const receptacleTop = getStemCenter(1.0);
        for (let i = 0; i < sepalCount; i++) {
            const baseAngle = (i / sepalCount) * Math.PI * 2 + 0.42;
            const len = 4.2 + (i % 2) * 0.45;
            for (let vi = 0; vi <= 18; vi++) {
                const v = vi / 18;
                const width = Math.sin(Math.pow(v, 0.52) * Math.PI) * (1.12 - 0.56 * v);
                for (let ui = -5; ui <= 5; ui++) {
                    const u = ui / 5;
                    const r = 0.65 + Math.pow(v, 0.88) * len;
                    const droop = -Math.pow(v, 1.25) * 1.85 + Math.sin(v * Math.PI * 1.05) * 0.72;
                    const ang = baseAngle + u * (width / Math.max(1.3, r));
                    const isEdge = Math.abs(u) > 0.82;
                    const isVein = Math.abs(u) < 0.18;
                    sepalPoints.push({
                        x: receptacleTop.x + Math.sin(ang) * r,
                        y: receptacleTop.y + 0.4 + droop,
                        z: receptacleTop.z + Math.cos(ang) * r,
                        u,
                        v,
                        isEdge,
                        isVein,
                        dir: Math.sin(ang) >= 0 ? 1 : -1
                    });
                }
            }
        }

        // Функция генерации детализированного резного листа с прожилками и черешком
        function buildLeaflet(opts) {
            const pts = [];
            const node = getStemCenter(opts.stemT);
            const stepsV = opts.stepsV || 32;
            const stepsU = opts.stepsU || 14;
            const dir = opts.side;

            // Короткий черешок
            for (let i = 0; i <= 8; i++) {
                const p = i / 8;
                pts.push({
                    x: node.x + dir * (0.52 + p * opts.petioleLen),
                    y: node.y + p * opts.petioleRise,
                    z: node.z + 0.1 + p * opts.petioleZ,
                    side: dir,
                    u: 0,
                    v: 0,
                    stemT: opts.stemT,
                    isPetiole: true,
                    isVein: true,
                    isEdge: false,
                    grow: p * 0.22
                });
            }

            const ax = node.x + dir * (0.52 + opts.petioleLen);
            const ay = node.y + opts.petioleRise;
            const az = node.z + 0.1 + opts.petioleZ;

            for (let vi = 0; vi <= stepsV; vi++) {
                const v = vi / stepsV;
                // Классическая яйцевидно-заострённая форма листа розы + зубчатый край
                const tooth = v > 0.1 && v < 0.94 ? (Math.sin(v * Math.PI * 15) * 0.085) : 0;
                const env = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.98) * (1.0 - 0.18 * v * v);
                const halfW = Math.max(0.08, opts.width * (env + Math.max(0, tooth)));

                // Центральная ось листа с плавным изгибом
                const arch = Math.sin(v * Math.PI * 0.85) * opts.archY - Math.pow(v, 1.9) * opts.droopY;
                const cx = Math.cos(opts.pitch) * v * opts.length;
                const cy = Math.sin(opts.pitch) * v * opts.length + arch;
                const cz = Math.sin(v * Math.PI * 0.9) * opts.archZ + opts.baseZOffset * v;

                // Направление нормали ширины
                const perpX = -Math.sin(opts.pitch) * 0.48;
                const perpY = Math.cos(opts.pitch) * 0.88;
                const uCount = Math.max(1, Math.round(stepsU * Math.max(0.2, env)));

                for (let ui = -uCount; ui <= uCount; ui++) {
                    const u = ui / uCount;
                    // Лёгкая складка-лодочка вдоль центральной жилки
                    const foldZ = Math.abs(u) * 0.42 * env;
                    const waveY = Math.sin(u * 2.5 + v * 6.0) * 0.06;

                    const lx = cx + perpX * u * halfW;
                    const ly = cy + perpY * u * halfW + waveY;
                    const lz = cz + foldZ;

                    // Поворот по yaw листа
                    const rx = dir * (lx * Math.cos(opts.yaw) - lz * Math.sin(opts.yaw));
                    const rz = lx * Math.sin(opts.yaw) + lz * Math.cos(opts.yaw);

                    const absU = Math.abs(u);
                    const isEdge = absU > 0.86;
                    const isMidrib = absU < 0.11;
                    // Диагональные боковые прожилки
                    const veinWave = Math.abs(Math.sin((v * 7.5 - absU * 2.1) * Math.PI));
                    const isLateralVein = !isEdge && absU > 0.14 && absU < 0.84 && veinWave < 0.17;

                    pts.push({
                        x: ax + rx,
                        y: ay + ly,
                        z: az + rz,
                        side: dir,
                        u,
                        v,
                        stemT: opts.stemT,
                        isPetiole: false,
                        isEdge,
                        isMidrib,
                        isVein: isMidrib || isLateralVein,
                        grow: 0.2 + v * 0.8,
                        toothSign: Math.sin(v * Math.PI * 15) >= 0 ? 1 : -1
                    });
                }
            }

            return pts;
        }

        const leafPoints = [
            // Главный левый лист (крупный, дугообразный, чисто отделён от конверта и головки розы)
            ...buildLeaflet({
                stemT: 0.56,
                side: -1,
                petioleLen: 1.15,
                petioleRise: 0.28,
                petioleZ: 0.25,
                length: 10.2,
                width: 3.1,
                pitch: 0.22,
                yaw: 0.16,
                archY: 1.35,
                droopY: 2.05,
                archZ: 0.8,
                baseZOffset: 0.5,
                stepsV: 30,
                stepsU: 12
            }),
            // Верхний малый левый листочек (сложный лист розы)
            ...buildLeaflet({
                stemT: 0.65,
                side: -1,
                petioleLen: 0.9,
                petioleRise: 0.55,
                petioleZ: -0.35,
                length: 5.5,
                width: 1.85,
                pitch: 0.56,
                yaw: -0.22,
                archY: 0.65,
                droopY: 0.55,
                archZ: 0.45,
                baseZOffset: -0.3,
                stepsV: 20,
                stepsU: 8
            }),
            // Главный правый лист (крупный, изящно раскрытый вправо-вверх)
            ...buildLeaflet({
                stemT: 0.49,
                side: 1,
                petioleLen: 1.2,
                petioleRise: 0.35,
                petioleZ: 0.3,
                length: 10.2,
                width: 3.1,
                pitch: 0.36,
                yaw: -0.15,
                archY: 1.25,
                droopY: 1.45,
                archZ: 0.95,
                baseZOffset: 0.65,
                stepsV: 30,
                stepsU: 12
            }),
            // Нижний малый правый листочек (чисто над границей открытого конверта)
            ...buildLeaflet({
                stemT: 0.48,
                side: 1,
                petioleLen: 0.85,
                petioleRise: 0.14,
                petioleZ: -0.3,
                length: 5.5,
                width: 1.82,
                pitch: 0.14,
                yaw: 0.22,
                archY: 0.65,
                droopY: 0.65,
                archZ: 0.4,
                baseZOffset: -0.15,
                stepsV: 20,
                stepsU: 8
            })
        ];

        const cellTotal = ROSE_GRID_COLS * ROSE_GRID_ROWS;
        roseState.zbuf = new Float32Array(cellTotal);
        roseState.cbuf = new Uint8Array(cellTotal);   // индекс цвета в палитре
        roseState.kbuf = new Uint8Array(cellTotal);   // тип: 0=пусто, 1=лепесток, 2=лист/чашелистик/стебель, 3=шип, 4=искра ядра
        roseState.pbuf = new Uint16Array(cellTotal);  // код символа (или индекс в строке)

        roseState.geo = {
            petals,
            corePoints,
            stemPoints,
            thornPoints,
            sepalPoints,
            leafPoints
        };
        return roseState.geo;
    }

    // Выбор структурного символа (цифры, скобки, штрихи, искры) по наклону и свету
    function pickPetalChar(u, v, lum, slopeX, slopeY, seed, timeSec, isRim, isSpark) {
        if (isSpark) {
            const sparklePhase = Math.sin(timeSec * 3.1 + seed * 19.0);
            if (sparklePhase > 0.55) {
                return 0x2726; // ✦
            }
            if (sparklePhase > 0.05) {
                return 0x2727; // ✧
            }
            return (Math.floor(seed * 7) % 2 === 0) ? 0x22c6 : 0x25c8; // ⋆ или ◈
        }

        if (isRim) {
            const idx = Math.abs(Math.floor(u * 6.5 + seed * 13 + Math.sin(timeSec * 1.4 + seed * 8) * 1.1)) % _petalRimCodes.length;
            return _petalRimCodes[idx];
        }

        // На боковых кромках — настоящие структурные дуги/скобки по углу наклона поверхности
        const absU = Math.abs(u);
        if (absU > 0.86) {
            if (slopeY < -0.35) {
                return u < 0 ? 40 : 41; // ( )
            }
            if (Math.abs(slopeX) > Math.abs(slopeY) * 1.25) {
                return u < 0 ? 123 : 125; // { }
            }
            return (slopeX * u > 0) ? 47 : 92; // / или \
        }

        if (v < 0.16 && lum < 0.25) {
            return _vEdgeBaseChars[Math.abs(Math.floor(u * 7 + seed * 17)) % 6];
        }

        // Гармоническое волновое поле для цифр 0–9, повторяющее изгиб прожилок лепестка
        const veinField = Math.sin(u * 7.8 + v * 9.5 + seed * 4.2) + Math.cos(u * 4.2 - v * 13.0 + seed * 2.1);
        const digitChance = lum > 0.22 && lum < 0.86;
        if (digitChance && veinField > -0.25) {
            // Структурный подбор цифр от тёмных (1,7,4) к плотным светлым (8,9,0,6)
            const digitScale = lum < 0.36 ? _digitScale0 : (lum < 0.56 ? _digitScale1 : (lum < 0.74 ? _digitScale2 : _digitScale3));
            const dIdx = Math.abs(Math.floor(v * 11.0 + u * 5.0 + seed * 23.0)) % digitScale.length;
            return digitScale[dIdx];
        }

        // Скобки и диагонали в средних тонах для живого объёма складок
        if (absU > 0.56 && lum > 0.26 && lum < 0.68 && Math.abs(veinField) > 0.82) {
            const structSet = u < 0 ? _structLeftChars : _structRightChars;
            return structSet[Math.abs(Math.floor(v * 9 + seed * 11)) % 5];
        }

        const band = Math.max(0, Math.min(_petalShadeCodes.length - 1, Math.floor(lum * _petalShadeCodes.length)));
        const row = _petalShadeCodes[band];
        const chIdx = Math.abs(Math.floor(u * 13 + v * 17 + seed * 31)) % row.length;
        return row[chIdx];
    }

    function updateRoseCanvasSize() {
        if (!roseCanvas || !roseStage || !roseCtx) {
            return;
        }
        const rect = roseStage.getBoundingClientRect();
        const width = Math.max(240, Math.round(rect.width));
        const height = Math.max(260, Math.round(rect.height));
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

        if (width === roseState.canvasWidth && height === roseState.canvasHeight && dpr === roseState.dpr) {
            return;
        }

        roseState.canvasWidth = width;
        roseState.canvasHeight = height;
        roseState.dpr = dpr;

        roseCanvas.width = Math.round(width * dpr);
        roseCanvas.height = Math.round(height * dpr);
        roseCanvas.style.width = `${width}px`;
        roseCanvas.style.height = `${height}px`;

        // Вписываем сетку символов с сохранением естественных пропорций роз
        const cellWByWidth = width / ROSE_GRID_COLS;
        const cellHByWidth = cellWByWidth / ROSE_CHAR_ASPECT;
        const cellHByHeight = height / ROSE_GRID_ROWS;

        const cellH = Math.min(cellHByWidth, cellHByHeight);
        const cellW = cellH * ROSE_CHAR_ASPECT;

        roseState.cellW = cellW;
        roseState.cellH = cellH;
        roseState.offsetX = (width - ROSE_GRID_COLS * cellW) * 0.5;
        roseState.offsetY = (height - ROSE_GRID_ROWS * cellH) * 0.5;
        roseState.fontSize = Math.max(4.4, cellH * 0.96);
        roseState.fontSpec = `600 ${roseState.fontSize.toFixed(2)}px "Consolas", "Courier New", monospace`;

        const cacheKey = `${roseState.fontSpec}|${dpr}`;
        if (roseState.gradCanvasKey !== cacheKey) {
            roseState.gradCanvasKey = cacheKey;
            roseState.gradCanvas = null;
            roseState.gradBudKey = -1;
            roseState.gradBloomKey = -1;
            roseState.glowSprites.clear();
            if (roseState.glowAtlasCtx && roseState.glowAtlas) {
                roseState.glowAtlasCtx.setTransform(1, 0, 0, 1, 0, 0);
                roseState.glowAtlasCtx.clearRect(0, 0, roseState.glowAtlas.width, roseState.glowAtlas.height);
                roseState.glowAtlasCursorX = 1;
                roseState.glowAtlasCursorY = 1;
                roseState.glowAtlasRowH = 0;
            }
        }
    }

    function ensureRoseBuckets() {
        if (roseState.buckets) {
            return;
        }
        const total = ROSE_GRID_COLS * ROSE_GRID_ROWS;
        // 32 корзины: [0..9] листья, [10..14] шипы, [15..30] лепестки, [31] искры
        roseState.buckets = new Array(32);
        for (let i = 0; i < 32; i++) {
            roseState.buckets[i] = new Int16Array(total);
        }
        roseState.bucketLens = new Int16Array(32);
    }

    function renderRoseFrame(elapsedSec, reduceMotion) {
        if (!roseCtx || !roseState.geo || !roseState.zbuf) {
            return;
        }

        if (roseState.needsResize) {
            updateRoseCanvasSize();
            roseState.needsResize = false;
        }
        const { canvasWidth, canvasHeight, dpr, cellW, cellH, offsetX, offsetY, fontSpec, geo } = roseState;
        if (!canvasWidth || !canvasHeight) {
            return;
        }

        const zbuf = roseState.zbuf;
        const cbuf = roseState.cbuf;
        const kbuf = roseState.kbuf;
        const pbuf = roseState.pbuf;
        zbuf.fill(-1e9);
        kbuf.fill(0);

        // Временные фазы (полностью совпадают с прежними 5 фазами анимации)
        const stemProgress = reduceMotion ? 1 : easeOutCubic((elapsedSec - 0.08) / 1.80);
        const leafLeftProgress = reduceMotion ? 1 : easeOutCubic((elapsedSec - 1.10) / 0.95);
        const leafRightProgress = reduceMotion ? 1 : easeOutCubic((elapsedSec - 1.48) / 0.95);
        const calyxProgress = reduceMotion ? 1 : easeOutCubic((elapsedSec - 1.56) / 0.72);
        const budAppear = reduceMotion ? 1 : easeOutCubic((elapsedSec - 2.00) / 0.85);
        const bloomGlobal = reduceMotion ? 1 : easeInOutCubic((elapsedSec - 2.65) / 3.05);

        // Театральное затемнение окружающего фона: 0 во время стебля -> мягкое на бутоне -> пик при полном раскрытии
        if (roseTheatreDim) {
            const dimBud = reduceMotion ? 1 : easeInOutCubic((elapsedSec - 1.95) / 1.15);
            const dimBloom = reduceMotion ? 1 : easeInOutCubic((elapsedSec - 2.75) / 3.15);
            const targetDim = Math.min(0.84, dimBud * 0.28 + dimBloom * 0.56);
            roseTheatreDim.style.setProperty("--rose-dim", targetDim.toFixed(3));
        }

        // Плавное 3D-вращение / покачивание только после раскрытия
        const livingBlend = reduceMotion ? 0 : easeInOutCubic((elapsedSec - 5.55) / 1.4);
        const yaw = livingBlend * Math.sin(elapsedSec * 0.56) * 0.24;
        const pitch = livingBlend * Math.sin(elapsedSec * 0.34 + 0.6) * 0.048;
        const roll = livingBlend * Math.sin(elapsedSec * 0.42) * 0.022;

        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const cosR = Math.cos(roll);
        const sinR = Math.sin(roll);

        // Наклон головки цветка на зрителя (~46°) — роскошный спиральный вихрь и объёмный бокал
        const headTiltX = 0.80 + pitch * 0.6;
        const headTiltZ = -0.055 + roll * 0.8;
        const cosHX = Math.cos(headTiltX);
        const sinHX = Math.sin(headTiltX);
        const cosHZ = Math.cos(headTiltZ);
        const sinHZ = Math.sin(headTiltZ);

        // Единая проекция мировой точки на сетку символов (с чистым запасом по краям)
        const worldScale = Math.min(ROSE_GRID_COLS * ROSE_CHAR_ASPECT / 28.4, ROSE_GRID_ROWS / 33.4);
        const camDist = 48.0;
        const headCenterY = 5.9;
        const centerCol = ROSE_GRID_COLS * 0.5;
        const centerRow = ROSE_GRID_ROWS * 0.555;

        function projectPoint(wx, wy, wz) {
            // Общий лёгкий 3D-поворот вокруг центра (0 аллокаций объектов)
            const x1 = wx * cosY + wz * sinY;
            const z1 = -wx * sinY + wz * cosY;
            const y2 = wy * cosP - z1 * sinP;
            const z2 = wy * sinP + z1 * cosP;
            const x3 = x1 * cosR - y2 * sinR;
            const y3 = x1 * sinR + y2 * cosR;

            const persp = camDist / Math.max(12, camDist - z2);
            _prCol = centerCol + (x3 * worldScale * persp) / ROSE_CHAR_ASPECT;
            _prRow = centerRow - (y3 * worldScale * persp);
            _prZ = z2;
        }

        function transformHeadPoint(lx, ly, lz) {
            // Пышный масштаб головки цветка (1.14x) + наклон на зрителя для королевского силуэта розы
            const hs = 1.14;
            const sx = lx * hs;
            const sy = ly * hs;
            const sz = lz * hs;
            const y1 = sy * cosHX - sz * sinHX;
            const z1 = sy * sinHX + sz * cosHX;
            _thX = sx * cosHZ - y1 * sinHZ;
            _thY = sx * sinHZ + y1 * cosHZ + headCenterY;
            _thZ = z1 + 0.5;
        }

        function writeCell(colF, rowF, z, kind, colorIdx, charCode) {
            const c = Math.round(colF);
            const r = Math.round(rowF);
            if (c < 0 || c >= ROSE_GRID_COLS || r < 0 || r >= ROSE_GRID_ROWS) {
                return;
            }
            const idx = r * ROSE_GRID_COLS + c;
            if (z > zbuf[idx]) {
                zbuf[idx] = z;
                kbuf[idx] = kind;
                cbuf[idx] = colorIdx;
                pbuf[idx] = charCode;
            }
        }

        // 1. Стебель (рост снизу вверх с плавным появлением символов)
        if (stemProgress > 0.005) {
            const stemLen = geo.stemPoints.length;
            const lightGlowTip = stemProgress < 0.99 ? stemProgress : -1;
            for (let i = 0; i < stemLen; i++) {
                const pt = geo.stemPoints[i];
                if (pt.t > stemProgress) {
                    continue;
                }
                projectPoint(pt.x, pt.y, pt.z);
                // Цилиндрическая подсветка: левый край светлее, правый уходит в тень
                let light = 0.22 + 0.52 * clamp01(-pt.nx * 0.55 + pt.nz * 0.65);
                if (lightGlowTip > 0 && Math.abs(pt.t - lightGlowTip) < 0.065) {
                    light = Math.min(1, light + 0.45);
                }
                const colorIdx = Math.min(ROSE_LEAF_PALETTE.length - 1, Math.floor(light * ROSE_LEAF_PALETTE.length));
                let chCode;
                if (Math.abs(pt.nx) > 0.85) {
                    chCode = pt.nx < 0 ? 40 : 41; // ( ) по краям цилиндра
                } else if (pt.t > 0.88 && Math.abs(pt.nz) > 0.45) {
                    chCode = (i % 3 === 0) ? 0x25c8 : 124; // ◈ |
                } else {
                    const sIdx = Math.abs(Math.floor(pt.t * 28 + pt.a * 4)) % STEM_CODES.length;
                    chCode = STEM_CODES[sIdx];
                }
                writeCell(_prCol, _prRow, _prZ, 2, colorIdx, chCode);
            }
        }

        // 2. Шипы на стебле
        for (let i = 0; i < geo.thornPoints.length; i++) {
            const th = geo.thornPoints[i];
            if (th.t > stemProgress) {
                continue;
            }
            projectPoint(th.x, th.y, th.z);
            const lum = 0.25 + th.u * 0.65;
            const cIdx = Math.min(ROSE_THORN_PALETTE.length - 1, Math.floor(lum * ROSE_THORN_PALETTE.length));
            const chCode = th.u > 0.72
                ? (th.dir > 0 ? 62 : 60) // > <
                : (th.dir > 0 ? 47 : 92); // / \
            writeCell(_prCol, _prRow, _prZ + 0.08, 3, cIdx, chCode);
        }

        // 3. Резные составные листья с прожилками и зубчиками
        for (let i = 0; i < geo.leafPoints.length; i++) {
            const lf = geo.leafPoints[i];
            const lp = lf.side < 0 ? leafLeftProgress : leafRightProgress;
            if (lp <= 0.01 || lf.grow > lp) {
                continue;
            }
            projectPoint(lf.x, lf.y, lf.z);
            let light = 0.28 + 0.36 * (1 - Math.abs(lf.u)) + 0.22 * lf.v;
            if (lf.isMidrib) {
                light = 0.88;
            } else if (lf.isVein) {
                light = 0.74;
            } else if (lf.isEdge) {
                light = 0.56 + lf.v * 0.2;
            }
            // Подсветка роста кончика листа
            if (lp < 0.99 && Math.abs(lf.grow - lp) < 0.1) {
                light = Math.min(1, light + 0.28);
            }
            const cIdx = Math.min(ROSE_LEAF_PALETTE.length - 1, Math.floor(clamp01(light) * ROSE_LEAF_PALETTE.length));
            let chCode;
            if (lf.isPetiole) {
                chCode = lf.side < 0 ? 92 : 47; // \ /
            } else if (lf.isMidrib) {
                chCode = lf.v > 0.85 ? 0x2727 : (lf.side < 0 ? 92 : 47); // ✧ или \ /
            } else if (lf.isVein) {
                chCode = (Math.floor(lf.v * 14) % 2 === 0) ? 126 : 94; // ~ ^
            } else if (lf.isEdge) {
                if (lf.toothSign > 0) {
                    chCode = lf.side < 0 ? 60 : 62; // < >
                } else {
                    chCode = lf.u > 0 ? 125 : 123; // { }
                }
            } else {
                const band = Math.min(LEAF_BODY_CODES.length - 1, Math.floor(clamp01(light) * LEAF_BODY_CODES.length));
                const arr = LEAF_BODY_CODES[band];
                chCode = arr[Math.abs(Math.floor(lf.v * 23 + lf.u * 11)) % arr.length];
            }
            writeCell(_prCol, _prRow, _prZ, 2, cIdx, chCode);
        }

        // 4. Чашелистики под основанием бутона
        if (calyxProgress > 0.01) {
            for (let i = 0; i < geo.sepalPoints.length; i++) {
                const sp = geo.sepalPoints[i];
                if (sp.v > calyxProgress) {
                    continue;
                }
                projectPoint(sp.x, sp.y, sp.z);
                const lum = sp.isVein ? 0.82 : (sp.isEdge ? 0.62 : 0.34 + sp.v * 0.28);
                const cIdx = Math.min(ROSE_LEAF_PALETTE.length - 1, Math.floor(clamp01(lum) * ROSE_LEAF_PALETTE.length));
                let chCode;
                if (sp.isVein) {
                    chCode = sp.v > 0.8 ? 0x22c6 : (sp.dir > 0 ? 47 : 92); // ⋆ / \
                } else if (sp.isEdge) {
                    chCode = sp.dir > 0 ? 62 : 60; // > <
                } else {
                    chCode = SEPAL_CODES[Math.abs(Math.floor(sp.v * 15 + sp.u * 9)) % 6];
                }
                writeCell(_prCol, _prRow, _prZ, 2, cIdx, chCode);
            }
        }

        // 5. Цветок: плотное ядро + 5 ярусов перекрывающихся 3D-лепестков
        if (budAppear > 0.01) {
            // Свет от верхнего левого переднего источника + контурная подсветка
            const lightX = -0.36;
            const lightY = 0.72;
            const lightZ = 0.59;

            // Внутренний плотный вихрь бутона
            const coreScale = 0.45 + 0.55 * budAppear;
            for (let i = 0; i < geo.corePoints.length; i++) {
                const cp = geo.corePoints[i];
                transformHeadPoint(cp.x * coreScale, cp.y * coreScale, cp.z * coreScale);
                projectPoint(_thX, _thY, _thZ);
                const shimmer = reduceMotion ? 0 : Math.sin(elapsedSec * 2.4 + cp.spiralAngle * 1.4) * 0.08;
                const lum = clamp01(0.95 - cp.frac * 0.36 + shimmer);
                const cIdx = Math.min(ROSE_PETAL_PALETTE.length - 1, Math.floor(lum * ROSE_PETAL_PALETTE.length));
                const isSpark = cp.frac < 0.24 || cp.seed > 0.82;
                const chCode = isSpark
                    ? CORE_SPARK_CODES[Math.floor(cp.seed * 5) % 5]
                    : CORE_BODY_CODES[Math.floor(cp.seed * 7) % 7];
                writeCell(_prCol, _prRow, _prZ, isSpark ? 4 : 1, cIdx, chCode);
            }

            // 28 широких перекрывающихся скульптурных лепестков с глубокими тенями и светящейся каймой
            for (let pIdx = 0; pIdx < geo.petals.length; pIdx++) {
                const petal = geo.petals[pIdx];

                // Индивидуальный прогресс раскрытия по спирали Фибоначчи
                const localBloomBase = easeInOutCubic((bloomGlobal - petal.bloomStart) / Math.max(0.1, petal.bloomEnd - petal.bloomStart));
                const growScale = 0.42 + 0.58 * budAppear;
                const breathe = livingBlend * Math.sin(elapsedSec * 0.92 + petal.phase) * 0.024;
                const localBloom = clamp01(localBloomBase + breathe);

                const uSteps = petal.uSteps;
                const vSteps = petal.vSteps;
                const uCols = uSteps + 1;
                const maxVi = Math.min(vSteps, Math.floor(budAppear * 1.15 * vSteps));

                // Предвычисляем сетку вершин лепестка 1 раз без аллокации объектов (вместо 3 вызовов evalPetalPoint на точку!)
                const pWidthScale = petal.widthScale;
                const pRuffleAmp = petal.ruffleAmp;
                const pRuffleFreq = petal.ruffleFreq;
                const pPhase = petal.phase;
                const pFrac = petal.frac;
                const pTilt = petal.tiltClosed + (petal.tiltOpen - petal.tiltClosed) * localBloom;
                const pCurl = petal.curlClosed + (petal.curlOpen - petal.curlClosed) * localBloom;
                const pH = petal.height * (0.76 + 0.24 * localBloom);
                const pRBase = petal.baseRadius * (0.58 + 0.42 * localBloom);
                const pSinTilt = Math.sin(pTilt);
                const pCosTilt78 = Math.cos(pTilt * 0.78);
                const pSpanBase = petal.halfSpan * (0.86 + 0.22 * localBloom);
                const pTwistScale = petal.twist * (0.82 + 0.18 * (1 - localBloom));
                const pCupScale = petal.cupDepth;
                const pCupBloom = 0.65 + 0.35 * (1 - localBloom);
                const pYBase = petal.yBase;
                const pAngle = petal.angle;
                const pCenterMul = (0.16 + 0.46 * localBloom) * pFrac;
                const pRuffleFreq15 = pRuffleFreq * 1.5 + 0.7;

                for (let vi = 0; vi <= maxVi; vi++) {
                    const v = vi / vSteps;
                    const vPow56 = Math.pow(v, 0.56);
                    const widthEnv = Math.pow(Math.sin(vPow56 * 2.82743338823), 0.52)
                        * (0.28 + 0.72 * Math.sin(Math.min(1, v * 1.15) * 1.57079632679))
                        * pWidthScale;
                    const span = pSpanBase * widthEnv;
                    const cupEnv = pCupScale * (0.30 + 0.70 * (1 - v * 0.35));
                    const rowBase = vi * uCols;

                    for (let ui = 0; ui <= uSteps; ui++) {
                        const u = (ui / uSteps) * 2 - 1;
                        const u2 = u * u;
                        const vEdge = Math.min(1, v * (1.0 - 0.14 * u2));
                        const vEdge2 = vEdge * vEdge;
                        const ruffle = pRuffleAmp * vEdge2 * (
                            Math.sin(u * pRuffleFreq + pPhase) * 0.70 +
                            Math.cos(u * pRuffleFreq15 - pPhase) * 0.30
                        );
                        const centerPoint = vEdge2 * vEdge * Math.exp(-u2 * 6.5) * pCenterMul;
                        const rCupProfile = Math.sin(Math.pow(vEdge, 0.78) * 1.69646003294);
                        const lipRoll = vEdge > 0.62 ? Math.pow((vEdge - 0.62) / 0.38, 1.85) * pCurl : 0;
                        const thetaLocal = u * span + vEdge * pTwistScale;
                        const rRaw = pRBase + rCupProfile * pH * pSinTilt + lipRoll * 0.85 + centerPoint * 0.42;
                        const cupWrap = (1 - Math.cos(u * 1.31946891451)) * cupEnv;
                        const rFinal = Math.max(0.14, rRaw - cupWrap * pCupBloom);
                        const yLocal = pYBase + vEdge * pH * pCosTilt78 - lipRoll * 0.28 + ruffle * 0.38 - centerPoint * 0.16;
                        const worldAngle = pAngle + thetaLocal;
                        const sa = Math.sin(worldAngle);
                        const ca = Math.cos(worldAngle);
                        const gIdx = rowBase + ui;
                        _pgx[gIdx] = sa * rFinal + ruffle * ca * 0.36;
                        _pgy[gIdx] = yLocal;
                        _pgz[gIdx] = ca * rFinal - ruffle * sa * 0.36;
                        _pgcp[gIdx] = centerPoint;
                    }
                }

                for (let vi = 0; vi <= maxVi; vi++) {
                    const v = vi / vSteps;
                    const rowBase = vi * uCols;
                    const viNext = vi < maxVi ? vi + 1 : Math.max(0, vi - 1);
                    const vSign = vi < maxVi ? 1 : -1;
                    const rimBand = v > 0.82 ? Math.pow((v - 0.82) / 0.18, 2.1) : 0;
                    const innerAO = Math.pow(v, 1.48);
                    const vPow85 = Math.pow(v, 0.85);
                    const vFade = v < 0.30 ? (0.28 + (v / 0.30) * 0.72) : 1;

                    for (let ui = 0; ui <= uSteps; ui++) {
                        const u = (ui / uSteps) * 2 - 1;
                        const gIdx = rowBase + ui;
                        const p0x = _pgx[gIdx];
                        const p0y = _pgy[gIdx];
                        const p0z = _pgz[gIdx];

                        const uiNext = ui < uSteps ? ui + 1 : ui - 1;
                        const uSign = ui < uSteps ? 1 : -1;
                        const uIdx = rowBase + uiNext;
                        const vIdx = viNext * uCols + ui;

                        const tux = (_pgx[uIdx] - p0x) * uSign;
                        const tuy = (_pgy[uIdx] - p0y) * uSign;
                        const tuz = (_pgz[uIdx] - p0z) * uSign;
                        const tvx = (_pgx[vIdx] - p0x) * vSign;
                        const tvy = (_pgy[vIdx] - p0y) * vSign;
                        const tvz = (_pgz[vIdx] - p0z) * vSign;

                        let nx = tuy * tvz - tuz * tvy;
                        let ny = tuz * tvx - tux * tvz;
                        let nz = tux * tvy - tuy * tvx;
                        const nLen = Math.hypot(nx, ny, nz) || 1;
                        nx /= nLen;
                        ny /= nLen;
                        nz /= nLen;

                        transformHeadPoint(p0x * growScale, p0y * growScale, p0z * growScale);
                        projectPoint(_thX, _thY, _thZ);

                        const nWorldY = ny * cosHX - nz * sinHX;
                        const nWorldZ = ny * sinHX + nz * cosHX;
                        const nWorldX = nx * cosHZ - nWorldY * sinHZ;
                        const nFinY = nx * sinHZ + nWorldY * cosHZ;
                        const facing = nWorldZ >= 0 ? 1 : -1;

                        const ndl = Math.max(0, (nWorldX * lightX + nFinY * lightY + nWorldZ * lightZ) * facing);
                        const fresnel = Math.pow(1 - Math.min(1, Math.abs(nWorldZ)), 2.2);

                        const absU = Math.abs(u);
                        const sideRim = absU > 0.86 ? Math.pow((absU - 0.86) / 0.14, 1.9) * vPow85 : 0;
                        const creaseShadow = (1 - absU * 0.15) * (0.12 + 0.88 * innerAO);
                        const lipSpark = _pgcp[gIdx] > 0.16 && v > 0.88 ? 0.18 : 0;

                        const shimmerWave = reduceMotion ? 0 : Math.sin(elapsedSec * 1.4 + u * 2.5 + pPhase) * 0.032;
                        let lum =
                            (0.06 + 0.34 * ndl + 0.16 * fresnel + petal.layerBoost) * creaseShadow +
                            rimBand * 0.62 +
                            sideRim * 0.24 +
                            lipSpark +
                            shimmerWave;

                        lum *= vFade;
                        lum = clamp01(lum);

                        const isRim = v > 0.92 || (v > 0.85 && absU > 0.90);
                        const isSpark = (v > 0.94 && absU < 0.18 && lum > 0.78) ||
                            (pFrac < 0.22 && v > 0.90 && roseHash(petal.seed + u * 7 + v * 11) > 0.84);

                        const colorIdx = Math.min(ROSE_PETAL_PALETTE.length - 1, Math.floor(lum * ROSE_PETAL_PALETTE.length));
                        const chCode = pickPetalChar(u, v, lum, nWorldX, nFinY, petal.seed, elapsedSec, isRim, isSpark);
                        writeCell(_prCol, _prRow, _prZ, isSpark ? 4 : 1, colorIdx, chCode);
                    }
                }
            }
        }

        // Отрисовка буфера на HiDPI Canvas: один проход по сетке + кэш светящихся спрайтов (без shadowBlur в кадре)
        ensureRoseBuckets();
        const buckets = roseState.buckets;
        const bucketLens = roseState.bucketLens;
        bucketLens.fill(0);

        const totalCells = ROSE_GRID_COLS * ROSE_GRID_ROWS;
        for (let idx = 0; idx < totalCells; idx++) {
            const k = kbuf[idx];
            if (k === 0) {
                continue;
            }
            let b;
            if (k === 2) {
                b = cbuf[idx]; // 0..9
            } else if (k === 3) {
                b = 10 + cbuf[idx]; // 10..14
            } else if (k === 1) {
                b = 15 + cbuf[idx]; // 15..30
            } else {
                b = 31; // 31 spark
            }
            buckets[b][bucketLens[b]++] = idx;
        }

        roseCtx.save();
        roseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        roseCtx.clearRect(0, 0, canvasWidth, canvasHeight);
        roseCtx.font = fontSpec;
        roseCtx.textAlign = "center";
        roseCtx.textBaseline = "middle";

        // Кэшированное мягкое фоновое свечение прямо под центром бутона
        if (budAppear > 0.02) {
            const bk = Math.round(budAppear * 25);
            const lk = Math.round(bloomGlobal * 25);
            if (!roseState.gradCanvas || roseState.gradBudKey !== bk || roseState.gradBloomKey !== lk) {
                if (!roseState.gradCanvas) {
                    roseState.gradCanvas = document.createElement("canvas");
                }
                const gc = roseState.gradCanvas;
                if (gc.width !== canvasWidth || gc.height !== canvasHeight) {
                    gc.width = canvasWidth;
                    gc.height = canvasHeight;
                }
                const gctx = gc.getContext("2d");
                gctx.clearRect(0, 0, canvasWidth, canvasHeight);
                const gx = offsetX + ROSE_GRID_COLS * cellW * 0.5;
                const gy = offsetY + ROSE_GRID_ROWS * cellH * 0.34;
                const gr = Math.min(canvasWidth, canvasHeight) * (0.20 + 0.14 * (lk / 25));
                const grad = gctx.createRadialGradient(gx, gy, gr * 0.06, gx, gy, gr);
                grad.addColorStop(0, `rgba(255, 168, 198, ${(0.18 * (bk / 25)).toFixed(3)})`);
                grad.addColorStop(0.45, `rgba(196, 36, 82, ${(0.14 * (bk / 25)).toFixed(3)})`);
                grad.addColorStop(1, "rgba(69, 11, 32, 0)");
                gctx.fillStyle = grad;
                gctx.fillRect(0, 0, canvasWidth, canvasHeight);
                roseState.gradBudKey = bk;
                roseState.gradBloomKey = lk;
            }
            roseCtx.drawImage(roseState.gradCanvas, 0, 0);
        }

        // 1) Стебель, листья и чашелистики (единый текстурный атлас — 0 shadowBlur в кадре!)
        for (let ci = 0; ci < ROSE_LEAF_PALETTE.length; ci++) {
            const len = bucketLens[ci];
            if (len === 0) {
                continue;
            }
            const list = buckets[ci];
            const color = ROSE_LEAF_PALETTE[ci];
            if (ci >= 7) {
                const tag = `L${ci}`;
                for (let j = 0; j < len; j++) {
                    const idx = list[j];
                    const r = (idx / ROSE_GRID_COLS) | 0;
                    const c = idx - r * ROSE_GRID_COLS;
                    const sp = getRoseGlowSprite(tag, color, 6, "rgba(180, 224, 198, 0.42)", pbuf[idx]);
                    roseCtx.drawImage(
                        sp.canvas,
                        sp.sx, sp.sy, sp.pxW, sp.pxH,
                        offsetX + (c + 0.5) * cellW - sp.halfW,
                        offsetY + (r + 0.5) * cellH - sp.halfH,
                        sp.cssW,
                        sp.cssH
                    );
                }
            } else {
                roseCtx.fillStyle = color;
                for (let j = 0; j < len; j++) {
                    const idx = list[j];
                    const r = (idx / ROSE_GRID_COLS) | 0;
                    const c = idx - r * ROSE_GRID_COLS;
                    roseCtx.fillText(
                        getRoseChar(pbuf[idx]),
                        offsetX + (c + 0.5) * cellW,
                        offsetY + (r + 0.5) * cellH
                    );
                }
            }
        }

        // 2) Шипы
        for (let ci = 0; ci < ROSE_THORN_PALETTE.length; ci++) {
            const b = 10 + ci;
            const len = bucketLens[b];
            if (len === 0) {
                continue;
            }
            const list = buckets[b];
            roseCtx.fillStyle = ROSE_THORN_PALETTE[ci];
            for (let j = 0; j < len; j++) {
                const idx = list[j];
                const r = (idx / ROSE_GRID_COLS) | 0;
                const c = idx - r * ROSE_GRID_COLS;
                roseCtx.fillText(
                    getRoseChar(pbuf[idx]),
                    offsetX + (c + 0.5) * cellW,
                    offsetY + (r + 0.5) * cellH
                );
            }
        }

        // 3) Бархатные лепестки (светящиеся края из единого атласа без shadowBlur)
        for (let ci = 0; ci < ROSE_PETAL_PALETTE.length; ci++) {
            const b = 15 + ci;
            const len = bucketLens[b];
            if (len === 0) {
                continue;
            }
            const list = buckets[b];
            const color = ROSE_PETAL_PALETTE[ci];
            if (ci >= 10) {
                const blurPx = ci >= 13 ? 7 : 3;
                const shadowCol = ci >= 13 ? "rgba(255, 198, 220, 0.62)" : "rgba(232, 86, 128, 0.30)";
                const tag = `P${ci}`;
                for (let j = 0; j < len; j++) {
                    const idx = list[j];
                    const r = (idx / ROSE_GRID_COLS) | 0;
                    const c = idx - r * ROSE_GRID_COLS;
                    const sp = getRoseGlowSprite(tag, color, blurPx, shadowCol, pbuf[idx]);
                    roseCtx.drawImage(
                        sp.canvas,
                        sp.sx, sp.sy, sp.pxW, sp.pxH,
                        offsetX + (c + 0.5) * cellW - sp.halfW,
                        offsetY + (r + 0.5) * cellH - sp.halfH,
                        sp.cssW,
                        sp.cssH
                    );
                }
            } else {
                roseCtx.fillStyle = color;
                for (let j = 0; j < len; j++) {
                    const idx = list[j];
                    const r = (idx / ROSE_GRID_COLS) | 0;
                    const c = idx - r * ROSE_GRID_COLS;
                    roseCtx.fillText(
                        getRoseChar(pbuf[idx]),
                        offsetX + (c + 0.5) * cellW,
                        offsetY + (r + 0.5) * cellH
                    );
                }
            }
        }

        // 4) Сияющие акценты ✦ ✧ ⋆ ◈ на кромках и в сердце розы (единый атлас)
        const sparkLen = bucketLens[31];
        if (sparkLen > 0) {
            const list = buckets[31];
            for (let j = 0; j < sparkLen; j++) {
                const idx = list[j];
                const r = (idx / ROSE_GRID_COLS) | 0;
                const c = idx - r * ROSE_GRID_COLS;
                const sp = getRoseGlowSprite("S", "#fff4f9", 11, "rgba(255, 224, 238, 0.92)", pbuf[idx]);
                roseCtx.drawImage(
                    sp.canvas,
                    sp.sx, sp.sy, sp.pxW, sp.pxH,
                    offsetX + (c + 0.5) * cellW - sp.halfW,
                    offsetY + (r + 0.5) * cellH - sp.halfH,
                    sp.cssW,
                    sp.cssH
                );
            }
        }

        roseCtx.restore();
    }

    function stopRoseLoop() {
        if (roseState.rafId !== null) {
            window.cancelAnimationFrame(roseState.rafId);
            roseState.rafId = null;
        }
        roseState.hiddenAt = 0;
    }

    function roseAnimationTick(now) {
        if (!roseState.isShown || roseState.isTransitioning) {
            roseState.rafId = null;
            return;
        }

        if (document.hidden) {
            roseState.hiddenAt = now;
            roseState.rafId = null;
            return;
        }

        const elapsedSec = Math.max(0, (now - roseState.startTime) / 1000);
        renderRoseFrame(elapsedSec, false);
        roseState.rafId = window.requestAnimationFrame(roseAnimationTick);
    }

    roseState.resumeLoop = (now) => {
        if (!roseState.isShown || roseState.isTransitioning || reducedMotionQuery.matches || roseState.rafId !== null) {
            return;
        }
        if (roseState.hiddenAt > 0) {
            roseState.startTime += (now - roseState.hiddenAt);
            roseState.hiddenAt = 0;
        }
        roseState.rafId = window.requestAnimationFrame(roseAnimationTick);
    };

    function onRoseResize() {
        roseState.needsResize = true;
        if (!roseState.isShown) {
            return;
        }
        updateRoseCanvasSize();
        roseState.needsResize = false;
        if (reducedMotionQuery.matches) {
            renderRoseFrame(7.0, true);
        }
    }

    function buildRoseDOM() {
        if (roseState.built || !roseMotes || roseBloomLayers.length !== 4) {
            return;
        }

        initRoseGeometry();

        // Парящие светящиеся частицы вокруг цветка
        roseState.moteNodes = [];
        const motesFragment = document.createDocumentFragment();
        ROSE_MOTES.forEach((mote) => {
            const el = document.createElement("span");
            el.className = "rose-mote";
            el.textContent = mote.ch;
            el.style.left = `${mote.x}%`;
            el.style.top = `${mote.y}%`;
            el.style.fontSize = `${mote.size}px`;
            el.style.setProperty("--rmote-color", mote.color);
            el.style.setProperty("--rmote-opacity", String(mote.opacity));
            el.style.setProperty("--rmote-delay", `${mote.delay}s`);
            roseState.moteNodes.push({ el, data: mote });
            motesFragment.appendChild(el);
        });
        roseMotes.replaceChildren(motesFragment);

        // Посимвольная сборка двухстрочного послания возле розы (перенос только по словам)
        if (roseComplimentText) {
            const compFragment = document.createDocumentFragment();
            ROSE_COMPLIMENT_LINES.forEach((lineText, lineIdx) => {
                const lineEl = document.createElement("span");
                lineEl.className = `rose-compliment-line rose-compliment-line--${lineIdx + 1}`;
                const perCharDelay = lineIdx === 0 ? 48 : 30;
                let charCursor = 0;
                const words = lineText.split(" ");
                words.forEach((word, wordIdx) => {
                    const wordEl = document.createElement("span");
                    wordEl.className = "rose-compliment-word";
                    Array.from(word).forEach((ch) => {
                        const span = document.createElement("span");
                        span.className = "rose-compliment-ch";
                        span.textContent = ch;
                        span.style.setProperty("--cch-delay", `${charCursor * perCharDelay}ms`);
                        wordEl.appendChild(span);
                        charCursor += 1;
                    });
                    lineEl.appendChild(wordEl);
                    if (wordIdx < words.length - 1) {
                        const space = document.createElement("span");
                        space.className = "rose-compliment-ch rose-compliment-ch--space";
                        space.textContent = " ";
                        space.style.setProperty("--cch-delay", `${charCursor * perCharDelay}ms`);
                        lineEl.appendChild(space);
                        charCursor += 1;
                    }
                });
                compFragment.appendChild(lineEl);
            });
            roseComplimentText.replaceChildren(compFragment);
        }

        window.addEventListener("resize", onRoseResize, { passive: true });
        roseState.built = true;
    }

    function setBloomState(activeIndex) {
        roseState.lastBloomState = activeIndex;
        roseBloomLayers.forEach((layer, index) => {
            const isCurrent = index === activeIndex;
            const isPast = index < activeIndex;
            layer.classList.toggle("is-current", isCurrent);
            layer.classList.toggle("is-past", isPast);
        });
    }

    function startRoseScene() {
        if (!roseScene || !roseStem || !roseLeaves || !roseHead || !roseAssembly || !roseHint || !roseContinueBtn || roseState.isShown) {
            return;
        }

        buildRoseDOM();
        clearRoseTimers();
        stopRoseLoop();

        roseState.isShown = true;
        roseState.isReady = false;
        roseState.isTransitioning = false;
        roseState.startTime = performance.now();

        // Используем существующий хук этапа 4: опускаем открытый конверт как опору розы
        if (window.FOR_MY_GIRL && typeof window.FOR_MY_GIRL.prepareNextScene === "function") {
            window.FOR_MY_GIRL.prepareNextScene();
        }

        app.dataset.scene = "rose";
        roseScene.classList.add("is-active");
        roseScene.setAttribute("aria-hidden", "false");

        const reduceMotion = reducedMotionQuery.matches;
        void roseScene.offsetWidth;
        updateRoseCanvasSize();
        roseState.needsResize = false;

        if (reduceMotion) {
            renderRoseFrame(7.0, true);
            scheduleRoseTimer(() => {
                roseScene.classList.add("is-budding", "is-bloomed", "is-ready");
                setBloomState(3);
                if (roseCompliment) {
                    roseCompliment.classList.add("is-glowing", "is-revealed", "is-revealed-1", "is-revealed-2");
                    roseCompliment.setAttribute("aria-hidden", "false");
                }
                roseHint.classList.add("is-visible");
                roseHint.setAttribute("aria-hidden", "false");
                roseContinueBtn.setAttribute("aria-disabled", "false");
                roseContinueBtn.tabIndex = 0;
                roseState.isReady = true;
            }, 180);
            return;
        }

        // Плавная покадровая отрисовка всех 5 фаз (стебель -> листья -> бутон -> раскрытие -> вращение)
        renderRoseFrame(0.0, false);
        roseState.rafId = window.requestAnimationFrame(roseAnimationTick);

        // Фаза 3: формирование закрытого бутона на верхушке стебля
        scheduleRoseTimer(() => {
            roseScene.classList.add("is-budding");
            setBloomState(0);
        }, 2050);

        // Фаза 4: последовательное распускание цветка (4 состояния)
        scheduleRoseTimer(() => {
            setBloomState(1);
        }, 3150);

        scheduleRoseTimer(() => {
            setBloomState(2);
        }, 4050);

        scheduleRoseTimer(() => {
            setBloomState(3);
        }, 4950);

        // Фаза 5: финальное живое вращение, мерцание, частицы и максимальное театральное затемнение
        scheduleRoseTimer(() => {
            roseScene.classList.add("is-bloomed");
            roseAssembly.classList.add("is-living");
            roseHead.classList.add("is-shimmering");
            cancelAnimList(roseState.moteAnims);
            if (!reduceMotion && typeof Element.prototype.animate === "function") {
                roseState.moteNodes.forEach(({ el, data }) => {
                    const anim = el.animate(
                        [
                            { opacity: +(data.opacity * 0.65).toFixed(3), transform: "translate3d(0, 0, 0) scale(0.94)", offset: 0 },
                            { opacity: data.opacity, transform: `translate3d(${data.dx}px, ${data.dy}px, 0) scale(1.06)`, offset: 0.5 },
                            { opacity: +(data.opacity * 0.65).toFixed(3), transform: "translate3d(0, 0, 0) scale(0.94)", offset: 1 }
                        ],
                        {
                            duration: Math.round(data.dur * 1000),
                            delay: Math.round(data.delay * 1000),
                            iterations: Infinity,
                            easing: "ease-in-out"
                        }
                    );
                    if (document.hidden) {
                        anim.pause();
                    }
                    roseState.moteAnims.push(anim);
                });
            }
        }, 6050);

        // Мягкое розовое свечение под раскрытой розой
        scheduleRoseTimer(() => {
            if (roseCompliment) {
                roseCompliment.classList.add("is-glowing");
                roseCompliment.setAttribute("aria-hidden", "false");
            }
        }, 6320);

        // Посимвольное проявление первой строки послания
        scheduleRoseTimer(() => {
            if (roseCompliment) {
                roseCompliment.classList.add("is-revealed", "is-revealed-1");
            }
        }, 6580);

        // Посимвольное проявление второй строки с небольшой задержкой
        scheduleRoseTimer(() => {
            if (roseCompliment) {
                roseCompliment.classList.add("is-revealed-2");
            }
        }, 7820);

        // Мягкий предзагруз первого фото, чтобы его точные пропорции были известны до растворения розы
        if (typeof memoriesState !== "undefined" && Array.isArray(window.MEMORIES) && window.MEMORIES.length > 0) {
            const firstEntry = window.MEMORIES[0];
            const firstSrc = Array.isArray(firstEntry?.images) ? firstEntry.images[0] : firstEntry?.image;
            if (typeof firstSrc === "string" && firstSrc.trim() && !memoriesState.ratioCache.has(firstSrc.trim())) {
                const cleanSrc = firstSrc.trim();
                const preFirst = new Image();
                preFirst.decoding = "async";
                preFirst.onload = () => {
                    if (preFirst.naturalWidth > 0 && preFirst.naturalHeight > 0) {
                        memoriesState.ratioCache.set(cleanSrc, preFirst.naturalWidth / preFirst.naturalHeight);
                    }
                };
                preFirst.src = cleanSrc;
            }
        }

        // Подсказка и разрешение перехода к этапу 6 после завершения обеих строк послания
        scheduleRoseTimer(() => {
            roseScene.classList.add("is-ready");
            roseHint.classList.add("is-visible");
            roseHint.setAttribute("aria-hidden", "false");
            roseContinueBtn.setAttribute("aria-disabled", "false");
            roseContinueBtn.tabIndex = 0;
            roseState.isReady = true;
        }, 9580);
    }

    function triggerRoseContinue() {
        if (!roseState.isReady || roseState.isTransitioning || !roseScene || !roseHint || !roseContinueBtn) {
            return;
        }

        roseState.isTransitioning = true;
        roseState.isReady = false;
        roseContinueBtn.setAttribute("aria-disabled", "true");
        roseContinueBtn.tabIndex = -1;
        roseHint.classList.remove("is-visible");
        if (roseCompliment) {
            roseCompliment.classList.remove("is-glowing", "is-revealed", "is-revealed-1", "is-revealed-2");
            roseCompliment.setAttribute("aria-hidden", "true");
        }
        roseScene.classList.remove("is-ready");

        if (envelopeScene) {
            envelopeScene.classList.add("is-fading-away");
        }

        // Останавливаем цикл анимации розы перед запуском перехода частиц (0 конкурирующих rAF)
        stopRoseLoop();
        cancelAnimList(roseState.moteAnims);

        app.dataset.scene = "rose-dissolving";
        const completeDetail = {
            from: "rose",
            scene: "rose-dissolving",
            readyFor: "memories"
        };
        document.dispatchEvent(new CustomEvent("fmg:rose-complete", { detail: completeDetail }));
        roseCompleteCallbacks.forEach((callback) => {
            if (typeof callback === "function") {
                callback(completeDetail);
            }
        });
    }

    function resetRoseScene() {
        clearRoseTimers();
        stopRoseLoop();
        cancelAnimList(roseState.moteAnims);
        roseState.needsResize = true;
        roseState.isShown = false;
        roseState.isReady = false;
        roseState.isTransitioning = false;
        roseState.lastBloomState = -1;

        if (roseCtx && roseState.canvasWidth && roseState.canvasHeight) {
            roseCtx.save();
            roseCtx.setTransform(1, 0, 0, 1, 0, 0);
            roseCtx.clearRect(0, 0, roseCanvas.width, roseCanvas.height);
            roseCtx.restore();
        }

        if (envelopeScene) {
            envelopeScene.classList.remove("is-cradling", "is-fading-away");
        }
        if (!roseScene) {
            return;
        }

        roseScene.classList.remove("is-active", "is-budding", "is-bloomed", "is-ready", "is-leaving", "is-dissolving");
        roseScene.setAttribute("aria-hidden", "true");

        if (roseAssembly) {
            roseAssembly.classList.remove("is-living");
        }
        if (roseHead) {
            roseHead.classList.remove("is-shimmering");
        }
        roseBloomLayers.forEach((layer) => {
            layer.classList.remove("is-current", "is-past");
        });
        if (roseTheatreDim) {
            roseTheatreDim.style.setProperty("--rose-dim", "0");
        }
        if (roseCompliment) {
            roseCompliment.classList.remove("is-glowing", "is-revealed", "is-revealed-1", "is-revealed-2");
            roseCompliment.setAttribute("aria-hidden", "true");
        }
        if (roseHint) {
            roseHint.classList.remove("is-visible");
            roseHint.setAttribute("aria-hidden", "true");
        }
        if (roseContinueBtn) {
            roseContinueBtn.setAttribute("aria-disabled", "true");
            roseContinueBtn.tabIndex = -1;
        }
    }

    if (roseContinueBtn) {
        roseContinueBtn.addEventListener("click", () => {
            triggerRoseContinue();
        });
    }

    // Автоматический запуск сцены розы после полного открытия конверта (этап 4)
    document.addEventListener("fmg:envelope-opened", () => {
        startRoseScene();
    });

    // =========================================================
    // ЭТАП 6 — РАСТВОРЕНИЕ РОЗЫ В ЦИФРОВЫЕ ЧАСТИЦЫ И СЦЕНА ВОСПОМИНАНИЙ
    // =========================================================

    const dissolveCanvas = document.querySelector("#dissolveCanvas");
    const dissolveCtx = dissolveCanvas && typeof dissolveCanvas.getContext === "function"
        ? dissolveCanvas.getContext("2d", { alpha: true })
        : null;

    const letterScene = document.querySelector("#letterScene");
    const memoriesScene = document.querySelector("#memoriesScene");
    const memoriesViewer = document.querySelector("#memoriesViewer");
    const memoriesCounter = document.querySelector("#memoriesCounter");
    const memoriesDate = document.querySelector("#memoriesDate");
    const memoriesProgress = document.querySelector("#memoriesProgress");
    const photoStackStage = document.querySelector("#photoStackStage");
    const stackTapPrev = document.querySelector("#stackTapPrev");
    const stackTapNext = document.querySelector("#stackTapNext");
    const memoriesFrame = document.querySelector("#memoriesFrame");
    const photoStackDeck = document.querySelector("#photoStackDeck");
    const memoryZoomBtn = document.querySelector("#memoryZoomBtn");
    const memorySubNav = document.querySelector("#memorySubNav");
    const stackCompleteCard = document.querySelector("#stackCompleteCard");
    const stackBackToLastBtn = document.querySelector("#stackBackToLastBtn");
    const stackRestartBtn = document.querySelector("#stackRestartBtn");
    const memoriesEmpty = document.querySelector("#memoriesEmpty");
    const memoryCaption = document.querySelector("#memoryCaption");
    const memoryCaptionMeta = document.querySelector("#memoryCaptionMeta");
    const memoryNumber = document.querySelector("#memoryNumber");
    const memoryTitle = document.querySelector("#memoryTitle");
    const memoryText = document.querySelector("#memoryText");
    const memoryPrevBtn = document.querySelector("#memoryPrevBtn");
    const memoryNextBtn = document.querySelector("#memoryNextBtn");
    const memoriesHint = document.querySelector("#memoriesHint");
    const memoriesHintText = document.querySelector("#memoriesHintText");

    const memoryLightbox = document.querySelector("#memoryLightbox");
    const lightboxBackdrop = document.querySelector("#lightboxBackdrop");
    const lightboxCounter = document.querySelector("#lightboxCounter");
    const lightboxZoomToggle = document.querySelector("#lightboxZoomToggle");
    const lightboxCloseBtn = document.querySelector("#lightboxCloseBtn");
    const lightboxStage = document.querySelector("#lightboxStage");
    const lightboxPhotoBox = document.querySelector("#lightboxPhotoBox");
    const lightboxFloralSvg = document.querySelector("#lightboxFloralSvg");
    const lightboxImg = document.querySelector("#lightboxImg");
    const lightboxPrevBtn = document.querySelector("#lightboxPrevBtn");
    const lightboxNextBtn = document.querySelector("#lightboxNextBtn");
    const lightboxTitle = document.querySelector("#lightboxTitle");
    const lightboxCaption = document.querySelector("#lightboxCaption");

    const DISSOLVE_SPARK_CHARS = ["0", "1", "2", "6", "✦", "✧", "⋆", "◈", "*", "·", "+"];
    const DISSOLVE_SPARK_COLORS = ["#fff5f9", "#ffe6ef", "#f7a2bc", "#dd547e", "#a8204a"];

    // Лёгкий естественный наклон каждой фотографии, когда она лежит сверху в стопке
    const TOP_CARD_TILTS = [-0.55, 0.45, -0.7, 0.6, -0.35, 0.35];

    // Базовые смещения нижних фотографий (выглядывающие края стопки)
    const STACK_DEPTH_POSES = [
        { tx: 0,   ty: 0,  rot: 0,    scale: 1.000, shade: 0.00, opacity: 1.00 },
        { tx: 13,  ty: 7,  rot: 3.1,  scale: 0.974, shade: 0.28, opacity: 0.96 },
        { tx: -14, ty: 12, rot: -3.7, scale: 0.948, shade: 0.46, opacity: 0.90 },
        { tx: 16,  ty: 16, rot: 4.9,  scale: 0.924, shade: 0.60, opacity: 0.80 },
        { tx: -10, ty: 19, rot: -4.4, scale: 0.902, shade: 0.72, opacity: 0.62 }
    ];

    // Позиции карточек в спокойной собранной стопке под экраном завершения
    const COMPLETED_POSES = [
        { tx: -16, ty: 4,  rot: -5.2, scale: 0.95 },
        { tx: 14,  ty: 8,  rot: 4.4,  scale: 0.94 },
        { tx: -9,  ty: 11, rot: -2.6, scale: 0.93 },
        { tx: 10,  ty: 13, rot: 2.8,  scale: 0.92 },
        { tx: -4,  ty: 15, rot: -1.4, scale: 0.91 },
        { tx: 0,   ty: 0,  rot: 0.6,  scale: 0.96 }
    ];

    const memoriesState = {
        items: [],
        index: 0,
        photoIndex: 0,
        isShown: false,
        isCompleted: false,
        hasNavigated: false,
        lightboxOpen: false,
        lightboxZoom: 1,
        panX: 0,
        panY: 0,
        loadToken: 0,
        dissolveRaf: null,
        dissolveStart: 0,
        dissolveHiddenAt: 0,
        resumeDissolve: null,
        viewportRaf: null,
        dissolveParticles: null,
        dissolveCount: 0,
        dissolveDpr: 1,
        dissolveW: 0,
        dissolveH: 0,
        dissolveTimers: [],
        viewTimers: [],
        lastTriggerFocus: null,
        preloadCache: new Set(),
        ratioCache: new Map(),
        activeRatio: 4 / 3,
        cardW: 320,
        cardH: 240,
        deckKey: "",
        cardElements: [],
        leavingTimers: new Map(),
        flipToken: 0,
        flipBusyTimer: null,
        arriveTimer: null,
        lightboxFloralKey: "",
        dragActive: false,
        didDrag: false
    };

    function scheduleMemTimer(bucket, callback, delay) {
        const id = window.setTimeout(() => {
            const list = memoriesState[bucket];
            memoriesState[bucket] = list.filter((timerId) => timerId !== id);
            callback();
        }, delay);
        memoriesState[bucket].push(id);
        return id;
    }

    function clearMemTimers(bucket) {
        memoriesState[bucket].forEach((id) => window.clearTimeout(id));
        memoriesState[bucket] = [];
    }

    function stopDissolveLoop() {
        if (memoriesState.dissolveRaf !== null) {
            window.cancelAnimationFrame(memoriesState.dissolveRaf);
            memoriesState.dissolveRaf = null;
        }
    }

    function formatTwoDigits(num) {
        return num < 10 ? `0${num}` : String(num);
    }

    function clampNum(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function getPeekScale() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (vh <= 480 && vw >= 520) {
            return 0.62;
        }
        if (vw <= 420) {
            return 0.72;
        }
        if (vw <= 600) {
            return 0.80;
        }
        return 1.0;
    }

    function composeCardTransform(tx, ty, rotZ, rotY, scale) {
        const rY = rotY ? ` rotateY(${rotY.toFixed(2)}deg)` : "";
        return `translate3d(-50%, -50%, 0) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)${rY} rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    }

    function getDepthPose(cardIndex, depth) {
        const s = getPeekScale();
        if (depth <= 0) {
            const topRot = TOP_CARD_TILTS[cardIndex % TOP_CARD_TILTS.length];
            return { tx: 0, ty: 0, rot: topRot, scale: 1, shade: 0, opacity: 1 };
        }
        const base = STACK_DEPTH_POSES[Math.min(depth, STACK_DEPTH_POSES.length - 1)];
        // Небольшая вариация, чтобы стопка не выглядела одинаковой на каждом шаге
        const sign = ((cardIndex + depth) % 2 === 0) ? 1 : -1;
        const extraRot = (cardIndex % 3 - 1) * 0.45 * sign;
        return {
            tx: base.tx * s,
            ty: base.ty * s,
            rot: base.rot + extraRot,
            scale: base.scale,
            shade: base.shade,
            opacity: base.opacity
        };
    }

    function clearLeavingTimer(cardEl) {
        const prevTimer = memoriesState.leavingTimers.get(cardEl);
        if (prevTimer) {
            window.clearTimeout(prevTimer);
            memoriesState.leavingTimers.delete(cardEl);
        }
    }

    function clearAllLeavingTimers() {
        memoriesState.leavingTimers.forEach((timerId) => window.clearTimeout(timerId));
        memoriesState.leavingTimers.clear();
    }

    function markCardBusy(ms) {
        if (!memoriesFrame) {
            return;
        }
        window.clearTimeout(memoriesState.flipBusyTimer);
        memoriesFrame.classList.add("is-flipping");
        memoriesState.flipBusyTimer = window.setTimeout(() => {
            if (memoriesFrame) {
                memoriesFrame.classList.remove("is-flipping");
            }
        }, ms);
    }

    // ---- Деликатное цветочное обрамление для Lightbox (полноэкранный просмотр) ----

    function floralHash(n) {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return s - Math.floor(s);
    }

    function createSvgNode(tag, attrs) {
        const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
        if (attrs) {
            for (const key in attrs) {
                if (Object.prototype.hasOwnProperty.call(attrs, key)) {
                    el.setAttribute(key, String(attrs[key]));
                }
            }
        }
        return el;
    }

    function buildRoseCluster(parent, cx, cy, scale, angleDeg, compact, glowId) {
        const g = createSvgNode("g", {
            transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)}) scale(${scale.toFixed(2)})`
        });

        g.appendChild(createSvgNode("circle", {
            cx: 0, cy: 0, r: compact ? 15 : 19,
            fill: `url(#${glowId})`
        }));

        const leafPaths = [
            "M0,2 C-9,-2 -14,-8 -18,-13 C-10,-11 -5,-6 0,2 Z",
            "M0,2 C9,-2 15,-7 19,-11 C12,-10 6,-5 0,2 Z"
        ];
        leafPaths.forEach((d, idx) => {
            g.appendChild(createSvgNode("path", {
                d,
                fill: idx === 0 ? "rgba(92,134,112,0.52)" : "rgba(74,112,92,0.44)",
                stroke: "rgba(173,208,184,0.34)",
                "stroke-width": "0.55"
            }));
        });

        const petalCount = compact ? 4 : 6;
        const colors = ["#6e1233", "#9c1c45", "#c83866", "#e46890", "#f7a2bc", "#ffd4e3"];
        for (let i = 0; i < petalCount; i++) {
            const a = (i / petalCount) * 360 + (i % 2 === 0 ? 12 : -6);
            const rLen = compact ? 8.5 - i * 0.65 : 10.5 - i * 0.72;
            const pWidth = compact ? 5.2 - i * 0.35 : 6.2 - i * 0.36;
            const petal = createSvgNode("path", {
                d: `M0,0 C${(-pWidth).toFixed(1)},${(-rLen * 0.55).toFixed(1)} ${(-pWidth * 0.55).toFixed(1)},${(-rLen).toFixed(1)} 0,${(-rLen).toFixed(1)} C${(pWidth * 0.55).toFixed(1)},${(-rLen).toFixed(1)} ${(pWidth).toFixed(1)},${(-rLen * 0.55).toFixed(1)} 0,0 Z`,
                fill: colors[Math.min(i, colors.length - 1)],
                "fill-opacity": (0.72 + i * 0.04).toFixed(2),
                stroke: "rgba(255,214,228,0.28)",
                "stroke-width": "0.4",
                transform: `rotate(${a.toFixed(1)})`
            });
            g.appendChild(petal);
        }

        g.appendChild(createSvgNode("circle", {
            cx: 0, cy: 0, r: compact ? 1.8 : 2.3,
            fill: "#ffe6ef",
            opacity: "0.94"
        }));

        parent.appendChild(g);
    }

    function renderFloralFrameSVG(svgEl, frameW, frameH, pad, idPrefix) {
        if (!svgEl || frameW < 24 || frameH < 24) {
            return;
        }
        const totalW = Math.round(frameW + pad * 2);
        const totalH = Math.round(frameH + pad * 2);
        const compact = frameW < 340 || frameH < 220;

        svgEl.style.left = `${-pad}px`;
        svgEl.style.top = `${-pad}px`;
        svgEl.style.width = `${totalW}px`;
        svgEl.style.height = `${totalH}px`;
        svgEl.setAttribute("viewBox", `0 0 ${totalW} ${totalH}`);
        svgEl.setAttribute("width", String(totalW));
        svgEl.setAttribute("height", String(totalH));

        const frag = document.createDocumentFragment();
        const defs = createSvgNode("defs");

        const glowId = `floralBudGlow-${idPrefix}`;
        const glowGrad = createSvgNode("radialGradient", { id: glowId, cx: "50%", cy: "50%", r: "50%" });
        glowGrad.appendChild(createSvgNode("stop", { offset: "0%", "stop-color": "#f7a2bc", "stop-opacity": "0.34" }));
        glowGrad.appendChild(createSvgNode("stop", { offset: "52%", "stop-color": "#a8204a", "stop-opacity": "0.14" }));
        glowGrad.appendChild(createSvgNode("stop", { offset: "100%", "stop-color": "#480a20", "stop-opacity": "0" }));
        defs.appendChild(glowGrad);

        const vineId = `floralVine-${idPrefix}`;
        const vineGrad = createSvgNode("linearGradient", { id: vineId, x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
        vineGrad.appendChild(createSvgNode("stop", { offset: "0%", "stop-color": "#f7a2bc", "stop-opacity": "0.52" }));
        vineGrad.appendChild(createSvgNode("stop", { offset: "50%", "stop-color": "#a8204a", "stop-opacity": "0.32" }));
        vineGrad.appendChild(createSvgNode("stop", { offset: "100%", "stop-color": "#dd547e", "stop-opacity": "0.48" }));
        defs.appendChild(vineGrad);
        frag.appendChild(defs);

        const x0 = pad;
        const y0 = pad;
        const x1 = pad + frameW;
        const y1 = pad + frameH;
        const off = compact ? 5 : 7;
        const armX = Math.min(frameW * 0.34, compact ? 64 : 112);
        const armY = Math.min(frameH * 0.34, compact ? 52 : 90);

        const vinesGroup = createSvgNode("g", {
            fill: "none",
            stroke: `url(#${vineId})`,
            "stroke-width": compact ? "0.9" : "1.05",
            "stroke-linecap": "round"
        });
        const cornerArcs = [
            `M${(x0 + armX).toFixed(1)},${(y0 - off).toFixed(1)} Q${(x0 + armX * 0.42).toFixed(1)},${(y0 - off - 6).toFixed(1)} ${(x0 - off * 0.3).toFixed(1)},${(y0 - off * 0.3).toFixed(1)} Q${(x0 - off - 6).toFixed(1)},${(y0 + armY * 0.42).toFixed(1)} ${(x0 - off).toFixed(1)},${(y0 + armY).toFixed(1)}`,
            `M${(x1 - armX).toFixed(1)},${(y0 - off).toFixed(1)} Q${(x1 - armX * 0.4).toFixed(1)},${(y0 - off - 5).toFixed(1)} ${(x1 + off * 0.3).toFixed(1)},${(y0 - off * 0.3).toFixed(1)} Q${(x1 + off + 5).toFixed(1)},${(y0 + armY * 0.42).toFixed(1)} ${(x1 + off).toFixed(1)},${(y0 + armY).toFixed(1)}`,
            `M${(x1 - armX).toFixed(1)},${(y1 + off).toFixed(1)} Q${(x1 - armX * 0.42).toFixed(1)},${(y1 + off + 6).toFixed(1)} ${(x1 + off * 0.3).toFixed(1)},${(y1 + off * 0.3).toFixed(1)} Q${(x1 + off + 6).toFixed(1)},${(y1 - armY * 0.42).toFixed(1)} ${(x1 + off).toFixed(1)},${(y1 - armY).toFixed(1)}`,
            `M${(x0 + armX).toFixed(1)},${(y1 + off).toFixed(1)} Q${(x0 + armX * 0.4).toFixed(1)},${(y1 + off + 5).toFixed(1)} ${(x0 - off * 0.3).toFixed(1)},${(y1 + off * 0.3).toFixed(1)} Q${(x0 - off - 5).toFixed(1)},${(y1 - armY * 0.42).toFixed(1)} ${(x0 - off).toFixed(1)},${(y1 - armY).toFixed(1)}`
        ];
        cornerArcs.forEach((d) => vinesGroup.appendChild(createSvgNode("path", { d })));
        frag.appendChild(vinesGroup);

        const clusters = createSvgNode("g");
        buildRoseCluster(clusters, x0 - 2, y0 - 2, compact ? 0.68 : 0.88, -32, compact, glowId);
        buildRoseCluster(clusters, x1 + 2, y1 + 2, compact ? 0.68 : 0.88, 148, compact, glowId);
        buildRoseCluster(clusters, x1 + 1, y0 - 1, compact ? 0.46 : 0.60, 40, true, glowId);
        buildRoseCluster(clusters, x0 - 1, y1 + 1, compact ? 0.46 : 0.60, -140, true, glowId);
        frag.appendChild(clusters);

        const twinkleGroups = [
            createSvgNode("g", { class: "floral-twinkle floral-twinkle--a" }),
            createSvgNode("g", { class: "floral-twinkle floral-twinkle--b" }),
            createSvgNode("g", { class: "floral-twinkle floral-twinkle--c" })
        ];
        const dotColors = ["#ffe6ef", "#f7a2bc", "#dd547e", "#c93664"];
        const perEdgeH = compact ? 5 : 8;
        const perEdgeV = compact ? 4 : 6;
        let seedIdx = 1;

        const addEdgeParticle = (px, py, groupIdx) => {
            const h1 = floralHash(seedIdx * 1.7);
            const h2 = floralHash(seedIdx * 3.1 + 9.2);
            const color = dotColors[seedIdx % dotColors.length];
            const target = twinkleGroups[groupIdx];
            if (h1 > 0.82) {
                const s = compact ? 2.6 : 3.4;
                target.appendChild(createSvgNode("path", {
                    d: `M${px.toFixed(1)},${(py - s).toFixed(1)} L${(px + s * 0.28).toFixed(1)},${(py - s * 0.28).toFixed(1)} L${(px + s).toFixed(1)},${py.toFixed(1)} L${(px + s * 0.28).toFixed(1)},${(py + s * 0.28).toFixed(1)} L${px.toFixed(1)},${(py + s).toFixed(1)} L${(px - s * 0.28).toFixed(1)},${(py + s * 0.28).toFixed(1)} L${(px - s).toFixed(1)},${py.toFixed(1)} L${(px - s * 0.28).toFixed(1)},${(py - s * 0.28).toFixed(1)} Z`,
                    fill: "#fff5f9",
                    opacity: (0.7 + h2 * 0.28).toFixed(2)
                }));
            } else if (h1 > 0.62) {
                const ang = h2 * 360;
                target.appendChild(createSvgNode("ellipse", {
                    cx: px.toFixed(1),
                    cy: py.toFixed(1),
                    rx: (compact ? 2.2 : 2.9).toFixed(1),
                    ry: (compact ? 1.0 : 1.3).toFixed(1),
                    fill: color,
                    opacity: (0.48 + h2 * 0.36).toFixed(2),
                    transform: `rotate(${ang.toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})`
                }));
            } else {
                const r = (compact ? 0.95 : 1.15) + h2 * 0.95;
                target.appendChild(createSvgNode("circle", {
                    cx: px.toFixed(1),
                    cy: py.toFixed(1),
                    r: r.toFixed(2),
                    fill: color,
                    opacity: (0.52 + h2 * 0.42).toFixed(2)
                }));
            }
            seedIdx += 1;
        };

        for (let i = 0; i < perEdgeH; i++) {
            const u = 0.14 + (i / Math.max(1, perEdgeH - 1)) * 0.72;
            const dTop = 4 + floralHash(i * 5.3) * (pad - 7);
            const dBot = 4 + floralHash(i * 7.1 + 3) * (pad - 7);
            addEdgeParticle(x0 + u * frameW, y0 - dTop, i % 3);
            addEdgeParticle(x0 + u * frameW, y1 + dBot, (i + 1) % 3);
        }
        for (let i = 0; i < perEdgeV; i++) {
            const v = 0.16 + (i / Math.max(1, perEdgeV - 1)) * 0.68;
            const dLeft = 4 + floralHash(i * 4.7 + 11) * (pad - 7);
            const dRight = 4 + floralHash(i * 6.3 + 17) * (pad - 7);
            addEdgeParticle(x0 - dLeft, y0 + v * frameH, (i + 2) % 3);
            addEdgeParticle(x1 + dRight, y0 + v * frameH, i % 3);
        }

        const midMarks = createSvgNode("g", {
            stroke: "rgba(247,162,188,0.44)",
            "stroke-width": "0.85",
            "stroke-linecap": "round"
        });
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const mk = 4.5;
        midMarks.appendChild(createSvgNode("line", { x1: mx - mk, y1: y0 - 4.5, x2: mx + mk, y2: y0 - 4.5 }));
        midMarks.appendChild(createSvgNode("line", { x1: mx - mk, y1: y1 + 4.5, x2: mx + mk, y2: y1 + 4.5 }));
        midMarks.appendChild(createSvgNode("line", { x1: x0 - 4.5, y1: my - mk, x2: x0 - 4.5, y2: my + mk }));
        midMarks.appendChild(createSvgNode("line", { x1: x1 + 4.5, y1: my - mk, x2: x1 + 4.5, y2: my + mk }));
        frag.appendChild(midMarks);

        twinkleGroups.forEach((grp) => frag.appendChild(grp));
        svgEl.replaceChildren(frag);
    }

    function syncLightboxFloralFrame() {
        if (!lightboxFloralSvg || !lightboxImg || !memoriesState.lightboxOpen) {
            return;
        }
        const natW = lightboxImg.naturalWidth;
        const natH = lightboxImg.naturalHeight;
        const rectW = lightboxImg.clientWidth;
        const rectH = lightboxImg.clientHeight;
        if (!natW || !natH || rectW < 30 || rectH < 30) {
            return;
        }
        const isMobile = window.innerWidth <= 600 || window.innerHeight <= 480;
        const pad = isMobile ? 16 : 24;
        const key = `${Math.round(rectW)}x${Math.round(rectH)}@${pad}`;
        if (key !== memoriesState.lightboxFloralKey) {
            memoriesState.lightboxFloralKey = key;
            renderFloralFrameSVG(lightboxFloralSvg, rectW, rectH, pad, "lb");
        }
    }

    // ---- Расчёт размеров стопки физических фотографий ----

    function fitMemoriesFrameToRatio(ratio) {
        if (!memoriesFrame || memoriesState.items.length === 0) {
            if (memoriesFrame) {
                memoriesFrame.style.width = "";
                memoriesFrame.style.height = "";
                memoriesFrame.classList.add("is-empty-frame");
            }
            return;
        }

        const safeRatio = (Number.isFinite(ratio) && ratio > 0.25 && ratio < 4.5) ? ratio : (4 / 3);
        memoriesState.activeRatio = safeRatio;
        memoriesFrame.classList.remove("is-empty-frame");

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isLandscapeSpread = vh <= 480 && vw >= 520;
        const isMobile = vw <= 600;
        const stageRect = photoStackStage ? photoStackStage.getBoundingClientRect() : null;

        let availW = stageRect && stageRect.width > 80
            ? stageRect.width
            : (isLandscapeSpread ? Math.round(Math.min(vw - 28, 720) * 0.56) : Math.min(vw - 24, 960));
        let availH = stageRect && stageRect.height > 80
            ? stageRect.height
            : (isLandscapeSpread ? Math.max(150, vh - 125) : Math.max(180, vh - 260));

        // Запас на выглядывающие края соседних фотографий и лёгкий поворот в стопке
        const reserveW = isLandscapeSpread ? 46 : (isMobile ? 42 : 96);
        const reserveH = isLandscapeSpread ? 34 : (isMobile ? 38 : 54);
        const maxCardW = isLandscapeSpread
            ? Math.max(160, Math.min(360, availW - reserveW))
            : Math.max(200, Math.min(isMobile ? 420 : 560, availW - reserveW));
        const maxCardH = isLandscapeSpread
            ? Math.max(120, Math.min(250, availH - reserveH))
            : Math.max(150, Math.min(isMobile ? 340 : 420, availH - reserveH));

        let cardW = maxCardW;
        let cardH = cardW / safeRatio;
        if (cardH > maxCardH) {
            cardH = maxCardH;
            cardW = cardH * safeRatio;
        }

        const cw = Math.round(cardW);
        const ch = Math.round(cardH);
        memoriesState.cardW = cw;
        memoriesState.cardH = ch;

        memoriesFrame.style.width = `${cw}px`;
        memoriesFrame.style.height = `${ch}px`;

        // Обновляем габариты всех отпечатков в стопке
        for (let i = 0; i < memoriesState.cardElements.length; i++) {
            const cardEl = memoriesState.cardElements[i];
            cardEl.style.width = `${cw}px`;
            cardEl.style.height = `${ch}px`;
        }
    }

    // ---- Построение и обновление стопки настоящих фотографий ----

    function normalizeMemoriesData() {
        const raw = Array.isArray(window.MEMORIES) ? window.MEMORIES : [];
        const normalized = [];

        for (let i = 0; i < raw.length; i++) {
            const entry = raw[i];
            if (!entry || typeof entry !== "object") {
                continue;
            }
            let photos = [];
            if (Array.isArray(entry.images)) {
                photos = entry.images
                    .filter((src) => typeof src === "string" && src.trim().length > 0)
                    .map((src) => src.trim());
            } else if (typeof entry.image === "string" && entry.image.trim().length > 0) {
                photos = [entry.image.trim()];
            }
            if (photos.length === 0) {
                continue;
            }
            const titleVal = typeof entry.title === "string" ? entry.title : "";
            const descVal = typeof entry.description === "string"
                ? entry.description
                : (typeof entry.text === "string" ? entry.text : "");
            const numVal = typeof entry.number === "string" && entry.number.trim().length > 0
                ? entry.number.trim()
                : formatTwoDigits(normalized.length + 1);
            normalized.push({
                id: typeof entry.id === "string" && entry.id.trim().length > 0
                    ? entry.id.trim()
                    : `memory-${numVal}`,
                number: numVal,
                title: titleVal,
                description: descVal,
                text: descVal,
                date: typeof entry.date === "string" ? entry.date.trim() : "",
                alt: typeof entry.alt === "string" ? entry.alt.trim() : "",
                images: photos
            });
        }
        return normalized;
    }

    function setCardImage(cardEl, src, altText, isPriority, cardIndex) {
        if (!cardEl) {
            return;
        }
        const img = cardEl.querySelector(".photo-print-img");
        const fallback = cardEl.querySelector(".photo-print-fallback");
        if (!img) {
            return;
        }

        if (img.dataset.loadedSrc === src && img.classList.contains("is-loaded")) {
            if (fallback) {
                fallback.classList.remove("is-visible");
            }
            return;
        }

        img.alt = altText;
        img.decoding = "async";
        img.loading = isPriority ? "eager" : "auto";
        img.dataset.targetSrc = src;

        if (fallback) {
            fallback.classList.remove("is-visible");
        }

        const handleLoad = () => {
            if (img.dataset.targetSrc !== src) {
                return;
            }
            img.dataset.loadedSrc = src;
            img.classList.add("is-loaded");
            if (fallback) {
                fallback.classList.remove("is-visible");
            }
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                const exactRatio = img.naturalWidth / img.naturalHeight;
                memoriesState.ratioCache.set(src, exactRatio);
                if (cardIndex === memoriesState.index && !memoriesState.isCompleted) {
                    fitMemoriesFrameToRatio(exactRatio);
                    layoutStackDeck({ animate: false });
                    syncDissolveTargetRect();
                }
            }
        };

        const handleError = () => {
            if (img.dataset.targetSrc !== src) {
                return;
            }
            img.classList.remove("is-loaded");
            if (fallback) {
                fallback.classList.add("is-visible");
            }
        };

        img.onload = handleLoad;
        img.onerror = handleError;
        img.classList.remove("is-loaded");
        img.src = src;

        if (img.complete && img.naturalWidth > 0 && img.currentSrc) {
            handleLoad();
        }
    }

    function buildStackDeck() {
        if (!photoStackDeck) {
            return;
        }
        const items = memoriesState.items;
        const newKey = items.map((item) => `${item.id}:${item.images.join(",")}`).join("|");
        if (newKey === memoriesState.deckKey && memoriesState.cardElements.length === items.length) {
            return;
        }

        clearAllLeavingTimers();
        memoriesState.deckKey = newKey;
        memoriesState.cardElements = [];

        if (items.length === 0) {
            photoStackDeck.replaceChildren();
            return;
        }

        const frag = document.createDocumentFragment();
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const src = item.images[0];
            const altText = item.alt || item.title || item.description || `Спогад ${item.number}`;

            const figure = document.createElement("figure");
            figure.className = "photo-print";
            figure.dataset.cardIndex = String(i);
            figure.style.width = `${memoriesState.cardW}px`;
            figure.style.height = `${memoriesState.cardH}px`;

            const paper = document.createElement("div");
            paper.className = "photo-print-paper";

            const media = document.createElement("div");
            media.className = "photo-print-media";

            const img = document.createElement("img");
            img.className = "photo-print-img";
            img.draggable = false;

            const sheen = document.createElement("span");
            sheen.className = "photo-print-sheen";
            sheen.setAttribute("aria-hidden", "true");

            const shade = document.createElement("span");
            shade.className = "photo-print-shade";
            shade.setAttribute("aria-hidden", "true");

            const fallback = document.createElement("div");
            fallback.className = "photo-print-fallback";
            fallback.setAttribute("aria-hidden", "true");
            const glyph = document.createElement("span");
            glyph.className = "photo-print-fallback-glyph";
            glyph.textContent = "✦";
            const fbText = document.createElement("span");
            fbText.className = "photo-print-fallback-text";
            fbText.textContent = "Фото завантажується…";
            fallback.appendChild(glyph);
            fallback.appendChild(fbText);

            media.appendChild(img);
            media.appendChild(sheen);
            media.appendChild(shade);
            media.appendChild(fallback);
            paper.appendChild(media);
            figure.appendChild(paper);
            frag.appendChild(figure);

            memoriesState.cardElements.push(figure);
            setCardImage(figure, src, altText, i < 3, i);
        }

        photoStackDeck.replaceChildren(frag);
    }

    function applyCardRestingPose(cardEl, cardIndex, currentIndex, completed, animate, deferReflow) {
        if (!cardEl) {
            return;
        }
        const sheen = cardEl.querySelector(".photo-print-sheen");

        if (!animate) {
            cardEl.classList.add("is-restoring");
        } else {
            cardEl.classList.remove("is-restoring");
        }

        cardEl.classList.remove("is-dragging", "is-snapping", "is-leaving");

        if (completed) {
            const pose = COMPLETED_POSES[cardIndex % COMPLETED_POSES.length];
            const s = getPeekScale();
            cardEl.classList.remove("is-top", "is-hidden-layer");
            cardEl.style.zIndex = String(2 + cardIndex);
            cardEl.style.opacity = "0.78";
            cardEl.style.setProperty("--layer-shade", "0.68");
            cardEl.style.transform = composeCardTransform(pose.tx * s, pose.ty * s, pose.rot, 0, pose.scale);
            cardEl.setAttribute("aria-hidden", "true");
            if (sheen) {
                sheen.style.opacity = "0";
                sheen.style.setProperty("--sheen-x", "0%");
            }
        } else if (cardIndex < currentIndex) {
            // Уже перелистнутые снимки — аккуратно уведены за левый край
            cardEl.classList.remove("is-top");
            cardEl.classList.add("is-hidden-layer");
            cardEl.style.zIndex = String(1);
            cardEl.style.opacity = "0";
            cardEl.style.setProperty("--layer-shade", "0.55");
            const exitDist = Math.round(memoriesState.cardW * 0.92 + 54);
            cardEl.style.transform = composeCardTransform(-exitDist, -18, -15, -14, 0.95);
            cardEl.setAttribute("aria-hidden", "true");
            if (sheen) {
                sheen.style.opacity = "0";
            }
        } else {
            const depth = cardIndex - currentIndex;
            const pose = getDepthPose(cardIndex, depth);
            const isTop = depth === 0;
            cardEl.classList.toggle("is-top", isTop);
            cardEl.classList.toggle("is-hidden-layer", depth >= 5);
            cardEl.style.zIndex = String(20 - Math.min(depth, 18));
            cardEl.style.opacity = depth >= 5 ? "0" : String(pose.opacity);
            cardEl.style.setProperty("--layer-shade", pose.shade.toFixed(2));
            cardEl.style.transform = composeCardTransform(pose.tx, pose.ty, pose.rot, 0, pose.scale);
            cardEl.setAttribute("aria-hidden", isTop ? "false" : "true");
            if (sheen) {
                sheen.style.opacity = "0";
                sheen.style.setProperty("--sheen-x", "0%");
            }
        }

        if (!animate && !deferReflow) {
            void cardEl.offsetWidth;
            cardEl.classList.remove("is-restoring");
        }
    }

    function layoutStackDeck(options) {
        const opts = options || {};
        const animate = opts.animate !== false && !reducedMotionQuery.matches;
        const skipIndex = typeof opts.skipIndex === "number" ? opts.skipIndex : -1;
        const total = memoriesState.cardElements.length;
        for (let i = 0; i < total; i++) {
            if (i === skipIndex) {
                continue;
            }
            const cardEl = memoriesState.cardElements[i];
            clearLeavingTimer(cardEl);
            applyCardRestingPose(cardEl, i, memoriesState.index, memoriesState.isCompleted, animate, !animate);
        }
        // Единый reflow вместо N принудительных пересчётов layout в цикле
        if (!animate && total > 0 && photoStackDeck) {
            void photoStackDeck.offsetWidth;
            for (let i = 0; i < total; i++) {
                if (i !== skipIndex) {
                    memoriesState.cardElements[i].classList.remove("is-restoring");
                }
            }
        }
    }

    function animateCardLeaving(cardEl, direction, startTransform) {
        if (!cardEl || reducedMotionQuery.matches) {
            if (cardEl) {
                applyCardRestingPose(cardEl, Number(cardEl.dataset.cardIndex), memoriesState.index, memoriesState.isCompleted, false);
            }
            return;
        }

        clearLeavingTimer(cardEl);
        const token = ++memoriesState.flipToken;
        const sheen = cardEl.querySelector(".photo-print-sheen");
        const exitDir = direction >= 0 ? -1 : 1; // forward (next) tosses card left like turning a page
        const exitX = Math.round(memoriesState.cardW * 0.96 + 64) * exitDir;
        const exitY = -20;
        const exitRotZ = 16.5 * exitDir;
        const exitRotY = 15 * exitDir;

        cardEl.classList.remove("is-top", "is-dragging", "is-snapping", "is-hidden-layer");
        cardEl.setAttribute("aria-hidden", "true");
        cardEl.style.zIndex = "26";

        if (startTransform) {
            cardEl.classList.add("is-restoring");
            cardEl.style.transform = startTransform;
            void cardEl.offsetWidth;
            cardEl.classList.remove("is-restoring");
        }

        cardEl.classList.add("is-leaving");
        if (sheen) {
            sheen.style.transition = "opacity 0.3s ease, transform 0.44s ease";
            sheen.style.opacity = "0.52";
            sheen.style.setProperty("--sheen-x", exitDir < 0 ? "-55%" : "55%");
        }

        window.requestAnimationFrame(() => {
            if (!cardEl.classList.contains("is-leaving")) {
                return;
            }
            cardEl.style.opacity = "0";
            cardEl.style.transform = composeCardTransform(exitX, exitY, exitRotZ, exitRotY, 0.94);
        });

        const timerId = window.setTimeout(() => {
            memoriesState.leavingTimers.delete(cardEl);
            if (!cardEl.classList.contains("is-leaving")) {
                return;
            }
            cardEl.classList.remove("is-leaving");
            if (sheen) {
                sheen.style.transition = "";
                sheen.style.opacity = "0";
                sheen.style.setProperty("--sheen-x", "0%");
            }
            const idx = Number(cardEl.dataset.cardIndex);
            if (token === memoriesState.flipToken || idx !== memoriesState.index || memoriesState.isCompleted) {
                applyCardRestingPose(cardEl, idx, memoriesState.index, memoriesState.isCompleted, false);
            }
        }, 490);
        memoriesState.leavingTimers.set(cardEl, timerId);
    }

    function animateCardReturning(cardEl, cardIndex) {
        if (!cardEl || reducedMotionQuery.matches) {
            applyCardRestingPose(cardEl, cardIndex, memoriesState.index, memoriesState.isCompleted, false);
            return;
        }

        clearLeavingTimer(cardEl);
        const exitDist = Math.round(memoriesState.cardW * 0.88 + 48);
        const sheen = cardEl.querySelector(".photo-print-sheen");

        cardEl.classList.remove("is-leaving", "is-dragging", "is-snapping", "is-hidden-layer");
        cardEl.classList.add("is-restoring", "is-top");
        cardEl.setAttribute("aria-hidden", "false");
        cardEl.style.zIndex = "24";
        cardEl.style.opacity = "0.24";
        cardEl.style.setProperty("--layer-shade", "0.14");
        cardEl.style.transform = composeCardTransform(-exitDist, -16, -14, -14, 0.96);
        if (sheen) {
            sheen.style.opacity = "0.42";
            sheen.style.setProperty("--sheen-x", "-36%");
        }
        void cardEl.offsetWidth;
        cardEl.classList.remove("is-restoring");

        window.requestAnimationFrame(() => {
            applyCardRestingPose(cardEl, cardIndex, memoriesState.index, memoriesState.isCompleted, true);
        });
    }

    function applyLivePeekProgress(progress) {
        if (memoriesState.isCompleted) {
            return;
        }
        const nextIdx = memoriesState.index + 1;
        if (nextIdx >= memoriesState.cardElements.length) {
            return;
        }
        const nextCard = memoriesState.cardElements[nextIdx];
        if (!nextCard || nextCard.classList.contains("is-leaving")) {
            return;
        }
        const fromPose = getDepthPose(nextIdx, 1);
        const toPose = getDepthPose(nextIdx, 0);
        const t = clampNum(progress, 0, 1);
        const tx = fromPose.tx + (toPose.tx - fromPose.tx) * t;
        const ty = fromPose.ty + (toPose.ty - fromPose.ty) * t;
        const rot = fromPose.rot + (toPose.rot - fromPose.rot) * t;
        const scale = fromPose.scale + (toPose.scale - fromPose.scale) * t;
        const shade = fromPose.shade * (1 - t);
        const opacity = fromPose.opacity + (1 - fromPose.opacity) * t;

        nextCard.classList.add("is-dragging");
        nextCard.style.opacity = opacity.toFixed(3);
        nextCard.style.setProperty("--layer-shade", shade.toFixed(3));
        nextCard.style.transform = composeCardTransform(tx, ty, rot, 0, scale);
    }

    function releaseLivePeek() {
        const nextIdx = memoriesState.index + 1;
        if (nextIdx >= memoriesState.cardElements.length) {
            return;
        }
        const nextCard = memoriesState.cardElements[nextIdx];
        if (!nextCard || nextCard.classList.contains("is-leaving")) {
            return;
        }
        nextCard.classList.remove("is-dragging");
        applyCardRestingPose(nextCard, nextIdx, memoriesState.index, memoriesState.isCompleted, true);
    }

    function loadMemoriesData() {
        memoriesState.items = normalizeMemoriesData();
        if (memoriesState.index >= memoriesState.items.length) {
            memoriesState.index = Math.max(0, memoriesState.items.length - 1);
            memoriesState.photoIndex = 0;
        }
        buildProgressDots();
        buildStackDeck();
    }

    function buildProgressDots() {
        if (!memoriesProgress) {
            return;
        }
        const total = memoriesState.items.length;
        if (total === 0) {
            memoriesProgress.replaceChildren();
            return;
        }

        const frag = document.createDocumentFragment();
        for (let i = 0; i < total; i++) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "mem-progress-dot";
            btn.setAttribute("role", "tab");
            btn.setAttribute("aria-label", `Фото ${i + 1} з ${total}`);
            btn.setAttribute("aria-selected", i === memoriesState.index ? "true" : "false");
            btn.dataset.memIndex = String(i);
            frag.appendChild(btn);
        }
        memoriesProgress.replaceChildren(frag);
    }

    function updateProgressDots() {
        if (!memoriesProgress) {
            return;
        }
        const dots = memoriesProgress.children;
        for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            const isActive = !memoriesState.isCompleted && i === memoriesState.index;
            const isPast = memoriesState.isCompleted || i < memoriesState.index;
            dot.classList.toggle("is-active", isActive);
            dot.classList.toggle("is-past", isPast && !isActive);
            dot.setAttribute("aria-selected", isActive ? "true" : "false");
        }
    }

    function preloadAdjacentPhotos() {
        const items = memoriesState.items;
        if (items.length === 0) {
            return;
        }
        const candidates = [];
        for (let d = -1; d <= 2; d++) {
            const idx = memoriesState.index + d;
            if (idx >= 0 && idx < items.length) {
                candidates.push(items[idx].images[0]);
            }
        }
        const cur = items[memoriesState.index];
        if (cur && cur.images.length > 1) {
            candidates.push(cur.images[(memoriesState.photoIndex + 1) % cur.images.length]);
        }
        for (let i = 0; i < candidates.length; i++) {
            const src = candidates[i];
            if (!src || memoriesState.preloadCache.has(src)) {
                continue;
            }
            memoriesState.preloadCache.add(src);
            const pre = new Image();
            pre.decoding = "async";
            pre.src = src;
        }
    }

    function buildSubPhotoDots(item) {
        if (!memorySubNav) {
            return;
        }
        if (!item || item.images.length <= 1 || memoriesState.isCompleted) {
            memorySubNav.hidden = true;
            memorySubNav.replaceChildren();
            return;
        }

        const frag = document.createDocumentFragment();
        for (let i = 0; i < item.images.length; i++) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = i === memoriesState.photoIndex ? "mem-sub-dot is-active" : "mem-sub-dot";
            btn.setAttribute("aria-label", `Кадр ${i + 1} з ${item.images.length}`);
            btn.setAttribute("aria-current", i === memoriesState.photoIndex ? "true" : "false");
            btn.dataset.subIndex = String(i);
            frag.appendChild(btn);
        }
        memorySubNav.replaceChildren(frag);
        memorySubNav.hidden = false;
    }

    function updateNavState() {
        const total = memoriesState.items.length;
        const hasItems = total > 0;
        const cur = hasItems && !memoriesState.isCompleted ? memoriesState.items[memoriesState.index] : null;

        if (memoriesCounter) {
            if (!hasItems) {
                memoriesCounter.textContent = "00 / 00";
            } else if (memoriesState.isCompleted) {
                memoriesCounter.textContent = `${formatTwoDigits(total)} / ${formatTwoDigits(total)}`;
            } else {
                memoriesCounter.textContent = `${formatTwoDigits(memoriesState.index + 1)} / ${formatTwoDigits(total)}`;
            }
        }

        if (memoriesDate) {
            if (cur && cur.date) {
                memoriesDate.textContent = cur.date;
                memoriesDate.setAttribute("aria-hidden", "false");
            } else {
                memoriesDate.textContent = "";
                memoriesDate.setAttribute("aria-hidden", "true");
            }
        }

        const canPrev = hasItems && (memoriesState.isCompleted || memoriesState.index > 0 || memoriesState.photoIndex > 0);
        const canNext = hasItems && !memoriesState.isCompleted;
        const isLastPhoto = hasItems && !memoriesState.isCompleted && memoriesState.index === total - 1 && (!cur || memoriesState.photoIndex >= cur.images.length - 1);
        const hasLetterNext = Boolean(letterScene && isLastPhoto);

        if (memoryPrevBtn) {
            memoryPrevBtn.setAttribute("aria-disabled", canPrev ? "false" : "true");
        }
        if (memoryNextBtn) {
            memoryNextBtn.setAttribute("aria-disabled", canNext ? "false" : "true");
            memoryNextBtn.classList.toggle("is-final-step", hasLetterNext);
            memoryNextBtn.setAttribute("aria-label", hasLetterNext ? "Перейти до листа" : "Наступне фото");
        }
        if (stackTapPrev) {
            stackTapPrev.hidden = !canPrev;
        }
        if (stackTapNext) {
            stackTapNext.hidden = !canNext;
            stackTapNext.setAttribute("aria-label", hasLetterNext ? "Перейти до листа" : "Наступне фото");
        }

        if (memoriesHintText) {
            if (!hasItems) {
                memoriesHintText.textContent = "Скоро тут з’являться наші фото";
            } else if (memoriesState.isCompleted) {
                memoriesHintText.textContent = "Можна повернутися до стопки";
            } else if (hasLetterNext) {
                memoriesHintText.textContent = "Торкнись далі — попереду лист";
            } else if (memoriesState.hasNavigated) {
                memoriesHintText.textContent = "Гортай або натискай, щоб перебирати";
            } else {
                memoriesHintText.textContent = "Перебирай фото, як у руках";
            }
        }
        if (memoriesHint) {
            memoriesHint.classList.toggle("is-subtle", memoriesState.hasNavigated && hasItems && !memoriesState.isCompleted);
        }

        updateProgressDots();
    }

    function hideCaptionElements() {
        if (memoryCaptionMeta) {
            memoryCaptionMeta.classList.remove("is-visible");
            memoryCaptionMeta.classList.add("is-hiding");
        }
        if (memoryTitle) {
            memoryTitle.classList.remove("is-visible");
            memoryTitle.classList.add("is-hiding");
        }
        if (memoryText) {
            memoryText.classList.remove("is-visible");
            memoryText.classList.add("is-hiding");
        }
    }

    function revealCaptionSequence(item, token, immediate, delayBase) {
        const updateDom = () => {
            if (token !== memoriesState.loadToken) {
                return;
            }
            if (memoryNumber) {
                memoryNumber.textContent = item.number;
            }
            if (memoryTitle) {
                memoryTitle.textContent = item.title;
                memoryTitle.hidden = !item.title;
            }
            if (memoryText) {
                memoryText.textContent = item.description;
                memoryText.hidden = !item.description;
            }
            if (memoryCaptionMeta) {
                memoryCaptionMeta.classList.remove("is-hiding");
            }
            if (memoryTitle) {
                memoryTitle.classList.remove("is-hiding");
            }
            if (memoryText) {
                memoryText.classList.remove("is-hiding");
            }

            if (immediate) {
                if (memoryCaptionMeta) memoryCaptionMeta.classList.add("is-visible");
                if (memoryTitle && item.title) memoryTitle.classList.add("is-visible");
                if (memoryText && item.description) memoryText.classList.add("is-visible");
                return;
            }

            window.requestAnimationFrame(() => {
                if (token !== memoriesState.loadToken) {
                    return;
                }
                scheduleMemTimer("viewTimers", () => {
                    if (token === memoriesState.loadToken && memoryCaptionMeta) {
                        memoryCaptionMeta.classList.add("is-visible");
                    }
                }, 40);
                scheduleMemTimer("viewTimers", () => {
                    if (token === memoriesState.loadToken && memoryTitle && item.title) {
                        memoryTitle.classList.add("is-visible");
                    }
                }, 115);
                scheduleMemTimer("viewTimers", () => {
                    if (token === memoriesState.loadToken && memoryText && item.description) {
                        memoryText.classList.add("is-visible");
                    }
                }, 190);
            });
        };

        if (immediate || delayBase <= 0) {
            updateDom();
        } else {
            scheduleMemTimer("viewTimers", updateDom, delayBase);
        }
    }

    function renderCurrentMemory(direction, opts) {
        const options = opts || {};
        const total = memoriesState.items.length;
        const hasItems = total > 0;
        const reduceMotion = reducedMotionQuery.matches;

        if (memoriesViewer) {
            memoriesViewer.classList.toggle("is-empty-state", !hasItems);
        }
        if (memoriesFrame) {
            memoriesFrame.classList.toggle("is-completed", memoriesState.isCompleted);
        }
        if (memoryCaption) {
            memoryCaption.classList.toggle("is-empty", !hasItems);
            memoryCaption.classList.toggle("is-hidden-complete", hasItems && memoriesState.isCompleted);
        }
        if (memoriesEmpty) {
            memoriesEmpty.hidden = hasItems;
        }
        if (stackCompleteCard) {
            stackCompleteCard.hidden = !(hasItems && memoriesState.isCompleted);
        }
        if (memoryZoomBtn) {
            memoryZoomBtn.hidden = !hasItems || memoriesState.isCompleted;
        }

        if (!hasItems) {
            fitMemoriesFrameToRatio(4 / 3);
            if (memorySubNav) {
                memorySubNav.hidden = true;
            }
            if (memoryTitle) {
                memoryTitle.textContent = "";
                memoryTitle.classList.remove("is-visible", "is-hiding");
            }
            if (memoryText) {
                memoryText.textContent = "";
                memoryText.classList.remove("is-visible", "is-hiding");
            }
            if (memoryCaptionMeta) {
                memoryCaptionMeta.classList.remove("is-visible", "is-hiding");
            }
            updateNavState();
            return;
        }

        if (memoriesState.isCompleted) {
            const leavingIndex = typeof options.leavingIndex === "number" ? options.leavingIndex : -1;
            if (leavingIndex >= 0 && leavingIndex < memoriesState.cardElements.length && !reduceMotion) {
                const leavingEl = memoriesState.cardElements[leavingIndex];
                animateCardLeaving(leavingEl, 1, options.dragTransform || null);
                layoutStackDeck({ animate: true, skipIndex: leavingIndex });
                markCardBusy(460);
            } else {
                layoutStackDeck({ animate: direction !== 0 });
            }
            if (memorySubNav) {
                memorySubNav.hidden = true;
            }
            updateNavState();
            return;
        }

        const item = memoriesState.items[memoriesState.index];
        if (memoriesState.photoIndex >= item.images.length) {
            memoriesState.photoIndex = 0;
        }
        const src = item.images[memoriesState.photoIndex];
        const altText = item.alt || item.title || item.description || `Спогад ${item.number}`;
        const token = ++memoriesState.loadToken;

        const cachedRatio = memoriesState.ratioCache.get(src);
        fitMemoriesFrameToRatio(cachedRatio || memoriesState.activeRatio);

        // Обновляем кадр на текущей карточке (поддержка нескольких фото в одном спогаде)
        const activeCard = memoriesState.cardElements[memoriesState.index];
        if (activeCard) {
            setCardImage(activeCard, src, altText, true, memoriesState.index);
        }

        // Обновляем физические положения всех карточек стопки
        if (options.leavingIndex >= 0 && options.leavingIndex !== memoriesState.index && options.leavingIndex < memoriesState.cardElements.length && direction > 0 && !reduceMotion) {
            const leavingEl = memoriesState.cardElements[options.leavingIndex];
            animateCardLeaving(leavingEl, 1, options.dragTransform || null);
            layoutStackDeck({ animate: true, skipIndex: options.leavingIndex });
            markCardBusy(440);
        } else if (direction < 0 && !options.fromComplete && activeCard && !reduceMotion) {
            layoutStackDeck({ animate: true, skipIndex: memoriesState.index });
            animateCardReturning(activeCard, memoriesState.index);
            markCardBusy(440);
        } else {
            layoutStackDeck({ animate: direction !== 0 });
        }

        // Плавная смена подписи-воспоминания
        if (direction !== 0 && !reduceMotion) {
            hideCaptionElements();
            revealCaptionSequence(item, token, false, 110);
        } else {
            revealCaptionSequence(item, token, true, 0);
        }

        buildSubPhotoDots(item);
        updateNavState();
        preloadAdjacentPhotos();

        if (memoriesState.lightboxOpen) {
            syncLightboxContent();
        }
    }

    function goToMemory(index, direction, opts) {
        const total = memoriesState.items.length;
        if (total === 0) {
            return false;
        }
        const clamped = Math.max(0, Math.min(total - 1, Number(index)));
        const wasCompleted = memoriesState.isCompleted;
        if (!wasCompleted && clamped === memoriesState.index && direction !== 0) {
            return false;
        }

        const prevIndex = memoriesState.index;
        const dir = typeof direction === "number"
            ? direction
            : (clamped >= prevIndex ? 1 : -1);

        memoriesState.isCompleted = false;
        memoriesState.index = clamped;
        memoriesState.photoIndex = 0;
        memoriesState.hasNavigated = true;
        clearMemTimers("viewTimers");

        const mergedOpts = Object.assign({}, opts, {
            fromComplete: wasCompleted,
            leavingIndex: !wasCompleted && dir > 0 && Math.abs(clamped - prevIndex) === 1 ? prevIndex : -1
        });
        renderCurrentMemory(dir, mergedOpts);
        return true;
    }

    function enterCompleteState(opts) {
        const total = memoriesState.items.length;
        if (total === 0 || memoriesState.isCompleted) {
            return;
        }
        const prevIndex = memoriesState.index;
        memoriesState.isCompleted = true;
        memoriesState.hasNavigated = true;
        clearMemTimers("viewTimers");
        renderCurrentMemory(1, Object.assign({}, opts, { leavingIndex: prevIndex }));

        const detail = {
            from: "memories",
            scene: "memories",
            total,
            index: memoriesState.index
        };
        document.dispatchEvent(new CustomEvent("fmg:memories-complete", { detail }));
        memoriesCompleteCallbacks.forEach((cb) => {
            if (typeof cb === "function") {
                cb(detail);
            }
        });
    }

    function goNextMemoryOrPhoto(opts) {
        const total = memoriesState.items.length;
        if (total === 0 || memoriesState.isCompleted || (typeof letterState !== "undefined" && (letterState.isTransitioning || letterState.isShown))) {
            return;
        }
        const cur = memoriesState.items[memoriesState.index];
        if (cur && memoriesState.photoIndex < cur.images.length - 1) {
            memoriesState.photoIndex += 1;
            memoriesState.hasNavigated = true;
            clearMemTimers("viewTimers");
            renderCurrentMemory(1);
            return;
        }
        if (memoriesState.index < total - 1) {
            goToMemory(memoriesState.index + 1, 1, opts);
        } else if (letterScene && typeof startFinalLetterTransition === "function") {
            startFinalLetterTransition();
        } else {
            enterCompleteState(opts);
        }
    }

    function goPrevMemoryOrPhoto() {
        const total = memoriesState.items.length;
        if (total === 0) {
            return;
        }
        if (memoriesState.isCompleted) {
            memoriesState.isCompleted = false;
            memoriesState.index = total - 1;
            memoriesState.photoIndex = memoriesState.items[total - 1].images.length - 1;
            clearMemTimers("viewTimers");
            renderCurrentMemory(-1, { fromComplete: true });
            return;
        }
        if (memoriesState.photoIndex > 0) {
            memoriesState.photoIndex -= 1;
            memoriesState.hasNavigated = true;
            clearMemTimers("viewTimers");
            renderCurrentMemory(-1);
            return;
        }
        if (memoriesState.index > 0) {
            const prevIdx = memoriesState.index - 1;
            memoriesState.index = prevIdx;
            memoriesState.photoIndex = memoriesState.items[prevIdx].images.length - 1;
            memoriesState.hasNavigated = true;
            clearMemTimers("viewTimers");
            renderCurrentMemory(-1);
        }
    }

    function restartStack() {
        if (memoriesState.items.length === 0) {
            return;
        }
        clearAllLeavingTimers();
        memoriesState.isCompleted = false;
        memoriesState.index = 0;
        memoriesState.photoIndex = 0;
        clearMemTimers("viewTimers");
        renderCurrentMemory(0);
        // Мягкое «перетасовывание» стопки при возврате к первому снимку
        if (!reducedMotionQuery.matches && memoriesState.cardElements.length > 0) {
            const topCard = memoriesState.cardElements[0];
            animateCardReturning(topCard, 0);
            markCardBusy(440);
        }
    }

    // ---- Полноэкранный просмотр фотографии (Lightbox + Zoom + Pan + Pinch) ----

    function applyLightboxTransform(dragging) {
        if (!lightboxImg) {
            return;
        }
        lightboxImg.classList.toggle("is-zoomed", memoriesState.lightboxZoom > 1.01);
        lightboxImg.classList.toggle("is-dragging", Boolean(dragging));
        if (memoryLightbox) {
            memoryLightbox.classList.toggle("is-zoomed", memoriesState.lightboxZoom > 1.01);
        }
        if (lightboxZoomToggle) {
            const isZoomed = memoriesState.lightboxZoom > 1.01;
            lightboxZoomToggle.setAttribute("aria-pressed", isZoomed ? "true" : "false");
            lightboxZoomToggle.firstElementChild.textContent = isZoomed ? "－" : "＋";
        }
        lightboxImg.style.transform = `translate3d(${memoriesState.panX.toFixed(1)}px, ${memoriesState.panY.toFixed(1)}px, 0) scale(${memoriesState.lightboxZoom.toFixed(3)})`;
    }

    function clampLightboxPan() {
        const z = memoriesState.lightboxZoom;
        if (z <= 1.01) {
            memoriesState.panX = 0;
            memoriesState.panY = 0;
            return;
        }
        const rect = lightboxImg ? lightboxImg.getBoundingClientRect() : null;
        const maxX = rect ? Math.max(80, rect.width * 0.42) : 240;
        const maxY = rect ? Math.max(80, rect.height * 0.42) : 240;
        memoriesState.panX = clampNum(memoriesState.panX, -maxX, maxX);
        memoriesState.panY = clampNum(memoriesState.panY, -maxY, maxY);
    }

    function resetLightboxZoom() {
        memoriesState.lightboxZoom = 1;
        memoriesState.panX = 0;
        memoriesState.panY = 0;
        applyLightboxTransform(false);
    }

    function syncLightboxContent() {
        const item = memoriesState.items[memoriesState.index];
        if (!item || !lightboxImg) {
            return;
        }
        const src = item.images[memoriesState.photoIndex];
        memoriesState.lightboxFloralKey = "";
        lightboxImg.onload = () => {
            if (memoriesState.lightboxOpen) {
                window.requestAnimationFrame(syncLightboxFloralFrame);
            }
        };
        lightboxImg.src = src;
        lightboxImg.alt = item.alt || item.title || item.description || `Спогад ${item.number}`;
        if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
            window.requestAnimationFrame(syncLightboxFloralFrame);
        }
        if (lightboxTitle) {
            lightboxTitle.textContent = item.title || "";
            lightboxTitle.hidden = !item.title;
        }
        if (lightboxCaption) {
            lightboxCaption.textContent = item.description || "";
            lightboxCaption.hidden = !item.description;
        }
        if (lightboxCounter) {
            const subSuffix = item.images.length > 1
                ? ` · ${memoriesState.photoIndex + 1}/${item.images.length}`
                : "";
            lightboxCounter.textContent = `${item.number} / ${formatTwoDigits(memoriesState.items.length)}${subSuffix}`;
        }
        const hasMultiple = item.images.length > 1;
        if (lightboxPrevBtn) {
            lightboxPrevBtn.hidden = !hasMultiple;
        }
        if (lightboxNextBtn) {
            lightboxNextBtn.hidden = !hasMultiple;
        }
        resetLightboxZoom();
    }

    function openLightbox() {
        if (!memoryLightbox || memoriesState.items.length === 0 || memoriesState.isCompleted) {
            return;
        }
        memoriesState.lastTriggerFocus = document.activeElement;
        memoriesState.lightboxOpen = true;
        syncLightboxContent();
        memoryLightbox.classList.add("is-open");
        memoryLightbox.setAttribute("aria-hidden", "false");
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(syncLightboxFloralFrame);
        });
        if (lightboxCloseBtn) {
            lightboxCloseBtn.focus({ preventScroll: true });
        }
    }

    function closeLightbox() {
        if (!memoryLightbox || !memoriesState.lightboxOpen) {
            return;
        }
        memoriesState.lightboxOpen = false;
        resetLightboxZoom();
        memoryLightbox.classList.remove("is-open");
        memoryLightbox.setAttribute("aria-hidden", "true");
        if (memoriesState.lastTriggerFocus && typeof memoriesState.lastTriggerFocus.focus === "function") {
            memoriesState.lastTriggerFocus.focus({ preventScroll: true });
        }
        memoriesState.lastTriggerFocus = null;
    }

    function toggleLightboxZoom() {
        if (memoriesState.lightboxZoom > 1.01) {
            resetLightboxZoom();
        } else {
            memoriesState.lightboxZoom = 2.0;
            memoriesState.panX = 0;
            memoriesState.panY = 0;
            applyLightboxTransform(false);
        }
    }

    // ---- Переход: растворение ASCII-розы в цифровые частицы на едином HiDPI Canvas ----

    function getMemoriesFrameTargetRect(fallbackW, fallbackH) {
        if (memoriesFrame) {
            const frameRect = memoriesFrame.getBoundingClientRect();
            if (frameRect.width > 1 && frameRect.height > 1) {
                let left = frameRect.left;
                let top = frameRect.top;
                let width = frameRect.width;
                let height = frameRect.height;

                if (memoriesScene) {
                    const transformStr = window.getComputedStyle(memoriesScene).transform;
                    if (transformStr && transformStr !== "none") {
                        let dx = 0;
                        let dy = 0;
                        let sx = 1;
                        let sy = 1;
                        if (typeof DOMMatrix === "function") {
                            try {
                                const m = new DOMMatrix(transformStr);
                                dx = m.m41;
                                dy = m.m42;
                                sx = Math.abs(m.a) > 0.001 ? m.a : 1;
                                sy = Math.abs(m.d) > 0.001 ? m.d : 1;
                            } catch (_err) {
                                // fallback
                            }
                        } else {
                            const match = transformStr.match(/matrix\(([^)]+)\)/);
                            if (match) {
                                const vals = match[1].split(",").map(Number);
                                if (vals.length === 6 && vals.every(Number.isFinite)) {
                                    sx = Math.abs(vals[0]) > 0.001 ? vals[0] : 1;
                                    sy = Math.abs(vals[3]) > 0.001 ? vals[3] : 1;
                                    dx = vals[4];
                                    dy = vals[5];
                                }
                            }
                        }

                        if (dx !== 0 || dy !== 0 || sx !== 1 || sy !== 1) {
                            const sceneRect = memoriesScene.getBoundingClientRect();
                            const cx0 = (sceneRect.left + sceneRect.width * 0.5) - dx;
                            const cy0 = (sceneRect.top + sceneRect.height * 0.5) - dy;
                            left = cx0 + (frameRect.left - (cx0 + dx)) / sx;
                            top = cy0 + (frameRect.top - (cy0 + dy)) / sy;
                            width = frameRect.width / sx;
                            height = frameRect.height / sy;
                        }
                    }
                }

                return { left, top, width, height };
            }
        }

        const targetW = Math.min(fallbackW - 40, 540);
        const targetH = Math.min(fallbackH * 0.54, 420);
        return {
            left: fallbackW * 0.5 - targetW * 0.5,
            top: fallbackH * 0.5 - targetH * 0.5,
            width: targetW,
            height: targetH
        };
    }

    function applyParticleTarget(p, rect) {
        if (p.targetEdge === 0) {
            p.tx = rect.left + p.targetU * rect.width;
            p.ty = rect.top + p.targetJitter;
        } else if (p.targetEdge === 1) {
            p.tx = rect.left + rect.width + p.targetJitter;
            p.ty = rect.top + p.targetU * rect.height;
        } else if (p.targetEdge === 2) {
            p.tx = rect.left + p.targetU * rect.width;
            p.ty = rect.top + rect.height + p.targetJitter;
        } else {
            p.tx = rect.left + p.targetJitter;
            p.ty = rect.top + p.targetU * rect.height;
        }
    }

    function syncDissolveTargetRect() {
        const list = memoriesState.dissolveParticles;
        const count = memoriesState.dissolveCount;
        if (!list || count === 0) {
            return;
        }
        const rect = getMemoriesFrameTargetRect(memoriesState.dissolveW, memoriesState.dissolveH);
        for (let i = 0; i < count; i++) {
            applyParticleTarget(list[i], rect);
        }
    }

    function syncMemoriesLayoutForMeasure() {
        if (!memoriesScene || memoriesState.isShown) {
            return;
        }
        loadMemoriesData();
        const total = memoriesState.items.length;
        const hasItems = total > 0;
        const item = hasItems ? memoriesState.items[0] : null;

        if (memoriesViewer) {
            memoriesViewer.classList.toggle("is-empty-state", !hasItems);
        }
        if (memoryCaption) {
            memoryCaption.classList.toggle("is-empty", !hasItems);
            memoryCaption.classList.remove("is-hidden-complete");
        }
        if (memoriesEmpty) {
            memoriesEmpty.hidden = hasItems;
        }
        if (stackCompleteCard) {
            stackCompleteCard.hidden = true;
        }
        if (memoryZoomBtn) {
            memoryZoomBtn.hidden = !hasItems;
        }
        if (item) {
            const firstSrc = item.images[0];
            if (memoryNumber) {
                memoryNumber.textContent = item.number;
            }
            if (memoryTitle) {
                memoryTitle.textContent = item.title;
                memoryTitle.hidden = !item.title;
            }
            if (memoryText) {
                memoryText.textContent = item.description;
                memoryText.hidden = !item.description;
            }
            if (memoriesDate) {
                memoriesDate.textContent = item.date || "";
                memoriesDate.setAttribute("aria-hidden", item.date ? "false" : "true");
            }
            fitMemoriesFrameToRatio(memoriesState.ratioCache.get(firstSrc) || memoriesState.activeRatio);
            layoutStackDeck({ animate: false });
        }
    }

    function handleDissolveViewportChange() {
        if (memoriesState.isShown && memoriesState.items.length > 0) {
            fitMemoriesFrameToRatio(memoriesState.activeRatio);
            layoutStackDeck({ animate: false });
        }
        if (memoriesState.lightboxOpen) {
            syncLightboxFloralFrame();
        }
        if (memoriesState.dissolveRaf === null || !dissolveCanvas || !dissolveCtx) {
            return;
        }
        const width = Math.max(300, window.innerWidth);
        const height = Math.max(400, window.innerHeight);
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

        if (width !== memoriesState.dissolveW || height !== memoriesState.dissolveH || dpr !== memoriesState.dissolveDpr) {
            dissolveCanvas.width = Math.round(width * dpr);
            dissolveCanvas.height = Math.round(height * dpr);
            dissolveCanvas.style.width = `${width}px`;
            dissolveCanvas.style.height = `${height}px`;
            memoriesState.dissolveW = width;
            memoriesState.dissolveH = height;
            memoriesState.dissolveDpr = dpr;
        }

        syncDissolveTargetRect();
    }

    function captureRoseDissolveParticles(width, height) {
        const particles = [];
        const cx = width * 0.5;
        const cy = height * 0.44;
        const targetRect = getMemoriesFrameTargetRect(width, height);

        const hasRoseRect = roseCanvas && roseState.canvasWidth > 0 && roseState.canvasHeight > 0;
        const rRect = hasRoseRect ? roseCanvas.getBoundingClientRect() : null;
        const kbuf = roseState.kbuf;
        const cbuf = roseState.cbuf;
        const pbuf = roseState.pbuf;

        if (rRect && kbuf && cbuf && pbuf) {
            const totalCells = ROSE_GRID_COLS * ROSE_GRID_ROWS;
            const maxRoseParticles = width <= 600 ? 1100 : 1650;
            let occupied = 0;
            for (let i = 0; i < totalCells; i++) {
                if (kbuf[i] !== 0) {
                    occupied++;
                }
            }
            const stride = Math.max(1, Math.ceil(occupied / maxRoseParticles));
            let seen = 0;

            for (let idx = 0; idx < totalCells; idx++) {
                const k = kbuf[idx];
                if (k === 0) {
                    continue;
                }
                seen++;
                if (stride > 1 && (seen % stride !== 0)) {
                    continue;
                }
                const row = Math.floor(idx / ROSE_GRID_COLS);
                const col = idx - row * ROSE_GRID_COLS;
                const sx = rRect.left + roseState.offsetX + (col + 0.5) * roseState.cellW;
                const sy = rRect.top + roseState.offsetY + (row + 0.5) * roseState.cellH;
                const ci = cbuf[idx];
                let color;
                if (k === 2) {
                    color = ROSE_LEAF_PALETTE[ci] || "#80b095";
                } else if (k === 3) {
                    color = ROSE_THORN_PALETTE[ci] || "#a12d4d";
                } else if (k === 4) {
                    color = "#fff5f9";
                } else {
                    color = ROSE_PETAL_PALETTE[ci] || "#dd547e";
                }

                const seed = roseHash(idx * 1.13 + 7.7);
                const edge = idx % 4;
                const jitter = (Math.random() - 0.5) * 18;

                const ang = Math.atan2(sy - cy, sx - cx);
                const burst = 55 + seed * 165;
                const particle = {
                    sx,
                    sy,
                    vx: Math.cos(ang) * burst + (Math.random() - 0.5) * 90,
                    vy: Math.sin(ang) * burst - 35 - seed * 90,
                    tx: 0,
                    ty: 0,
                    targetEdge: edge,
                    targetU: seed,
                    targetJitter: jitter,
                    ch: getRoseChar(pbuf[idx]),
                    color,
                    size: Math.max(7, roseState.fontSize * (k === 4 ? 1.25 : 1.05)),
                    delay: seed * 0.24,
                    spin: (seed - 0.5) * 1.8,
                    isSpark: k === 4 || ci >= 12
                };
                applyParticleTarget(particle, targetRect);
                particles.push(particle);
            }
        }

        const extraSparks = width <= 600 ? 110 : 180;
        for (let i = 0; i < extraSparks; i++) {
            const ang = (i / extraSparks) * Math.PI * 2 + Math.random() * 0.2;
            const rad = 20 + Math.random() * Math.min(width, height) * 0.28;
            const sx = cx + Math.cos(ang) * rad;
            const sy = cy + Math.sin(ang) * rad * 0.72;
            const edge = i % 4;
            const p = Math.random();
            const particle = {
                sx,
                sy,
                vx: Math.cos(ang) * (80 + Math.random() * 140),
                vy: Math.sin(ang) * (80 + Math.random() * 120) - 45,
                tx: 0,
                ty: 0,
                targetEdge: edge,
                targetU: p,
                targetJitter: 0,
                ch: DISSOLVE_SPARK_CHARS[i % DISSOLVE_SPARK_CHARS.length],
                color: DISSOLVE_SPARK_COLORS[i % DISSOLVE_SPARK_COLORS.length],
                size: 8 + Math.random() * 6,
                delay: Math.random() * 0.3,
                spin: (Math.random() - 0.5) * 2.2,
                isSpark: true
            };
            applyParticleTarget(particle, targetRect);
            particles.push(particle);
        }

        return particles;
    }

    function activateMemoriesScene() {
        if (!memoriesScene) {
            return;
        }
        loadMemoriesData();
        memoriesState.isShown = true;
        memoriesState.isCompleted = false;
        memoriesState.index = 0;
        memoriesState.photoIndex = 0;
        memoriesState.hasNavigated = false;

        app.dataset.scene = "memories";
        memoriesScene.classList.add("is-active");
        memoriesScene.setAttribute("aria-hidden", "false");

        if (memoriesFrame && !reducedMotionQuery.matches) {
            window.clearTimeout(memoriesState.arriveTimer);
            memoriesFrame.classList.add("is-arriving");
            renderCurrentMemory(0);
            syncDissolveTargetRect();
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    if (memoriesFrame) {
                        memoriesFrame.classList.remove("is-arriving");
                    }
                    // Повторно подгоняем размер после стабилизации layout сцены
                    fitMemoriesFrameToRatio(memoriesState.activeRatio);
                    layoutStackDeck({ animate: true });
                });
            });
        } else {
            renderCurrentMemory(0);
            syncDissolveTargetRect();
        }

        const detail = {
            from: "rose-dissolving",
            scene: "memories",
            total: memoriesState.items.length
        };
        document.dispatchEvent(new CustomEvent("fmg:memories-ready", { detail }));
        memoriesReadyCallbacks.forEach((cb) => {
            if (typeof cb === "function") {
                cb(detail);
            }
        });
    }

    function startRoseDissolveTransition() {
        clearMemTimers("dissolveTimers");
        stopDissolveLoop();

        const reduceMotion = reducedMotionQuery.matches;
        if (!dissolveCanvas || !dissolveCtx || reduceMotion) {
            if (roseScene) {
                roseScene.classList.add("is-dissolving");
            }
            scheduleMemTimer("dissolveTimers", () => {
                activateMemoriesScene();
                if (roseScene) {
                    roseScene.classList.remove("is-active");
                    roseScene.setAttribute("aria-hidden", "true");
                }
            }, 180);
            return;
        }

        const width = Math.max(300, window.innerWidth);
        const height = Math.max(400, window.innerHeight);
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

        syncMemoriesLayoutForMeasure();

        dissolveCanvas.width = Math.round(width * dpr);
        dissolveCanvas.height = Math.round(height * dpr);
        dissolveCanvas.style.width = `${width}px`;
        dissolveCanvas.style.height = `${height}px`;
        dissolveCanvas.classList.add("is-active");

        memoriesState.dissolveW = width;
        memoriesState.dissolveH = height;
        memoriesState.dissolveDpr = dpr;
        memoriesState.dissolveParticles = captureRoseDissolveParticles(width, height);
        memoriesState.dissolveCount = memoriesState.dissolveParticles.length;
        memoriesState.dissolveStart = performance.now();

        if (roseScene) {
            roseScene.classList.add("is-dissolving");
        }

        scheduleMemTimer("dissolveTimers", () => {
            activateMemoriesScene();
            if (roseScene) {
                roseScene.classList.remove("is-active");
                roseScene.setAttribute("aria-hidden", "true");
            }
        }, 1220);

        const TOTAL_MS = 2350;
        const baseFont = '600 10px "Consolas", "Courier New", monospace';
        memoriesState.dissolveHiddenAt = 0;

        const tick = (now) => {
            if (document.hidden) {
                memoriesState.dissolveHiddenAt = now;
                memoriesState.dissolveRaf = null;
                return;
            }

            const curW = memoriesState.dissolveW;
            const curH = memoriesState.dissolveH;
            const curDpr = memoriesState.dissolveDpr;
            const elapsedMs = now - memoriesState.dissolveStart;
            const globalT = clamp01(elapsedMs / TOTAL_MS);

            dissolveCtx.save();
            dissolveCtx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
            dissolveCtx.clearRect(0, 0, curW, curH);
            dissolveCtx.textAlign = "center";
            dissolveCtx.textBaseline = "middle";
            dissolveCtx.font = baseFont;

            const haloAlpha = Math.sin(Math.min(1, globalT * 1.15) * Math.PI) * 0.24;
            if (haloAlpha > 0.01) {
                const rad = Math.min(curW, curH) * (0.28 + globalT * 0.24);
                const g = dissolveCtx.createRadialGradient(curW * 0.5, curH * 0.46, 8, curW * 0.5, curH * 0.46, rad);
                g.addColorStop(0, `rgba(255, 198, 220, ${haloAlpha.toFixed(3)})`);
                g.addColorStop(0.5, `rgba(186, 36, 78, ${(haloAlpha * 0.55).toFixed(3)})`);
                g.addColorStop(1, "rgba(69, 11, 32, 0)");
                dissolveCtx.fillStyle = g;
                dissolveCtx.fillRect(0, 0, curW, curH);
            }

            const list = memoriesState.dissolveParticles;
            const count = memoriesState.dissolveCount;
            let lastColor = "";

            for (let i = 0; i < count; i++) {
                const p = list[i];
                const t = clamp01((elapsedMs / TOTAL_MS - p.delay) / (1 - p.delay));
                if (t >= 1) {
                    continue;
                }

                const disperseT = easeOutCubic(Math.min(1, t / 0.48));
                const convergeT = easeInOutCubic(Math.max(0, (t - 0.36) / 0.64));
                const bx = p.sx + p.vx * disperseT;
                const by = p.sy + p.vy * disperseT;
                const swirl = Math.sin(t * Math.PI) * p.spin * 28;
                const x = bx + (p.tx - bx) * convergeT + swirl;
                const y = by + (p.ty - by) * convergeT - Math.sin(t * Math.PI) * 14;

                let alpha = 1;
                if (t > 0.68) {
                    alpha = 1 - (t - 0.68) / 0.32;
                }
                if (alpha <= 0.02) {
                    continue;
                }

                if (p.color !== lastColor) {
                    dissolveCtx.fillStyle = p.color;
                    lastColor = p.color;
                }
                dissolveCtx.globalAlpha = p.isSpark ? Math.min(1, alpha * 1.15) : alpha * 0.88;
                dissolveCtx.fillText(p.ch, x, y);
            }

            dissolveCtx.restore();

            if (globalT < 1) {
                memoriesState.dissolveRaf = window.requestAnimationFrame(tick);
            } else {
                stopDissolveLoop();
                dissolveCtx.save();
                dissolveCtx.setTransform(1, 0, 0, 1, 0, 0);
                dissolveCtx.clearRect(0, 0, dissolveCanvas.width, dissolveCanvas.height);
                dissolveCtx.restore();
                dissolveCanvas.classList.remove("is-active");
                memoriesState.dissolveParticles = null;
                memoriesState.dissolveCount = 0;
                memoriesState.resumeDissolve = null;
            }
        };

        memoriesState.resumeDissolve = (now) => {
            if (!memoriesState.dissolveParticles || memoriesState.dissolveRaf !== null) {
                return;
            }
            if (memoriesState.dissolveHiddenAt > 0) {
                memoriesState.dissolveStart += (now - memoriesState.dissolveHiddenAt);
                memoriesState.dissolveHiddenAt = 0;
            }
            memoriesState.dissolveRaf = window.requestAnimationFrame(tick);
        };

        memoriesState.dissolveRaf = window.requestAnimationFrame(tick);
    }

    function resetMemoriesScene() {
        clearMemTimers("dissolveTimers");
        clearMemTimers("viewTimers");
        clearAllLeavingTimers();
        stopDissolveLoop();
        closeLightbox();

        memoriesState.isShown = false;
        memoriesState.isCompleted = false;
        memoriesState.hasNavigated = false;
        memoriesState.index = 0;
        memoriesState.photoIndex = 0;
        memoriesState.loadToken += 1;
        memoriesState.dissolveParticles = null;
        memoriesState.dissolveCount = 0;
        memoriesState.flipToken += 1;

        window.clearTimeout(memoriesState.flipBusyTimer);
        window.clearTimeout(memoriesState.arriveTimer);

        if (dissolveCanvas && dissolveCtx) {
            dissolveCtx.save();
            dissolveCtx.setTransform(1, 0, 0, 1, 0, 0);
            dissolveCtx.clearRect(0, 0, dissolveCanvas.width, dissolveCanvas.height);
            dissolveCtx.restore();
            dissolveCanvas.classList.remove("is-active");
        }

        memoriesState.lightboxFloralKey = "";
        if (memoriesFrame) {
            memoriesFrame.style.width = "";
            memoriesFrame.style.height = "";
            memoriesFrame.classList.remove("is-empty-frame", "is-dragging", "is-flipping", "is-completed", "is-arriving");
        }
        if (memoriesScene) {
            memoriesScene.classList.remove("is-active");
            memoriesScene.setAttribute("aria-hidden", "true");
        }
        if (stackCompleteCard) {
            stackCompleteCard.hidden = true;
        }
        if (memoryCaption) {
            memoryCaption.classList.remove("is-hidden-complete");
        }
        if (memoryCaptionMeta) {
            memoryCaptionMeta.classList.remove("is-visible", "is-hiding");
        }
        if (memoryTitle) {
            memoryTitle.textContent = "";
            memoryTitle.classList.remove("is-visible", "is-hiding");
        }
        if (memoryText) {
            memoryText.textContent = "";
            memoryText.classList.remove("is-visible", "is-hiding");
        }
    }

    // ---- Обработчики управления физической стопкой фотографий ----

    if (memoryPrevBtn) {
        memoryPrevBtn.addEventListener("click", () => {
            goPrevMemoryOrPhoto();
        });
    }

    if (memoryNextBtn) {
        memoryNextBtn.addEventListener("click", () => {
            goNextMemoryOrPhoto();
        });
    }

    if (stackTapPrev) {
        stackTapPrev.addEventListener("click", (event) => {
            event.stopPropagation();
            goPrevMemoryOrPhoto();
        });
    }

    if (stackTapNext) {
        stackTapNext.addEventListener("click", (event) => {
            event.stopPropagation();
            goNextMemoryOrPhoto();
        });
    }

    if (stackBackToLastBtn) {
        stackBackToLastBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            goPrevMemoryOrPhoto();
        });
    }

    if (stackRestartBtn) {
        stackRestartBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            restartStack();
        });
    }

    if (memoriesProgress) {
        memoriesProgress.addEventListener("click", (event) => {
            const btn = event.target.closest(".mem-progress-dot");
            if (!btn || typeof btn.dataset.memIndex !== "string") {
                return;
            }
            goToMemory(Number(btn.dataset.memIndex));
        });
    }

    if (memorySubNav) {
        memorySubNav.addEventListener("click", (event) => {
            event.stopPropagation();
            const btn = event.target.closest(".mem-sub-dot");
            if (!btn || typeof btn.dataset.subIndex !== "string") {
                return;
            }
            const nextSub = Number(btn.dataset.subIndex);
            if (nextSub === memoriesState.photoIndex) {
                return;
            }
            const dir = nextSub > memoriesState.photoIndex ? 1 : -1;
            memoriesState.photoIndex = nextSub;
            memoriesState.hasNavigated = true;
            clearMemTimers("viewTimers");
            renderCurrentMemory(dir);
        });
    }

    if (memoryZoomBtn) {
        memoryZoomBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            openLightbox();
        });
    }

    // Реалистичное перетаскивание, наклон, свайп и тап по верхней фотографии
    if (memoriesFrame) {
        let activePointerId = null;
        let startX = 0;
        let startY = 0;
        let startTime = 0;
        let lastDx = 0;
        let lastDy = 0;
        let isHorizontalDrag = false;
        let draggedCard = null;
        let draggedSheen = null;

        const finishPointer = (event, cancelled) => {
            if (activePointerId === null || event.pointerId !== activePointerId) {
                return;
            }
            const dx = cancelled ? 0 : (event.clientX - startX);
            const dy = cancelled ? 0 : (event.clientY - startY);
            const dt = Math.max(16, performance.now() - startTime);
            const vx = dx / dt;
            const wasHorizontal = isHorizontalDrag;
            const card = draggedCard;
            const sheen = draggedSheen;
            const currentTransform = card ? card.style.transform : null;

            activePointerId = null;
            isHorizontalDrag = false;
            draggedCard = null;
            draggedSheen = null;
            memoriesState.dragActive = false;
            memoriesFrame.classList.remove("is-dragging");

            if (!card) {
                return;
            }

            const distThreshold = Math.min(78, Math.max(46, memoriesState.cardW * 0.21));
            const fastSwipe = Math.abs(vx) >= 0.38 && Math.abs(dx) >= 26;
            const passedFlip = !cancelled && wasHorizontal && (Math.abs(dx) >= distThreshold || fastSwipe);

            if (passedFlip && dx < 0) {
                releaseLivePeek();
                card.classList.remove("is-dragging");
                memoriesState.didDrag = true;
                goNextMemoryOrPhoto({ dragTransform: currentTransform });
                return;
            }

            if (passedFlip && dx > 0) {
                releaseLivePeek();
                card.classList.remove("is-dragging");
                memoriesState.didDrag = true;
                if (memoriesState.index > 0 || memoriesState.photoIndex > 0) {
                    goPrevMemoryOrPhoto();
                    return;
                }
            }

            // Плавный пружинный возврат карточки, если порог не пройден
            if (wasHorizontal || cancelled) {
                releaseLivePeek();
                card.classList.remove("is-dragging");
                card.classList.add("is-snapping");
                if (sheen) {
                    sheen.style.opacity = "0";
                    sheen.style.setProperty("--sheen-x", "0%");
                }
                applyCardRestingPose(card, memoriesState.index, memoriesState.index, memoriesState.isCompleted, true);
                window.setTimeout(() => card.classList.remove("is-snapping"), 430);
                memoriesState.didDrag = wasHorizontal;
                return;
            }

            // Короткое нажатие на сам снимок: левый край возвращает назад, остальная часть листает вперёд
            if (!cancelled && Math.hypot(dx, dy) < 10 && !memoriesState.isCompleted) {
                const rect = memoriesFrame.getBoundingClientRect();
                const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
                if (relX <= 0.30 && (memoriesState.index > 0 || memoriesState.photoIndex > 0)) {
                    goPrevMemoryOrPhoto();
                } else {
                    goNextMemoryOrPhoto();
                }
            }
        };

        memoriesFrame.addEventListener("pointerdown", (event) => {
            if (memoriesState.items.length === 0 || memoriesState.isCompleted || (typeof letterState !== "undefined" && (letterState.isTransitioning || letterState.isShown))) {
                return;
            }
            if (event.target.closest("button") || (event.button !== undefined && event.button !== 0)) {
                return;
            }
            const topCard = memoriesState.cardElements[memoriesState.index];
            if (!topCard) {
                return;
            }
            activePointerId = event.pointerId;
            startX = event.clientX;
            startY = event.clientY;
            startTime = performance.now();
            lastDx = 0;
            lastDy = 0;
            isHorizontalDrag = false;
            draggedCard = topCard;
            draggedSheen = topCard.querySelector(".photo-print-sheen");
            memoriesState.didDrag = false;
            try {
                memoriesFrame.setPointerCapture(event.pointerId);
            } catch (_err) {
                // ignore unsupported capture
            }
        });

        memoriesFrame.addEventListener("pointermove", (event) => {
            if (activePointerId === null || event.pointerId !== activePointerId || !draggedCard) {
                return;
            }
            const dx = event.clientX - startX;
            const dy = event.clientY - startY;
            lastDx = dx;
            lastDy = dy;

            if (!isHorizontalDrag) {
                if (Math.hypot(dx, dy) < 10) {
                    return;
                }
                if (Math.abs(dx) > Math.abs(dy) * 1.1) {
                    isHorizontalDrag = true;
                    memoriesState.dragActive = true;
                    memoriesFrame.classList.add("is-dragging");
                    draggedCard.classList.remove("is-snapping");
                    draggedCard.classList.add("is-dragging");
                } else {
                    // Вертикальный жест — не перехватываем
                    activePointerId = null;
                    draggedCard = null;
                    draggedSheen = null;
                    return;
                }
            }

            // Мягкое сопротивление, если на первом снимке тянуть вправо
            const atStart = memoriesState.index === 0 && memoriesState.photoIndex === 0;
            const effectiveDx = (atStart && dx > 0) ? dx * 0.34 : dx;
            const tiltZ = clampNum(effectiveDx * 0.068, -18, 18);
            const tiltY = clampNum(-effectiveDx * 0.075, -18, 18);
            const liftY = clampNum(dy * 0.22 - Math.abs(effectiveDx) * 0.04, -36, 36);
            const liftScale = 1 + Math.min(0.025, Math.abs(effectiveDx) / 2600);

            draggedCard.style.transform = composeCardTransform(effectiveDx, liftY, tiltZ, tiltY, liftScale);
            if (draggedSheen) {
                draggedSheen.style.opacity = String(clampNum(Math.abs(effectiveDx) / 190, 0, 0.56).toFixed(2));
                draggedSheen.style.setProperty("--sheen-x", `${clampNum(effectiveDx * 0.32, -62, 62).toFixed(1)}%`);
            }

            // Пока тянем верхнее фото влево, нижняя фотография плавно проявляется
            if (effectiveDx < 0) {
                applyLivePeekProgress(Math.abs(effectiveDx) / Math.max(120, memoriesState.cardW * 0.55));
            } else {
                applyLivePeekProgress(0);
            }
        });

        memoriesFrame.addEventListener("pointerup", (event) => finishPointer(event, false));
        memoriesFrame.addEventListener("pointercancel", (event) => finishPointer(event, true));
        memoriesFrame.addEventListener("lostpointercapture", (event) => {
            if (activePointerId === event.pointerId) {
                finishPointer(event, Math.abs(lastDx) < 30);
            }
        });
    }

    // Управление полноэкранным просмотром (клик, масштаб, перетаскивание, pinch)
    if (lightboxCloseBtn) {
        lightboxCloseBtn.addEventListener("click", closeLightbox);
    }
    if (lightboxBackdrop) {
        lightboxBackdrop.addEventListener("click", closeLightbox);
    }
    if (lightboxZoomToggle) {
        lightboxZoomToggle.addEventListener("click", toggleLightboxZoom);
    }
    if (lightboxPrevBtn) {
        lightboxPrevBtn.addEventListener("click", () => {
            goPrevMemoryOrPhoto();
        });
    }
    if (lightboxNextBtn) {
        lightboxNextBtn.addEventListener("click", () => {
            goNextMemoryOrPhoto();
        });
    }

    if (lightboxStage && lightboxImg) {
        const pointers = new Map();
        let lastPinchDist = 0;
        let panStartX = 0;
        let panStartY = 0;
        let basePanX = 0;
        let basePanY = 0;
        let lastTapTime = 0;
        let moved = false;

        lightboxStage.addEventListener("pointerdown", (event) => {
            if (event.target.closest("button")) {
                return;
            }
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, target: event.target });
            moved = false;
            if (pointers.size === 1) {
                panStartX = event.clientX;
                panStartY = event.clientY;
                basePanX = memoriesState.panX;
                basePanY = memoriesState.panY;
            } else if (pointers.size === 2) {
                const pts = Array.from(pointers.values());
                lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            }
            if (event.target === lightboxImg) {
                lightboxImg.setPointerCapture?.(event.pointerId);
            }
        });

        lightboxStage.addEventListener("pointermove", (event) => {
            const entry = pointers.get(event.pointerId);
            if (!entry) {
                return;
            }
            entry.x = event.clientX;
            entry.y = event.clientY;
            if (pointers.size === 2) {
                const pts = Array.from(pointers.values());
                const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                if (lastPinchDist > 10) {
                    const nextZoom = Math.max(1, Math.min(3.5, memoriesState.lightboxZoom * (dist / lastPinchDist)));
                    memoriesState.lightboxZoom = nextZoom;
                    clampLightboxPan();
                    applyLightboxTransform(true);
                    moved = true;
                }
                lastPinchDist = dist;
            } else if (pointers.size === 1 && memoriesState.lightboxZoom > 1.01) {
                const dx = event.clientX - panStartX;
                const dy = event.clientY - panStartY;
                if (Math.hypot(dx, dy) > 4) {
                    moved = true;
                }
                memoriesState.panX = basePanX + dx;
                memoriesState.panY = basePanY + dy;
                clampLightboxPan();
                applyLightboxTransform(true);
            }
        });

        const endPointer = (event) => {
            const wasSingle = pointers.size === 1;
            const entry = pointers.get(event.pointerId);
            const downTarget = entry ? entry.target : event.target;
            pointers.delete(event.pointerId);
            if (pointers.size < 2) {
                lastPinchDist = 0;
            }
            applyLightboxTransform(false);

            if (wasSingle && !moved && downTarget === lightboxImg) {
                const now = performance.now();
                if (now - lastTapTime < 280) {
                    toggleLightboxZoom();
                    lastTapTime = 0;
                } else {
                    lastTapTime = now;
                }
            } else if (wasSingle && !moved && downTarget === lightboxStage && memoriesState.lightboxZoom <= 1.01) {
                closeLightbox();
            }
        };

        lightboxStage.addEventListener("pointerup", endPointer);
        lightboxStage.addEventListener("pointercancel", endPointer);
        lightboxImg.addEventListener("dblclick", (event) => {
            event.preventDefault();
            toggleLightboxZoom();
        });
    }

    // Клавиатурное управление на десктопах (стрелки + Esc)
    window.addEventListener("keydown", (event) => {
        if (!memoriesState.isShown || (typeof letterState !== "undefined" && (letterState.isTransitioning || letterState.isShown)) || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        if (event.key === "Escape" && memoriesState.lightboxOpen) {
            event.preventDefault();
            closeLightbox();
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            goNextMemoryOrPhoto();
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            goPrevMemoryOrPhoto();
        }
    });

    // Пересчёт габаритов стопки при изменении размера окна / повороте экрана (rAF-коалесценция)
    function scheduleDissolveViewportChange() {
        if (memoriesState.viewportRaf !== null) {
            return;
        }
        memoriesState.viewportRaf = window.requestAnimationFrame(() => {
            memoriesState.viewportRaf = null;
            handleDissolveViewportChange();
        });
    }
    window.addEventListener("resize", scheduleDissolveViewportChange, { passive: true });
    window.addEventListener("orientationchange", scheduleDissolveViewportChange, { passive: true });

    // Подключение перехода: после клика на розе -> растворение в частицы -> стопка фотографий
    document.addEventListener("fmg:rose-complete", () => {
        startRoseDissolveTransition();
    });

    // =========================================================
    // ЭТАП 7 — FINAL LOVE LETTER (ПЕРЕХОД ОТ ПОСЛЕДНЕГО ФОТО К ПИСЬМУ)
    // =========================================================

    const letterScroll = document.querySelector("#letterScroll");
    const letterSheet = document.querySelector("#letterSheet");
    const letterReturnBtn = document.querySelector("#letterReturnBtn");
    const letterAmbientCanvas = document.querySelector("#letterAmbientCanvas");
    const letterAmbientCtx = letterAmbientCanvas && typeof letterAmbientCanvas.getContext === "function"
        ? letterAmbientCanvas.getContext("2d", { alpha: true })
        : null;
    const letterStepNodes = letterScene
        ? Array.from(letterScene.querySelectorAll("[data-letter-step]"))
        : [];

    const LETTER_PARTICLE_CHARS = ["0", "1", "2", "6", "✦", "✧", "⋆", "·", "∗", "+"];
    const LETTER_FALLBACK_PALETTE = [
        "#fff5f9",
        "#ffe6ef",
        "#f7a2bc",
        "#e67399",
        "#dd547e",
        "#b62c59",
        "#a8204a",
        "#7c163a"
    ];

    const letterState = {
        isShown: false,
        isTransitioning: false,
        isFullyRevealed: false,
        timers: [],
        dissolveRaf: null,
        dissolveStart: 0,
        dissolveHiddenAt: 0,
        resumeDissolve: null,
        ambientRaf: null,
        resumeAmbient: null,
        ambientResizeTimer: null,
        ambientParticles: [],
        ambientW: 0,
        ambientH: 0,
        ambientDpr: 1,
        ambientLastTime: 0,
        handoffCardEl: null
    };

    function scheduleLetterTimer(callback, delay) {
        const id = window.setTimeout(() => {
            letterState.timers = letterState.timers.filter((tid) => tid !== id);
            callback();
        }, delay);
        letterState.timers.push(id);
        return id;
    }

    function clearLetterTimers() {
        letterState.timers.forEach((id) => window.clearTimeout(id));
        letterState.timers = [];
    }

    function stopLetterDissolveLoop() {
        if (letterState.dissolveRaf !== null) {
            window.cancelAnimationFrame(letterState.dissolveRaf);
            letterState.dissolveRaf = null;
        }
    }

    function stopLetterAmbientLoop() {
        if (letterState.ambientRaf !== null) {
            window.cancelAnimationFrame(letterState.ambientRaf);
            letterState.ambientRaf = null;
        }
    }

    function getLetterSheetRect(fallbackW, fallbackH) {
        if (letterSheet) {
            const rect = letterSheet.getBoundingClientRect();
            if (rect.width > 80 && rect.height > 80) {
                return {
                    left: rect.left,
                    top: rect.top,
                    width: rect.width,
                    height: rect.height
                };
            }
        }
        const w = Math.min(fallbackW - 28, 640);
        const h = Math.min(fallbackH - 60, 560);
        return {
            left: (fallbackW - w) * 0.5,
            top: (fallbackH - h) * 0.5,
            width: w,
            height: h
        };
    }

    function mixWithRomanticTint(r, g, b, tintAmount) {
        // Мягкое сближение оттенка фотографии с палитрой DARK ROMANTIC CODE ART
        const tr = 236;
        const tg = 128;
        const tb = 166;
        const mr = Math.round(r * (1 - tintAmount) + tr * tintAmount);
        const mg = Math.round(g * (1 - tintAmount) + tg * tintAmount);
        const mb = Math.round(b * (1 - tintAmount) + tb * tintAmount);
        const boost = 1.12;
        return `rgb(${Math.min(255, Math.round(mr * boost))},${Math.min(255, Math.round(mg * boost))},${Math.min(255, Math.round(mb * boost))})`;
    }

    function capturePhotoDissolveParticles(cardEl, width, height) {
        const particles = [];
        const targetRect = getLetterSheetRect(width, height);
        const fallbackRect = {
            left: width * 0.5 - 160,
            top: height * 0.5 - 120,
            width: 320,
            height: 240
        };
        const imgEl = cardEl ? cardEl.querySelector(".photo-print-img") : null;
        const mediaEl = cardEl ? cardEl.querySelector(".photo-print-media") : null;
        const srcRect = mediaEl ? mediaEl.getBoundingClientRect() : (cardEl ? cardEl.getBoundingClientRect() : fallbackRect);
        const cx = srcRect.left + srcRect.width * 0.5;
        const cy = srcRect.top + srcRect.height * 0.5;

        const cols = width <= 600 ? 30 : 42;
        const rows = width <= 600 ? 22 : 30;
        let pixelData = null;

        if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
            try {
                const sampleCanvas = document.createElement("canvas");
                sampleCanvas.width = cols;
                sampleCanvas.height = rows;
                const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
                if (sctx) {
                    sctx.drawImage(imgEl, 0, 0, cols, rows);
                    pixelData = sctx.getImageData(0, 0, cols, rows).data;
                }
            } catch (_err) {
                pixelData = null;
            }
        }

        const maxDist = Math.hypot(srcRect.width * 0.5, srcRect.height * 0.5) || 1;
        let idx = 0;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                idx++;
                const u = (c + 0.5) / cols;
                const v = (r + 0.5) / rows;
                const sx = srcRect.left + u * srcRect.width + (Math.random() - 0.5) * 4;
                const sy = srcRect.top + v * srcRect.height + (Math.random() - 0.5) * 4;
                const distNorm = Math.min(1, Math.hypot(sx - cx, sy - cy) / maxDist);

                let color;
                let isSpark = false;
                if (pixelData) {
                    const pOff = (r * cols + c) * 4;
                    const pr = pixelData[pOff];
                    const pg = pixelData[pOff + 1];
                    const pb = pixelData[pOff + 2];
                    const luma = (pr * 0.299 + pg * 0.587 + pb * 0.114) / 255;
                    isSpark = luma > 0.72 || (idx % 13 === 0);
                    color = mixWithRomanticTint(pr, pg, pb, isSpark ? 0.42 : 0.34);
                } else {
                    color = LETTER_FALLBACK_PALETTE[idx % LETTER_FALLBACK_PALETTE.length];
                    isSpark = idx % 7 === 0;
                }

                // Цель частицы: формирует рамку и внутреннее свечение листа письма
                let tx;
                let ty;
                const randTarget = (idx * 0.6180339887) % 1;
                if (idx % 5 < 3) {
                    // 60% частиц вычерчивают края раскрытого листа
                    const edge = idx % 4;
                    const jit = (Math.random() - 0.5) * 14;
                    if (edge === 0) {
                        tx = targetRect.left + randTarget * targetRect.width;
                        ty = targetRect.top + jit;
                    } else if (edge === 1) {
                        tx = targetRect.left + targetRect.width + jit;
                        ty = targetRect.top + randTarget * targetRect.height;
                    } else if (edge === 2) {
                        tx = targetRect.left + randTarget * targetRect.width;
                        ty = targetRect.top + targetRect.height + jit;
                    } else {
                        tx = targetRect.left + jit;
                        ty = targetRect.top + randTarget * targetRect.height;
                    }
                } else {
                    // 40% частиц мягко заполняют поверхность листа
                    tx = targetRect.left + (0.08 + randTarget * 0.84) * targetRect.width;
                    ty = targetRect.top + (0.08 + Math.random() * 0.84) * targetRect.height;
                }

                const ang = Math.atan2(sy - cy, sx - cx);
                const spread = 60 + Math.random() * 145 + (1 - distNorm) * 40;
                particles.push({
                    sx,
                    sy,
                    vx: Math.cos(ang) * spread + (Math.random() - 0.5) * 70,
                    vy: Math.sin(ang) * spread - 28 - Math.random() * 75,
                    tx,
                    ty,
                    ch: isSpark
                        ? LETTER_PARTICLE_CHARS[4 + (idx % 4)]
                        : LETTER_PARTICLE_CHARS[idx % LETTER_PARTICLE_CHARS.length],
                    color,
                    isSpark,
                    size: isSpark ? (10 + Math.random() * 4) : (8.5 + Math.random() * 3),
                    // Растворение начинается с внешних краёв к центру
                    delay: (1 - distNorm) * 0.24 + Math.random() * 0.14,
                    spin: (Math.random() - 0.5) * 2.1
                });
            }
        }

        // Небольшое облако нежных дополнительных искр
        const extraCount = width <= 600 ? 64 : 110;
        for (let i = 0; i < extraCount; i++) {
            const ang = (i / extraCount) * Math.PI * 2 + Math.random() * 0.3;
            const rad = 18 + Math.random() * Math.max(srcRect.width, srcRect.height) * 0.45;
            const sx = cx + Math.cos(ang) * rad;
            const sy = cy + Math.sin(ang) * rad * 0.72;
            const edge = i % 4;
            const u = Math.random();
            const tx = edge === 0 || edge === 2
                ? targetRect.left + u * targetRect.width
                : (edge === 1 ? targetRect.left + targetRect.width : targetRect.left);
            const ty = edge === 1 || edge === 3
                ? targetRect.top + u * targetRect.height
                : (edge === 0 ? targetRect.top : targetRect.top + targetRect.height);

            particles.push({
                sx,
                sy,
                vx: Math.cos(ang) * (95 + Math.random() * 140),
                vy: Math.sin(ang) * (95 + Math.random() * 120) - 42,
                tx: tx + (Math.random() - 0.5) * 22,
                ty: ty + (Math.random() - 0.5) * 22,
                ch: i % 2 === 0 ? "✦" : "·",
                color: i % 3 === 0 ? "#fff5f9" : "#f7a2bc",
                isSpark: true,
                size: 9 + Math.random() * 5,
                delay: Math.random() * 0.28,
                spin: (Math.random() - 0.5) * 2.6
            });
        }

        return particles;
    }

    function initLetterAmbientParticles() {
        const w = Math.max(300, window.innerWidth);
        const h = Math.max(360, window.innerHeight);
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

        if (letterAmbientCanvas) {
            letterAmbientCanvas.width = Math.round(w * dpr);
            letterAmbientCanvas.height = Math.round(h * dpr);
            letterAmbientCanvas.style.width = `${w}px`;
            letterAmbientCanvas.style.height = `${h}px`;
        }

        letterState.ambientW = w;
        letterState.ambientH = h;
        letterState.ambientDpr = dpr;

        const count = w <= 600 ? 24 : 44;
        const list = [];
        for (let i = 0; i < count; i++) {
            const isGlyph = i % 3 === 0;
            list.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vy: -(6 + Math.random() * 12),
                vx: (Math.random() - 0.5) * 6,
                phase: Math.random() * Math.PI * 2,
                speed: 0.6 + Math.random() * 0.9,
                size: isGlyph ? (8 + Math.random() * 4) : (1.1 + Math.random() * 1.6),
                alpha: 0.16 + Math.random() * 0.34,
                isGlyph,
                ch: LETTER_PARTICLE_CHARS[i % LETTER_PARTICLE_CHARS.length],
                color: i % 4 === 0 ? "#ffe6ef" : (i % 2 === 0 ? "#f7a2bc" : "#dd547e")
            });
        }
        // Сортируем один раз по (тип, цвет) для минимальных переключений fillStyle
        list.sort((a, b) => (Number(a.isGlyph) - Number(b.isGlyph)) || a.color.localeCompare(b.color));
        letterState.ambientParticles = list;
    }

    function startLetterAmbientLoop() {
        stopLetterAmbientLoop();
        if (!letterAmbientCanvas || !letterAmbientCtx || reducedMotionQuery.matches) {
            return;
        }
        initLetterAmbientParticles();
        letterState.ambientLastTime = performance.now();

        const tick = (now) => {
            if (!letterState.isShown) {
                stopLetterAmbientLoop();
                return;
            }
            if (document.hidden) {
                letterState.ambientRaf = null;
                return;
            }
            const dt = Math.min(0.05, Math.max(0.008, (now - letterState.ambientLastTime) / 1000));
            letterState.ambientLastTime = now;
            const w = letterState.ambientW;
            const h = letterState.ambientH;
            const dpr = letterState.ambientDpr;
            const tSec = now * 0.001;

            letterAmbientCtx.save();
            letterAmbientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            letterAmbientCtx.clearRect(0, 0, w, h);
            letterAmbientCtx.textAlign = "center";
            letterAmbientCtx.textBaseline = "middle";
            letterAmbientCtx.font = '500 10px "Consolas", "Courier New", monospace';

            const list = letterState.ambientParticles;
            let lastColor = "";
            for (let i = 0; i < list.length; i++) {
                const p = list[i];
                p.y += p.vy * dt;
                p.x += (p.vx + Math.sin(tSec * p.speed + p.phase) * 4.5) * dt;
                if (p.y < -20) {
                    p.y = h + 18;
                    p.x = Math.random() * w;
                }
                if (p.x < -20) {
                    p.x = w + 16;
                } else if (p.x > w + 20) {
                    p.x = -16;
                }
                const pulse = 0.62 + Math.sin(tSec * p.speed * 1.4 + p.phase) * 0.38;
                letterAmbientCtx.globalAlpha = p.alpha * pulse;
                if (p.color !== lastColor) {
                    letterAmbientCtx.fillStyle = p.color;
                    lastColor = p.color;
                }
                if (p.isGlyph) {
                    letterAmbientCtx.fillText(p.ch, p.x, p.y);
                } else {
                    letterAmbientCtx.beginPath();
                    letterAmbientCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    letterAmbientCtx.fill();
                }
            }
            letterAmbientCtx.restore();
            letterState.ambientRaf = window.requestAnimationFrame(tick);
        };

        letterState.resumeAmbient = (now) => {
            if (!letterState.isShown || reducedMotionQuery.matches || letterState.ambientRaf !== null) {
                return;
            }
            letterState.ambientLastTime = now;
            letterState.ambientRaf = window.requestAnimationFrame(tick);
        };

        if (document.hidden) {
            return;
        }
        letterState.ambientRaf = window.requestAnimationFrame(tick);
    }

    function revealAllLetterStepsNow() {
        clearLetterTimers();
        letterStepNodes.forEach((node) => node.classList.add("is-revealed"));
        letterState.isFullyRevealed = true;
    }

    function startLetterTextReveal() {
        const reduceMotion = reducedMotionQuery.matches;
        if (reduceMotion) {
            revealAllLetterStepsNow();
            return;
        }

        // Плавная, не затянутая хореография появления письма (~6.8с целиком)
        const stepDelays = {
            "0": 520,   // декоративный верхний знак
            "1": 1050,  // обращение «Нась»
            "2": 1750,  // абзац 1
            "3": 2800,  // абзац 2
            "4": 3850,  // абзац 3
            "5": 4900,  // абзац 4
            "6": 6100,  // финальные слова «Я люблю тебе моя маленька з Новим роком.»
            "7": 7050   // тихая кнопка возврата к фото
        };

        letterStepNodes.forEach((node) => {
            const key = node.dataset.letterStep;
            const delay = Object.prototype.hasOwnProperty.call(stepDelays, key)
                ? stepDelays[key]
                : 1200;
            scheduleLetterTimer(() => {
                node.classList.add("is-revealed");
                if (key === "6") {
                    letterState.isFullyRevealed = true;
                    document.dispatchEvent(new CustomEvent("fmg:letter-complete", {
                        detail: { scene: "letter" }
                    }));
                }
            }, delay);
        });
    }

    function activateLetterSceneImmediate() {
        if (!letterScene) {
            return;
        }
        clearLetterTimers();
        stopLetterDissolveLoop();
        stopDissolveLoop();
        closeLightbox();

        letterState.isTransitioning = false;
        letterState.isShown = true;
        letterState.isFullyRevealed = false;
        letterStepNodes.forEach((node) => node.classList.remove("is-revealed"));

        if (letterScroll) {
            letterScroll.scrollTop = 0;
        }

        if (memoriesScene) {
            memoriesScene.classList.remove("is-active", "is-handing-off");
            memoriesScene.setAttribute("aria-hidden", "true");
        }
        if (letterState.handoffCardEl) {
            letterState.handoffCardEl.classList.remove("is-handoff-photo", "is-dissolving-photo");
            letterState.handoffCardEl = null;
        }

        app.dataset.scene = "letter";
        letterScene.classList.add("is-active", "is-sheet-visible");
        letterScene.setAttribute("aria-hidden", "false");

        startLetterAmbientLoop();
        startLetterTextReveal();
    }

    function startFinalLetterTransition() {
        if (!letterScene || letterState.isTransitioning || letterState.isShown) {
            return;
        }
        clearLetterTimers();
        clearMemTimers("viewTimers");
        stopLetterDissolveLoop();
        closeLightbox();

        letterState.isTransitioning = true;
        letterState.isFullyRevealed = false;
        letterStepNodes.forEach((node) => node.classList.remove("is-revealed"));

        if (letterScroll) {
            letterScroll.scrollTop = 0;
        }

        const lastIdx = Math.max(0, memoriesState.items.length - 1);
        const lastCard = memoriesState.cardElements[lastIdx] || null;
        letterState.handoffCardEl = lastCard;

        const reduceMotion = reducedMotionQuery.matches;
        if (reduceMotion || !dissolveCanvas || !dissolveCtx) {
            activateLetterSceneImmediate();
            return;
        }

        app.dataset.scene = "letter-transition";
        if (memoriesScene) {
            memoriesScene.classList.add("is-handing-off");
        }

        // Фаза 1: выравниваем последний снимок в центре кадра и даём паузу, чтобы рассмотреть его
        if (lastCard) {
            lastCard.classList.remove("is-dragging", "is-snapping", "is-leaving", "is-hidden-layer");
            lastCard.classList.add("is-handoff-photo");
            lastCard.style.opacity = "1";
            lastCard.style.setProperty("--layer-shade", "0");
            const centerBoost = window.innerHeight <= 480 ? 1.01 : 1.04;
            lastCard.style.transform = composeCardTransform(0, 0, 0, 0, centerBoost);
        }

        // Пауза 1050мс: снимок спокойно задерживается на экране перед растворением в частицы
        scheduleLetterTimer(() => {
            if (!letterState.isTransitioning) {
                return;
            }

            // Готовим невидимый лист, чтобы точно измерить его позицию и форму для схождения частиц
            letterScene.classList.add("is-active");
            letterScene.classList.remove("is-sheet-visible");
            letterScene.setAttribute("aria-hidden", "false");

            const width = Math.max(300, window.innerWidth);
            const height = Math.max(360, window.innerHeight);
            const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

            dissolveCanvas.width = Math.round(width * dpr);
            dissolveCanvas.height = Math.round(height * dpr);
            dissolveCanvas.style.width = `${width}px`;
            dissolveCanvas.style.height = `${height}px`;
            dissolveCanvas.classList.add("is-active");

            const particles = capturePhotoDissolveParticles(lastCard, width, height);
            letterState.dissolveStart = performance.now();

            // Мягко растворяем саму фотографию 06 под частицами
            if (lastCard) {
                lastCard.classList.add("is-dissolving-photo");
                lastCard.style.transform = composeCardTransform(0, -8, 0, 0, 1.06);
            }

            const TOTAL_MS = 2750;
            let sheetRevealed = false;
            const baseFont = '600 10px "Consolas", "Courier New", monospace';
            letterState.dissolveHiddenAt = 0;

            const tick = (now) => {
                if (!letterState.isTransitioning) {
                    stopLetterDissolveLoop();
                    return;
                }
                if (document.hidden) {
                    letterState.dissolveHiddenAt = now;
                    letterState.dissolveRaf = null;
                    return;
                }

                const elapsed = now - letterState.dissolveStart;
                const globalT = clamp01(elapsed / TOTAL_MS);

                // Как только частицы начали собираться в композицию — проявляем поверхность листа письма
                if (!sheetRevealed && globalT >= 0.44) {
                    sheetRevealed = true;
                    letterState.isShown = true;
                    app.dataset.scene = "letter";
                    letterScene.classList.add("is-sheet-visible");
                    startLetterAmbientLoop();
                    startLetterTextReveal();
                }

                dissolveCtx.save();
                dissolveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                dissolveCtx.clearRect(0, 0, width, height);
                dissolveCtx.textAlign = "center";
                dissolveCtx.textBaseline = "middle";
                dissolveCtx.font = baseFont;

                // Мягкое центральное сияние во время трансформации
                const haloAlpha = Math.sin(Math.min(1, globalT * 1.08) * Math.PI) * 0.22;
                if (haloAlpha > 0.01) {
                    const rad = Math.min(width, height) * (0.28 + globalT * 0.26);
                    const g = dissolveCtx.createRadialGradient(width * 0.5, height * 0.5, 10, width * 0.5, height * 0.5, rad);
                    g.addColorStop(0, `rgba(255, 204, 224, ${haloAlpha.toFixed(3)})`);
                    g.addColorStop(0.52, `rgba(182, 32, 72, ${(haloAlpha * 0.55).toFixed(3)})`);
                    g.addColorStop(1, "rgba(69, 11, 32, 0)");
                    dissolveCtx.fillStyle = g;
                    dissolveCtx.fillRect(0, 0, width, height);
                }

                let lastColor = "";
                for (let i = 0; i < particles.length; i++) {
                    const p = particles[i];
                    const t = clamp01((elapsed / TOTAL_MS - p.delay) / (1 - p.delay));
                    if (t >= 1) {
                        continue;
                    }

                    const disperseT = easeOutCubic(Math.min(1, t / 0.46));
                    const convergeT = easeInOutCubic(Math.max(0, (t - 0.34) / 0.66));
                    const bx = p.sx + p.vx * disperseT;
                    const by = p.sy + p.vy * disperseT;
                    const swirl = Math.sin(t * Math.PI) * p.spin * 26;
                    const x = bx + (p.tx - bx) * convergeT + swirl;
                    const y = by + (p.ty - by) * convergeT - Math.sin(t * Math.PI) * 12;

                    let alpha = Math.min(1, t * 4.5);
                    if (t > 0.66) {
                        alpha = 1 - (t - 0.66) / 0.34;
                    }
                    if (alpha <= 0.02) {
                        continue;
                    }

                    if (p.color !== lastColor) {
                        dissolveCtx.fillStyle = p.color;
                        lastColor = p.color;
                    }
                    dissolveCtx.globalAlpha = p.isSpark ? Math.min(1, alpha * 1.1) : alpha * 0.88;
                    dissolveCtx.fillText(p.ch, x, y);
                }

                dissolveCtx.restore();

                if (globalT < 1) {
                    letterState.dissolveRaf = window.requestAnimationFrame(tick);
                } else {
                    stopLetterDissolveLoop();
                    dissolveCtx.save();
                    dissolveCtx.setTransform(1, 0, 0, 1, 0, 0);
                    dissolveCtx.clearRect(0, 0, dissolveCanvas.width, dissolveCanvas.height);
                    dissolveCtx.restore();
                    dissolveCanvas.classList.remove("is-active");

                    if (memoriesScene) {
                        memoriesScene.classList.remove("is-active", "is-handing-off");
                        memoriesScene.setAttribute("aria-hidden", "true");
                    }
                    if (letterState.handoffCardEl) {
                        letterState.handoffCardEl.classList.remove("is-handoff-photo", "is-dissolving-photo");
                        letterState.handoffCardEl = null;
                    }
                    letterState.isTransitioning = false;
                    letterState.resumeDissolve = null;
                }
            };

            letterState.resumeDissolve = (now) => {
                if (!letterState.isTransitioning || letterState.dissolveRaf !== null) {
                    return;
                }
                if (letterState.dissolveHiddenAt > 0) {
                    letterState.dissolveStart += (now - letterState.dissolveHiddenAt);
                    letterState.dissolveHiddenAt = 0;
                }
                letterState.dissolveRaf = window.requestAnimationFrame(tick);
            };

            letterState.dissolveRaf = window.requestAnimationFrame(tick);
        }, 1050);
    }

    function returnToPhotosFromLetter() {
        if (!letterState.isShown && !letterState.isTransitioning) {
            return;
        }
        clearLetterTimers();
        stopLetterDissolveLoop();
        stopLetterAmbientLoop();

        letterState.isShown = false;
        letterState.isTransitioning = false;
        letterState.isFullyRevealed = false;
        letterStepNodes.forEach((node) => node.classList.remove("is-revealed"));

        if (dissolveCanvas && dissolveCtx) {
            dissolveCtx.save();
            dissolveCtx.setTransform(1, 0, 0, 1, 0, 0);
            dissolveCtx.clearRect(0, 0, dissolveCanvas.width, dissolveCanvas.height);
            dissolveCtx.restore();
            dissolveCanvas.classList.remove("is-active");
        }

        if (letterScene) {
            letterScene.classList.remove("is-active", "is-sheet-visible");
            letterScene.setAttribute("aria-hidden", "true");
        }

        if (memoriesScene) {
            memoriesState.isShown = true;
            memoriesState.isCompleted = false;
            const lastIdx = Math.max(0, memoriesState.items.length - 1);
            memoriesState.index = lastIdx;
            memoriesState.photoIndex = memoriesState.items[lastIdx]
                ? memoriesState.items[lastIdx].images.length - 1
                : 0;
            if (letterState.handoffCardEl) {
                letterState.handoffCardEl.classList.remove("is-handoff-photo", "is-dissolving-photo");
                letterState.handoffCardEl = null;
            }
            memoriesScene.classList.remove("is-handing-off");
            memoriesScene.classList.add("is-active");
            memoriesScene.setAttribute("aria-hidden", "false");
            app.dataset.scene = "memories";
            fitMemoriesFrameToRatio(memoriesState.activeRatio);
            renderCurrentMemory(0);
        }
    }

    function resetLetterScene() {
        clearLetterTimers();
        stopLetterDissolveLoop();
        stopLetterAmbientLoop();
        letterState.isShown = false;
        letterState.isTransitioning = false;
        letterState.isFullyRevealed = false;
        letterStepNodes.forEach((node) => node.classList.remove("is-revealed"));
        if (letterState.handoffCardEl) {
            letterState.handoffCardEl.classList.remove("is-handoff-photo", "is-dissolving-photo");
            letterState.handoffCardEl = null;
        }
        if (memoriesScene) {
            memoriesScene.classList.remove("is-handing-off");
        }
        if (letterScene) {
            letterScene.classList.remove("is-active", "is-sheet-visible");
            letterScene.setAttribute("aria-hidden", "true");
        }
        if (letterAmbientCanvas && letterAmbientCtx) {
            letterAmbientCtx.save();
            letterAmbientCtx.setTransform(1, 0, 0, 1, 0, 0);
            letterAmbientCtx.clearRect(0, 0, letterAmbientCanvas.width, letterAmbientCanvas.height);
            letterAmbientCtx.restore();
        }
    }

    // Удобное ускорение появления текста при клике/тапе по листу во время анимации
    if (letterSheet) {
        letterSheet.addEventListener("click", (event) => {
            if (event.target.closest("button")) {
                return;
            }
            if (letterState.isShown && !letterState.isFullyRevealed) {
                revealAllLetterStepsNow();
            }
        });
    }

    if (letterReturnBtn) {
        letterReturnBtn.addEventListener("click", () => {
            returnToPhotosFromLetter();
        });
    }

    window.addEventListener("resize", () => {
        if (!letterState.isShown || reducedMotionQuery.matches) {
            return;
        }
        window.clearTimeout(letterState.ambientResizeTimer);
        letterState.ambientResizeTimer = window.setTimeout(() => {
            letterState.ambientResizeTimer = null;
            if (!letterState.isShown || reducedMotionQuery.matches) {
                return;
            }
            const nextW = Math.max(300, window.innerWidth);
            const nextH = Math.max(360, window.innerHeight);
            // Игнорируем мелкий джиттер адресной строки на мобильных
            if (Math.abs(nextW - letterState.ambientW) >= 2 || Math.abs(nextH - letterState.ambientH) >= 80) {
                initLetterAmbientParticles();
            }
        }, 180);
    }, { passive: true });
})();
