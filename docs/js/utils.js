/**
 * Creates HTML element
 * @param {string} tag TagName
 * @param {obj} attr 
 * @returns {HTMLElement}
 */
export function $e(tag, attr)
{
    const n = document.createElement(tag);
    if (attr) {
        for (const k in attr) {
            n.setAttribute(k, attr[k]);
        }
    }

    function add_c(n1, e) {
        if (e instanceof Element) {
            n1.appendChild(e);
        } else if (e instanceof Array) {
            for (const c of e) {
                add_c(n1, c);
            }
        } else {
            n1.appendChild(document.createTextNode(e));
        }
    }

    for (let i = 2; i < arguments.length; i++) {
        add_c(n, arguments[i]);
    }
    return n;
}

/**
 * Creates a small icon.
 * @param {string} type +:add, x:close, c:copy, d:download
 * @returns {SVGSVGElement}
 */
export function create_icon(type)
{
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    e.setAttribute('viewBox', '-8,-8,16,16');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    e.classList.add('icon16');
    if (type === '+') {
        p.setAttribute('d', 'M0,-8 L0,8 M-8,0 L8,0');
    } else if (type === 'x') {
        p.setAttribute('d', 'M-6,-6 L6,6 M-6,6 L6,-6');
    } else if (type === 'c') {
        p.setAttribute('d', 'M-7,-4 L-7,7 L4,7 L4,-4 z M-4,-7 L7,-7 L7,4');
    } else {
        p.setAttribute('d', 'M0,-8 L0,2 M-4,-2 L0,2 L4,-2 M-7,0 L-7,5 L7,5 L7,0');
    }
    e.appendChild(p);
    return e;
}

export function get_safe_name(n, self, list)
{
    const names = new Set();
    if (list instanceof Array) {
        for (const item of list) {
            if (!self || self !== item.name) names.add(item.name);
        }
    } else if (list instanceof Map) {
        for (const [k] of list) {
            if (!self || self !== k) names.add(k);
        }
    }
    if (!names.has(n)) return n;

    const m = n.match(/-(\d+)$/);
    let s, i;
    if (m) {
        s = n.substring(0, n.length - m[1].length);
        i = Number.parseInt(m[1]) + 1;
    } else {
        s = n + '-';
        i = 1;
    }
    while (true) {
        const t = s + i;
        if (!names.has(t)) return t;
        i++;
    }
}
