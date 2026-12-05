import { SAMPLING_RATE } from '../lib/vsynth.js';

export class SpeechNote
{
    static MARGIN = 16;
    static SCALE = 1 / 48;
    static F_NONE = {
        vowel: null,
        val: {
            f:-1, e:-1, o:-1, v:-1,
            L:-1, r:-1, a:-1, s:-1, n:-1, c:-1,
        }
    };

    static #svg(name, attr, content) {
        const e = document.createElementNS('http://www.w3.org/2000/svg', name);
        if (attr) {
            for (const k in attr) {
                e.setAttribute(k, attr[k]);
            }
        }
        if (content) {
            e.textContent = content;
        }
        return e;
    }

    constructor(list, curve_type) {
        this.chunk_list = [];
        this.t_list = [];
        this.p_list = [];
        this.ipa_list = [];

        const fmt_list = [];
        let chunk_pos = 0;
        let p_sublist = [];

        for (const item of list) {
            const chunk_len = SAMPLING_RATE * 60 / item.speed;
            let ck_len = 0;
            let fmt = {v:1};
            let prev_p = null;
            let prev_fmt = null;
            let cur_p = 0;
            let offset = 0;
            let nucles = 0;

            for (const c of item.pfn) {
                if (c.cmd === 'chunk') {
                    chunk_pos += ck_len;
                    if (c.len > 0) {
                        offset = c.head;
                        ck_len = chunk_len;
                        nucles = chunk_len - c.head - c.tail;
                        if (nucles < chunk_len / 3) {
                            nucles = chunk_len / 3;
                            ck_len = nucles + c.head + c.tail;
                        }
                        this.chunk_list.push({pos:chunk_pos, len:ck_len});
                        if (c.val !== '') this.t_list.push({pos:chunk_pos + ck_len / 2, val:c.val});
                    }
                } else if (c.cmd === 'bound') {
                    offset = 0;
                    nucles = chunk_len;
                } else {
                    const pos = chunk_pos + offset + c.fwd * nucles + c.off;
                    if (c.cmd === 'fmt' || c.cmd === 'v') {
                        if (c.cmd === 'fmt') {
                            fmt = {...c.val, v:fmt.v};
                        } else {
                            fmt = {...fmt};
                            fmt.v = c.val;
                        }
                        const vowel = c.off === 0 && c.fwd < 1 && SpeechNote.#is_vowel(fmt);
                        if (prev_fmt && prev_fmt.pos === pos) {
                            prev_fmt.val = fmt;
                            prev_fmt.vowel = vowel;
                        } else if (!prev_fmt || prev_fmt.vowel !== vowel || !SpeechNote.#eq(fmt, prev_fmt.val)) {
                            prev_fmt = {pos:pos, val:fmt, vowel:vowel};
                            fmt_list.push(prev_fmt);
                        }
                    } else {
                        if (c.cmd === 'A') {
                            if (c.term === 1) {
                                if (p_sublist.at(-1).pos !== pos) p_sublist.push({pos:pos, val:cur_p});
                                if (p_sublist.length >= 2) this.p_list.push(p_sublist);
                                if (p_sublist.length > 0) p_sublist = [];
                                prev_fmt = null;
                            } else if (c.term === 0) {
                                prev_p = {pos:pos, val:0};
                                p_sublist.push(prev_p);
                            }
                        }
                        if (c.cmd === curve_type) {
                            if (prev_p) {
                                prev_p.val = c.val;
                                if (prev_p.pos !== pos) {
                                    p_sublist.push({pos:pos, val:c.val});
                                }
                                prev_p = null;
                            } else {
                                p_sublist.push({pos:pos, val:c.val});
                            }
                            cur_p = c.val;
                        }
                    }
                }
            }
            if (p_sublist.length > 0) {
                if (p_sublist.at(-1).pos !== chunk_pos) p_sublist.push({pos:chunk_pos, val:cur_p});
                if (p_sublist.length >= 2) this.p_list.push(p_sublist);
                p_sublist = [];
            }
        }
        for (let i = 0; i < fmt_list.length; i++) {
            const f = fmt_list[i];
            const f1 = i < fmt_list.length - 1 ? fmt_list[i + 1] : SpeechNote.F_NONE;
            if (!f.vowel && f1.vowel && SpeechNote.#eq(f.val, f1.val)) {
                const c = SpeechNote.#get_glottal(f.val);
                this.ipa_list.push({pos:f.pos, val:c});
            } else if (!f.vowel && !f1.vowel && SpeechNote.#is_flap(f.val, f1.val)) {
                const c = SpeechNote.#get_flap(f.val);
                this.ipa_list.push({pos:f.pos, val:c});
                i++;
            } else {
                const c = f.vowel ? SpeechNote.#get_vowel(f.val) : SpeechNote.#get_consonant(f.val);
                this.ipa_list.push({pos:f.pos, val:c});
            }
        }
        this.total_ticks = chunk_pos;
    }
    static #is_vowel(f) {
        return f.f <= 1.0 &&
            f.n <= 0.7 &&
            f.a <= 0.2 &&
            f.s <= 0.2 &&
            f.c <= 0.2;
    }
    static #is_flap(f, f1) {
        if (SpeechNote.#eq_except_c(f, f1)) {
            if (f.c >= 0.3 && f1.c < 0.1) return true;
        }
        return false;
    }
    static #eq(f1, f2) {
        return Math.abs(f1.f - f2.f) < 0.1 &&
            Math.abs(f1.e - f2.e) < 0.1 &&
            Math.abs(f1.o - f2.o) < 0.1 &&
            Math.abs(f1.L - f2.L) < 0.1 &&
            Math.abs(f1.r - f2.r) < 0.1 &&
            Math.abs(f1.a - f2.a) < 0.1 &&
            Math.abs(f1.s - f2.s) < 0.1 &&
            Math.abs(f1.n - f2.n) < 0.1 &&
            Math.abs(f1.c - f2.c) < 0.1;
    }
    static #eq_except_c(f1, f2) {
        return Math.abs(f1.f - f2.f) < 0.1 &&
            Math.abs(f1.e - f2.e) < 0.1 &&
            Math.abs(f1.o - f2.o) < 0.1 &&
            Math.abs(f1.L - f2.L) < 0.1 &&
            Math.abs(f1.r - f2.r) < 0.1 &&
            Math.abs(f1.a - f2.a) < 0.1 &&
            Math.abs(f1.s - f2.s) < 0.1 &&
            Math.abs(f1.n - f2.n) < 0.1;
    }
    static #get_glottal(fmt) {
        if (fmt.v < 0.5) return 'h';
        if (fmt.v < 0.75) return 'ɦ';
        if (fmt.v < 1.25) return '';
        if (fmt.v < 1.75) return 'ʔ̞';
        return 'ʔ';
    }
    static #get_flap(fmt) {
        let c;
        const r = fmt.r >= 0.5;
        if (fmt.L > 0.75) { // blb/lbd
            c = 'ⱱ̟';
            if (fmt.v < 0.3) c += "\u0325";
        } else if (fmt.f > 1.5) { // alv
            c = r ? 'ɽ' : 'ɾ';
            if (fmt.v < 0.3) c += "\u0325";
        } else if (fmt.f > 0.5) { // pal
            c = fmt.v < 0.5 ? 'c̆' : 'ɟ̆';
        } else if (fmt.o < 0.5) { // vel ?
            c = fmt.v < 0.5 ? 'k̆' : 'ɡ̆';
        } else { // uvl
            c = fmt.v < 0.5 ? 'q̆' : 'ɢ̆';
        }
        return c;
    }
    static #get_consonant(fmt) {
        let c;
        const r = fmt.r >= 0.5;
        if (fmt.L > 0.75) { // blb/lbd
            if (fmt.n > 0.8) {
                c = 'm';
                if (fmt.v < 0.3) c += "\u0325";
            } else if (fmt.c > 0.8) {
                c = fmt.v >= 0.5 ? 'b' : 'p';
            } else if (fmt.c > 0.2) {
                c = fmt.v >= 0.5 ? 'v' : 'f';
            } else {
                c = 'β̞';
                if (fmt.v < 0.3) c += "\u0325";
            }
        } else if (fmt.f > 1.5) { // alv
            if (fmt.n > 0.8) {
                c = r ? 'ɳ' : 'n';
                if (fmt.v < 0.3) c += "\u0325";
            } else if (fmt.c > 0.8) {
                c = fmt.v >= 0.5 ? (r ? 'ɖ' : 'd') : (r ? 'ʈ' : 't');
            } else if (fmt.c > 0.2) {
                c = fmt.v >= 0.5 ? (r ? 'ʐ' : 'z') : (r ? 'ʂ' : 's');
            } else {
                if (fmt.a >= 0.5) {
                    c = r ? 'ɭ' : 'l';
                } else {
                    c = r ? 'ɻ' : 'ɹ';
                }
                if (fmt.v < 0.3) c += "\u0325";
            }
        } else if (fmt.f > 0.5) { // pal
            if (fmt.n > 0.8) {
                c = 'ɲ';
                if (fmt.v < 0.3) c += "\u0325";
            } else if (fmt.c > 0.8) {
                c = fmt.v >= 0.5 ? 'ɟ' : 'c';
            } else if (fmt.c > 0.2) {
                c = fmt.v >= 0.5 ? 'ʝ' : 'ç';
            } else {
                c = fmt.a >= 0.5 ? 'ʎ' : 'j';
                if (fmt.v < 0.3) c += "\u0325";
            }
        } else if (fmt.o < 0.5) { // vel
            if (fmt.n > 0.8) {
                c = 'ŋ';
                if (fmt.v < 0.3) c += "\u0325";
            } else if (fmt.c > 0.8) {
                c = fmt.v >= 0.5 ? 'g' : 'k';
            } else if (fmt.c > 0.2) {
                c = fmt.v >= 0.5 ? 'ɣ' : 'x';
            } else {
                c = fmt.a >= 0.5 ? 'ʟ' : 'ɰ';
                if (fmt.v < 0.3) c += "\u0325";
            }
            if (fmt.e > 0.5) {
                c += "ʲ";
            }
        } else { // uvl
            if (fmt.n > 0.8) {
                c = 'ɴ';
                if (fmt.v < 0.3) c += "\u0325";
            } else if (fmt.c > 0.8) {
                c = fmt.v >= 0.5 ? 'ɢ' : 'q';
            } else if (fmt.c > 0.2) {
                c = fmt.v >= 0.5 ? 'χ' : 'x';
            } else {
                c = fmt.v >= 0.5 ? 'ʁ̞' : 'χ˕';
            }
            if (fmt.e > 0.5) {
                c += "ʲ";
            }
        }
        return c;
    }
    static #get_vowel(fmt) {
        if (fmt.v >= 1.7) {
            return 'ʔ';
        }
        let i;
        if (fmt.f > 0.6) {
            i = 0;
        } else if (fmt.f > 0.4) {
            i = 2;
        } else {
            i = 4;
        }
        if (fmt.L > 0.4) i++;
        let c;
        if (fmt.o < 0.15) {
            c = ['i', 'y', 'ɨ', 'ʉ', 'ɯ', 'u'][i];
        } else if (fmt.o < 0.35) {
            c = ['ɪ', 'ʏ', 'ɪ̈', 'ʊ̈', 'ɯ̽', 'ʊ'][i];
        } else if (fmt.o < 0.45) {
            c = ['e', 'ø', 'ɘ', 'ɵ', 'ɤ', 'o'][i];
        } else if (fmt.o < 0.55) {
            c = ['e̞', 'ø̞', 'ə', 'ɵ̞', 'ɤ̞', 'o̞'][i];
        } else if (fmt.o < 0.65) {
            c = ['ɛ', 'œ', 'ɜ', 'ɞ', 'ʌ', 'ɔ'][i];
        } else if (fmt.o < 0.85) {
            c = ['æ', 'æ̹', 'ɐ', 'ɐ̹', 'ʌ̞', 'ɔ̞'][i];
        } else {
            c = ['a', 'ɶ', 'ä', 'ɶ̈', 'ɑ', 'ɒ'][i];
        }
        if (fmt.r > 0.4) {
            c += "\u02DE"; // rzd
        }
        if (fmt.n > 0.3) {
            c += "\u0303"; // nzd
        }
        if (fmt.v < 0.3) {
            c += "\u0325"; // vls
        } else if (fmt.v < 0.7) {
            c += "\u0324"; // mrm
        } else if (fmt.v < 1.3) {
            // do nothing
        } else {
            c += "\u0330"; // crk
        }
        return c;
    }

    draw(svg) {
        svg.replaceChildren();
        this.#set_width(svg);
        this.#set_tone_curve(svg);
        this.#set_text(svg);
        return this.#set_chunk(svg);
    }
    #set_width(svg) {
        const w = this.total_ticks * SpeechNote.SCALE + SpeechNote.MARGIN * 2;
        svg.style.width = w + 'px';
        svg.viewBox.baseVal.width = w;
    }

    #set_chunk(svg) {
        const chunk = [];
        for (const c of this.chunk_list) {
            const x = c.pos * SpeechNote.SCALE + SpeechNote.MARGIN;
            const w = c.len * SpeechNote.SCALE;
            const rc = SpeechNote.#svg('rect', {'class':'note-chunk', x:x, y:0, width:w, height:220, 'data-i':chunk.length});
            svg.appendChild(rc);
            chunk.push(rc);
        }
        return chunk;
    }

    #set_text(svg) {
        for (const t of this.t_list) {
            const x = t.pos * SpeechNote.SCALE + SpeechNote.MARGIN;
            svg.appendChild(SpeechNote.#svg('text', {x:(x | 0), y:32}, t.val));
        }
        for (const ipa of this.ipa_list) {
            const x = ipa.pos * SpeechNote.SCALE + SpeechNote.MARGIN;
            svg.appendChild(SpeechNote.#svg('text', {x:(x | 0), y:180, 'class':'ipa'}, ipa.val));
        }
    }

    #set_tone_curve(svg) {
        const HEIGHT = 100;
        const BASE = 150;
        const d = [];

        for (const sublist of this.p_list) {
            let head = 'M';
            for (const p of sublist) {
                const x = p.pos * SpeechNote.SCALE + SpeechNote.MARGIN;
                const y = BASE - p.val * HEIGHT;
                d.push(head + (x | 0) + ',' + (y | 0));
                head = 'L';
            }
        }
        svg.appendChild(SpeechNote.#svg('path', {'class':'note-tone', d:d.join(' ')}));
    }
}
