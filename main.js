import $ from "./dt.js";
import Result from "./Result.js";

async function search() {
    let query = /** @type {string} */ (document.querySelector("input#query").value);
    let useRegex = document.querySelector("button#use-regex").classList.contains("check-enabled");
    let caseSensitive = document.querySelector("button#case-sensitive").classList.contains("check-enabled");
    let matchWord = document.querySelector("button#match-word").classList.contains("check-enabled");
    let modFilter = /** @type {string} */ (document.querySelector("input#mod-filter").value);
    let fileGlob = /** @type {string} */ (document.querySelector("input#file-glob").value);

    if (query.trim() == "") return;

    let main = document.querySelector("main");
    let results = document.querySelector("#results");
    let err = document.querySelector("#err");
    let resultCount = document.querySelector("#result-count");

    main.classList.remove("initial");
    document.querySelector("div#search h1").style.display = "none";
    err.style.display = "none";
    resultCount.innerText = "Loading...";

    results.textContent = "";

    let url = new URL(`https://search.undefined0.dev/api/search/${encodeURIComponent(query)}`);
    url.searchParams.set("regex", useRegex);
    url.searchParams.set("caseSensitive", caseSensitive);
    url.searchParams.set("matchWords", matchWord);
    url.searchParams.set("mod", modFilter);
    url.searchParams.set("glob", fileGlob);

    let res = await fetch(url);
    if (!res.ok) {
        err.style.display = "";
        err.innerText = `${res.status} ${res.statusText}`;
        return;
    }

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
        resultCount.innerText = "0 results! Search better."
        return;
    }

    // 143 = 128+sigterm (15)
    // both of these should be true but might as well check both
    let premature = false;
    if (json.exitCode == 143 || json.premature) {
        err.classList.remove("error");
        err.style.display = "";
        err.innerText = "Premature output, limited number of results shown!";
        premature = true;
    }

    let parsedResults = [];
    for (let data of json.results) {
        let result = new Result(data);
        results.appendChild(result.element);
        parsedResults.push(result);
    }

    resultCount.innerText = `${json.results.length} results from ${new Set(parsedResults.map(result => result.modID)).size} mods`;

    if (premature) {
        results.appendChild($`img.sog`().$({ src: "/resources/sog.jpeg" }))
    }
}

Array.from(document.querySelectorAll(".checkbox")).forEach(button => {
    button.addEventListener("click", () => {
        if (button.classList.contains("check-enabled")) {
            button.classList.remove("check-enabled");
            button.classList.add("check-disabled");
        } else {
            button.classList.remove("check-disabled");
            button.classList.add("check-enabled");
        }
    });
});

document.querySelector("#search-button").addEventListener("click", search);

if (navigator.userAgentData?.mobile) {
    document.querySelector("input#query").addEventListener("change", search);
}

document.querySelector("input#query").addEventListener("keydown", event => {
    if (event.code == "Enter") {
        search();
    }
});

let url = new URL(window.location.href);
for (let [ key, value ] of url.searchParams.entries()) {
    if (document.querySelector(`input#${key}`)) document.querySelector(`input#${key}`).value = value;
    if (document.querySelector(`button#${key}`)?.classList.contains("checkbox")) document.querySelector(`button#${key}`).click();
}

if (url.searchParams.get("query")) search();
