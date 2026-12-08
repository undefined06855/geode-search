import Result from "./Result.js";

async function search() {
    let query = /** @type {string} */ (document.querySelector("input#query").value);
    let useRegex = document.querySelector("button#use-regex").classList.contains("check-enabled");
    let caseSensitive = document.querySelector("button#case-sensitive").classList.contains("check-enabled");
    let modFilter = /** @type {string} */ (document.querySelector("input#mod-filter").value);
    let fileGlob = /** @type {string} */ (document.querySelector("input#file-glob").value);

    let results = document.querySelector("#results");
    let loading = document.querySelector("#loading");
    let err = document.querySelector("#err");
    let noResults = document.querySelector("#no-results");
    err.style.display = "none";
    noResults.style.display = "none";
    loading.style.display = "";

    for (let child of results.children) {
        if (child.classList.contains("keep")) continue;

        child.remove();
    }

    let url = new URL(`https://search.undefined0.dev/api/search/${encodeURI(query)}`);
    url.searchParams.set("regex", useRegex);
    url.searchParams.set("caseSensitive", caseSensitive);
    url.searchParams.set("mod", modFilter);
    url.searchParams.set("glob", fileGlob);

    let res = await fetch(url);
    if (!res.ok) {
        err.style.display = "";
        err.innerText = `${res.status} ${res.statusText}`;
        return;
    }

    let json = await res.json();
    loading.style.display = "none";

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
        noResults.style.display = "";
        return;
    }

    // 143 = 128+sigterm (15)
    // both of these should be true but might as well check both
    if (json.exitCode == 143 || json.premature) {
        err.classList.remove("error");
        err.style.display = "";
        err.innerText = "Premature output, limited number of results shown!";
    }

    for (let data of json.results) {
        let result = new Result(data);
        results.appendChild(result.element);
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

document.querySelector("#search-button").addEventListener("click", () => {
    search();
});
