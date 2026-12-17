// thanks dt
// still using this 3 years later
// @ts-ignore
String.template = function(strings, ...values) {
    // @ts-ignore
    return strings.reduce((out, str, i) =>
        out + str + (values[i] ?? ""), "");
}

/**
 * @param  {...any} args
 * @returns {(...args: any) => HTMLElement & { $: (props: any) => HTMLElement }}}
 */
export default function $(...args) {
    // @ts-ignore
    let a = String.template(...args);
    let tag = a.replace(/[#.][^#.]+/gm, "").trimEnd().trimStart();
    let id = a.match(/[#][^#.]+/gm);
    let classes = a.match(/[.][^#.]+/gm);

    let elem = document.createElement(tag);
    if (id) elem.id = id.join(" ").replaceAll("#", "");
    if (classes) elem.className = classes.join(" ").replaceAll(".", "");

    elem.$ = function(/** @type {Record<string, any>} */ props) {
        for (const [k,v] of Object.entries(props) ) {
            elem[k] = v;
        }

        return elem;
    }

    return function(...e) {
        elem.append(...e);
        return elem;
    }
}
