import $ from "./dt.js"

export default class Result {
    /**
     * @param {any} data
     */
    constructor(data) {
        let split = data.path.split("/", 2);
        this.modID = split[0];
        this.path = split[1];

        let lineNumbers = $`div.line-nums`();
        for (let i = 0; i < data.lines.split("\n").length; i++) {
            lineNumbers.appendChild($`div.line-num`(data.lineStart + i));
        }

        let lines = $`div.lines`();
        outer: for (let [i, line] of Object.entries(data.lines.split("\n"))) {
            for (let match of data.matches) {
                if (match.line != i) continue;

                // this line has a match in it
                let pre = line.slice(0, match.start);
                let post = line.slice(match.end);

                lines.appendChild($`div.line`($`span`(pre), $`span.match`(match.text), $`span`(post)));

                continue outer;
            }

            // this line does not have a match in it
            lines.appendChild($`div.line`($`span`(line)));
        }

        this.title = $`div.name`(this.modID);
        this.element = $`div.result`(
            this.title,
            $`div.content`(lineNumbers, lines)
        );

        this.fetchInfo();
    }

    async fetchInfo() {
        let res = await fetch(`https://search.undefined0.dev/api/mod/${this.modID}`);
        let json = await res.json();

        if (json.error?.endsWith("not found")) {
            this.title.innerText = `Unknown (${this.title.innerText})`;
        } else {
            this.title.innerText = json.name;
        }
    }
};
