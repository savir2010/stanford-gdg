(function () {
    const widgetScriptEl = document.currentScript;

    function boot() {
        const PATHWAY_URL =
            (widgetScriptEl && widgetScriptEl.getAttribute('data-pathway-url')) ||
            'http://localhost:8770/pathway';

        function resolveLogoSrc() {
            const fromAttr =
                widgetScriptEl && widgetScriptEl.getAttribute('data-logo');
            if (fromAttr) return fromAttr;
            if (widgetScriptEl && widgetScriptEl.src) {
                return new URL('image.png', widgetScriptEl.src).href;
            }
            return '/image.png';
        }

        const FLOW_STYLE_ID = 'widget-highlight-flow-style';
        if (!document.getElementById(FLOW_STYLE_ID)) {
            const flowStyle = document.createElement('style');
            flowStyle.id = FLOW_STYLE_ID;
            flowStyle.textContent = `
@keyframes widgetBoxFlowIn {
  from {
    opacity: 0;
    transform: scale(0.94);
    border-color: rgba(37, 99, 235, 0);
    box-shadow: 0 0 0 0 rgba(37, 99, 235, 0);
  }
  45% {
    border-color: rgba(59, 130, 246, 0.95);
    box-shadow: 0 0 10px rgba(59, 130, 246, 0.45);
  }
  to {
    opacity: 1;
    transform: scale(1);
    border-color: rgba(37, 99, 235, 1);
    box-shadow: 0 0 0 0 rgba(37, 99, 235, 0);
  }
}
@keyframes widgetCircleSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes widgetHighlighterReveal {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0 0% 0 0);
  }
}
@keyframes widgetGuidePulse {
  from {
    opacity: 0.4;
  }
  to {
    opacity: 0.95;
  }
}
`;
            document.head.appendChild(flowStyle);
        }

        const circle = document.createElement('div');
        circle.setAttribute('data-widget-chrome', '');
        Object.assign(circle.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            left: 'auto',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'linear-gradient(160deg, #f3f4f6, #d1d5db)',
            border: '1.5px solid rgba(96, 165, 250, 0.85)',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: 'pointer',
            zIndex: '10001',
            boxShadow:
                '0 0 0 1px rgba(255, 255, 255, 0.55) inset,' +
                ' 0 0 12px rgba(59, 130, 246, 0.45),' +
                ' 0 0 24px rgba(37, 99, 235, 0.25),' +
                ' 0 4px 16px rgba(15, 23, 42, 0.18)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            transformOrigin: '50% 50%'
        });

        const logo = document.createElement('img');
        logo.setAttribute('data-widget-chrome', '');
        logo.alt = '';
        logo.draggable = false;
        logo.src = resolveLogoSrc();
        Object.assign(logo.style, {
            width: '64%',
            height: '64%',
            objectFit: 'contain',
            pointerEvents: 'none',
            userSelect: 'none',
            display: 'block'
        });
        circle.appendChild(logo);

        document.body.appendChild(circle);

        let clipHighlightOverlay = null;
        let clipHighlightPositionCleanup = null;
        let clipHighlightHoldTimeoutId = null;

        function disposeClipHighlightPositionListeners() {
            if (clipHighlightPositionCleanup) {
                clipHighlightPositionCleanup();
                clipHighlightPositionCleanup = null;
            }
        }

        function syncClipHighlightBox() {
            if (!clipHighlightOverlay) return;
            const target = clipHighlightOverlay._targetEl;
            if (!target || !document.body.contains(target)) {
                stopClipRevealHighlight();
                return;
            }
            const padX = 2;
            const padY = 1;
            const r = target.getBoundingClientRect();
            Object.assign(clipHighlightOverlay.style, {
                left: `${r.left - padX}px`,
                top: `${r.top - padY}px`,
                width: `${r.width + padX * 2}px`,
                height: `${r.height + padY * 2}px`
            });
        }

        function stopClipRevealHighlight() {
            if (clipHighlightHoldTimeoutId != null) {
                clearTimeout(clipHighlightHoldTimeoutId);
                clipHighlightHoldTimeoutId = null;
            }
            disposeClipHighlightPositionListeners();
            if (clipHighlightOverlay) {
                clipHighlightOverlay.remove();
                clipHighlightOverlay = null;
            }
        }

        function startClipRevealOnTarget(target, options) {
            stopClipRevealHighlight();
            if (!target) return;
            const opts = options || {};
            const persistent = opts.persistent === true;
            const onAfterHold =
                typeof opts.onAfterHold === 'function' ? opts.onAfterHold : null;
            const zIdx =
                opts.zIndex != null
                    ? String(opts.zIndex)
                    : persistent
                      ? '2147483643'
                      : '2147483647';

            const overlay = document.createElement('div');
            overlay.id = 'widget-clip-highlight';
            overlay.setAttribute('data-widget-chrome', '');
            overlay._targetEl = target;
            Object.assign(overlay.style, {
                position: 'fixed',
                pointerEvents: 'none',
                zIndex: zIdx,
                boxSizing: 'border-box',
                border: 'none',
                borderRadius: '4px',
                background: 'rgba(147, 197, 253, 0.52)',
                clipPath: 'inset(0 100% 0 0)',
                animation:
                    'widgetHighlighterReveal 3s cubic-bezier(0.33, 0.06, 0.15, 1) forwards'
            });
            document.body.appendChild(overlay);
            clipHighlightOverlay = overlay;

            syncClipHighlightBox();
            const onScrollOrResize = () => syncClipHighlightBox();
            window.addEventListener('scroll', onScrollOrResize, true);
            window.addEventListener('resize', onScrollOrResize);
            clipHighlightPositionCleanup = () => {
                window.removeEventListener('scroll', onScrollOrResize, true);
                window.removeEventListener('resize', onScrollOrResize);
            };

            overlay.addEventListener(
                'animationend',
                () => {
                    if (persistent) {
                        overlay.style.clipPath = 'inset(0 0% 0 0)';
                        overlay.style.animation = 'none';
                        return;
                    }
                    clipHighlightHoldTimeoutId = window.setTimeout(() => {
                        clipHighlightHoldTimeoutId = null;
                        stopClipRevealHighlight();
                        if (onAfterHold) onAfterHold();
                    }, 2000);
                },
                { once: true }
            );
        }

        const lastPointer = {
            x: Math.max(56, window.innerWidth - 56),
            y: Math.max(40, Math.min(window.innerHeight - 100, window.innerHeight - 48))
        };
        let pointerThrottleT = 0;
        window.addEventListener(
            'pointermove',
            (e) => {
                const t = performance.now();
                if (t - pointerThrottleT < 40) return;
                pointerThrottleT = t;
                if (e.target && e.target.closest && e.target.closest('[data-widget-chrome]'))
                    return;
                lastPointer.x = e.clientX;
                lastPointer.y = e.clientY;
            },
            { passive: true }
        );

        function captureLiveTargets(maxItems) {
            const cap =
                typeof maxItems === 'number' && maxItems > 0 ? maxItems : 90;
            const out = [];
            const seen = new Set();

            function shortSelector(el) {
                const ds =
                    el &&
                    el.getAttribute &&
                    el.getAttribute('data-slot');
                if (ds)
                    return '[data-slot="' + String(ds).replace(/"/g, '\\"') + '"]';
                if (el.id)
                    return (
                        '#' +
                        (window.CSS && CSS.escape
                            ? CSS.escape(el.id)
                            : String(el.id))
                    );
                return '';
            }

            function add(el) {
                if (!el || out.length >= cap) return;
                if (!pathwayElementVisible(el)) return;
                if (el.closest && el.closest('[data-widget-chrome]')) return;
                const sel = shortSelector(el);
                const text = (el.innerText || el.textContent || '')
                    .trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 180);
                const role =
                    (el.getAttribute && el.getAttribute('role')) || '';
                const tag = (el.tagName || '').toLowerCase();
                const key = sel + '|' + text.slice(0, 48);
                if (seen.has(key)) return;
                if (!sel && !text) return;
                seen.add(key);
                out.push({
                    selector: sel || tag,
                    text: text,
                    role: role,
                    tag: tag
                });
            }

            const shellSelectors = [
                '[data-slot="popover-content"]',
                '[data-slot="select-content"]',
                '[role="listbox"]',
                '[role="dialog"]',
                '[data-radix-popper-content-wrapper]',
                '[data-sidebar="sidebar"]',
                'aside',
                'nav'
            ];
            shellSelectors.forEach(function (ss) {
                document.querySelectorAll(ss).forEach(function (root) {
                    if (!pathwayElementVisible(root)) return;
                    root
                        .querySelectorAll(
                            'button,a[href],[role="menuitem"],[role="option"],[role="tab"],[data-slot],input:not([type="hidden"])'
                        )
                        .forEach(function (n) {
                            add(n);
                        });
                });
            });
            document
                .querySelectorAll(
                    '[data-slot="sidebar-menu-button"],[data-slot="collapsible-trigger"],[data-slot="popover-trigger"],[data-slot="select-trigger"],[data-slot="dropdown-menu-trigger"]'
                )
                .forEach(function (n) {
                    add(n);
                });
            return out;
        }

        async function fetchPathway(utterance, signal, liveTargets) {
            const payload = {
                utterance: utterance,
                currentPath: window.location.pathname
            };
            if (liveTargets && liveTargets.length)
                payload.liveTargets = liveTargets;
            const res = await fetch(PATHWAY_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: signal,
                body: JSON.stringify(payload)
            });
            const text = await res.text();
            let data = null;
            try {
                data = JSON.parse(text);
            } catch (e) {
                return { ok: false, plan: null, message: 'Bad response.' };
            }
            if (!res.ok) {
                let msg = res.statusText || 'Request failed';
                if (data && data.detail != null) {
                    msg =
                        typeof data.detail === 'string'
                            ? data.detail
                            : JSON.stringify(data.detail);
                }
                return { ok: false, plan: null, message: msg };
            }
            if (data && data.error) {
                return { ok: false, plan: null, message: String(data.error) };
            }
            if (!data || !Array.isArray(data.steps)) {
                return { ok: false, plan: null, message: 'Invalid pathway (no steps).' };
            }
            return { ok: true, plan: data, message: '' };
        }

        function parsePlaywrightSelector(sel) {
            if (!sel || typeof sel !== 'string') return { base: sel, textFilter: null };
            const idx = sel.lastIndexOf(':has-text(');
            if (idx === -1) return { base: sel.trim(), textFilter: null };
            const base = sel.slice(0, idx).trim();
            let rest = sel.slice(idx + ':has-text('.length);
            const dq = rest.match(/^"([^"]*)"\)\s*$/);
            if (dq) return { base: base, textFilter: dq[1] };
            const sq = rest.match(/^'([^']*)'\)\s*$/);
            if (sq) return { base: base, textFilter: sq[1] };
            return { base: sel.trim(), textFilter: null };
        }

        function pathwayElementVisible(el) {
            if (!el || !el.isConnected) return false;
            const r = el.getBoundingClientRect();
            if (r.width < 0.5 || r.height < 0.5) return false;
            const cs = window.getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            return true;
        }

        function pathwayTextIncludes(el, text) {
            if (!text) return true;
            const t = (el.textContent || '').toLowerCase();
            return t.includes(String(text).toLowerCase());
        }

        function collectPathwayCandidates(scopeRoot, baseSelector) {
            if (!baseSelector || typeof baseSelector !== 'string') return [];
            const root = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
            try {
                return Array.from(root.querySelectorAll(baseSelector));
            } catch (e) {
                return [];
            }
        }

        function filterByNearLabel(candidates, nearLabel) {
            if (!nearLabel) return candidates;
            const nl = String(nearLabel).toLowerCase();
            return candidates.filter(function (el) {
                let node = el;
                for (let i = 0; i < 16 && node; i++) {
                    if ((node.textContent || '').toLowerCase().includes(nl))
                        return true;
                    node = node.parentElement;
                }
                const dialog = el.closest(
                    '[role="dialog"],[data-slot="popover-content"],[data-slot="select-content"]'
                );
                return dialog
                    ? (dialog.textContent || '').toLowerCase().includes(nl)
                    : false;
            });
        }

        /**
         * When Playwright-style selectors miss (Radix layout, line-clamp, etc.),
         * find the row whose label matches nearHint, then the trigger/value inside it.
         */
        function fallbackFindInLabeledRow(baseSlot, textFilter, nearHint, matchTextExtra) {
            const tf =
                textFilter ||
                (matchTextExtra ? String(matchTextExtra) : '') ||
                '';
            const near =
                (nearHint && String(nearHint).trim()) ||
                (baseSlot && baseSlot.includes('select-trigger')
                    ? 'theme preset'
                    : '');
            const roots = document.querySelectorAll(
                '[data-slot="popover-content"],[role="dialog"]'
            );
            for (let r = 0; r < roots.length; r++) {
                const root = roots[r];
                if (!pathwayElementVisible(root)) continue;
                const labels = root.querySelectorAll(
                    '[data-slot="label"],label.font-medium'
                );
                for (let li = 0; li < labels.length; li++) {
                    const lb = labels[li];
                    const lt = (lb.textContent || '').trim().toLowerCase();
                    if (near && !lt.includes(near.toLowerCase())) continue;
                    const wrap =
                        lb.closest('.space-y-1') ||
                        lb.parentElement ||
                        root;
                    if (!wrap || !wrap.querySelectorAll) continue;
                    let rowEls;
                    try {
                        rowEls = wrap.querySelectorAll(baseSlot || '[data-slot="select-trigger"]');
                    } catch (e) {
                        continue;
                    }
                    for (let j = 0; j < rowEls.length; j++) {
                        const cand = rowEls[j];
                        if (!tf || pathwayTextIncludes(cand, tf)) {
                            if (pathwayElementVisible(cand) || cand.getClientRects().length)
                                return cand;
                        }
                    }
                    if (rowEls.length === 1 && !tf) return rowEls[0];
                }
            }
            return null;
        }

        function pickScopedOverlayRoot() {
            const trySelectors = [
                '[data-slot="select-content"][data-state="open"]',
                '[role="listbox"]',
                '[data-slot="popover-content"][data-state="open"]',
                '[data-slot="popover-content"]',
                '[data-radix-popper-content-wrapper]',
                '[role="dialog"][data-state="open"]',
                '[role="dialog"]'
            ];
            for (let s = 0; s < trySelectors.length; s++) {
                const nodes = document.querySelectorAll(trySelectors[s]);
                let best = null;
                let bestArea = 0;
                nodes.forEach(function (n) {
                    if (!pathwayElementVisible(n)) return;
                    const r = n.getBoundingClientRect();
                    const area = r.width * r.height;
                    if (area > 80 && area > bestArea) {
                        best = n;
                        bestArea = area;
                    }
                });
                if (best) return best;
            }
            return document;
        }

        function gatherPathwayRoots(scope) {
            const roots = [];
            const seen = new Set();
            function addRoot(node) {
                if (!node || !node.querySelectorAll) return;
                if (seen.has(node)) return;
                seen.add(node);
                roots.push(node);
            }
            addRoot(document);
            if (
                scope &&
                scope !== document &&
                scope.querySelectorAll &&
                scope.isConnected
            ) {
                addRoot(scope);
            }
            document
                .querySelectorAll(
                    '[data-slot="popover-content"],[data-slot="select-content"],[data-radix-popper-content-wrapper],[role="dialog"],[role="listbox"]'
                )
                .forEach(function (n) {
                    if (pathwayElementVisible(n)) addRoot(n);
                });
            return roots;
        }

        /**
         * Radix / React useId() emits #radix-_r_3_, #radix-«r1», etc. Crawled graphs often
         * store these; they change between builds/hydrations so querySelector never hits.
         */
        function isLikelyUnstableRadixIdSelector(sel) {
            if (!sel || typeof sel !== 'string') return false;
            var s = sel.trim();
            if (/^#radix/i.test(s)) return true;
            if (/^#[^\s]*_r_[a-z0-9_-]+/i.test(s)) return true;
            return false;
        }

        /** Structural selectors that survive Radix ID churn (shadcn data-slot pattern). */
        var STRUCTURAL_TRIGGER_BASES = [
            '[data-slot="select-trigger"]',
            '[data-slot="select-value"]',
            '[data-slot="popover-trigger"]',
            '[role="combobox"]',
            'button[type="button"]'
        ];

        function semanticResolveClickTarget(step, scope, nearLabel, matchText, parsed) {
            var tf = parsed.textFilter || '';
            var mt = matchText || '';
            var nl = nearLabel || '';
            var roots =
                scope && scope.querySelectorAll && scope.isConnected
                    ? gatherPathwayRoots(scope)
                    : gatherPathwayRoots(document);
            var si;
            var bi;
            var best = null;
            var bestScore = -1;
            for (si = 0; si < roots.length; si++) {
                for (bi = 0; bi < STRUCTURAL_TRIGGER_BASES.length; bi++) {
                    var batch = collectPathwayCandidates(
                        roots[si],
                        STRUCTURAL_TRIGGER_BASES[bi]
                    );
                    var i;
                    for (i = 0; i < batch.length; i++) {
                        var el = batch[i];
                        if (!pathwayElementVisible(el)) continue;
                        var score = 0;
                        if (tf && pathwayTextIncludes(el, tf)) score += 120;
                        if (mt && pathwayTextIncludes(el, mt)) score += 100;
                        if (nl && pathwayTextIncludes(el, nl)) score += 70;
                        var row =
                            el.closest('.space-y-1,.grid') || el.parentElement;
                        if (row && nl && pathwayTextIncludes(row, nl))
                            score += 45;
                        if (score > bestScore) {
                            bestScore = score;
                            best = el;
                        }
                    }
                }
            }
            return bestScore > 0 ? best : null;
        }

        function collectPickForCssBase(cssBase, parsed, matchText, nearLabel, scope) {
            if (!cssBase) return null;
            const roots = gatherPathwayRoots(scope);
            const dedup = new Set();
            let candidates = [];
            let r;
            let i;
            for (r = 0; r < roots.length; r++) {
                const batch = collectPathwayCandidates(roots[r], cssBase);
                for (i = 0; i < batch.length; i++) {
                    const el = batch[i];
                    if (dedup.has(el)) continue;
                    dedup.add(el);
                    candidates.push(el);
                }
            }
            if (parsed.textFilter) {
                candidates = candidates.filter(function (el) {
                    return pathwayTextIncludes(el, parsed.textFilter);
                });
            }
            candidates = filterByNearLabel(candidates, nearLabel);
            if (matchText) {
                candidates = candidates.filter(function (el) {
                    return pathwayTextIncludes(el, matchText);
                });
            }
            const visible = candidates.filter(pathwayElementVisible);
            let poolArr = visible.length ? visible : candidates;
            if (
                guideDomDelta &&
                guideDomDelta.added &&
                guideDomDelta.added.length &&
                poolArr.length > 1
            ) {
                poolArr = poolArr.slice().sort(function (a, b) {
                    return (
                        scoreElAgainstDelta(b, guideDomDelta) -
                        scoreElAgainstDelta(a, guideDomDelta)
                    );
                });
            }
            let pick =
                poolArr.find(function (el) {
                    const pop = el.closest(
                        '[data-slot="popover-content"],[data-radix-popper-content-wrapper],[role="dialog"]'
                    );
                    return pop && pathwayElementVisible(pop);
                }) || poolArr[0];
            if (
                pick &&
                !pathwayElementVisible(pick) &&
                candidates.length
            ) {
                pick = candidates[0];
            }
            return pick || null;
        }

        function resolvePathwayStepElement(step) {
            let sel = '';
            let matchText = '';
            let nearLabel = '';
            if (step.action === 'navigate') {
                sel = step.viaSelector || '';
            } else if (step.action === 'openOverlay') {
                sel = step.triggerSelector || '';
                nearLabel = step.nearLabel || '';
            } else if (step.action === 'click' || step.action === 'highlight') {
                sel = step.targetSelector || '';
                matchText = step.matchText || '';
                nearLabel =
                    step.nearLabel || effectiveNearLabelForStep(step) || '';
            }
            if (!sel) return null;
            const parsed = parsePlaywrightSelector(sel);
            const base = parsed.base;
            if (!base) return null;

            const scope =
                guideOverlayScope && guideOverlayScope.querySelectorAll
                    ? guideOverlayScope
                    : document;

            var basesToTry = [base];
            var unstable = isLikelyUnstableRadixIdSelector(base);
            if (unstable) {
                var bx;
                for (bx = 0; bx < STRUCTURAL_TRIGGER_BASES.length; bx++) {
                    basesToTry.push(STRUCTURAL_TRIGGER_BASES[bx]);
                }
            }

            var pick = null;
            var bi;
            for (bi = 0; bi < basesToTry.length; bi++) {
                pick = collectPickForCssBase(
                    basesToTry[bi],
                    parsed,
                    matchText,
                    nearLabel,
                    scope
                );
                if (pick) break;
            }

            if (!pick && (step.action === 'click' || step.action === 'highlight')) {
                pick = semanticResolveClickTarget(
                    step,
                    scope,
                    nearLabel,
                    matchText,
                    parsed
                );
            }

            if (!pick) {
                var rowSlot = unstable
                    ? '[data-slot="select-trigger"]'
                    : base;
                pick = fallbackFindInLabeledRow(
                    rowSlot,
                    parsed.textFilter,
                    nearLabel,
                    matchText
                );
            }
            return pick || null;
        }

        let guideLineSvg = null;
        let guidePath = null;
        let guidePulseEl = null;
        let guideSteps = [];
        let guideStepIndex = 0;
        let guideClickHandler = null;
        let guideMutationObserver = null;
        let guideWaitRaf = 0;
        let guideAbortController = null;
        let guideScrollCleanup = null;
        let guideHighlightIntroTimeoutId = null;
        const GUIDE_LINE_DRAW_MS = 5000;
        /** Wait after user completes a click before the next step. */
        const GUIDED_POST_CLICK_DELAY_MS = 2000;
        let guideLineAnimatedThisStep = false;
        let guidedUtterance = '';
        let guidedPlanGeneration = 0;
        /** @type {Document | Element | null} */
        let guideOverlayScope = document;
        /** Snapshot of captureLiveTargets() before user clicks an openOverlay step */
        let guidePreConditionalSnapshot = null;
        /**
         * After openOverlay: targets added vs snapshot (new popover/listbox DOM).
         * @type {{ added: Array<{selector:string,text:string,role:string,tag:string}>, summary: string } | null}
         */
        let guideDomDelta = null;

        function liveTargetKey(t) {
            return (
                (t.selector || '') +
                '|' +
                (t.text || '').slice(0, 56)
            );
        }

        function computeDomDelta(beforeArr, afterArr) {
            var beforeSet = {};
            var i;
            for (i = 0; beforeArr && i < beforeArr.length; i++) {
                beforeSet[liveTargetKey(beforeArr[i])] = true;
            }
            var added = [];
            for (i = 0; afterArr && i < afterArr.length; i++) {
                var k = liveTargetKey(afterArr[i]);
                if (!beforeSet[k]) added.push(afterArr[i]);
            }
            var parts = [];
            for (i = 0; i < Math.min(14, added.length); i++) {
                var a = added[i];
                var bit = (a.text && a.text.slice(0, 48)) || a.selector || '';
                if (bit) parts.push(bit);
            }
            var summary =
                added.length === 0
                    ? '(no new control entries vs snapshot)'
                    : '+' +
                      String(added.length) +
                      ' target(s): ' +
                      parts.join(' · ');
            return { added: added, summary: summary };
        }

        function scoreElAgainstDelta(el, delta) {
            if (!delta || !delta.added || !delta.added.length || !el) return 0;
            var blob = (el.textContent || '').toLowerCase();
            var s = 0;
            var j;
            for (j = 0; j < delta.added.length; j++) {
                var t = (delta.added[j].text || '').toLowerCase().trim();
                if (t.length < 2) continue;
                if (blob.includes(t.slice(0, 80))) s += 12;
                var words = t.split(/\s+/).filter(function (w) {
                    return w.length > 2;
                });
                var w;
                for (w = 0; w < words.length; w++) {
                    if (blob.includes(words[w])) s += 4;
                }
            }
            return s;
        }

        function effectiveNearLabelForStep(step) {
            var base = step.nearLabel || '';
            if (base) return base;
            if (!guideDomDelta || !guideDomDelta.added.length) return '';
            var blob = guideDomDelta.added
                .map(function (x) {
                    return x.text || '';
                })
                .join(' ')
                .toLowerCase();
            var hints = [
                'theme preset',
                'fonts',
                'theme mode',
                'page layout',
                'navbar behavior',
                'sidebar style',
                'sidebar collapse'
            ];
            var hi;
            for (hi = 0; hi < hints.length; hi++) {
                if (blob.includes(hints[hi])) {
                    return hints[hi].replace(/\b\w/g, function (ch) {
                        return ch.toUpperCase();
                    });
                }
            }
            return '';
        }

        const GUIDE_BLUE_STROKE = 'rgba(37, 99, 235, 0.92)';
        const GUIDE_BLUE_PULSE_BORDER = 'rgba(37, 99, 235, 0.82)';

        function clearGuideLineAndPulse() {
            stopClipRevealHighlight();
            if (guideHighlightIntroTimeoutId != null) {
                clearTimeout(guideHighlightIntroTimeoutId);
                guideHighlightIntroTimeoutId = null;
            }
            if (guideScrollCleanup) {
                guideScrollCleanup();
                guideScrollCleanup = null;
            }
            if (guideLineSvg) {
                guideLineSvg.remove();
                guideLineSvg = null;
                guidePath = null;
            }
            if (guidePulseEl) {
                guidePulseEl.remove();
                guidePulseEl = null;
            }
        }

        function updateGuideLineToEl(el, animateDraw) {
            if (!guidePath || !el) return;
            const r = el.getBoundingClientRect();
            const x2 = r.left + r.width / 2;
            const y2 = r.top + r.height / 2;
            const x1 =
                guidePath._frozenLineStartX != null
                    ? guidePath._frozenLineStartX
                    : lastPointer.x;
            const y1 =
                guidePath._frozenLineStartY != null
                    ? guidePath._frozenLineStartY
                    : lastPointer.y;
            const mx = (x1 + x2) / 2;
            const my = Math.min(y1, y2) - Math.max(48, Math.abs(y2 - y1) * 0.25);
            guidePath.setAttribute(
                'd',
                'M ' + x1 + ' ' + y1 + ' Q ' + mx + ' ' + my + ' ' + x2 + ' ' + y2
            );
            const len = Math.max(1, guidePath.getTotalLength());
            guidePath.setAttribute('stroke-dasharray', String(len));
            if (animateDraw) {
                guidePath.style.transition = 'none';
                guidePath.setAttribute('stroke-dashoffset', String(len));
                void guidePath.getBoundingClientRect();
                guidePath.style.transition =
                    'stroke-dashoffset ' +
                    GUIDE_LINE_DRAW_MS / 1000 +
                    's cubic-bezier(0.28, 0.1, 0.18, 1)';
                requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                        if (guidePath)
                            guidePath.setAttribute('stroke-dashoffset', '0');
                    });
                });
            } else {
                guidePath.style.transition = 'none';
                guidePath.setAttribute('stroke-dashoffset', '0');
            }
        }

        function finishGuideSequence() {
            if (guideAbortController) {
                guideAbortController.abort();
                guideAbortController = null;
            }
            if (guideClickHandler) {
                document.removeEventListener('click', guideClickHandler, true);
                guideClickHandler = null;
            }
            if (guideMutationObserver) {
                guideMutationObserver.disconnect();
                guideMutationObserver = null;
            }
            if (guideWaitRaf) {
                cancelAnimationFrame(guideWaitRaf);
                guideWaitRaf = 0;
            }
            clearGuideLineAndPulse();
            guideSteps = [];
            guideStepIndex = 0;
            guidedUtterance = '';
            guidedPlanGeneration = 0;
            guideOverlayScope = document;
            guidePreConditionalSnapshot = null;
            guideDomDelta = null;
        }

        const guidePanel = document.createElement('div');
        guidePanel.id = 'widget-guide-panel';
        guidePanel.setAttribute('data-widget-chrome', '');
        Object.assign(guidePanel.style, {
            position: 'fixed',
            bottom: '92px',
            right: '20px',
            left: 'auto',
            width: 'min(320px, calc(100vw - 40px))',
            maxHeight: 'min(280px, 45vh)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '12px',
            background: 'rgba(255,255,255,0.97)',
            border: '1px solid rgba(15,23,42,0.12)',
            borderRadius: '12px',
            boxShadow: '0 12px 40px rgba(15,23,42,0.15)',
            zIndex: '10002',
            font: '13px/1.4 system-ui, sans-serif',
            color: '#0f172a',
            boxSizing: 'border-box',
            opacity: '0',
            transform: 'translateY(8px)',
            pointerEvents: 'none',
            transition: 'opacity 0.2s ease, transform 0.2s ease',
            visibility: 'hidden'
        });
        const guideTitle = document.createElement('div');
        guideTitle.textContent = 'Guided task';
        guideTitle.style.fontWeight = '700';
        guideTitle.style.fontSize = '12px';
        guideTitle.style.textTransform = 'uppercase';
        guideTitle.style.letterSpacing = '0.06em';
        guideTitle.style.color = '#64748b';
        const guideTextarea = document.createElement('textarea');
        guideTextarea.rows = 3;
        guideTextarea.placeholder = 'e.g. I want to export data';
        Object.assign(guideTextarea.style, {
            width: '100%',
            resize: 'vertical',
            minHeight: '64px',
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            font: 'inherit',
            boxSizing: 'border-box'
        });
        const guideStatusEl = document.createElement('div');
        guideStatusEl.style.fontSize = '11px';
        guideStatusEl.style.color = '#64748b';
        guideStatusEl.style.minHeight = '16px';
        const guideRow = document.createElement('div');
        guideRow.style.display = 'flex';
        guideRow.style.gap = '8px';
        guideRow.style.flexWrap = 'wrap';
        const guideSendBtn = document.createElement('button');
        guideSendBtn.type = 'button';
        guideSendBtn.textContent = 'Send';
        Object.assign(guideSendBtn.style, {
            flex: '1',
            minWidth: '72px',
            padding: '8px 12px',
            borderRadius: '8px',
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            fontWeight: '600',
            cursor: 'pointer'
        });
        const guideStopBtn = document.createElement('button');
        guideStopBtn.type = 'button';
        guideStopBtn.textContent = 'Stop';
        Object.assign(guideStopBtn.style, {
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            fontWeight: '600',
            cursor: 'pointer'
        });
        guideRow.appendChild(guideSendBtn);
        guideRow.appendChild(guideStopBtn);
        guidePanel.appendChild(guideTitle);
        guidePanel.appendChild(guideTextarea);
        guidePanel.appendChild(guideStatusEl);
        guidePanel.appendChild(guideRow);
        document.body.appendChild(guidePanel);

        let guidePanelOpen = false;
        function setGuidePanelOpen(open) {
            guidePanelOpen = open;
            guidePanel.style.visibility = open ? 'visible' : 'hidden';
            guidePanel.style.opacity = open ? '1' : '0';
            guidePanel.style.transform = open ? 'translateY(0)' : 'translateY(8px)';
            guidePanel.style.pointerEvents = open ? 'auto' : 'none';
        }

        let glassCircleOpenToken = 0;
        circle.addEventListener('click', () => {
            if (guidePanelOpen) {
                glassCircleOpenToken++;
                setGuidePanelOpen(false);
                stopClipRevealHighlight();
                circle.style.animation = 'none';
                return;
            }

            glassCircleOpenToken++;
            const token = glassCircleOpenToken;

            circle.style.animation = 'none';
            void circle.offsetWidth;
            circle.style.animation =
                'widgetCircleSpin 0.72s cubic-bezier(0.55, 0.06, 0.2, 0.97) forwards';

            circle.addEventListener(
                'animationend',
                () => {
                    if (token !== glassCircleOpenToken) return;
                    setGuidePanelOpen(true);
                },
                { once: true }
            );
        });

        function mountGuideConnector(el) {
            guideLineSvg = document.createElementNS(
                'http://www.w3.org/2000/svg',
                'svg'
            );
            guideLineSvg.setAttribute('data-widget-chrome', '');
            Object.assign(guideLineSvg.style, {
                position: 'fixed',
                left: '0',
                top: '0',
                width: '100vw',
                height: '100vh',
                pointerEvents: 'none',
                zIndex: '2147483646'
            });
            guidePath = document.createElementNS(
                'http://www.w3.org/2000/svg',
                'path'
            );
            guidePath.setAttribute('fill', 'none');
            guidePath.setAttribute('stroke', GUIDE_BLUE_STROKE);
            guidePath.setAttribute('stroke-width', '3');
            guidePath.setAttribute('stroke-linecap', 'round');
            guidePath._frozenLineStartX = lastPointer.x;
            guidePath._frozenLineStartY = lastPointer.y;
            guideLineSvg.appendChild(guidePath);
            document.body.appendChild(guideLineSvg);
            guideLineAnimatedThisStep = false;

            guidePulseEl = document.createElement('div');
            guidePulseEl.setAttribute('data-widget-chrome', '');
            Object.assign(guidePulseEl.style, {
                position: 'fixed',
                pointerEvents: 'none',
                zIndex: '2147483645',
                border: '2px solid ' + GUIDE_BLUE_PULSE_BORDER,
                borderRadius: '10px',
                boxSizing: 'border-box',
                animation: 'widgetGuidePulse 1.1s ease-in-out infinite alternate'
            });
            document.body.appendChild(guidePulseEl);

            const syncGuide = function () {
                if (!guidePulseEl || !el || !document.body.contains(el)) return;
                const r = el.getBoundingClientRect();
                const pad = 4;
                Object.assign(guidePulseEl.style, {
                    left: r.left - pad + 'px',
                    top: r.top - pad + 'px',
                    width: r.width + pad * 2 + 'px',
                    height: r.height + pad * 2 + 'px'
                });
                const doAnimate = !guideLineAnimatedThisStep;
                updateGuideLineToEl(el, doAnimate);
                guideLineAnimatedThisStep = true;
            };
            syncGuide();
            const onScrollResize = function () {
                syncGuide();
            };
            window.addEventListener('scroll', onScrollResize, true);
            window.addEventListener('resize', onScrollResize);
            guideScrollCleanup = function () {
                window.removeEventListener('scroll', onScrollResize, true);
                window.removeEventListener('resize', onScrollResize);
            };

            startClipRevealOnTarget(el, { persistent: true });
        }

        function runGuideStep() {
            clearGuideLineAndPulse();
            if (guideClickHandler) {
                document.removeEventListener('click', guideClickHandler, true);
                guideClickHandler = null;
            }
            if (guideMutationObserver) {
                guideMutationObserver.disconnect();
                guideMutationObserver = null;
            }

            while (guideStepIndex < guideSteps.length) {
                const st = guideSteps[guideStepIndex];
                if (st.action === 'navigate' && st.fromPage === st.toPage) {
                    guideStepIndex += 1;
                    continue;
                }
                break;
            }

            if (guideStepIndex >= guideSteps.length) {
                guideStatusEl.textContent = 'Done.';
                finishGuideSequence();
                return;
            }

            const step = guideSteps[guideStepIndex];

            if (step.action === 'navigate') {
                guideDomDelta = null;
            }
            if (step.action === 'openOverlay') {
                guideDomDelta = null;
                guidePreConditionalSnapshot = captureLiveTargets();
            }

            if (step.action === 'highlight' && !step.targetSelector) {
                guideStatusEl.textContent = step.description || 'Done.';
                finishGuideSequence();
                return;
            }

            if (step.action === 'navigate' && !step.viaSelector) {
                guideStatusEl.textContent =
                    step.description || 'Cannot navigate automatically.';
                finishGuideSequence();
                return;
            }

            const el = resolvePathwayStepElement(step);
            if (!el || !document.body.contains(el)) {
                const hint =
                    step.action === 'navigate'
                        ? step.viaSelector
                        : step.action === 'openOverlay'
                          ? step.triggerSelector
                          : step.targetSelector;
                guideStatusEl.textContent =
                    'Step ' +
                    (guideStepIndex + 1) +
                    '/' +
                    guideSteps.length +
                    ': find target… ' +
                    (hint || '');
                if (!guideMutationObserver) {
                    guideMutationObserver = new MutationObserver(() => {
                        if (guideWaitRaf) cancelAnimationFrame(guideWaitRaf);
                        guideWaitRaf = requestAnimationFrame(() => {
                            guideWaitRaf = 0;
                            if (resolvePathwayStepElement(step)) runGuideStep();
                        });
                    });
                    guideMutationObserver.observe(document.body, {
                        childList: true,
                        subtree: true
                    });
                }
                return;
            }

            var domCtx = '';
            if (guideDomDelta && guideDomDelta.summary) {
                domCtx =
                    ' · Δ ' +
                    guideDomDelta.summary.slice(0, 96) +
                    (guideDomDelta.summary.length > 96 ? '…' : '');
            }
            guideStatusEl.textContent =
                'Plan ' +
                guidedPlanGeneration +
                ' — Step ' +
                (guideStepIndex + 1) +
                '/' +
                guideSteps.length +
                domCtx +
                ': ' +
                (step.description || step.action);

            if (step.action === 'highlight') {
                mountGuideConnector(el);
                guideHighlightIntroTimeoutId = window.setTimeout(function () {
                    guideHighlightIntroTimeoutId = null;
                    if (guideScrollCleanup) {
                        guideScrollCleanup();
                        guideScrollCleanup = null;
                    }
                    clearGuideLineAndPulse();
                    guideStatusEl.textContent = 'Done.';
                    finishGuideSequence();
                }, GUIDE_LINE_DRAW_MS + 80);
                return;
            }

            mountGuideConnector(el);

            guideClickHandler = function (ev) {
                if (
                    ev.target &&
                    ev.target.closest &&
                    ev.target.closest('#widget-guide-panel')
                )
                    return;
                if (!el.contains(ev.target)) return;

                const pathBefore = window.location.pathname;
                const actionKind = step.action;

                if (guideScrollCleanup) {
                    guideScrollCleanup();
                    guideScrollCleanup = null;
                }
                clearGuideLineAndPulse();
                document.removeEventListener('click', guideClickHandler, true);
                guideClickHandler = null;

                function advanceFromCompletedStep() {
                    if (
                        actionKind === 'navigate' &&
                        pathBefore !== window.location.pathname
                    ) {
                        guideOverlayScope = document;
                        guideDomDelta = null;
                        guideStepIndex += 1;
                        runGuideStep();
                        return;
                    }
                    if (actionKind === 'openOverlay') {
                        var afterSnap = captureLiveTargets();
                        guideDomDelta = computeDomDelta(
                            guidePreConditionalSnapshot || [],
                            afterSnap
                        );
                        guidePreConditionalSnapshot = null;
                        var nextRoot = pickScopedOverlayRoot();
                        guideOverlayScope =
                            nextRoot && nextRoot !== document
                                ? nextRoot
                                : document;
                        guideStepIndex += 1;
                        runGuideStep();
                        return;
                    }
                    if (actionKind === 'click') {
                        guideDomDelta = null;
                        guideStepIndex += 1;
                        if (guideStepIndex >= guideSteps.length) {
                            guideStatusEl.textContent = 'Done.';
                            finishGuideSequence();
                        } else {
                            runGuideStep();
                        }
                        return;
                    }
                    guideStepIndex += 1;
                    runGuideStep();
                }

                window.setTimeout(advanceFromCompletedStep, GUIDED_POST_CLICK_DELAY_MS);
            };
            document.addEventListener('click', guideClickHandler, true);
        }

        guideSendBtn.addEventListener('click', async function () {
            const utterance = (guideTextarea.value || '').trim();
            if (!utterance) {
                guideStatusEl.textContent = 'Type a goal first.';
                return;
            }
            finishGuideSequence();
            guidedUtterance = utterance;
            guidedPlanGeneration = 1;
            guideStatusEl.textContent = 'Plan 1 — planning…';
            guideAbortController = new AbortController();
            try {
                const out = await fetchPathway(
                    utterance,
                    guideAbortController.signal,
                    captureLiveTargets()
                );
                guideAbortController = null;
                if (!out.ok) {
                    guideStatusEl.textContent = out.message;
                    guidedUtterance = '';
                    guidedPlanGeneration = 0;
                    return;
                }
                guideOverlayScope = document;
                guideSteps = out.plan.steps || [];
                guideStepIndex = 0;
                if (!guideSteps.length) {
                    guideStatusEl.textContent = 'Nothing to do.';
                    guidedUtterance = '';
                    guidedPlanGeneration = 0;
                    return;
                }
                runGuideStep();
            } catch (err) {
                guideAbortController = null;
                guidedUtterance = '';
                guidedPlanGeneration = 0;
                if (err.name === 'AbortError') {
                    guideStatusEl.textContent = 'Cancelled.';
                } else {
                    guideStatusEl.textContent =
                        'Network error (is pathway server running on ' +
                        PATHWAY_URL +
                        '?)';
                }
            }
        });

        guideStopBtn.addEventListener('click', function () {
            if (guideAbortController) guideAbortController.abort();
            finishGuideSequence();
            guideStatusEl.textContent = 'Stopped.';
        });

        const SKIP_TAGS = new Set([
            'SCRIPT',
            'STYLE',
            'NOSCRIPT',
            'LINK',
            'META',
            'BASE',
            'TEMPLATE',
            'TITLE'
        ]);

        let allHighlightsLayer = null;
        let allHighlightsActive = false;
        let allHighlightsRaf = 0;

        function isPaintable(el) {
            if (!el.getClientRects().length) return false;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            return true;
        }

        function disposeAllHighlights() {
            if (allHighlightsLayer) {
                allHighlightsLayer.remove();
                allHighlightsLayer = null;
            }
            allHighlightsActive = false;
            if (allHighlightsRaf) {
                cancelAnimationFrame(allHighlightsRaf);
                allHighlightsRaf = 0;
            }
        }

        function paintAllElementBoxes(options) {
            if (!allHighlightsLayer) return;
            const animate = options && options.animate === true;
            allHighlightsLayer.replaceChildren();
            const frag = document.createDocumentFragment();
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const waveDenom = Math.max(360, vw * 0.48 + vh * 0.38);

            for (const el of document.querySelectorAll('*')) {
                if (SKIP_TAGS.has(el.tagName)) continue;
                if (el === allHighlightsLayer || allHighlightsLayer.contains(el))
                    continue;
                if (el.closest('[data-widget-chrome]')) continue;
                if (!isPaintable(el)) continue;

                const r = el.getBoundingClientRect();
                if (r.width < 1 || r.height < 1) continue;
                if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw)
                    continue;

                const o = document.createElement('div');
                Object.assign(o.style, {
                    position: 'fixed',
                    left: `${r.left}px`,
                    top: `${r.top}px`,
                    width: `${r.width}px`,
                    height: `${r.height}px`,
                    boxSizing: 'border-box',
                    border: '1px solid rgba(37, 99, 235, 1)',
                    pointerEvents: 'none',
                    zIndex: '1',
                    transformOrigin: 'center center',
                    willChange: animate ? 'opacity, transform' : 'auto'
                });

                if (animate) {
                    const wave = (r.left + r.top * 0.85) / waveDenom;
                    const delayMs = Math.min(1180, Math.max(0, wave * 1000));
                    o.style.animation = `widgetBoxFlowIn 0.88s cubic-bezier(0.18, 0.82, 0.22, 1) ${delayMs}ms both`;
                } else {
                    o.style.opacity = '1';
                }

                frag.appendChild(o);
            }

            const backdrop = document.createElement('div');
            backdrop.setAttribute('data-widget-dim', '');
            backdrop.setAttribute('data-widget-chrome', '');
            Object.assign(backdrop.style, {
                position: 'fixed',
                inset: '0',
                background: 'rgba(15, 23, 42, 0.48)',
                opacity: animate ? '0' : '1',
                transition: animate ? 'opacity 0.75s ease-out' : 'none',
                pointerEvents: 'none',
                zIndex: '0'
            });
            allHighlightsLayer.appendChild(backdrop);
            if (animate) {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        backdrop.style.opacity = '1';
                    });
                });
            }

            allHighlightsLayer.appendChild(frag);
        }

        function schedulePaintAll() {
            if (!allHighlightsActive) return;
            cancelAnimationFrame(allHighlightsRaf);
            allHighlightsRaf = requestAnimationFrame(() => {
                allHighlightsRaf = 0;
                paintAllElementBoxes({ animate: false });
            });
        }

        function toggleAllHighlights() {
            if (allHighlightsActive) {
                disposeAllHighlights();
                return;
            }
            allHighlightsActive = true;
            allHighlightsLayer = document.createElement('div');
            allHighlightsLayer.id = 'widget-all-highlights-layer';
            allHighlightsLayer.setAttribute('data-widget-chrome', '');
            Object.assign(allHighlightsLayer.style, {
                position: 'fixed',
                inset: '0',
                pointerEvents: 'none',
                zIndex: '9996',
                overflow: 'hidden'
            });
            document.body.appendChild(allHighlightsLayer);
            paintAllElementBoxes({ animate: true });
        }

        window.addEventListener('keydown', (e) => {
            const k = e.key === 'k' || e.key === 'K';
            if (!k || e.repeat) return;
            if (!(e.ctrlKey || e.metaKey)) return;
            e.preventDefault();
            toggleAllHighlights();
        });

        window.addEventListener('resize', schedulePaintAll);
        window.addEventListener('scroll', schedulePaintAll, true);

    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
