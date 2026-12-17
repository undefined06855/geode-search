import $ from "./dt.js";

class HighlightWebWorker {
    constructor() {
        /** @type {Array<Worker>} */
        this.workers = [];

        /** @type {Record<string, (string) => void>} */
        this.promises = {};

        // TODO: check browser core count or something
        for (let i = 0; i < navigator.hardwareConcurrency; i++) {
            let worker = new Worker("/scripts/highlight-worker.js", { type: "module" });
            worker.addEventListener("message", event => {
                if (event.data.id in this.promises) {
                    this.promises[event.data.id](event.data.highlighted);
                    delete this.promises[event.data.id];
                } else {
                    console.warn(`unknown webworker response ${event.data}`);
                }
            });

            this.workers.push(worker);
        }
    }

    async highlight(text, language) {
        return new Promise(resolve => {
            let id = `${performance.now()} ${Math.random()}`;
            this.promises[id] = resolve;

            // TODO: make assigning to worker have better logic
            this.workers[~~(this.workers.length * Math.random())].postMessage({ id, text, language });
        });
    }
};

let manager = new HighlightWebWorker();

export default class Result {
    /**
     * @param {any} data
     */
    constructor(data) {
        let split = data.path.split("/");
        this.modID = split.shift();
        this.path = split.join("/");

        this.data = data;

        /** @type {string | undefined} */
        this.url = undefined;

        this.titleElement = undefined;
        this.pathElement = undefined;
        this.element = $`div.result`("Loading...");
    }

    async load() {
        let contents = [];
        for (let block of this.data.lines) {
            contents.push(await this.createBlock(block));
            contents.push($`div.separator`("⋮"));
        }

        contents.pop();

        let contentsElement = $`div.contents.col`(...contents);

        let minimizeButton = $`img.minimize`().$({ src: `/resources/down.svg` });
        minimizeButton.addEventListener("click", () => {
            if (contentsElement.style.height == "0px") {
                contentsElement.style.height = "";
                minimizeButton.style.scale = "1 1";
            } else {
                contentsElement.style.height = "0px";
                minimizeButton.style.scale = "1 -1";
            }
        });

        this.titleElement = $`a.name`(this.modID).$({ href: `https://geode-sdk.org/mods/${this.modID}`, target: "_blank" });
        this.pathElement = $`div.path`(this.path);
        let element = $`div.result`(
            $`div.title.row`(
                minimizeButton,
                $`img.logo`().$({ src: `https://api.geode-sdk.org/v1/mods/${this.modID}/logo`, loading: "lazy" }),
                this.titleElement,
                this.pathElement
            ),
            contentsElement
        );
        this.element.replaceWith(element);
        this.element = element;

        this.fetchInfo();
    }

    /**
     * @param {any} block
     * @returns {Promise<HTMLElement>}
     */
    async createBlock(block) {
        let wrapper = $`div.wrapper`();

        let lineNumbers = $`div.line-nums`();
        for (let i = 0; i < block.line.split("\n").length; i++) {
            lineNumbers.appendChild($`div.line-num`(block.start + i));
        }

        let language = this.path.split("/").at(-1)?.split(".")?.at(-1); // file extension
        if (this.path.endsWith("CMakeLists.txt")) language = "cmake";
        let highlight = await manager.highlight(block.line, language)

        let lines = $`div.lines`();
        let lineNumber = block.start - 1;
        for (let line of highlight.split("\n")) {
            lineNumber++;
            let matchesThisLine = this.data.matches
                .filter(match => match.line == lineNumber)
                .sort((a, b) => a.start - b.start);

            lines.appendChild(this.createLine(line, matchesThisLine, lineNumber));
        }

        wrapper.appendChild(lineNumbers);
        wrapper.appendChild(lines);

        return wrapper;
    }

    /**
     * @param {Array<ChildNode>} children
     * @param {number} lineNumber
     * @returns {HTMLElement}
     */
    createLineElement(children, lineNumber) {
        let line = $`div.line`(...children);
        line.addEventListener("click", () => {
            if (!this.url) return;
            window.open(`${this.url}#L${lineNumber}`, "_blank");
        });

        return line;
    }

    /**
     * @param {string} line (the output from highlight.js)
     * @param {Array<any>} matches
     * @param {number} lineNumber
     * @returns {HTMLElement}
     */
    createLine(line, matches, lineNumber) {
        let htmlHighlightedLine = $`span`();
        htmlHighlightedLine.innerHTML = line;

        if (matches.length == 0) {
            if (htmlHighlightedLine.childNodes.length == 0) {
                return this.createLineElement([ $`span`(" ") ], lineNumber);
            } else {
                return this.createLineElement(htmlHighlightedLine.childNodes, lineNumber);
            }
        }

        // get all text nodes
        /** @type {Array<Text>} */
        let textNodes = []
        let walker = document.createTreeWalker(htmlHighlightedLine, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            textNodes.push(walker.currentNode);
        }

        let offset = 0;
        for (let textNode of textNodes) {
            let text = textNode.textContent;
            let nodeStart = offset;
            let nodeEnd = offset + text.length;
            offset = nodeEnd;

            let matchesThisNode = matches.filter(match => match.start < nodeEnd && match.end > nodeStart);
            if (matchesThisNode.length == 0) continue;

            let parts = [];
            let pos = 0;
            for (let match of matchesThisNode) {
                let start = Math.max(match.start - nodeStart, pos);
                let end = Math.min(match.end - nodeStart, text.length);
                if (end <= start) continue;

                if (start > pos) parts.push(document.createTextNode(text.slice(pos, start)));
                parts.push($`span.match`(text.slice(start, end)));
                pos = end;
            }

            if (pos < text.length) parts.push(document.createTextNode(text.slice(pos)));

            textNode.replaceWith(...parts);
        }

        return this.createLineElement(Array.from(htmlHighlightedLine.childNodes), lineNumber);
    }

    async fetchInfo() {
        // TODO: cache
        let res = await fetch(`https://search.undefined0.dev/api/mod/${this.modID}`);
        let json = await res.json();

        if (json.error?.endsWith("not found")) {
            this.titleElement.innerText = `Unknown (${this.titleElement.innerText})`;
        } else {
            this.titleElement.innerText = json.name;
        }

        let branch = json.main_ref.split("/").at(-1);

        if (json.repo_site.includes("github")) {
            // https://github.com/undefined06855/Rewind/blob/main/src/settings.cpp
            this.url = `${json.repo_site}/${json.username}/${json.repo}/tree/${branch}/${this.path}`;
        } else {
            // https://codeberg.org/RayDeeUx/GDMPlayLayerPlayerObjectRequests/src/branch/main/src/main.cpp
            // https://git.eclipse.menu/undefined06855/eclipse-better/src/branch/main/main.py
            this.url = `${json.repo_site}/${json.username}/${json.repo}/src/branch/${branch}/${this.path}`;
        }

        this.pathElement.replaceWith(
            $`a.path`(this.pathElement.innerText).$({
                href: this.url,
                target: "_blank"
            })
        );
    }
};
