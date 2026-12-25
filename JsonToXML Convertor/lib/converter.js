/**
 * JSON -> XML converter. Works in Node (require) and in the browser (window.JsonToXml),
 * so the page converts instantly while the server offers the same logic as an API.
 *
 * Rules:
 *  - object  -> one child element per key
 *  - array   -> wrapper element with one child per item ("users" -> <users><user>..</user></users>)
 *  - null / empty object / empty array -> self-closing element, e.g. <middleName/>
 *  - keys that aren't valid XML names are fixed ("first name" -> first_name, "1st" -> _1st)
 *  - text is escaped (&, <, >, ", ')
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.JsonToXml = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    // Characters that are not allowed anywhere in an XML 1.0 document.
    const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

    function escapeXml(value) {
        return String(value)
            .replace(INVALID_XML_CHARS, '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function toTagName(name, fallback = 'item') {
        let tag = String(name).trim().replace(/[^A-Za-z0-9_.-]/g, '_');
        if (!tag) return fallback;
        if (!/^[A-Za-z_]/.test(tag) || /^xml/i.test(tag)) tag = '_' + tag;
        return tag;
    }

    // Name for the items inside an array element: users -> user, categories -> category.
    function singular(tag) {
        if (/[^aeiou]ies$/i.test(tag)) return tag.slice(0, -3) + 'y';          // categories -> category
        if (/(ss|x|z|ch|sh|us)es$/i.test(tag)) return tag.slice(0, -2);         // addresses -> address, boxes -> box
        if (/(ss|us|is)$/i.test(tag)) return 'item';                            // address, status, analysis
        if (/[a-z]s$/i.test(tag) && tag.length > 2) return tag.slice(0, -1);
        return 'item';
    }

    const LITERAL = /true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

    // Returns the index of the first character that makes `text` invalid JSON.
    // Only used after JSON.parse fails, because browsers word (and locate) errors differently.
    function findErrorIndex(text) {
        let i = 0;
        const fail = () => { throw i; };
        const ws = () => { while (i < text.length && ' \t\n\r'.includes(text[i])) i++; };
        const string = () => {
            i++;
            while (i < text.length) {
                const c = text[i];
                if (c === '"') { i++; return; }
                if (c === '\\') {
                    i++;
                    if (i >= text.length || !'"\\/bfnrtu'.includes(text[i])) fail();
                    if (text[i] === 'u') {
                        if (!/^[0-9a-fA-F]{4}$/.test(text.substr(i + 1, 4))) fail();
                        i += 4;
                    }
                } else if (c < ' ') {
                    fail();
                }
                i++;
            }
            fail();
        };
        const value = () => {
            ws();
            const c = text[i];
            if (c === '{' || c === '[') {
                const close = c === '{' ? '}' : ']';
                i++;
                ws();
                if (text[i] === close) { i++; return; }
                for (;;) {
                    if (c === '{') {
                        ws();
                        if (text[i] !== '"') fail();
                        string();
                        ws();
                        if (text[i] !== ':') fail();
                        i++;
                    }
                    value();
                    ws();
                    if (text[i] === ',') { i++; continue; }
                    if (text[i] === close) { i++; return; }
                    fail();
                }
            }
            if (c === '"') return string();
            LITERAL.lastIndex = i;
            const match = LITERAL.exec(text);
            if (match) { i += match[0].length; return; }
            fail();
        };
        try {
            value();
            ws();
            if (i < text.length) fail();
            return -1;
        } catch (pos) {
            return typeof pos === 'number' ? pos : -1;
        }
    }

    function parseJson(text) {
        try {
            return JSON.parse(text);
        } catch (err) {
            const index = findErrorIndex(text);
            let message = err.message;
            if (index >= 0) {
                const before = text.slice(0, index);
                const line = before.split('\n').length;
                const column = index - before.lastIndexOf('\n');
                const char = text[index];
                const prev = before.trimEnd().slice(-1);
                if (char === undefined) message = 'The JSON ends too early. Is a closing } or ] missing?';
                else if ((char === '}' || char === ']') && prev === ',') message = `Remove the extra comma before '${char}'`;
                else if (char === "'") message = 'Use double quotes (") instead of single quotes (\')';
                else if (char === '"' && /[\w"\]}]/.test(prev)) message = 'A comma is missing before this value';
                else if (/[A-Za-z_]/.test(char) && (prev === '{' || prev === ',')) message = 'Property names must be in double quotes';
                else message = `Unexpected '${char}'`;
                message += ` (line ${line}, column ${column})`;
            }
            const error = new Error(message);
            error.name = 'JsonError';
            throw error;
        }
    }

    /**
     * @param {*} data            parsed JSON value
     * @param {object} [options]
     * @param {string} [options.rootName='root']
     * @param {string} [options.indent='  ']   '' produces minified XML
     * @param {boolean} [options.declaration=true]  add <?xml version="1.0" encoding="UTF-8"?>
     */
    function convert(data, options = {}) {
        const rootName = toTagName(options.rootName || 'root', 'root');
        const indent = typeof options.indent === 'string' ? options.indent : '  ';
        const nl = indent ? '\n' : '';

        function element(tag, value, depth) {
            const pad = indent.repeat(depth);
            if (value === null || value === undefined) return `${pad}<${tag}/>`;

            if (Array.isArray(value)) {
                if (!value.length) return `${pad}<${tag}/>`;
                const child = singular(tag);
                const items = value.map((item) => element(child, item, depth + 1)).join(nl);
                return `${pad}<${tag}>${nl}${items}${nl}${pad}</${tag}>`;
            }

            if (typeof value === 'object') {
                const keys = Object.keys(value);
                if (!keys.length) return `${pad}<${tag}/>`;
                const children = keys.map((key) => element(toTagName(key), value[key], depth + 1)).join(nl);
                return `${pad}<${tag}>${nl}${children}${nl}${pad}</${tag}>`;
            }

            return `${pad}<${tag}>${escapeXml(value)}</${tag}>`;
        }

        const declaration = options.declaration === false ? '' : '<?xml version="1.0" encoding="UTF-8"?>' + nl;
        return declaration + element(rootName, data, 0) + nl;
    }

    return { convert, parseJson, escapeXml, toTagName };
});
