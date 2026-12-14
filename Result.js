import $ from "./dt.js";
import hljs from "highlight.js/lib/core";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import python from "highlight.js/lib/languages/python";
import markdown from "highlight.js/lib/languages/markdown";
import xml from "highlight.js/lib/languages/xml";

hljs.registerLanguage("c", c);
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("python", python);
hljs.registerLanguage("markdown", markdown);
hljs.registerLanguage("xml", xml);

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

        let contents = [];
        for (let block of data.lines) {
            contents.push(this.createBlock(block));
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
        this.element = $`div.result`(
            $`div.title.row`(
                minimizeButton,
                $`img.logo`().$({ src: `https://api.geode-sdk.org/v1/mods/${this.modID}/logo`, loading: "lazy" }),
                this.titleElement,
                this.pathElement
            ),
            contentsElement
        );

        this.fetchInfo();
    }

    /**
     * @param {any} block
     * @returns {HTMLElement}
     */
    createBlock(block) {
        let wrapper = $`div.wrapper`();

        let lineNumbers = $`div.line-nums`();
        for (let i = 0; i < block.line.split("\n").length; i++) {
            lineNumbers.appendChild($`div.line-num`(block.start + i));
        }

        let lines = $`div.lines`();
        let lineNumber = block.start - 1;
        for (let line of block.line.split("\n")) {
            lineNumber++;
            let matchesThisLine = this.data.matches
                .filter(match => match.line == lineNumber)
                .sort((a, b) => a.start - b.start);

            lines.appendChild(this.createLine(line, matchesThisLine));
        }

        wrapper.appendChild(lineNumbers);
        wrapper.appendChild(lines);

        return wrapper;
    }

    /**
     * @param {Array<HTMLElement>} children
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
     * @param {any} line
     * @param {Array<any>} matches
     * @returns {HTMLElement}
     */
    createLine(line, matches) {
        if (matches.length == 0) {
            if (line.trim() == "") line = " ";
            return this.createLineElement([ $`span`(line) ])
        }

        let spans = [];
        let cursor = 0;
        for (let match of matches) {
            spans.push($`span`(line.slice(cursor, match.start)));
            spans.push($`span.match`(match.text));
            cursor = match.end;
        }

        spans.push($`span`(line.slice(cursor)));
        return this.createLineElement(spans);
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

        let branch = json.main_ref.split("/").pop();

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
