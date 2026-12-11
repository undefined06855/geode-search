import $ from "./dt.js";
// import hljs from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/es/highlight.min.js";

export default class Result {
    /**
     * @param {any} data
     */
    constructor(data) {
        let split = data.path.split("/");
        this.modID = split.shift();
        this.path = split.join("/");

        let contents = [];
        for (let block of data.lines) {
            let wrapper = $`div.wrapper`();

            let lineNumbers = $`div.line-nums`();
            for (let i = 0; i < block.line.split("\n").length; i++) {
                lineNumbers.appendChild($`div.line-num`(block.start + i));
            }

            let lines = $`div.lines`();
            let lineNumber = block.start - 1;
            for (let line of block.line.split("\n")) {
                lineNumber++;

                let matchesThisLine = data.matches
                    .filter(match => match.line == lineNumber)
                    .sort((a, b) => a.start - b.start);

                if (matchesThisLine.length == 0) {
                    if (line.trim() == "") line = " ";
                    lines.appendChild($`div.line`(line));
                    continue;
                }

                let spans = [];
                let cursor = 0;
                for (let match of matchesThisLine) {
                    spans.push($`span`(line.slice(cursor, match.start)));
                    spans.push($`span.match`(match.text));
                    cursor = match.end;
                }

                spans.push($`span`(line.slice(cursor)));

                lines.appendChild($`div.line`(...spans));
            }

            // hljs.highlightElement(lines);

            wrapper.appendChild(lineNumbers);
            wrapper.appendChild(lines);

            contents.push(wrapper);
            contents.push($`div.separator`());
        }

        contents.pop();

        this.title = $`div.name`(this.modID);
        this.element = $`div.result`(
            $`div.title.row`(
                $`img.logo`().$({ src: `https://api.geode-sdk.org/v1/mods/${this.modID}/logo` }),
                this.title,
                $`div.path`(this.path)
            ),
            $`div.contents.col`(...contents)
        );

        this.fetchInfo();
    }

    async fetchInfo() {
        // TODO: cache
        // TODO: also use this to get file paths
        let res = await fetch(`https://search.undefined0.dev/api/mod/${this.modID}`);
        let json = await res.json();

        if (json.error?.endsWith("not found")) {
            this.title.innerText = `Unknown (${this.title.innerText})`;
        } else {
            this.title.innerText = json.name;
        }
    }
};
