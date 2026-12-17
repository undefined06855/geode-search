import search from "./main.js";

export class Option {
    /**
     * @param {string} id
     * @param {string} elementType
     */
    constructor(id, elementType) {
        this.id = id;
        this.element = document.body.querySelector(`${elementType}#${id}`);

        window.addEventListener("popstate", event => {
            if (event.state?.id == this.id) {
                this.setValue(event.state.old);
            }
        });

        this.updateValue();
    }

    /**
     * @returns {string}
     */
    getValue() { console.warn("Option#getValue not defined by inheritor!"); }

    /**
     * @param {string} value
     */
    setValue(value) {
        this.updateQuery(value);
    }

    updateValue() {
        let url = new URL(window.location.href);
        if (url.searchParams.has(this.id)) this.setValue(url.searchParams.get(this.id));
    }

    updateQuery() {
        let url = new URL(window.location.href);
        if (url.searchParams.get(this.id) == this.getValue()) return;
        url.searchParams.set(this.id, this.getValue());
        window.history.pushState({ id: this.id, old: url.searchParams.get(this.id) }, "", url.toString());
    }

    clearQuery() {
        let url = new URL(window.location.href);
        if (!url.searchParams.contains(this.id)) return;
        url.searchParams.delete(this.id);
        window.history.pushState({ id: this.id, old: url.searchParams.get(this.id) }, "", url.toString());
    }
};

export class TextOption extends Option {
    /**
     * @param {string} id
     */
    constructor(id) {
        super(id, "input");
        this.element.addEventListener("input", () => { this.updateQuery() });

        if (navigator.userAgentData?.mobile) {
            this.element.addEventListener("change", search);
        }

        this.element.addEventListener("keydown", event => {
            if (event.code == "Enter") {
                search();
            }
        });
    }

    getValue() {
        return this.element.value;
    }

    /**
     * @param {string} value
     */
    setValue(value) {
        this.element.value = value;
        super.setValue(value);
    }
};

export class CheckboxOption extends Option {
    /**
     * @param {string} id
     */
    constructor(id) {
        super(id, "button.checkbox");
        this.element.addEventListener("click", () => {
            if (this.element.classList.contains("check-enabled")) {
                this.element.classList.remove("check-enabled");
                this.element.classList.add("check-disabled");
            } else {
                this.element.classList.remove("check-disabled");
                this.element.classList.add("check-enabled");
            }

            this.updateQuery()
        });
    }

    getValue() {
        return this.element.classList.contains("check-enabled") ? "true" : "false";
    }

    /**
     * @param {string} value
     */
    setValue(value) {
        if (value == "true") {
            this.element.classList.remove("check-disabled");
            this.element.classList.add("check-enabled");
        } else {
            this.element.classList.remove("check-enabled");
            this.element.classList.add("check-disabled");
        }

        super.setValue(value);
    }
};
