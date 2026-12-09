// The first breadcrumb the indexer writes is the section the page belongs to. OpenSearch is the only
// versioned section, so its crumb is the only one that gets a version number added.
// Keep this wording the same as `OPENSEARCH_ROOT` in `_plugins/search-indexer.rb`.
const OPENSEARCH_SECTION = 'OpenSearch';

// Shared by the type-ahead dropdown and the results page, so it returns an array and each caller
// escapes it its own way.
const getBreadcrumbTrail = result => {
    const crumbs = (result.ancestors || []).filter(crumb => crumb && crumb.trim());

    if (result.type !== 'DOCS') {
        if (result.type) crumbs.unshift(result.type);
    } else if (crumbs[0] === OPENSEARCH_SECTION) {
        crumbs[0] = `${OPENSEARCH_SECTION} ${result.versionLabel || result.version}`;
    }

    return crumbs;
};

// The API cuts the snippet at a fixed length, so it usually ends mid-word. Drop the half word and end
// with an ellipsis instead. A snippet already ending in punctuation was not cut.
// The ellipsis is a literal character, not `&hellip;`, because the results page sets this as text.
const formatSnippet = text => {
    if (!text) return '';

    // The indexer separates blocks with a new line. Splitting on them keeps a heading from running
    // into the text beneath it.
    const blocks = String(text).split('\n')
        .map(block => block.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    if (!blocks.length) return '';

    // Only the last block can have been cut. The ellipsis goes there rather than at the very end, so
    // a snippet that stops at a block boundary does not get two in a row.
    const last = blocks.length - 1;
    if (!/[.!?]["')\]]?$/.test(blocks[last])) {
        blocks[last] = `${blocks[last].replace(/\s+\S*$/, '')}…`;
    }

    return blocks.join(' … ');
};

const RESULT_TYPE_LABELS = {
    DOCS: 'Documentation',
    Blogs: 'Blog',
    Announcements: 'Announcement',
    News: 'News',
    Events: 'Event',
};

// Builds DOM nodes, not HTML, so text from the index is never parsed as markup.
const highlightTerms = (text, query) => {
    const fragment = document.createDocumentFragment();
    const terms = [...new Set(String(query || '').toLowerCase().split(/\s+/))]
        .filter(term => term.length > 1)
        .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

    if (!terms.length) {
        fragment.append(String(text || ''));
        return fragment;
    }

    // Splitting on a capturing group puts the matches at the odd indexes.
    String(text || '').split(new RegExp(`(${terms.join('|')})`, 'gi')).forEach((part, i) => {
        if (i % 2) {
            const mark = document.createElement('mark');
            mark.textContent = part;
            fragment.append(mark);
        } else if (part) {
            fragment.append(part);
        }
    });

    return fragment;
};

// The version being read, which chooses the index to search: "/2.19/..." searches the 2.19 docs and
// "/latest/..." the current ones. Only the first part of the path is read, because page names hold
// version numbers of their own: a looser match finds "8.11" in
// /latest/migration-assistant/playbook-solr-8.11-to-opensearch-3/ and searches for a 8.11 index that
// does not exist.
const getDocsVersion = fallback => {
    const [, segment] = window.location.pathname.split('/');
    return /^\d+\.\d+$/.test(segment) ? segment : (fallback || 'latest');
};

(() => {
    document.addEventListener('DOMContentLoaded', () => {
        //
        // Search field behaviors
        //
        const elInput = document.getElementById('search-input');
        const elResults = document.getElementById('search-results')?.querySelector?.('.top-banner-search--field-with-results--field--wrapper--search-component--search-results-wrapper') ?? null;
        const elOverlay = document.querySelector('.top-banner-search--overlay');
        const elSpinner = document.querySelector('.top-banner-search--field-with-results--field--wrapper--search-component--search-spinner');
        if (!elInput || !elResults || !elOverlay) return;
        
        const CLASSNAME_SPINNING = 'spinning';
        const CLASSNAME_HIGHLIGHTED = 'highlighted';

        const canSmoothScroll = 'scrollBehavior' in document.documentElement.style;

        // Falls back to the attribute the header sets, which every build ships as "latest".
        const docsVersion = getDocsVersion(elInput.getAttribute('data-docs-version'));

        let _showingResults = false,
            animationFrame,
            debounceTimer,
            lastQuery;

        const abortControllers = [];

        elInput.addEventListener('input', e => {
            debounceInput();
        });

        elInput.addEventListener('keydown', e => {
            switch (e.key) {
                case 'Esc':
                case 'Escape':
                    hideResults(true);
                    elInput.value = '';
                    break;

                case 'ArrowUp':
                    e.preventDefault();
                    highlightNextResult(false);
                    break;

                case 'ArrowDown':
                    e.preventDefault();
                    highlightNextResult();
                    break;

                case 'Enter':
                    e.preventDefault();
                    navToResult();
                    break;
            }
        });

        elInput.addEventListener('focus', e => {
            if (!_showingResults && elResults.textContent) showResults();
        });

        elResults.addEventListener('pointerenter', e => {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(() => {
                highlightResult(e.target?.closest('.top-banner-search--field-with-results--field--wrapper--search-component--search-results--result'));
            });
        }, true);

        elResults.addEventListener('focus', e => {
            highlightResult(e.target?.closest('.top-banner-search--field-with-results--field--wrapper--search-component--search-results--result'));
        }, true);

        const debounceInput = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(doSearch, 300);
        };

        const abortPreviousCalls = () => {
            while (abortControllers.length) abortControllers.pop()?.abort?.();
        };

        // The element sits on its own line, so an empty one would leave a gap above the title.
        const getBreadcrumbs = result => {
            const trail = getBreadcrumbTrail(result);
            return trail.length ? `<cite>${sanitizeText(trail.join(' › '))}</cite>` : '';
        };

        const doSearch = async () => {
            const query = elInput.value.replace(/[^a-z0-9-_. ]+/ig, ' ');
            if (query.length < 2) return hideResults(true);
            if (query === lastQuery) return;

            recordEvent('search', {
                search_term: query,
                docs_version: docsVersion
            });

            lastQuery = query;

            abortPreviousCalls();

            elSpinner?.classList.add(CLASSNAME_SPINNING);
            if (!_showingResults) document.documentElement.classList.add('search-active');

            try {
                const controller = new AbortController();
                abortControllers.unshift(abortControllers);
                const startTime = Date.now();
                const response = await fetch(`https://search-api.opensearch.org/search?q=${query}&v=${docsVersion}`, { signal: controller.signal });
                const data = await response.json();
                const searchResultClassName = 'top-banner-search--field-with-results--field--wrapper--search-component--search-results--result';
                recordEvent('view_search_results', {
                    search_term: query,
                    docs_version: docsVersion,
                    duration: Date.now() - startTime,
                    results_num: data?.results?.length || 0
                });

                if (!Array.isArray(data?.results) || data.results.length === 0) {
                    return showNoResults();
                }
                const chunks = data.results.map(result => result
                    ? `
                    <div class="${searchResultClassName}">
                        <a href="${sanitizeAttribute(result.url)}">
                            ${getBreadcrumbs(result)}
                            ${sanitizeText(result.title || 'Unnamed Document')}
                        </a>
                        <span>${sanitizeText(formatSnippet(result.content))}</span>
                    </div>
                    `
                    : ''
                );

                emptyResults();
                elResults.appendChild(document.createRange().createContextualFragment(chunks.join('')));
                showResults();
            } catch (ex) {
                showNoResults();
            }

            elSpinner?.classList.remove(CLASSNAME_SPINNING);
        }

        const hideResults = destroy => {
            _showingResults = false;

            elSpinner?.classList.remove(CLASSNAME_SPINNING);
            document.documentElement.classList.remove('search-active');
            elResults.setAttribute('aria-expanded', 'false');
            document.body.removeEventListener('pointerdown', handlePointerDown, false);

            if (destroy) {
                abortPreviousCalls();
                emptyResults();
                lastQuery = '';
            }
        };

        const showResults = () => {
            if (!_showingResults) {
                _showingResults = true;
                document.documentElement.classList.add('search-active');
                elResults.setAttribute('aria-expanded', 'true');
                document.body.addEventListener('pointerdown', handlePointerDown, false);
            }

            elResults.scrollTo(0, 0);
        };

        const showNoResults = () => {
            emptyResults();
            const resultElement = document.createElement('div');
            resultElement.classList.add('search-page--results--no-results');
            resultElement.appendChild(document.createRange().createContextualFragment('<span>No results found.</span>'));
            elResults.appendChild(resultElement);
            showResults();
            elSpinner?.classList.remove(CLASSNAME_SPINNING);
        };

        const emptyResults = () => elResults.replaceChildren();

        const sanitizeText = text => {
            return text?.replace?.(/</g, '&lt;');
        };

        const sanitizeAttribute = text => {
            return text?.replace?.(/[>"]+/g, '');
        };

        const handlePointerDown = e => {
            const matchSelectors = [
                '.top-banner-search--field-with-results--field--wrapper--search-component--input-wrap',
                '.top-banner-search--field-with-results--field--wrapper--search-component--input-wrap *',
                '.top-banner-search--field-with-results--field--wrapper--search-component--search-results',
                '.top-banner-search--field-with-results--field--wrapper--search-component--search-results *',
            ].join(', ');
            if (e.target.matches(matchSelectors)) return;

            e.preventDefault();

            elInput.blur();
            hideResults();
        };

        const highlightResult = node => {
            const searchResultClassName = 'top-banner-search--field-with-results--field--wrapper--search-component--search-results--result';
            if (!node || !_showingResults || node.classList.contains(CLASSNAME_HIGHLIGHTED)) return;

            elResults.querySelectorAll(`.${searchResultClassName}.highlighted`).forEach(el => {
                el.classList.remove(CLASSNAME_HIGHLIGHTED);
            });
            node.classList.add(CLASSNAME_HIGHLIGHTED);
            elInput.focus();
        };

        const highlightNextResult = (down = true) => {
            const searchResultClassName = 'top-banner-search--field-with-results--field--wrapper--search-component--search-results--result';
            const highlighted = elResults.querySelector(`.${searchResultClassName}.highlighted`);
            let nextResult;
            if (highlighted) {
                highlighted.classList.remove(CLASSNAME_HIGHLIGHTED);
                nextResult = highlighted[down ? 'nextElementSibling' : 'previousElementSibling']
            } else {
                nextResult = elResults.querySelector(`.${searchResultClassName}:${down ? 'first' : 'last'}-child`);
            }

            if (nextResult) {
                nextResult.classList.add(CLASSNAME_HIGHLIGHTED);
                if (down) {
                    if (canSmoothScroll) {
                        nextResult.scrollIntoView({ behavior: "smooth", block: "end" });
                    } else {
                        nextResult.scrollIntoView(false)
                    }
                } else if (
                    nextResult.offsetTop < elResults.scrollTop ||
                    nextResult.offsetTop + nextResult.clientHeight > elResults.scrollTop + elResults.clientHeight
                ) {
                    if (canSmoothScroll) {
                        elResults.scrollTo({ behavior: "smooth", top: nextResult.offsetTop, left: 0 });
                    } else {
                        elResults.scrollTo(0, nextResult.offsetTop);
                    }
                }
            } else {
                elResults.scrollTo(0, 0);
            }
        };

        const navToResultsPage = () => {
            const query = encodeURIComponent(elInput.value);
            window.location.href = `/${docsVersion}/search.html?q=${query}`;
        }

        const navToResult = () => {
            const searchResultClassName = 'top-banner-search--field-with-results--field--wrapper--search-component--search-results--result';
            const element = elResults.querySelector(`.${searchResultClassName}.highlighted a[href]`);
            if (element) {
                element.click?.();
            } else {
                navToResultsPage();
            }
        };

        const recordEvent = (name, data) => {
            try {
                gtag?.('event', name, data);
            } catch (e) {
                // Do nothing
            }
        };
    });
})();


window.doResultsPageSearch = async (query, type, version) => {
    const searchResultsContainer = document.getElementById('searchPageResultsContainer');

    try {
        // Clear any previous search results
        searchResultsContainer.innerHTML = '';

        // Display a loading message while fetching results
        const loadingElement = document.createElement('div');
        loadingElement.textContent = 'Loading...';
        searchResultsContainer.appendChild(loadingElement);

        const response = await fetch(`https://search-api.opensearch.org/search?q=${query}&v=${version}&t=${type}`);
        const data = await response.json();

        // Clear the loading message
        searchResultsContainer.innerHTML = '';

        if (data.results && data.results.length > 0) {
            data.results.forEach(result => {
              const resultElement = document.createElement('div');
              resultElement.classList.add('search-page--results--display--container--item');

              // getBreadcrumbTrail puts the type first for other results, so drop it here.
              const meta = document.createElement('div');
              meta.classList.add('search-page--results--display--container--item--meta');

              const typeLabel = document.createElement('span');
              typeLabel.classList.add('search-page--results--display--container--item--type');
              typeLabel.textContent = RESULT_TYPE_LABELS[result.type] || result.type || '';
              if (typeLabel.textContent) meta.appendChild(typeLabel);

              const trail = getBreadcrumbTrail(result).filter(crumb => result.type === 'DOCS' || crumb !== result.type);
              const contentCite = document.createElement('cite');
              contentCite.textContent = trail.join(' › ');
              if (trail.length) meta.appendChild(contentCite);

              const titleLink = document.createElement('a');
              titleLink.href = result.url;
              titleLink.classList.add('search-page--results--display--container--item--link');
              titleLink.textContent = result.title;

              const contentSpan = document.createElement('span');
              contentSpan.classList.add('search-page--results--display--container--item--snippet');
              contentSpan.appendChild(highlightTerms(formatSnippet(result.content), query));

              resultElement.appendChild(titleLink);
              if (meta.childNodes.length) resultElement.appendChild(meta);
              resultElement.appendChild(contentSpan);

              // Append the result element to the searchResultsContainer
              searchResultsContainer.appendChild(resultElement);
            });
        } else {
          const noResultsElement = document.createElement('div');
          noResultsElement.textContent = 'No results found.';
          searchResultsContainer.appendChild(noResultsElement);
        }
    } catch (error) {
        console.error('Error fetching search results:', error);
        searchResultsContainer.innerHTML = 'An error occurred while fetching search results. Please try again later.';
    }
}
