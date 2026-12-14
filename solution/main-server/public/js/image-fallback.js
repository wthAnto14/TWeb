// Fallback immagini (punto 8): i dataset contengono URL mancanti, rotti o
// segnaposto (es. il logo MyAnimeList "apple-touch-icon" usato da MAL/Jikan
// quando una foto non esiste). Senza questo helper quelle immagini si
// vedono come un logo enorme tagliato oppure come riquadro vuoto con il
// testo alternativo blu. Qui ogni <img> inutilizzabile viene sostituito da
// un segnaposto neutro (icona Bootstrap Icons su sfondo neutro) che eredita
// classi e dimensioni dell'immagine originale, così il layout non salta.
//
// Uso nelle viste:
//   <img src="..." data-img-icon="bi-person" data-img-label="Nessuna immagine">
// data-img-icon sceglie l'icona del segnaposto (default "bi-image"),
// data-img-label aggiunge una piccola etichetta sotto l'icona (solo per i
// segnaposto grandi). Per gli sfondi decorativi: data-bg-image="URL" su un
// elemento; lo sfondo viene applicato solo se l'immagine esiste davvero.
// Le liste renderizzate via JS possono chiedere prima
// window.ImageFallback.isUsableImageUrl(url).
/**
 * Fallback immagini: sostituisce le immagini inutilizzabili con un
 * segnaposto neutro che eredita classi e dimensioni dell'originale.
 */
(function () {
    'use strict';

    // URL che non sono foto vere ma segnaposto dei dataset/sorgenti.
    const PLACEHOLDER_PATTERNS = [
        /apple-touch-icon/i,        // logo MAL quando manca la foto (Jikan)
        /placeholder/i,             // via.placeholder.com e simili
        /no[-_]?image/i,
        /na_(series|character|person)/i,
        /questionmark/i
    ];

    /**
     * Dice se un URL e una foto vera e non un segnaposto del dataset.
     * @param {string|null|undefined} url - URL da controllare.
     * @returns {boolean} true se l'URL e utilizzabile.
     */
    function isUsableImageUrl(url) {
        if (url === null || url === undefined) return false;
        const value = String(url).trim();
        if (!value || value === 'null' || value === 'undefined' || value === 'N/A') return false;
        return !PLACEHOLDER_PATTERNS.some(function (pattern) { return pattern.test(value); });
    }

    // HTML del segnaposto, per le liste renderizzate via JS che preferiscono
    // non emettere proprio il tag <img> quando l'URL è inutilizzabile.
    /**
     * HTML del segnaposto, per le liste renderizzate via JS.
     * @param {string} icon - Classe icona Bootstrap Icons.
     * @param {string} label - Etichetta opzionale sotto l'icona.
     * @param {string} className - Classi aggiuntive (proporzioni incluse,
     *                             da file CSS esterno).
     * @returns {string} Markup del segnaposto.
     */
    function placeholderHtml(icon, label, className) {
        let html = '<div class="img-placeholder ' + (className || '') + '"' +
            ' role="img" aria-label="' + (label || 'Nessuna immagine disponibile') + '">' +
            '<i class="bi ' + (icon || 'bi-image') + '" aria-hidden="true"></i>';
        if (label) html += '<span class="img-placeholder-label">' + label + '</span>';
        return html + '</div>';
    }

    /**
     * Sostituisce un elemento img con il segnaposto neutro.
     * @param {HTMLImageElement} img - Immagine da sostituire.
     * @returns {void} Nessun valore.
     */
    function replaceWithPlaceholder(img) {
        if (!img.parentNode || img.dataset.imgFallbackDone) return;
        img.dataset.imgFallbackDone = '1';
        const placeholder = document.createElement('div');
        // Stesse classi e dimensioni dell'immagine: niente salti di layout.
        placeholder.className = (img.className ? img.className + ' ' : '') + 'img-placeholder';
        // Dimensioni e aspetto vengono dalle classi copiate qui sopra
        // (CSS esterni in public/css/), nessun attributo style da copiare.
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', img.alt || 'Nessuna immagine disponibile');
        const icon = document.createElement('i');
        icon.className = 'bi ' + (img.getAttribute('data-img-icon') || 'bi-image');
        icon.setAttribute('aria-hidden', 'true');
        placeholder.appendChild(icon);
        const label = img.getAttribute('data-img-label');
        if (label) {
            const text = document.createElement('span');
            text.className = 'img-placeholder-label';
            text.textContent = label;
            placeholder.appendChild(text);
        }
        img.replaceWith(placeholder);
    }

    /**
     * Controlla una immagine e la sostituisce se inutilizzabile o gia fallita.
     * @param {HTMLImageElement} img - Immagine da controllare.
     * @returns {void} Nessun valore.
     */
    function checkImage(img) {
        if (!isUsableImageUrl(img.getAttribute('src'))) {
            replaceWithPlaceholder(img);
        } else if (img.complete && img.naturalWidth === 0) {
            // Già fallita prima che questo script potesse intercettare l'errore.
            replaceWithPlaceholder(img);
        }
    }

    // Sfondi decorativi: applicati solo se l'immagine si carica davvero.
    /**
     * Applica lo sfondo decorativo solo se l'immagine si carica davvero.
     * @param {HTMLElement} el - Elemento con attributo data-bg-image.
     * @returns {void} Nessun valore.
     */
    function checkBackground(el) {
        if (el.dataset.imgFallbackDone) return;
        el.dataset.imgFallbackDone = '1';
        const url = el.getAttribute('data-bg-image');
        if (!isUsableImageUrl(url)) return;
        const probe = new Image();
        // Eccezione runtime: l'URL viene dal dataset, non è esprimibile
        // in un file CSS statico; resta impostato da JS a caricamento riuscito.
        probe.onload = function () { el.style.backgroundImage = 'url("' + url + '")'; };
        probe.src = url;
    }

    /**
     * Analizza un sottoalbero DOM cercando immagini e sfondi da controllare.
     * @param {Node} root - Radice del sottoalbero.
     * @returns {void} Nessun valore.
     */
    function scan(root) {
        if (!root || root.nodeType !== 1) return;
        if (root.tagName === 'IMG') checkImage(root);
        if (root.hasAttribute && root.hasAttribute('data-bg-image')) checkBackground(root);
        root.querySelectorAll('img').forEach(checkImage);
        root.querySelectorAll('[data-bg-image]').forEach(checkBackground);
    }

    // Errori di caricamento futuri (l'evento error non fa bubbling: serve la
    // fase di capture). Questo script è caricato in <head>, quindi il
    // listener è attivo prima che le immagini della pagina inizino a fallire.
    document.addEventListener('error', function (event) {
        if (event.target && event.target.tagName === 'IMG') {
            replaceWithPlaceholder(event.target);
        }
    }, true);

    // Immagini aggiunte dopo (liste Anime/Personaggi renderizzate via JS, o
    // markup server mentre la pagina viene ancora analizzata).
    new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
            mutation.addedNodes.forEach(scan);
        });
    }).observe(document.documentElement, { childList: true, subtree: true });

    document.addEventListener('DOMContentLoaded', function () { scan(document.body); });

    window.ImageFallback = {
        isUsableImageUrl: isUsableImageUrl,
        placeholderHtml: placeholderHtml
    };
})();
