import $ from "./dt.js";
import { CheckboxOption, TextOption } from "./Option.js";
import Result from "./Result.js";

let options = {
    query: new TextOption("query"),
    regex: new CheckboxOption("use-regex"),
    caseSensitive: new CheckboxOption("case-sensitive"),
    matchWord: new CheckboxOption("match-word"),
    modFilter: new TextOption("mod-filter"),
    fileGlob: new TextOption("file-glob"),
};

export default async function search() {
    if (options.query.getValue().trim() == "") return;

    let main = document.querySelector("main");
    let results = document.querySelector("#results");
    let err = document.querySelector("#err");
    let resultCount = document.querySelector("#result-count");

    main.classList.remove("initial");
    document.querySelector("div#search h1").style.display = "none";
    err.style.display = "none";
    resultCount.innerText = "Searching...";

    results.textContent = "";

    let url = new URL(`https://search.undefined0.dev/api/search/${encodeURIComponent(options.query.getValue())}`);
    url.searchParams.set("regex", options.regex.getValue());
    url.searchParams.set("caseSensitive", options.caseSensitive.getValue());
    url.searchParams.set("matchWords", options.matchWord.getValue());
    url.searchParams.set("mod", options.modFilter.getValue());
    url.searchParams.set("glob", options.fileGlob.getValue());

    let res = await fetch(url);
    if (!res.ok) {
        err.style.display = "";
        err.innerText = `${res.status} ${res.statusText}`;
        return;
    }

    resultCount.innerText = "Loading...";

    let json = await res.json();

    if (json.error) {
        err.classList.add("error");
        err.style.display = "";
        err.innerText = json.error;
        return;
    }

    if (json.stderr != "") {
        err.classList.add("error");
        err.style.display = "";
        err.innerText = json.stderr;
        return;
    }

    if (json.exitCode == 1) {
        // ripgrep exit code for nothing found
        resultCount.innerText = "0 results! Search better.";
        return;
    }

    if (json.premature) {
        err.classList.remove("error");
        err.style.display = "";
        err.innerText = "Premature output, limited number of results shown!";
    }

    let parsedResults = [];
    for (let data of json.results) {
        let result = new Result(data);
        result.load();
        results.appendChild(result.element);
        parsedResults.push(result);
    }

    resultCount.innerText = `${json.results.length} results from ${new Set(parsedResults.map(result => result.modID)).size} mods`;

    if (json.premature) {
        results.appendChild($`img.sog`().$({ src: "/resources/sog.jpeg" }));
    }
}

document.querySelector("#search-button").addEventListener("click", search);
options.query.element.focus();
if (options.query.getValue().trim() != "") search();
