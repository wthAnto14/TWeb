// Liste lunghe nelle schede dettaglio (ruoli, doppiatori, staff, apparizioni):
// ricerca testuale, filtro (es. lingua), ordinamento e "mostra altri" con
// conteggio, tutto lato client sugli elementi già renderizzati dal server.
//
// Uso nel markup:
//   <div data-long-list data-long-list-page-size="24">
//     <div data-long-list-controls class="d-none"> ... ricerca/filtri ... </div>
//     <div> <div data-long-list-item data-long-list-sort="Nome"
//                 data-long-list-filter-value="Japanese">...</div> ... </div>
//     <p data-long-list-empty class="d-none">Nessun risultato...</p>
//     <div data-long-list-footer class="d-none">
//       <span data-long-list-count></span>
//       <button data-long-list-more>Mostra altri</button>
//     </div>
//   </div>
//
// Senza JavaScript la lista resta interamente visibile e i controlli restano
// nascosti (progressive enhancement). I controlli compaiono solo se gli
// elementi sono più di data-long-list-threshold (default 12).
/**
 * Liste lunghe nelle schede dettaglio: ricerca, filtro, ordinamento
 * e mostra altri, tutto lato client sugli elementi gia renderizzati.
 */
(function () {
    'use strict';

    /**
     * Normalizza un testo per ricerca e ordinamento: minuscole, senza accenti.
     * @param {string} text - Testo da normalizzare.
     * @returns {string} Testo normalizzato.
     */
    function normalize(text) {
        return String(text || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    // Etichette italiane delle lingue per le opzioni del filtro ricavate
    // dagli elementi: solo presentazione, il valore dell'opzione (usato dal
    // filtro) resta quello del dataset, cosi' le singole lingue aggregate
    // ("English, Japanese") continuano a funzionare.
    const LANGUAGE_LABELS_IT = {
        japanese: 'Giapponese', italian: 'Italiano', english: 'Inglese',
        spanish: 'Spagnolo', french: 'Francese', german: 'Tedesco',
        portuguese: 'Portoghese', korean: 'Coreano', chinese: 'Cinese',
        mandarin: 'Mandarino', cantonese: 'Cantonese', russian: 'Russo',
        arabic: 'Arabo', hindi: 'Hindi', dutch: 'Olandese', polish: 'Polacco',
        turkish: 'Turco', thai: 'Thailandese', indonesian: 'Indonesiano',
        tagalog: 'Tagalog', hebrew: 'Ebraico', hungarian: 'Ungherese',
        'portuguese (br)': 'Portoghese (BR)',
        'portuguese (brazil)': 'Portoghese (Brasile)',
        'spanish (latin america)': 'Spagnolo (America Latina)',
        'spanish (spain)': 'Spagnolo (Spagna)',
        'english (us)': 'Inglese (USA)',
        'english (uk)': 'Inglese (Regno Unito)'
    };

    /**
     * Etichetta italiana di una lingua (varianti con parentesi incluse).
     * @param {string} value - Lingua dal dataset, valore del filtro.
     * @returns {string} Etichetta da mostrare nell'interfaccia.
     */
    function languageLabelIt(value) {
        const key = String(value).trim().toLowerCase();
        if (LANGUAGE_LABELS_IT[key]) return LANGUAGE_LABELS_IT[key];
        const match = String(value).trim().match(/^(.+?)\s*\((.+)\)$/);
        if (match) {
            const base = LANGUAGE_LABELS_IT[match[1].trim().toLowerCase()];
            if (base) return base + ' (' + match[2].trim() + ')';
        }
        return value;
    }

    /**
     * Gruppo di ordinamento di una chiave normalizzata: 0 per i nomi che
     * iniziano con una lettera latina, 1 per vuoti, sconosciuti e alfabeti
     * non latini (da mettere in fondo sia in A-Z sia in Z-A).
     * @param {string} sortKey - Chiave di ordinamento normalizzata.
     * @returns {number} 0 oppure 1.
     */
    function sortBucket(sortKey) {
        if (!sortKey || sortKey === 'unknown' || sortKey === 'nome sconosciuto'
                || sortKey === 'n/a' || sortKey === 'null') return 1;
        return /^[a-z]/.test(sortKey) ? 0 : 1;
    }

    /**
     * Inizializza una lista lunga: indicizza gli elementi e collega i controlli.
     * @param {HTMLElement} container - Contenitore con attributo data-long-list.
     * @returns {void} Nessun valore.
     */
    function initLongList(container) {
        const items = Array.prototype.slice.call(
            container.querySelectorAll('[data-long-list-item]'));
        if (!items.length) return;

        const pageSize = parseInt(container.getAttribute('data-long-list-page-size'), 10) || 24;
        const threshold = parseInt(container.getAttribute('data-long-list-threshold'), 10) || 12;
        const controls = container.querySelector('[data-long-list-controls]');
        const footer = container.querySelector('[data-long-list-footer]');
        const emptyMsg = container.querySelector('[data-long-list-empty]');
        const countEl = container.querySelector('[data-long-list-count]');
        const moreBtn = container.querySelector('[data-long-list-more]');
        const searchInput = container.querySelector('[data-long-list-search]');
        const filterSelect = container.querySelector('[data-long-list-filter]');
        const sortSelect = container.querySelector('[data-long-list-sort-select]');

        // Testo cercabile e chiave di ordinamento calcolati una volta sola.
        // Il valore di filtro può contenere più valori separati da virgola
        // (es. lingue aggregate "English, Japanese" dal backend): li
        // separiamo, così il filtro lavora sulle singole lingue.
        items.forEach(function (item, index) {
            item._longListIndex = index;
            item._longListText = normalize(item.textContent);
            item._longListSortKey = normalize(
                item.getAttribute('data-long-list-sort') || item.textContent);
            item._longListFilterValues = String(
                item.getAttribute('data-long-list-filter-value') || '')
                .split(',')
                .map(function (value) { return value.trim(); })
                .filter(function (value) { return value.length > 0; });
        });

        // Filtro con opzioni ricavate dagli elementi (es. lingue presenti):
        // le opzioni già nel markup (filtro lingua esistente) restano invariate.
        if (filterSelect && filterSelect.hasAttribute('data-long-list-filter-from-items')) {
            const values = [];
            items.forEach(function (item) {
                item._longListFilterValues.forEach(function (value) {
                    if (values.indexOf(value) === -1) values.push(value);
                });
            });
            values.sort(function (a, b) {
                return languageLabelIt(a).localeCompare(languageLabelIt(b), 'it');
            });
            values.forEach(function (value) {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = languageLabelIt(value);
                filterSelect.appendChild(option);
            });
            // Con una sola lingua il filtro non serve.
            if (values.length < 2) filterSelect.classList.add('d-none');
        }

        let shown = pageSize;

        /**
         * Dice se un elemento supera filtro e ricerca correnti.
         * @param {HTMLElement} item - Elemento della lista.
         * @returns {boolean} true se l'elemento va mostrato.
         */
        function matches(item) {
            if (filterSelect && filterSelect.value !== 'all'
                    && item._longListFilterValues.indexOf(filterSelect.value) === -1) {
                return false;
            }
            const query = searchInput ? normalize(searchInput.value) : '';
            if (!query) return true;
            return query.split(/\s+/).every(function (token) {
                return item._longListText.indexOf(token) !== -1;
            });
        }

        /**
         * Ordina gli elementi secondo il criterio scelto e li riordina nel DOM.
         * @param {HTMLElement[]} list - Elementi da ordinare.
         * @returns {HTMLElement[]} Elementi ordinati.
         */
        function applySort(list) {
            const mode = sortSelect ? sortSelect.value : 'original';
            const sorted = list.slice();
            if (mode === 'az' || mode === 'za') {
                sorted.sort(function (a, b) {
                    // Nomi vuoti, sconosciuti o con alfabeti non latini in
                    // fondo in entrambi i sensi: in Z-A non devono finire
                    // in testa solo perche' i loro caratteri vengono dopo Z.
                    const bucketA = sortBucket(a._longListSortKey);
                    const bucketB = sortBucket(b._longListSortKey);
                    if (bucketA !== bucketB) return bucketA - bucketB;
                    let cmp = a._longListSortKey.localeCompare(b._longListSortKey, 'it');
                    if (cmp === 0) cmp = a._longListIndex - b._longListIndex;
                    return mode === 'az' ? cmp : -cmp;
                });
            } else {
                sorted.sort(function (a, b) { return a._longListIndex - b._longListIndex; });
            }
            // Riordina nel DOM: gli elementi sono fratelli (griglia o tbody).
            const parent = items[0].parentNode;
            sorted.forEach(function (item) { parent.appendChild(item); });
            return sorted;
        }

        /**
         * Ridisegna la lista: applica filtro, ordinamento e limite mostrati.
         * @returns {void} Nessun valore.
         */
        function render() {
            const filtered = applySort(items.filter(matches));
            items.forEach(function (item) { item.classList.add('d-none'); });
            filtered.slice(0, shown).forEach(function (item) {
                item.classList.remove('d-none');
            });

            const visible = Math.min(shown, filtered.length);
            if (countEl) {
                countEl.textContent = filtered.length === items.length
                    ? 'Mostrati ' + visible + ' di ' + items.length
                    : 'Mostrati ' + visible + ' di ' + filtered.length
                        + (filtered.length === 1 ? ' risultato' : ' risultati')
                        + ' (' + items.length + ' totali)';
            }
            if (emptyMsg) emptyMsg.classList.toggle('d-none', filtered.length > 0);
            if (moreBtn) {
                const remaining = filtered.length - visible;
                moreBtn.classList.toggle('d-none', remaining <= 0);
                if (remaining > 0) {
                    moreBtn.textContent = 'Mostra altri (' + remaining
                        + (remaining === 1 ? ' restante)' : ' restanti)');
                }
            }
        }

        // Lista corta: niente controlli, salvo un filtro con almeno due valori
        // (es. più lingue), che resta utile anche con pochi elementi.
        const hasUsefulFilter = filterSelect && filterSelect.children.length > 2;
        if (items.length <= threshold && !hasUsefulFilter) return;

        if (controls) controls.classList.remove('d-none');
        if (footer) footer.classList.remove('d-none');

        if (searchInput) {
            // Espansione raggiunta prima di cercare: cancellando la ricerca
            // si torna a quella (es. 48), non alla prima pagina (24).
            let shownBeforeSearch = null;
            searchInput.addEventListener('input', function () {
                const hasQuery = normalize(searchInput.value).length > 0;
                if (hasQuery && shownBeforeSearch === null) {
                    shownBeforeSearch = shown;
                    shown = pageSize;
                } else if (!hasQuery && shownBeforeSearch !== null) {
                    shown = Math.max(shown, shownBeforeSearch);
                    shownBeforeSearch = null;
                } else if (hasQuery) {
                    shown = pageSize;
                }
                render();
            });
        }
        if (filterSelect) {
            filterSelect.addEventListener('change', function () {
                shown = pageSize;
                render();
            });
        }
        if (sortSelect) {
            sortSelect.addEventListener('change', function () {
                shown = pageSize;
                render();
            });
        }
        if (moreBtn) {
            moreBtn.addEventListener('click', function () {
                // I nuovi elementi compaiono sopra il pulsante: mantieni la
                // posizione di scorrimento, cosi' la vista non salta in
                // fondo alla lista espansa (vedi anche overflow-anchor in
                // comune.css).
                const scrollY = window.scrollY;
                shown += pageSize;
                render();
                if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
            });
        }

        render();
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('[data-long-list]').forEach(initLongList);
    });
})();
