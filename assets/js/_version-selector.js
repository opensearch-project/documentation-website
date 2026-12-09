/* During build, DOC_VERSIONS is prefixed to convey all the versions available, informed by `_data/versions.json`
 * Example:
 *    const DOC_VERSIONS = ["2.1","1.1"];
 *    const DOC_VERSIONS_ARCHIVED = ["2.0","1.0"];
 *
 * DOC_VERSION_LATEST will pick `latest`, or in its absence the `current` version.
 *    const DOC_VERSION_LATEST = "2.1";
 */
const PREFIX = "OpenSearch ";
const tpl = `
    <style>
    :host {
        display: inline-block;
        position: relative;
        box-sizing: border-box;
        font-size: 1em;
        user-select: none;
        margin: 3px;
        text-align: left;
    }
    
    * {
        box-sizing: border-box;
    }
    
    /* Theme variables reach into the shadow DOM, so dark mode works. Fallbacks are light theme values. */
    #root {
        text-decoration: none;
        color: var(--link-color, #0055a6);
        background-color: var(--body-bg, #ffffff);
        border: 1px solid currentColor;
        border-radius: var(--border-radius-sm, 4px);
        padding: calc(0.3em - 1px) calc(3.8em - 1px) calc(0.3em - 1px) calc(1em - 1px);
        margin: 0;
        font-weight: 600;

        position: relative;
        display: block;
        z-index: 2;
        cursor: pointer;
    }
    
    #root:hover {
        background-color: var(--card-hover-bg, #f4f8fb);
    }
    
    #root:focus {
        outline: none;
    }
    
    #root:focus-visible {
        outline: 2px solid var(--focus-ring, rgba(0, 94, 184, 0.4));
        outline-offset: 2px;
    }
    
    #root:before {
        content: "";
        position: absolute;
        top: 5px;
        bottom: 5px;
        right: 2em;
        width: 0;
        border-left: 1px solid currentColor;
        opacity: 0.35;
    }
    
    #root > svg {
        position: absolute;
        right: .5em;
        top: .6em;
    }
    
    #dropdown {
        position: absolute;
        width: 100%;
        top: calc(100% + 4px);
        left: 0;

        margin: 0;
        padding: 4px 0;
        white-space: nowrap;
        border: 1px solid var(--border-color, #d9e1e2);
        border-radius: var(--border-radius-sm, 4px);

        background: var(--body-bg, #ffffff);
        z-index: 1;

        /* for scroll */
        max-height: 60vh;
        overflow-y: auto;
        overflow-x: hidden;
        box-sizing: border-box;
    }

    #dropdown::-webkit-scrollbar {
        width: 6px;
        background: transparent;
    }

    #dropdown::-webkit-scrollbar-track {
        background: transparent;
        margin: 5px 0;
    }

    #dropdown::-webkit-scrollbar-thumb {
        background: rgba(0, 0, 0, 0.3);
        border-radius: 3px;
    }

    #dropdown::-webkit-scrollbar-thumb:hover {
        background: rgba(0, 0, 0, 0.5);
    }

    /* for Firefox */
    #dropdown {
        scrollbar-width: thin;
        scrollbar-color: #c1c1c1 #f1f1f1;
    }
    
    :host(:not([aria-expanded="true"])) #dropdown {
        display: none;
    }
    
    #spacer {
        appearance: none;
        visibility: hidden;
        pointer-events: none;
        height: 0;
        margin: 0 1px;
        overflow: hidden;
    }
    
    #spacer > a,
    #dropdown > a {
        display: block;
        white-space: nowrap;
        padding: 0.3em calc(3.8em - 1px) 0.3em calc(1em - 1px);
        text-decoration: none;
        color: var(--link-color, #0055a6);
        font-weight: 600;
        position: relative;
        line-height: 1.6em;
    }
    
    #dropdown > a:hover {
        background: var(--nav-hover-bg, #f4f8fb);
    }
    
    a.latest:after {
        content: "Latest";
        position: absolute;
        right: 1.25em;
        font-size: 0.75em;
        font-weight: 600;
        top: 50%;
        transform: translateY(-50%);
        color: var(--text-light, #4d8399);
        white-space: nowrap;
    }
    
    #spacer > a.archived,
    #spacer > a.show-archived,
    #dropdown > a.archived,
    #dropdown > a.show-archived {
        font-size: .8em;
        color: var(--text-light, #4d8399);
        font-weight: 600;
        line-height: 2em;
        display: flex;
        align-items: center;
        padding-top: .375em;
        padding-bottom: .375em;
        padding-left: calc(1.25em - 1px);
        gap: .3em;
        cursor: pointer;
    }
    
    #dropdown > a.show-archived {
        border: 0;
    }
    
    #dropdown > a.show-archived ~ a,
    #dropdown > a.show-archived[aria-expanded="true"] {
        display: none;
        cursor: unset;
    }
    
    #dropdown > a.show-archived[aria-expanded="true"] ~ a {
        display: block;
    }
    </style>
    <a id="root" role="button" aria-labelledby="selected" aria-controls="dropdown" tabindex="0">
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="img" width="1em" height="1em" preserveAspectRatio="xMidYMid meet" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6l6-6"/></g></svg>
      <span id="selected"></span>
    </a>
    <div id="dropdown" role="navigation"></div>
    <div id="spacer" aria-hidden="true"></div>
`;

class VersionSelector extends HTMLElement {
    static get observedAttributes() {
        return ['selected'];
    }

    constructor() {
        super();
        this.attachShadow({mode: 'open', delegatesFocus: true});
        this._onBlur = (e => {
            this._expand(false);
            this.removeEventListener('blur', this._onBlur);
        }).bind(this);
    }

    async connectedCallback() {
        const {shadowRoot} = this;
        const frag = this._makeFragment(tpl);

        frag.querySelector('#selected').textContent = `${PREFIX}${this.getAttribute('selected')}`;

        const pathName = location.pathname.replace(/^\/(latest|\d+\.\d+)(\/)?/, '');
        
        const versionsDOMNodes = DOC_VERSIONS.map((v, idx) => v === DOC_VERSION_LATEST
        ? `<a href="/latest/${pathName}" class="latest">${PREFIX}${v}</a>`
        : `<a href="/${v}/${pathName}">${PREFIX}${v}</a>`,
        );
        if (Array.isArray(DOC_VERSIONS_ARCHIVED) && DOC_VERSIONS_ARCHIVED.length) {
            versionsDOMNodes.push(
                `<a class="show-archived"><span>Show archived</span><svg xmlns="http://www.w3.org/2000/svg" role="img" width="1em" height="1em" preserveAspectRatio="xMidYMid meet" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6l6-6"/></g></svg></a>`,
                `<a class="archived">Archived</a>`,
                ...DOC_VERSIONS_ARCHIVED.map((v, idx) => `<a href="/${v}/${pathName}">${PREFIX}${v}</a>`)
            );
        }

        const versionsDOMText = versionsDOMNodes.join('');

        frag.querySelector('#dropdown').appendChild(this._makeFragment(versionsDOMText));
        frag.querySelector('#spacer').appendChild(this._makeFragment(versionsDOMText));

        shadowRoot.appendChild(frag);

        this._instrument(shadowRoot);
    }

    _instrument(shadowRoot) {
        shadowRoot.querySelector('#root').addEventListener('click', e => {
            this._expand(this.getAttribute('aria-expanded') !== 'true');
        });

        const showNode = shadowRoot.querySelector('#dropdown .show-archived');
        showNode?.addEventListener('click', e => {
            showNode.setAttribute('aria-expanded', 'true');
        });

        /* On some devices, `blur` is fired on the component before navigation occurs when choosing a version from the
         * dropdown; this ends up hiding the dropdown and preventing the navigation. The `pointerup` on the anchor
         * element is always fired before the `blur` is dispatched on the component and that is used here to trigger
         * the navigation before the dropdown is hidden.
         */
        shadowRoot.querySelector('#dropdown').addEventListener('pointerup', e => {
            const {target} = e;
            e.preventDefault();
            if (target.matches('a[href]') && target.href) document.location.href = target.href;
        });
    }

    _expand(flag) {
        this.setAttribute('aria-expanded', flag);
        if (flag) this.addEventListener('blur', this._onBlur);
    }

    _makeFragment(html) {
        return document.createRange().createContextualFragment(html);
    }
}

customElements.define('version-selector', VersionSelector);
