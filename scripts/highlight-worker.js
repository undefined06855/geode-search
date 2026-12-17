import hljs from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/core.min.js";
import c from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/c.min.js";
import cpp from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/cpp.min.js";
import cmake from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/cmake.min.js";
import python from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/python.min.js";
import markdown from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/markdown.min.js";
import xml from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/xml.min.js";
import json from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/json.min.js";
import plaintext from "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.13.0/es/languages/plaintext.min.js";

hljs.registerLanguage("c", c);
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("cmake", cmake);
hljs.registerLanguage("python", python);
hljs.registerLanguage("markdown", markdown);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("json", json);
hljs.registerLanguage("plaintext", plaintext);

addEventListener("message", async event => {
    if (!hljs.getLanguage(event.data.language)) event.data.language = "text";

    let res = hljs.highlight(
        event.data.text, {
            language: event.data.language,
            ignoreIllegals: true
        }
    );

    postMessage({
        id: event.data.id,
        highlighted: res.value
    });
});
