//#dynload _lang_mods['./lang/en.js']
export const PARAMS = {
    speed: 250,
    accent: 260,
    stress: 5,
};
export const EXT_PARAM = [
    ['whisper', {min:0, max:10, step:1, val:0, unit:'/ 10'}],
    ['rhotic', {min:0, max:10, step:1, val:6, unit:'/ 10'}],
];

// Hello everyone.
export const SAMPLE_PHRASE = 'hah-low1-eh1v-riy-wah2n ';

export class ToPhonemic
{
    constructor() {
        this.count = 0;
        this.alias = new Map();
        this.dic = new Map();
    }

    static is_upper(c) {
        return c >= 0x41 && c <= 0x5A;
    }
    static is_lower(c) {
        return c >= 0x61 && c <= 0x7A;
    }
    static is_alpha_or_apos(c) {
        return (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A) || c === 0x27;
    }
    static is_digit(c) {
        return c >= 0x30 && c <= 0x39;
    }

    static LATIN_READING = {
        A:'ey1-', B:'biy1-', C:'siy1-', D:'diy1-', E:'iy1-', F:'eh1f-', G:'jhiy1-',
        H:'ey1ch-', I:'ay1-', J:'jh-ey1-', K:'key1-', L:'eh1l-', M:'eh1m-', N:'eh1n-',
        O:'ow1-', P:'piy1-', Q:'kyuw1-', R:'aa1r-', S:'eh1s-', T:'tiy1-', U:'yuw1-',
        V:'viy1-', W:'dah1-bahl-yuw-', X:'eh1ks-', Y:'way1-', Z:'ziy1-',
    };
    static DIGIT_READING = {
        '0':'zih1-row-', '1':'wah1n-', '2':'tuw1-', '3':'thriy1-', '4':'fao1r-',
        '5':'fay1v-', '6':'sih1ks-', '7':'seh1-vahn-', '8':'ey1t-', '9':'nay1n-',
        '.':'poynt-',
    };
    static ORDINAL_READING = {
        '1':'fer1st-', '2':'seh1-kahnd-', '3':'ther1d-',
    };
    static NUMBER_10_READING = {
        '10':'teh1n-', '11':'ih-leh1-vahn-','12':'tweh1lv-', '13':'ther-tiy1n-', '14':'faor-tiy1n-',
        '15':'fihf-tiy1n-', '16':'sihks-tiy1n-', '17':'seh2-vahn-tiy1n-', '18':'ey-tiy1n-', '19':'nayn-tiy1n-',
        '20':'tweh1n-tiy-', '30':'ther1-diy2-', '40':'fao1r-tiy-', '50':'fih1f-tiy-',
        '60':'sih1k-stiy-', '70':'seh1-vahn-tiy-', '80':'ey1-tiy-', '90':'nay1n-tiy-',
    };
    static NUMBER_GROUP_READING = [
        'thaw1-zahnd-', 'mih1l-yahn-', 'bih1l-yahn-', 'trih1l-yahn-',
    ];

    load(dic) {
        this.count = 0;
        this.dic.clear();
        this.alias.clear();

        for (const row of dic[0]) {
            this.alias.set(row.s, row.d);
            this.count++;
        }
        for (const row of dic[1]) {
            this.dic.set(row.w, {k:row.k ?? '', v:row.v[0].split(' ')});
            this.count++;
        }
    }

    #tokenize(src) {
        const ret = [];
        for (let i = 0; i < src.length; ) {
            const ch = src.charCodeAt(i);
            if (ToPhonemic.is_alpha_or_apos(ch)) {
                const w = [];
                while (i < src.length && ToPhonemic.is_alpha_or_apos(src.charCodeAt(i))) {
                    if (src.charCodeAt(i) !== 0x27) {
                        w.push(src[i]);
                    }
                    i++;
                }
                if (w.length >= 2 && w.every(c => /^[A-Z]+$/.test(c))) {
                    for (const c of w) {
                        ret.push(c);
                    }
                } else {
                    ret.push(w.join(''));
                }
            } else if (ToPhonemic.is_digit(ch) || ch === 0x2E) {
                const begin = i;
                i++;
                while (i < src.length) {
                    const cd = src.charCodeAt(i);
                    // 0-9 , -
                    if (!ToPhonemic.is_digit(cd) && cd !== 0x2C && cd !== 0x2D) break;
                    i++;
                }
                ret.push(src.substring(begin, i));
                if (ch !== 0x2E) {
                    const suffix = src.substring(i, i + 2);
                    if (suffix === 'st' || suffix === 'nd' || suffix === 'rd' || suffix === 'th') {
                        ret[ret.length - 1] += 't';
                        i += 2;
                    }
                }
            } else if (ch > 0x20 && ch !== 0x2D) { // !== '-'
                const c = src[i];
                ret.push(this.alias.get(c) ?? src[i]);
                i++;
            } else {
                i++;
            }
        }
        return ret;
    }

    #word_to_char(src) {
        const r1 = [];
        let v_count = 0;
        let prev_v = false;
        let prev2_v = false;

        r1.push({t:'^', v:'^'});
        for (const m of src.matchAll(/ange$|aste$|al[ft]|a[eiour]r|a[aeiouryw]|a|bb|b|^c[nt]|c[chk]|c|d[dgh]|d|^ex|ese$|ed$|eau|e[aeiour]r|e[aeiuryw]|e|ff|f|g[ghn]|g|h|isle$|i[er]r|i[er]|i|j|k[khn]|k|les$|le$|ll|l|^m[cn]|mm|m|ngue$|ng|nn|n|ought$|ol[dkl]|oeu|o[aeiour]r|o[aeiourhwy]|o|pph|^p[nst]|p[ph]|p|que$|qu|q|rrh|r[rh]|re$|r|ssure$|sure$|stl|sch|ssi|s[hs]|s|tch|t[ht]|t|urr|u[aeiouyr]|u|vv|v|w[hr]|w|xc|x|y|zz|z/g)) {
            const s = m[0];
            const v = (r1.length > 1 && s === 'y') || 'aieou'.indexOf(s[0]) >= 0 || s === 'le';
            if (v) {
                if (!prev_v) v_count++;
                r1.push({t:'v', v:s, s:'', open:true});
            } else {
                if (prev2_v && !prev_v) {
                    r1[r1.length - 2].open = false;
                } else if (prev_v && /^(bb|ck|dd|ff|gg|kk|ll|mm|nn|pp|ss|tt)$/.test(s)) {
                    r1[r1.length - 1].open = false;
                }
                r1.push({t:'c', v:s, s:''});
            }
            prev2_v = prev_v;
            prev_v = v;
        }
        if (prev2_v && !prev_v) {
            r1[r1.length - 2].open = false;
        }
        r1.push({t:'$', v:'$'});
        r1.push({t:'$', v:'$'});

        const lbound = /^(dis|ex|in|un)/.test(src) ? 1 : 0;
        let stress = lbound;
        if (/(ty|phy|ate|ize)$/.test(src)) {
            if (v_count - 3 >= lbound) stress = v_count - 3;
        } else if (/(tion|sion|ic|ical|ian|ious)$/.test(src)) {
            if (v_count - 2 >= lbound) stress = v_count - 2;
        } else if (/(ee|eer|ese|esque)$/.test(src)) {
            stress = v_count - 1;
        }
        let pos = 0;
        for (let i = 1; i < r1.length - 2; i++) {
            const r = r1[i];
            if (r.t === 'v') {
                if (pos === stress) {
                    r.s = '1';
                }
                pos++;
            }
        }
        return r1;
    }

    #char_to_arpabet(src) {
        const voiced = /^([aeiou].[12]?|b|d|g|v|dh|z|zh|jh|m|n|ng|w|r|l)$/;
        const ret = [];

        for (let i = 1; i < src.length; i++) {
            let cur = src[i];
            const next = src[i + 1];
            switch (cur.v) {
            case 'a':
                if (src[i + 2].v === 'e' && src[i + 3].v === '$') {
                    ret.push('ey' + cur.s);
                } else if (cur.s) {
                    if (next.v === '$') {
                        ret.push('aa' + cur.s);
                    } else if (cur.open) {
                        ret.push('ey' + cur.s);
                    } else {
                        ret.push('ae' + cur.s);
                    }
                } else {
                    ret.push('ah');
                }
                break;
            case 'aa': case 'ah':
                ret.push('aa' + cur.s);
                break;
            case 'ae':
                ret.push('iy' + cur.s);
                break;
            case 'ai':
                if (cur.s) {
                    ret.push('ey' + cur.s);
                } else {
                    ret.push('ah');
                }
                break;
            case 'ao':
                ret.push('aw' + cur.s);
                break;
            case 'au':
                ret.push('ao' + cur.s);
                break;
            case 'ay':
                ret.push('ey' + cur.s);
                break;
            case 'ar':
                if (next.t === 'v') {
                    ret.push('eh' + cur.s);
                    ret.push('r');
                } else if (src[i - 1].v === 'w') {
                    ret.push('ao' + cur.s);
                    ret.push('r');
                } else if (cur.s) {
                    ret.push('aa' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er');
                }
                break;
            case 'aw':
                ret.push('ao' + cur.s);
                break;
            case 'aer':
            case 'air':
                ret.push('eh' + cur.s);
                ret.push('r');
                break;
            case 'aor':
                ret.push('ay' + cur.s);
                ret.push('ao');
                ret.push('r');
                break;
            case 'arr':
                ret.push('ae' + cur.s);
                ret.push('r');
                break;
            case 'aur':
                ret.push('ao' + cur.s);
                ret.push('r');
                break;
            case 'alf':
                if (next.t === 'v') {
                    ret.push('ae' + cur.s);
                    ret.push('l');
                    ret.push('f');
                } else {
                    ret.push('ae' + cur.s);
                    ret.push('f');
                }
                break;
            case 'alt':
                ret.push('ao' + cur.s);
                ret.push('l');
                ret.push('t');
                break;
            case 'ange':
                ret.push('ey' + cur.s);
                ret.push('n');
                ret.push('jh');
                break;
            case 'aste':
                ret.push('ey' + cur.s);
                ret.push('s');
                ret.push('t');
                break;
            case 'b': case 'bb':
                ret.push('b');
                break;
            case 'c':
                if (/^(e|y|ae)$/.test(next.v)) {
                    ret.push('s');
                } else if (next.v === 'i' && next.s === '' && src[i + 2].t === 'v') {
                    ret.push('sh');
                    i++;
                } else if (/^(ea|ia|ie|io)$/.test(next.v) && !next.s) {
                    ret.push('sh');
                } else {
                    ret.push('k');
                }
                break;
            case 'cn':
            case 'ct':
                break;
            case 'cc':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                if (/^[eiy]$/.test(next.v)) {
                    ret.push('k');
                    ret.push('s');
                } else {
                    ret.push('k');
                }
                break;
            case 'ck':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                break;
            case 'd': case 'dd': case 'dh':
                ret.push('d');
                break;
            case 'dg':
                ret.push('jh');
                break;
            case 'e':
                if (src[i + 2].v === 'e' && src[i + 3].v === '$') {
                    ret.push('iy' + cur.s);
                } else if (cur.s) {
                    // TODO
                    if (cur.open) {
                        ret.push('iy' + cur.s);
                    } else {
                        ret.push('eh' + cur.s);
                    }
                } else if (next.v === '$') {
                    // ∅
                } else if (cur.open) {
                    ret.push('iy');
                } else {
                    ret.push('eh');
                }
                break;
            case 'eau':
                ret.push('ow' + cur.s);
                break;
            case 'ea':
                ret.push('iy' + cur.s);
                break;
            case 'ee':
                ret.push('iy' + cur.s);
                break;
            case 'eh':
                ret.push('ey' + cur.s);
                break;
            case 'ei': case 'ey':
                if (cur.s) {
                    if (src[i - 1].v === 'c') {
                        ret.push('iy' + cur.s);
                    } else {
                        ret.push('ey' + cur.s);
                    }
                } else {
                    if (next.v === '$') {
                        ret.push('iy');
                    } else {
                        ret.push('ih');
                    }
                }
                break;
            case 'eu': case 'ew':
                if (!/^[rsjltdn]$/.test(ret.at(-1))) {
                    ret.push('y');
                }
                ret.push('uw',  + cur.s);
                break;
            case 'er': case 're':
                if (next.t === 'v') {
                    ret.push('iy' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er' + cur.s);
                }
                break;
            case 'ear':
                if (next.t === 'c') {
                    ret.push('er' + cur.s);
                } else {
                    ret.push('eh' + cur.s);
                    ret.push('r');
                }
                break;
            case 'eer':
                ret.push('ih' + cur.s);
                ret.push('r');
                break;
            case 'eir':
                ret.push('eh' + cur.s);
                ret.push('r');
                break;
            case 'eor':
                ret.push('iy' + cur.s);
                ret.push('eo');
                ret.push('r');
                break;
            case 'eur':
            {
                const prev = ret.at(-1);
                if (!/^[rszj]$/.test(prev) && (prev !== 'l' || src[i - 2].t !== 'c')) {
                    ret.push('y');
                }
                ret.push('uh' + cur.s);
                ret.push('r');
                break;
            }
            case 'err':
                if (next.t === 'v') {
                    ret.push('eh' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er' + cur.s);
                }
                break;
            case 'ed':
                if (ret.length >= 2) {
                    const prev = ret.at(-1);
                    if (prev === 't' || prev === 'd') {
                        ret.push('ih' + cur.s);
                        ret.push('d');
                    } else if (voiced.test(prev)) {
                        ret.push('d');
                    } else {
                        ret.push('t');
                    }
                } else {
                    ret.push('eh' + cur.s);
                    ret.push('d');
                }
                break;
            case 'ex':
                if (next.v === 'h' || next.t === 'v') {
                    ret.push('ih' + cur.s);
                    ret.push('g');
                    ret.push('z');
                } else {
                    ret.push('ih' + cur.s);
                    ret.push('k');
                }
                break;
            case 'ese':
                ret.push('n');
                ret.push('iy' + cur.s);
                ret.push('z');
                break;
            case 'ff':
                ret.push('f');
                break;
            case 'g':
                if (/^(e|er|i|y|ae)$/.test(next.v)) {
                    ret.push('jh');
                } else {
                    if (ret.length > 0 && ret.at(-1) === 'n') {
                        ret[ret.length - 1] = 'ng';
                    }
                    ret.push('g');
                }
                break;
            case 'gg':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('g');
                break;
            case 'gh':
                if (ret.length === 0) {
                    ret.push('g');
                }
                break;
            case 'gn':
                ret.push('n');
                break;
            case 'h':
                if (next.t === 'v') {
                    ret.push('h');
                }
                break;
            case 'i':
                if (src[i + 2].v === 'e' && src[i + 3].v === '$') {
                    ret.push('ay' + cur.s);
                } else if (cur.s) {
                    if (next.v === 'l' || (next.v === 'n' && src[i + 2].v === 'd')) {
                        ret.push('ay' + cur.s);
                    } else if (cur.open) {
                        ret.push('ay' + cur.s);
                    } else {
                        ret.push('ih' + cur.s);
                    }
                } else {
                    if ((ret.length === 0 || !/^[aeiour]/.test(ret.at(-1))) && next.t === 'v') {
                        ret.push('y');
                    } else {
                        ret.push('ih');
                    }
                }
                break;
            case 'ie':
                if (src[i + 1].v === '$') {
                    ret.push('ay' + cur.s);
                } else {
                    ret.push('iy' + cur.s);
                }
                break;
            case 'ir':
                if (next.t === 'v') {
                    ret.push('ay' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er' + cur.s);
                }
                break;
            case 'ier':
                ret.push('ih' + cur.s);
                ret.push('r');
                break;
            case 'irr':
                if (next.t === 'v') {
                    ret.push('ih' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er' + cur.s);
                }
                break;
            case 'isle':
                ret.push('ay' + cur.s);
                ret.push('l');
                break;
            case 'j':
                ret.push('jh');
                break;
            case 'k': case 'kk': case 'kh':
                if (ret.length > 0 && ret.at(-1) === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                break;
            case 'kn':
                ret.push('n');
                break;
            case 'le':
            case 'les':
            {
                const prev = src[i - 1];
                if (prev.t === 'c' && prev.v !== 'r') {
                    ret.push('ah' + cur.s);
                }
                ret.push('l');
                if (cur.v === 'les') {
                    ret.push('z');
                }
                break;
            }
            case 'll':
                ret.push('l');
                break;
            case 'n':
            case 'nn':
            case 'mn':
                ret.push('n');
                break;
            case 'mm':
                ret.push('m');
                break;
            case 'mc':
                ret.push('m');
                ret.push('ah');
                ret.push('k');
                break;
            case 'ng':
                if (next.v === '$' || next.t === 'c') {
                    ret.push('ng');
                } else {
                    ret.push('ng');
                    ret.push('g');
                }
                break;
            case 'ngue':
                ret.push('ng');
                break;
            case 'o':
                if (src[i + 2].v === 'e' && src[i + 3].v === '$') {
                    ret.push('ow' + cur.s);
                } else {
                    if (cur.open) {
                        ret.push('ow' + cur.s);
                    } else {
                        ret.push('aa' + cur.s);
                    }
                }
                break;
            case 'oa':
                ret.push('ow' + cur.s);
                break;
            case 'oe':
                if (cur.s) {
                    if (next.v === '$' || next.t === 'c' && src[i + 2].v === '$') {
                        ret.push('ow' + cur.s);
                    } else {
                        ret.push('iy' + cur.s);
                    }
                } else {
                    ret.push('ih');
                }
                break;
            case 'oeu':
                ret.push('uw' + cur.s);
                break;
            case 'oh':
                ret.push('ow' + cur.s);
                break;
            case 'oi':
                ret.push('oy' + cur.s);
                break;
            case 'oo':
                if (next.v === 'k' || next.v === 'd') {
                    ret.push('uh' + cur.s);
                } else {
                    ret.push('uw' + cur.s);
                }
                break;
            case 'ou':
                if (cur.s) {
                    // TODO
                    ret.push('aw' + cur.s);
                } else {
                    ret.push('ow');
                }
                break;
            case 'ow':
                if (cur.s) {
                    ret.push('aw' + cur.s);
                } else {
                    ret.push('ow');
                }
                break;
            case 'oy':
                ret.push('oy' + cur.s);
                break;
            case 'or':
            case 'orr':
                if (src[i - 1].v === 'w') {
                    ret.push('er' + cur.s);
                } else if (cur.s) {
                    ret.push('ao' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er');
                }
                break;
            case 'oar':
                ret.push('ao' + cur.s);
                ret.push('r');
                break;
            case 'oer':
                ret.push('ow' + cur.s);
                ret.push('er');
                break;
            case 'oir':
                ret.push('w');
                ret.push('aa' + cur.s);
                ret.push('r');
                break;
            case 'oor':
                ret.push('uw' + cur.s);
                ret.push('r');
                break;
            case 'our':
                if (cur.s) {
                    ret.push('ao' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er');
                }
                break;
            case 'old':
                ret.push('ow' + cur.s);
                ret.push('l');
                ret.push('d');
                break;
            case 'olk':
                ret.push('ow' + cur.s);
                ret.push('k');
                break;
            case 'oll':
                ret.push('aa' + cur.s);
                ret.push('l');
                break;
            case 'ought':
                ret.push('ao' + cur.s);
                ret.push('t');
                break;
            case 'pn':
                ret.push('n');
                break;
            case 'ps':
                ret.push('s');
                break;
            case 'pt':
                ret.push('t');
                break;
            case 'pp':
                ret.push('p');
                break;
            case 'ph': case 'pph':
                ret.push('f');
                break;
            case 'q':
            case 'que':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                break;
            case 'qu':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                ret.push('w');
                break;
            case 'rr': case 'rh': case 'rrh':
                ret.push('er');
                break;
            case 'r':
                if (next.v === '$') {
                    ret.push('er');
                } else {
                    ret.push('r');
                }
                break;
            case 's':
            {
                const prev = src[i - 1];
                if (next.v === '$') {
                    if (voiced.test(ret.at(-1))) {
                        ret.push('z');
                    } else {
                        ret.push('s');
                    }
                } else if (next.v === 'c' && 'eiy'.indexOf(src[i + 2].v) >= 0) {
                    ret.push('s');
                    i++;
                } else if (prev.t === 'v' && next.t === 'v' && next.v !== 'ed') {
                    ret.push('z');
                } else if (!cur.s && next.v === 'i') {
                    if (prev.t === 'v') {
                        ret.push('zh');
                        i++;
                    } else if (prev.t === 'c') {
                        ret.push('sh');
                        i++;
                    } else {
                        ret.push('s');
                    }
                } else {
                    ret.push('s');
                }
                break;
            }
            case 'sc':
                if (/^[iey]$/.test(next.v)) {
                    ret.push('s');
                } else {
                    ret.push('s');
                    ret.push('k');
                }
                break;
            case 'sh':
                ret.push('sh');
                if (next.v === 'i' && src[i + 2].t === 'v') {
                    i++;
                }
                break;
            case 'ssi':
                ret.push('sh');
                break;
            case 'stl':
                ret.push('s');
                ret.push('l');
                break;
            case 'sch':
                ret.push('s');
                ret.push('k');
                break;
            case 'sci':
                ret.push('sh');
                break;
            case 'ss':
                ret.push('s');
                break;
            case 'sure':
                if (/[aeiou]/.test(ret.at(-1))) {
                    ret.push('zh');
                    ret.push('er' + cur.s);
                } else {
                    ret.push('sh');
                    ret.push('er' + cur.s);
                }
                break;
            case 'ssure':
                ret.push('sh');
                ret.push('er' + cur.s);
                break;
            case 't':
                if (!cur.s && next.v === 'i' && src[i + 2].t === 'v') {
                    ret.push('sh');
                    i++;
                } else {
                    ret.push('t');
                }
                break;
            case 'tt':
                ret.push('t');
                break;
            case 'tch':
                ret.push('ch');
                break;
            case 'u':
                if (cur.s) {
                    const prev = src[i - 1].v;
                    if (next.t === 'c' && next.v.length > 1) {
                        ret.push('ah' + cur.s);
                    } else if (cur.open) {
                        ret.push('uw' + cur.s);
                    } else if (prev === 'q') {
                        ret.push('w');
                    } else {
                        ret.push('ah' + cur.s);
                    }
                } else {
                    ret.push('ah');
                }
                break;
            case 'ua':
            case 'uo':
            {
                const prev = ret.at(-1);
                if (prev === 'k' || prev === 'g') {
                    ret.push('w');
                }
                ret.push('ah' + cur.s);
                break;
            }
            case 'ue':
            {
                const prev = src[i - 1];
                if (prev.v === 'g') {
                    if (next.v === '$') {
                        // ∅
                    } else {
                        ret.push('eh' + cur.s);
                    }
                } else if (prev.v === 'r' || prev.v === 'l' && src[i - 2].t === 'c') {
                    ret.push('uw' + cur.s);
                } else {
                    ret.push('y');
                    ret.push('uw' + cur.s);
                }
                break;
            }
            case 'ui':
            {
                const prev = src[i - 1];
                if (prev.v === 'j' || prev.v === 'r' || prev.v === 'l' && src[i - 2].t === 'c') {
                    ret.push('uw' + cur.s);
                } else if (prev.v === 'g' && next.t === 'c' && src[i + 2].v === 'e') {
                    ret.push('ay' + cur.s);
                } else {
                    ret.push('ih' + cur.s);
                }
                break;
            }
            case 'uu':
                ret.push('y');
                ret.push('uw' + cur.s);
                ret.push('ah');
                break;
            case 'uy':
                ret.push('ay' + cur.s);
                break;
            case 'ur':
                if (next.t === 'v') {
                    const prev = src[i - 1];
                    if (!/^[rszj]$/.test(prev.v) && (prev.v !== 'l' || src[i - 2].t !== 'c')) {
                        ret.push('y');
                    }
                    ret.push('uh' + cur.s);
                    ret.push('r');
                } else {
                    ret.push('er' + cur.s);
                }
                break;
            case 'urr':
                ret.push('er' + cur.s);
                break;
            case 'vv':
                ret.push('v');
                break;
            case 'wh':
                if (next.v === 'o') {
                    ret.push('h');
                } else {
                    ret.push('w');
                }
                break;
            case 'wr':
                ret.push('r');
                break;
            case 'x':
                // TODO
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                ret.push('s');
                break;
            case 'xc':
                if (ret.length > 0 && ret.at(-1).v === 'n') {
                    ret[ret.length - 1] = 'ng';
                }
                ret.push('k');
                ret.push('s');
                break;
            case 'y':
                if (i === 1) {
                    ret.push('y');
                } else if (cur.s) {
                    if (cur.open) {
                        ret.push('ay' + cur.s);
                    } else {
                        ret.push('ih' + cur.s);
                    }
                } else {
                    if (next.v === '$') {
                        ret.push('iy');
                    } else {
                        ret.push('ih');
                    }
                }
                break;
            case 'z':
                if (next.v === '$') {
                    const prev = src[i - 1];
                    if (prev.t === 'v' || /^(g|d|b|v|r|l|mm|m|nn|ng|n)$/.test(prev.v)) {
                        ret.push('z');
                    } else {
                        ret.push('s');
                    }
                } else {
                    ret.push('z');
                }
                break;
            case 'zz':
                ret.push('z');
                break;
            case '$':
                break;
            default:
                ret.push(cur.v);
                break;
            }
        }
        return ret;
    }

    #to_syllable(src) {
        const ret = [];
        let s = [];
        let prev_v = false;
        let prev2_v = false;
        let vowel = false;
        for (const c of src) {
            const v = 'aieou'.indexOf(c[0]) >= 0;
            if (v) vowel = true;

            if (prev2_v && !prev_v && !v) {
                if (s.length > 0) ret.push(s);
                s = [c];
                vowel = false;
            } else if (prev2_v && !prev_v && v) {
                const s2 = [];
                if (s.at(-1) !== 'ng') {
                    s2.push(s.pop());
                }
                if (s.length > 0) ret.push(s);
                s2.push(c);
                s = s2;
                vowel = true;
            } else if (prev_v && v) {
                if (s.length > 0) ret.push(s);
                s = [c];
                vowel = true;
            } else {
                s.push(c);
            }
            prev2_v = prev_v;
            prev_v = v;
        }
        if (s.length > 0) {
            if (vowel) {
                ret.push(s);
            } else if (ret.length > 0) {
                const s2 = ret.at(-1);
                for (const c2 of s) {
                    s2.push(c2);
                }
            }
        }
        return ret.map(r => r.join(''));
    }

    #to_arpabet(src) {
        const voiced = /^([aeiou].[12]?|g|d|b|v|r|l|m|ng|n)$/;
        const vowel = /^[aeiouw].[12]?|y$/;
        const ret = [];
        let pair = '';
        let prev = '';
        let prev_k = '';

        for (const w of src) {
            const k = w.toLowerCase();
            if (/^[A-Z]$/.test(w)) {
                ret.push(ToPhonemic.LATIN_READING[w]);
                pair = '';
            } else if (/^[0-9]/.test(w)) {
                if (w.startsWith('0') && w.indexOf('.') < 0) {
                    this.#digit_reading(ret, w);
                } else {
                    this.#number_reading(ret, w);
                }
                pair = '';
            } else if (w.startsWith('.') && w.length > 1) {
                this.#digit_reading(ret, w);
            } else if (/[a-z]/.test(k)) {
                let v = null;
                let w1;
                if ((w1 = this.dic.get(`${pair}-${k}`))) {
                    v = w1.v;
                    ret.pop();
                    pair = '';
                } else if ((w1 = this.dic.get(k))) {
                    v = w1.v;
                    pair = k;
                } else if (k.endsWith('s')) {
                    w1 = this.dic.get(k.substring(0, k.length - 1));
                    if (w1) {
                        if (voiced.test(w1.v.at(-1))) {
                            v = [...w1.v, 'z'];
                        } else {
                            v = [...w1.v, 's'];
                        }
                        pair = '';
                    } else {
                        pair = k;
                    }
                } else if (k.endsWith('ted') || k.endsWith('ded')) {
                    w1 = this.dic.get(k.substring(0, k.length - 2));
                    if (w1) {
                        v = [...w1.v, 'ih', 'd'];
                        pair = '';
                    } else {
                        pair = k;
                    }
                } else if (k.endsWith('ed')) {
                    w1 = this.dic.get(k.substring(0, k.length - 2)) ?? this.dic.get(k.substring(0, k.length - 1));
                    if (w1) {
                        if (voiced.test(w1.v.at(-1))) {
                            v = [...w1.v, 'd'];
                        } else {
                            v = [...w1.v, 't'];
                        }
                        pair = '';
                    } else {
                        pair = k;
                    }
                } else if (k.endsWith('ing')) {
                    w1 = this.dic.get(k.substring(0, k.length - 3)) ?? this.dic.get(k.substring(0, k.length - 3) + 'e');
                    if (w1) {
                        v = [...w1.v, 'ih', 'ng'];
                        pair = '';
                    } else {
                        pair = k;
                    }
                }
                if (!v) {
                    const w2 = this.#word_to_char(k);
                    v = this.#char_to_arpabet(w2);
                }
                if (prev === 'the' && vowel.test(v[0])) {
                    ret[ret.length - 1] = 'dhih-';
                } else if (prev === 'to' && !vowel.test(v[0])) {
                    ret[ret.length - 1] = 'tah-';
                } else if (prev_k !== '') {
                    ret[ret.length - 1] = ret.at(-1).replaceAll('1', '');
                }
                ret.push(this.#to_syllable(v).join('-') + '-');
                prev = k;
                prev_k = w1 ? w1.k : '';
            } else {
                ret.push(' ');
                continue;
            }
        }
        return ret;
    }
    #number_reading(ret, src) {
        const a = [];
        let n = 0;
        let m = 0;
        let group = false;
        let ordinal = false;
        let prev_ch = '';
        let prev_ordinal = false;
        for (let i = src.length - 1; i >= 0; i--) {
            const ch = src[i];
            if (ch === ',') continue;
            if (ch === 't') {
                ordinal = true;
                continue;
            }
            if (ch !== '0') {
                if (group || n === 2) {
                    let r = n === 2 ? 'hah1n-drahd-' : ToPhonemic.NUMBER_GROUP_READING[m - 1];
                    if (ch > '1') r = r.replace(/-$/, 'z-');
                    if (ordinal) {
                        r = r.replace(/-$/, 'th-');
                        ordinal = false;
                    }
                    a.unshift(r);
                    group = false;
                }
                if (n === 0 || n === 2) {
                    const r = ToPhonemic.DIGIT_READING[ch];
                    a.unshift(r);
                } else {
                    if (ch === '1') {
                        if (prev_ch !== '0') a.shift();
                        const r = ToPhonemic.NUMBER_10_READING[`1${prev_ch}`];
                        a.unshift(prev_ordinal ? r.replace(/-$/, 'th-') : r);
                    } else {
                        const r = ToPhonemic.NUMBER_10_READING[`${ch}0`];
                        a.unshift(r);
                    }
                }
                if (ordinal) {
                    if ('123'.indexOf(ch) >= 0 && n === 0) {
                        a[0] = ToPhonemic.ORDINAL_READING[ch];
                    } else {
                        a[0] = a[0].replace(/-$/, 'th-');
                    }
                    ordinal = false;
                    prev_ordinal = true;
                } else {
                    prev_ordinal = false;
                }
            }
            n++;
            if (n > 2) {
                n = 0;
                m++;
                if (m < ToPhonemic.NUMBER_GROUP_READING.length) {
                    group = true;
                }
            }
            prev_ch = ch;
        }
        for (let i = 0; i < a.length; i++) {
            ret.push(a[i]);
        }
    }
    #digit_reading(ret, src) {
        const a = [];
        for (const ch of src) {
            const c = ToPhonemic.DIGIT_READING[ch];
            if (c) a.push(c);
        }
        return ret.push(a.join(''));
    }

    conv(src) {
        const a1 = this.#tokenize(src);
        const a2 = this.#to_arpabet(a1);
        a2.push(' ');
        return a2.join('').replaceAll(/- [- ]*/g, ' ');
    }
    conv2(w) {
        const w1 = this.#word_to_char(w.toLowerCase());
        const w2 = this.#char_to_arpabet(w1);
        return w2.join(' ');
    }
    conv_syl(w) {
        const w1 = w.split(' ');
        const w2 = this.#to_syllable(w1);
        return w2.join('-') + ' ';
    }
}

class Syllable
{
    constructor() {
        this.onset = [];
        this.v = '';
        this.coda = [];
        this.pfn = [];
        this.amp = '';
        this.stress = 0;
    }

    is_empty() {
        return this.onset.length === 0 && this.v === '' && this.coda.length === 0; 
    }

    push(ch) {
        if ('aeiou'.indexOf(ch[0]) >= 0) {
            if (this.v !== '') return false;
            this.v = ch;
        } else {
            if (this.v === '') {
                this.onset.push(ch);
            } else {
                this.coda.push(ch);
            }
        }
        return true;
    }

    toString() {
        let s = this.onset.join('') + this.v + this.coda.join('');
        const len = this.onset.length + this.coda.length + (this.stress === 1 ? 2 : 0);
        if (len <= 1) {
            if (this.stress === 0) s += ' =0.8'
        } else if (len <= 2) {
            // do nothing
        } else if (len <= 3) {
            s += ' =1.2';
        } else {
            s += ' =1.4';
        }
        if (this.stress !== 0) s += ' *';
        s += ' ' + this.pfn.join(' ');
        s += ' | %2';
        if (this.stress === 0) {
            s += ' p0 %6 p0';
        } else if (this.stress === 2) {
            s += ' p3 %6 p0';
        } else {
            s += ' p %6';
            s += this.coda.length > 0 ? ' p3' : ' p6'
        }
        if (this.amp !== '') s += ' | ' + this.amp;
        return s;
    }
}

export class ToSound
{
    static get_v(s, k) {
        const i = s.indexOf(k);
        if (i >= 0) {
            let j = i + 1;
            while (j < s.length) {
                const c = s.charCodeAt(j);
                if (c < 0x30 || c > 0x39) break;
                j++;
            }
            return s.substring(i, j);
        }
        return '';
    }

    constructor(prm) {
        const vi = prm.whisper !== undefined ? 10 - prm.whisper : 10;
        this.voiced = vi < 10 ? 'v' + (vi | 0) : 'v';
        const ri = prm.rhotic ?? 6;

        const v = this.voiced;
        const r = ri < 10 ? 'r' + (ri | 0) : 'r';
        const r2 = 'r' + (ri >> 1);

        this.onset = {
            p: 'Lv0c 40 v0 20',
            p_h: 'Lv0c 20 c0 100 v0 20',
            b: 'L' + v + 'c 40',
            t: 'Fv0c 40 v0 20',
            t_h: 'Fv0c 20 c0 100 v0 20',
            d: 'F' + v + 'c 40',
            k: 'o2v0c 40 v0 10',
            k_h: 'o2v0c 20 c0 100 v0 10',
            g: 'o2' + v + 'c 40',
            q: 'g 40 g 30',

            f: 'Lv0c5 50 ! 10 v0 10',
            v: 'L' + v + 'c8 50 ! 20',
            s: 'Fv0c5s 40 ! 30',
            z: 'F' + v + 'c4s 40 ! 10',
            th: 'Fv0c5 40 c5v0 10',
            dh: 'F' + v + 'c3 40 c3 10',
            sh: 'F7' + r2 + 'v0c5s 40 ! 30',
            zh: 'F7' + r2 + v + 'c3s 40 ! 30',
            ch: 'F7' + r2 + 'v0c 20 r2c5 40 r2c5v0 20',
            jh: 'F7' + r2 + v + 'c 10 r2c3 40 r2c3 20',
            h: 'v0 50 v0 20',

            m: 'Ln' + v + ' 50',
            n: 'Fn' + v + ' 70',

            wh: 'f0Lv0 30 v0 20',
            w: 'f0L' + v + ' 50',
            r: 'Fr5' + v + ' 70',
            y: 'f' + v + ' 70',
            nx: 'F' + v + 'n5c6 20 n0c0 40',
            l: 'Fa7' + v + ' 70',
        };

        this.coda = {
            p: 'Lv0c 70',
            b: 'L' + v + 'c8 60 ! 10',
            t: 'Fv0c 70',
            d: 'F' + v + 'c8 60 ! 10',
            k: 'o2v0c 70',
            g: 'o2' + v + 'c8 60 ! 10',
            q: 'g 60',

            f: 'Lv0c5 50 ! 10 v0',
            v: 'L' + v + 'c8 50 ! 10',
            s: 'Fv0c5s 60 ! 10',
            z: 'F' + v + 'c4s 40 ! 10',
            sh: 'F5r2v0c5s 50 ! 30',
            zh: 'F5r2' + v + 'c3s 70 ! 10',
            ch: 'F5r2v0c 20 r2c5 70 ! 10',
            jh: 'F5r2' + v + 'c 10 r2c3 70 ! 10',
            th: 'Fv0c5 70 ! 10 c0 10',
            dh: 'F' + v + 'c4 60 ! 10 c0 10',

            m: 'f0Ln' + v + ' 70 ! 10',
            n: 'Fn' + v + ' 70 ! 10',
            ng: 'o6n' + v + ' 70 ! 10',
            l: 'f0a7' + v + ' 60 ! 10',
            r: 'f5o5' + r + v + ' 60 ! 10',
        };

        this.vwl_to_cns = {
            p: 'f',
            b: 'f',
            k: 'L',
            g: 'L',
            f: 'f',
            v: 'f',
            h: 'foL',
            m: 'f',
            r: 'L',
        };
        this.vowel = {
            iy: 'f' + v + ' %7 !',
            ix: 'f5' + v + ' %7 !',
            ux: 'f5L8' + v + ' %7 !',
            uw: 'f0L8' + v + ' %7 !',
            ih: 'f8o1' + v + ' %7 !',
            uh: 'f2o1L8' + v + ' %7 !',
            ey: 'fo4' + v + ' %7 f8o2' + v,
            ow: 'o4L8' + v + ' %7 f0L8' + v,
            ax: 'f5o5' + v + ' %7 !',
            axr: 'f5o5r' + v + ' %7 !',
            eh: 'fo6' + v + ' %7 !',
            er: 'f5o6' + r + v + ' %7 !',
            ah: 'o6' + v + ' %7 !',
            ao: 'o6L8' + v + ' %7 !',
            oy: 'o6L8' + v + ' %7 f8o2' + v,
            ae: 'fo8' + v + ' %7 !',
            ay: 'fo' + v + ' %7 f8o2' + v,
            aw: 'fo' + v + ' %7 f2o2L8' + v,
            aa: 'f0o' + v + ' %7 !',
        };
        this.v_weak = {
            iy: 'f8o2' + v + ' %7 !',
            ix: 'f5o2' + v + ' %7 !',
            ux: 'f5o2L8' + v + ' %7 !',
            uw: 'f3o2L8' + v + ' %7 !',
            ih: 'f8o2' + v + ' %7 !',
            uh: 'f3o2L8' + v + ' %7 !',
            eh: 'f3o6' + v + ' %7 !',
            ah: 'f5o6' + v + ' %7 !',
            ao: 'f5o6L8' + v + ' %7 !',
            ae: 'f5o6' + v + ' %7 !',
            aa: 'f5o6' + v + ' %7 !',
        };
    }

    #fix_syl(syl) {
        let v = this.vowel[syl.v];
        if (syl.stress === 0) {
            const v2 = this.v_weak[syl.v];
            if (v2) v = v2;
        }
        const asp = syl.stress !== 0 && syl.onset.length === 1 && /^[ptk]$/.test(syl.onset[0]) && syl.coda.length <= 1;

        for (const c of syl.onset) {
            const key = this.vwl_to_cns[c];
            const p = this.onset[asp ? c + '_h' : c];
            let c2 = '';
            if (key) {
                for (const k of key) {
                    c2 += ToSound.get_v(v, k);
                }
            }
            syl.pfn.push(c2 + p);
        }
        syl.pfn.push(v);
        if (syl.coda.length > 0) syl.pfn.push('$');
        for (const c of syl.coda) {
            const p = this.coda[c];
            if (p) {
                syl.pfn.push(p);
            }
        }
    }

    conv(src) {
        const ret = [];
        let syl = new Syllable();
        let prev_syl = null;

        for (const m of src.matchAll(/ |-|1|2|axr|ax|ah|ao|ae|aw|ay|aa|b|ch|dh|d|ey|eh|er|f|g|h|iy|ix|ih|jh|k|l|m|nx|ng|n|ow|oy|p|q|r|sh|s|th|t|ux|uw|uh|v|wh|w|y|zh|z/gi)) {
            const key = m[0];

            if (key === '1' || key === '2') {
                syl.stress = key === '1' ? 1 : 2;
                continue;
            }
            if (key === ' ' || key === '-') {
                if (!syl.is_empty()) {
                    if (key === ' ' && syl.amp === '') {
                        syl.amp = '%8 A8';
                    }
                    this.#fix_syl(syl);
                    ret.push(syl);
                    if (key === ' ') prev_syl = null;
                    syl = new Syllable();
                }
                if (key === ' ') ret.push(' .');
                continue;
            }

            const ch = key.toLowerCase();
            if (syl.push(ch)) {
                if (prev_syl === null) {
                    syl.amp = '10 A %8 A8';
                    prev_syl = syl;
                }
            }
        }
        if (!syl.is_empty()) {
            if (syl.amp === '') syl.amp = '%8 A8';
            this.#fix_syl(syl);
            ret.push(syl);
        }
        return ret.map(m => m.toString());
    }
}
