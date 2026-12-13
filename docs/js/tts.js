import { PfnParser, SAMPLING_RATE, VoiceSynth } from '../lib/vsynth.js';
import { WavFile } from '../lib/misc.js';
import { SpeechNote } from './note.js';
import { speech_langs } from './lang.js';
import { create_icon, $e } from './utils.js';

class TtsItem
{
    /**
     * 
     * @param {object} voice voice porfile object
     * @param {object} obj to_json_object() created object
     */
    constructor(voice, obj) {
        this.voice = voice;
        this.lang = obj.lang;
        this.text = obj.text;
        this.phonemic = obj.phonemic;
        this.speed = obj.speed;
        this.pitch = obj.pitch;
        this.accent = obj.accent;
        this.volume = obj.volume;
        this.flutter = obj.flutter;
        this.stress = obj.stress;
        this.pfn = obj.pfn;
        const ex = speech_langs[this.lang].ext_param;
        for (const [k, prm] of ex) {
            this[k] = k in obj ? obj[k] : prm.val;
        }

        this.text_area = $e('div', null, this.get_text());
        this.elem = $e('div', {'class': 'tts-item', draggable:'true'},
            $e('div', {'class': 'tts-voice-select'}, $e('img', {width:32, height:32})),
            this.text_area,
            $e('div', {'class': 'tts-item-del'}, create_icon('x'))
        );
        this.update_icon();
    }
    update_icon() {
        this.elem.getElementsByTagName('img')[0].setAttribute('src', this.voice.icon);
    }
    begin_edit(edit_root) {
        this.text_area.textContent = '';
        this.text_area.appendChild(edit_root);
    }
    end_edit(edit_root) {
        edit_root.remove();
        this.text_area.textContent = this.get_text();
    }
    clear_text() {
        this.text = '';
        this.phonemic = '';
        this.text_area.textContent = '';
        this.pfn = [];
    }
    select() {
        this.elem.classList.add('tts-selected');
    }
    unselect() {
        this.elem.classList.remove('tts-selected');
    }
    get_index() {
        return Number.parseInt(this.elem.dataset.i);
    }
    is_selected() {
        return this.elem.classList.contains('tts-selected');
    }
    get_text() {
        return this.text !== '' ? this.text : this.phonemic;
    }
    get_lang() {
        return speech_langs[this.lang];
    }
    set_lang(lang) {
        const prev_lang = speech_langs[this.lang];
        if (prev_lang) {
            for (const [k] of prev_lang.ext_param) {
                delete this[k];
            }
        }
        this.lang = lang.tag;
        this.speed = lang.params.speed;
        this.accent = lang.params.accent;
        this.stress = lang.params.stress;
        for (const [k, prm] of lang.ext_param) {
            this[k] = prm.val;
        }
        this.clear_text();
    }
    get_pfn_params() {
        return {
            speed:this.speed,
            pitch: this.pitch + 4800,
            accent: this.accent,
            volume: Math.pow(10, this.volume * 0.1),
            flutter: this.flutter,
            stress: this.stress,
        };
    }
    to_json_object() {
        const obj = {
            voice: this.voice.name,
            lang: this.lang,
            text: this.text,
            phonemic: this.phonemic,
            speed: this.speed,
            pitch: this.pitch,
            accent: this.accent,
            volume: this.volume,
            flutter: this.flutter,
            stress: this.stress,
            pfn: this.pfn,
        };
        const ex = speech_langs[this.lang].ext_param;
        for (const [k, prm] of ex) {
            obj[k] = k in this ? this[k] : prm.val;
        }
        return obj;
    }
}
class NumberControl
{
    /**
     * Link a Number control and a Slider control.
     * @param {Element} root div element to set controls
     * @param {string} key
     * @param {{min:number, max:number, step:number, val:number, unit:string}} prm
     */
    constructor(root, key, prm) {
        this.num = $e('input', {type:'number', min:prm.min, max:prm.max, step:prm.step, value:prm.val});
        this.range = $e('input', {type:'range', min:prm.min, max:prm.max, value:prm.val});
        root.appendChild($e('div', {'class':'param-row'},
            $e('div', {'class':'param-title', 'data-res':`tts-${key}`}),
            this.num,
            $e('div', {'class':'param-unit'}, `${prm.unit}`)));
        root.appendChild($e('div', null, this.range));

        this.num.addEventListener('change', () => {
            this.range.value = this.num.value;
        });
        this.range.addEventListener('change', () => {
            this.num.value = this.range.value;
        });
    }
    /**
     * Set specified number to controls.
     * @param {number} val 
     */
    set(val) {
        const min = Number.parseInt(this.num.min);
        const max = Number.parseInt(this.num.max);
        if (val < min) {
            val = min;
        } else if (val > max) {
            val = max;
        }
        this.num.value = val;
        this.range.value = val;
    }
    /**
     * 
     * @returns {number} returns number control's value as a number.
     */
    get() {
        return Number.parseInt(this.num.value);
    }
    enable(b) {
        this.num.disabled = !b;
        this.range.disabled = !b;
    }
    show(b) {
        this.num.parentNode.style.display = b ? '' : 'none';
        this.range.parentNode.style.display = b ? '' : 'none';
    }
}
export class TtsPage
{
    /**
     * 
     * @param {DataHolder} db 
     * @param {object} voices 
     * @param {FileDialogSet} dialog 
     * @param {LanguagePage} lang 
     * @param {WavPlayer} player 
     */
    constructor(db, voices, dialog, lang, player) {
        this.db = db;
        this.voices = voices;
        this.dialog = dialog;
        this.player = player;
        this.lang = lang;
 
        this.list = document.getElementById('tts-list');
        this.sub_save = document.getElementById('sub-save-proj');
        const sub_open = document.getElementById('sub-open-proj');
        const sub_save_as = document.getElementById('sub-save-as');
        const sub_manage = document.getElementById('sub-manage-proj');
        this.sub_undo = document.getElementById('sub-undo');
        this.sub_redo = document.getElementById('sub-redo');
        this.filename_area = document.getElementById('filename');
        const template = document.getElementById('tts-editor-template').content;
        this.edit_root = template.getElementById('tts-editor');
        this.edit_text = template.getElementById('tts-text-src');
        this.edit_phonemic = template.getElementById('tts-text-phonemic');
        this.parameter_node = document.getElementById('tts-parameter-synth');
        this.parameter_ex_node = document.getElementById('tts-parameter-pfn');
        this.tts_language = document.getElementById('tts-language');
        this.play_mark = document.getElementById('tts-play-mark');
        this.stop_mark = document.getElementById('tts-stop-mark');
        this.pfn_edit = document.getElementById('tts-pfn-edit');
        this.pfn_update_button = document.getElementById('tts-pfn-update');
        this.note_svg = document.getElementById('tts-note-svg');
        this.item_append = document.getElementById('tts-item-add');
        this.parameter = document.getElementById('tts-parameter');
        this.voice_select = document.getElementById('tts-voice-select');
        this.play_button = document.getElementById('tts-play-stop');
        this.wavefile_button = document.getElementById('tts-wav-download');
        this.wavefiles_button = document.getElementById('tts-wavs-download');

        this.items = [];
        this.editing_item = null;
        this.selecting_item = null;
        this.selected_pfn = -1;
        this.svg_chunk_list = [];
        this.undo_list = [];
        this.undo_cursor = 0;
        this.saved_pos = 0;
        this.prev_speech_lang = '';
        this.pfn_edit.value = '';
        this.pfn_edit.disabled = true;
        this.pfn_update_button.disabled = true;
        this.refresh_icon = false;
        this.last_select = null;
        this.last_click_item = null;
        this.filename = '';
        this.shiftkey = false;
        this.ctrlkey = false;
        this.text_changed = false;
        this.is_page_showing = false;

        this.param_ctrl = null;
        this.param_ext = null;

        this.#init_language(lang.get_speech_lang());

        this.sub_undo.addEventListener('click', () => {
            this.undo();
        });
        this.sub_redo.addEventListener('click', () => {
            this.redo();
        });

        this.item_append.addEventListener('click', async () => {
            for (const it of this.items) {
                it.unselect();
            }
            const new_item = new TtsItem(this.voices[0], this.#get_new_item_params());
            this.#add_item(new_item);
            this.push_undo({type:'del', i:this.items.length - 1});
            new_item.select();
            this.#begin_edit(new_item);
        });

        this.edit_text.addEventListener('change', () => {
            const item = this.editing_item;
            if (!this.text_changed) {
                this.push_undo({type:'text', i:item.get_index(), v:item.to_json_object()});
                this.text_changed = true;
            }
            item.text = this.edit_text.value.normalize('NFKC');
            this.edit_text.value = item.text;
            const converter = this.editing_item.get_lang().to_phonemic;
            item.phonemic = converter.conv(this.edit_text.value);
            this.edit_phonemic.value = item.phonemic;
            this.#set_pfn(item);
            this.#set_note();
            this.#enable_player_buttons();
        });
        this.edit_text.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                this.edit_phonemic.focus();
                this.#enable_player_buttons();
            } else if (e.key === 'Escape') {
                this.#end_edit();
            }
        });
        this.edit_phonemic.addEventListener('change', () => {
            const item = this.editing_item;
            if (!this.text_changed) {
                this.push_undo({type:'text', i:item.get_index(), v:item.to_json_object()});
                this.text_changed = true;
            }
            item.phonemic = this.edit_phonemic.value.replaceAll(/[^ -~]/g, '');
            this.#set_pfn(item);
            this.#set_note();
            this.#enable_player_buttons();
        });
        this.edit_phonemic.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                this.edit_text.focus(); // fire change event
                this.#enter_line_done();
                this.#enable_player_buttons();
            } else if (e.key === 'Escape') {
                this.#end_edit();
            }
        });
        this.pfn_update_button.addEventListener('click', () => {
            const item = this.selecting_item;
            if (item !== null && this.selected_pfn !== -1) {
                this.push_undo({type:'text', i:item.get_index(), v:item.to_json_object()});
                this.text_changed = false;
                item.pfn[this.selected_pfn] = this.pfn_edit.value;
                this.#set_note_main([item], true);
            }
        });
        this.note_svg.addEventListener('click', e => {
            if (this.selecting_item === null || this.player.is_playing) return;
            const t = e.target.closest('rect');
            if (t === null) return;

            this.selected_pfn = -1;
            for (const c2 of this.svg_chunk_list) {
                if (c2 === t && !c2.classList.contains('note-chunk-selected')) {
                    c2.classList.add('note-chunk-selected');
                    this.selected_pfn = Number.parseInt(t.dataset.i);
                } else {
                    c2.classList.remove('note-chunk-selected');
                }
            }
            this.#update_pfn_edit();
        });
        this.parameter_node.addEventListener('change', () => {
            const item = this.selecting_item;
            if (item !== null) {
                this.push_undo({type:'parameter', i:item.get_index(), v:item.to_json_object()});
                item.lang = this.tts_language.value;
                for (const k in this.param_ctrl) {
                    item[k] = this.param_ctrl[k].get();
                }
            }
        });
        this.tts_language.addEventListener('change', async () => {
            const item = this.selecting_item;
            const ln = speech_langs[this.tts_language.value];
            if (!ln.is_loaded()) {
                await ln.load(this.db);
            }
            if (item !== null) {
                this.push_undo({type:'text', i:item.get_index(), v:item.to_json_object()});
                item.set_lang(ln);
                this.#set_parameters(item);
                this.#set_note();
            }
        });
        document.getElementById('tts-parameter-pfn').addEventListener('change', () => {
            const item = this.selecting_item;
            if (item !== null) {
                this.push_undo({type:'text', i:item.get_index(), v:item.to_json_object()});
                for (const k in this.param_ext) {
                    item[k] = this.param_ext[k].get();
                }
                this.#set_pfn(item);
                this.#set_note();
            }
        });
        this.list.addEventListener('click', e => {
            let elem;
            if (e.currentTarget === e.target) {
                this.#end_edit();
            } else if ((elem = e.target.closest('.tts-voice-select')) !== null) {
                const idx = Number.parseInt(elem.parentNode.dataset.i);
                const item = this.items[idx];
                this.#create_voice_select(item);
                this.last_click_item = item;
                this.voice_select.showPopover({source: item.elem});
            } else if ((elem = e.target.closest('.tts-item-del')) !== null) {
                this.#end_edit();

                const idx = Number.parseInt(elem.parentNode.dataset.i);
                this.push_undo({type:'add', i:idx, v:this.items[idx].to_json_object()});
                this.#del_item(idx);
            } else if ((elem = e.target.closest('.tts-item')) !== null) {
                this.#onclick_item(Number.parseInt(elem.dataset.i));
            }
        });
        this.voice_select.addEventListener('click', e => {
            const elem = e.target.closest('.tss-voice-select-item');
            if (elem !== null) {
                const idx = Number.parseInt(elem.dataset.i);
                this.push_undo({type:'voice', i:this.last_click_item.get_index(), v:this.last_click_item.voice.name});
                this.text_changed = false;
                this.last_click_item.voice = this.voices[idx];
                this.last_click_item.update_icon();
                this.voice_select.hidePopover();
                this.last_click_item = null;
            }
        });
        this.list.addEventListener('dragstart', e => {
            const elem = e.target.closest('.tts-item');
            if (elem !== null) {
                e.dataTransfer.items.clear();
                e.dataTransfer.items.add(elem.dataset.i, 'text/plain');
            }
        });
        this.list.addEventListener('dragenter', e => {
            e.preventDefault();
        });
        this.list.addEventListener('dragover', e => {
            e.preventDefault();
        });
        this.list.addEventListener('drop', e => {
            const elem = e.target.closest('.tts-item');
            if (elem !== null) {
                const data = e.dataTransfer.getData('text/plain');
                if (data !== null) {
                    const src = Number.parseInt(data);
                    const dst = Number.parseInt(elem.dataset.i);
                    this.#swap_item(src, dst);
                    this.push_undo({type:'swap', src:dst, dst:src});
                }
            }
        });
        this.play_button.addEventListener('click', () => {
            if (this.player.is_playing) {
                this.player.stop();
            } else {
                this.#play_sound();
            }
        });
        this.wavefile_button.addEventListener('click', () => {
            this.#wavfile_download();
        });
        this.wavefiles_button.addEventListener('click', () => {
            this.#wavfile_download_list();
        });
        sub_open.addEventListener('click', async () => {
            const list = await this.db.get_all_projects();
            const f = await this.dialog.select_project(list, false);
            if (f !== null) {
                for (const pj of list) {
                    if (pj.name === f) {
                        this.#set_filename(f);
                        await this.#load_json_object(pj.value);
                        this.clear_undo();
                        break;
                    }
                }
            }
        });
        this.sub_save.addEventListener('click', () => {
            if (this.filename !== '') {
                this.db.save_project(this.filename, this.#save_json_object());
                this.saved_pos = this.undo_cursor;
                this.#update_undo_button();
            } else {
                sub_save_as.click();
            }
        });
        sub_save_as.addEventListener('click', async () => {
            const list = await this.db.get_all_projects();
            const f = await this.dialog.select_project(list, true);
            if (f !== null) {
                this.#set_filename(f);
                this.db.save_project(f, this.#save_json_object());
                this.saved_pos = this.undo_cursor;
                this.#update_undo_button();
            }
        });
        sub_manage.addEventListener('click', async () => {
            const list = await this.db.get_all_projects();
            this.dialog.manage_project(list, this.db);
        });
        document.body.addEventListener('keydown', e => {
            if (!this.is_page_showing) return;

            switch (e.code) {
            case 'ShiftLeft': case 'ShiftRight':
                this.shiftkey = true;
                break;
            case 'ControlLeft': case 'ControlRight':
                this.ctrlkey = true;
                break;
            case 'Escape':
                this.#end_edit();
                break;
            case 'KeyZ':
                if (this.ctrlkey && this.editing_item === null) this.undo();
                break;
            case 'KeyY':
                if (this.ctrlkey && this.editing_item === null) this.redo();
                break;
            }
        });
        document.body.addEventListener('keyup', e => {
            switch (e.code) {
            case 'ShiftLeft': case 'ShiftRight':
                this.shiftkey = false;
                break;
            case 'ControlLeft': case 'ControlRight':
                this.ctrlkey = false;
                break;
            }
        });
    }

    #init_language(speech_lang) {
        for (const lang_tag in speech_langs) {
            const lang = speech_langs[lang_tag];
            this.tts_language.appendChild($e('option', {'data-res':lang.tag, value:lang.tag}));
        }
        this.tts_language.value = speech_lang.tag;
        this.lang.update_node(this.tts_language);
    }

    #set_filename(name) {
        this.filename = name;
        this.filename_area.textContent = (name === '' ? '' : ': ' + name);
    }

    initialize() {
        const lang = speech_langs[this.tts_language.value];
        this.param_ctrl = {
            speed: new NumberControl(this.parameter_node, 'speed', {min:60, max:900, step:10, val:lang.params.speed, unit:'syl/min'}),
            pitch: new NumberControl(this.parameter_node, 'pitch', {min:-2400, max:2400, step:100, val:0, unit:'cents'}),
            accent: new NumberControl(this.parameter_node, 'accent', {min:0, max:1200, step:20, val:lang.params.accent, unit:'cents'}),
            volume: new NumberControl(this.parameter_node, 'volume', {min:-20, max:0, step:1, val:0, unit:'dB'}),
            flutter: new NumberControl(this.parameter_node, 'flutter', {min:0, max:256, step:8, val:32, unit:'/ 256'}),
            stress: new NumberControl(this.parameter_node, 'stress-time', {min:0, max:10, step:1, val:lang.params.accent, unit:'/ 10'}),
        };
        this.lang.update_node(this.parameter_node);
        this.#update_parameter_ex();
        this.stop_mark.style.display = 'none';
        this.#enable_player_buttons();
        this.#update_undo_button();
        this.#set_filename('');
    }

    #update_parameter_ex() {
        const tag = this.tts_language.value;
        if (tag === this.prev_speech_lang) return;

        this.parameter_ex_node.replaceChildren();
        this.param_ext = {};
        const lang = speech_langs[tag];
        const b = this.selecting_item !== null;
        for (const [k, prm] of lang.ext_param) {
            const nc = new NumberControl(this.parameter_ex_node, k, prm);
            if (!b) nc.enable(false);
            this.param_ext[k] = nc;
        }
        this.param_ctrl.stress.show(lang.params.stress !== 0);
        this.prev_speech_lang = tag;
        this.lang.update_node(this.parameter_ex_node);
    }

    /**
     * Get selected items array.
     * @returns {TtsItem[]} selected rows.
     */
    get_selected_items() {
        const ret = [];
        for (const item of this.items) {
            if (item.is_selected()) {
                ret.push(item);
            }
        }
        return ret;
    }
    /**
     * Get selected items except empty item.
     * @returns {TtsItem[]} selected rows except empty.
     */
    get_selected_contain_items() {
        const ret = [];
        for (const item of this.items) {
            if (item.is_selected() && item.pfn.length > 0) {
                ret.push(item);
            }
        }
        return ret;
    }
    show() {
        this.is_page_showing = true;
        if (this.refresh_icon) {
            for (const item of this.items) {
                if (this.voices.indexOf(item.voice) < 0) {
                    // not exist
                    item.voice = this.voices[0];
                }
                item.update_icon();
            }
            this.refresh_icon = false;
        }
    }
    hide() {
        this.is_page_showing = false;
        this.#end_edit();
    }
    undo() {
        if (this.undo_cursor > 0) {
            this.undo_cursor--;
            this.exec_undo();
            this.#update_undo_button();
        }
    }
    redo() {
        if (this.undo_cursor < this.undo_list.length) {
            this.exec_undo();
            this.undo_cursor++;
            this.#update_undo_button();
        }
    }

    /**
     * Delete items preceding the undo_cursor, and push undo item.
     * @param {object} p Undo item
     * @returns {void}
     */
    push_undo(p) {
        if (this.undo_cursor > 0 && this.undo_cursor !== this.saved_pos) {
            const prev = this.undo_list[this.undo_cursor - 1];
            if (prev.type === 'parameter' && p.type === 'parameter') return;
        }
        if (this.undo_cursor < this.undo_list.length) {
            this.undo_list.splice(this.undo_cursor);
        }
        this.undo_list.push(p);
        this.undo_cursor = this.undo_list.length;
        this.#update_undo_button();
    }
    /**
     * Apply undo at undo_cursor and reverse item (e.g. add -> del).
     * This function do not move undo_cursor.
     */
    exec_undo() {
        const p = this.undo_list[this.undo_cursor];
        let p2 = null;
        switch (p.type) {
        case 'add':
            p2 = {type:'del', i:p.i};
            this.#add_item_at(new TtsItem(this.#find_voice_by_name(p.v.voice), p.v), p.i);
            break;
        case 'swap':
            p2 = {type:'swap', src:p.dst, dst:p.src};
            this.#swap_item(p.src, p.dst);
            break;
        case 'del':
            p2 = {type:'add', i:p.i, v:this.items[p.i].to_json_object()};
            this.#del_item(p.i);
            break;
        case 'parameter':
        case 'text':
            p2 = {type:p.type, i:p.i, v:this.items[p.i].to_json_object()};
            this.#set_item_at(new TtsItem(this.#find_voice_by_name(p.v.voice), p.v), p.i);
            break;
        case 'voice':
            p2 = {type:'voice', i:p.i, v:this.items[p.i].voice.name};
            this.items[p.i].voice = this.#find_voice_by_name(p.v);
            this.items[p.i].update_icon();
            break;
        }
        if (p2 !== null) this.undo_list[this.undo_cursor] = p2;
    }
    clear_undo() {
        this.undo_list = [];
        this.undo_cursor = 0;
        this.saved_pos = 0;
        this.#update_undo_button();
    }
    #update_undo_button() {
        this.sub_undo.disabled = this.undo_cursor === 0;
        this.sub_redo.disabled = this.undo_cursor >= this.undo_list.length;
        this.sub_save.disabled = this.saved_pos === this.undo_cursor;
    }

    #add_item(item) {
        this.lang.update_node(item.elem);
        item.elem.dataset.i = this.items.length;
        this.items.push(item);
        this.list.insertBefore(item.elem, this.item_append);
    }
    #add_item_at(item, idx) {
        this.lang.update_node(item.elem);
        this.items.splice(idx, 0, item);
        this.list.insertBefore(item.elem, this.list.childNodes[idx]);
        this.#renumber();
    }
    #swap_item(src, dst) {
        if (src < dst) {
            const s1 = this.items.splice(src, 1);
            this.items.splice(dst, 0, s1[0]);
            this.list.insertBefore(this.list.childNodes[src], this.list.childNodes[dst].nextSibling);
            this.#renumber();
        } else if (src > dst) {
            const s1 = this.items.splice(src, 1);
            this.items.splice(dst, 0, s1[0]);
            this.list.insertBefore(this.list.childNodes[src], this.list.childNodes[dst]);
            this.#renumber();
        }
    }
    #set_item_at(item, idx) {
        this.lang.update_node(item.elem);
        if (this.items[idx].is_selected()) {
            item.select();
        }
        item.elem.dataset.i = idx;
        this.items[idx] = item;
        const n = this.list.childNodes[idx];
        this.list.insertBefore(item.elem, n);
        n.remove();
        this.#set_note();
        this.#enable_player_buttons();
    }
    #del_item(idx) {
        this.items[idx].elem.remove();
        this.items.splice(idx, 1);
        this.last_select = null;
        this.#set_note();
        this.#renumber();
        this.#enable_player_buttons();
    }
    #onclick_item(idx) {
        const item = this.items[idx];
        if (this.shiftkey && this.last_select) {
            // range select
            let idx2 = this.last_select.get_index();
            if (idx > idx2) {
                const tmp = idx;
                idx = idx2;
                idx2 = tmp;
            }
            for (let i = 0; i < this.items.length; i++) {
                if (i >= idx && i <= idx2) {
                    this.items[i].select();
                } else {
                    this.items[i].unselect();
                }
            }
            this.#end_edit();
            this.#set_note();
        } else if (this.ctrlkey) {
            if (item.is_selected()) {
                item.unselect();
            } else {
                item.select();
            }
            this.#end_edit();
            this.#set_note();
            this.last_select = item;
        } else if (item !== this.editing_item) {
            if (item === this.selecting_item) {
                this.#begin_edit(item);
            } else {
                for (const it of this.items) {
                    if (it === item) {
                        it.select();
                    } else {
                        it.unselect();
                    }
                }
                this.#end_edit();
                this.#set_note();
            }
            this.last_select = item;
        }
        this.#enable_player_buttons();
    }
    #enable_player_buttons() {
        let count = 0;
        this.selecting_item = null;
        for (const item of this.items) {
            if (item.is_selected()) {
                if (item.pfn.length > 0) count++;
                this.selecting_item = item;
            }
        }
        if (count > 0) {
            this.play_button.classList.add('enabled');
            this.wavefile_button.classList.add('enabled');
        } else {
            this.play_button.classList.remove('enabled');
            this.wavefile_button.classList.remove('enabled');
        }
        if (count > 1) {
            this.wavefiles_button.classList.add('enabled');
            this.selecting_item = null;
        } else {
            this.wavefiles_button.classList.remove('enabled');
        }
        this.#set_parameters(this.selecting_item);
    }
    #update_pfn_edit() {
        if (this.selected_pfn !== -1) {
            this.pfn_edit.disabled = false;
            this.pfn_edit.value = this.selecting_item.pfn[this.selected_pfn];
            this.pfn_update_button.disabled = false;
        } else {
            this.pfn_edit.disabled = true;
            this.pfn_edit.value = '';
            this.pfn_update_button.disabled = true;
        }
    }
    #set_parameters(item) {
        const b = item !== null;
        for (const k in this.param_ctrl) {
            this.param_ctrl[k].enable(b);
        }
        for (const k in this.param_ext) {
            this.param_ext[k].enable(b);
        }
        this.tts_language.disabled = !b;
        if (item !== null) {
            for (const k in this.param_ctrl) {
                this.param_ctrl[k].set(item[k]);
            }
            for (const k in this.param_ext) {
                this.param_ext[k].set(item[k]);
            }
            this.tts_language.value = item.lang;
            this.#update_parameter_ex();
        }
    }
    #begin_edit(item) {
        this.#end_edit();
        if (item === null) return;

        this.last_selected = item;
        this.editing_item = item;
        this.selecting_item = item;
        this.edit_text.value = item.text;
        this.edit_phonemic.value = item.phonemic;
        item.begin_edit(this.edit_root);
        this.#set_parameters(item);
        this.edit_text.focus();
        this.edit_text.select();
        item.elem.removeAttribute('draggable');
        this.#set_note();
    }
    #end_edit() {
        this.text_changed = false;
        const item = this.editing_item;
        if (item === null) return;
        item.end_edit(this.edit_root);
        item.elem.setAttribute('draggable', 'true');
        this.editing_item = null;
    }
    #set_pfn(item) {
        if (item === null) return;
        try {
            const lang = speech_langs[item.lang];
            const opt = {};
            for (const [k, prm] of lang.ext_param) {
                opt[k] = item[k] ?? prm.val;
            }
            const c = new lang.ToSound(opt);
            item.pfn = c.conv(item.phonemic);
        } catch (e) {
            console.log(e);
        }
    }
    #set_note() {
        this.#set_note_main(this.get_selected_items(), false);
    }
    #set_note_main(items, keep) {
        const list = [];
        for (const item of items) {
            const pfn = PfnParser.parse(item.pfn, 0, null);
            const lang = speech_langs[item.lang];
            list.push({lang:lang.tag, speed:lang.params.speed, pfn});
        }
        const note = new SpeechNote(list, 'p');
        this.svg_chunk_list = note.draw(this.note_svg);
        if (keep) {
            for (const ch of this.svg_chunk_list) {
                if (this.selected_pfn === Number.parseInt(ch.dataset.i)) {
                    ch.classList.add('note-chunk-selected');
                }
            }
        } else {
            this.selected_pfn = -1;
            this.pfn_edit.disabled = true;
            this.pfn_edit.value = '';
            this.pfn_update_button.disabled = true;
        }
    }
    #get_new_item_params() {
        const obj = {
            lang: this.tts_language.value,
            text: '',
            phonemic: '',
            pfn: [],
        };
        for (const k in this.param_ctrl) {
            obj[k] = this.param_ctrl[k].get();
        }
        for (const k in this.param_ext) {
            obj[k] = this.param_ext[k].get();
        }
        return obj;
    }
    #enter_line_done() {
        const item = this.editing_item;
        const idx = item.get_index();
        if (idx === this.items.length - 1) {
            this.#add_item(new TtsItem(this.voices[0], this.#get_new_item_params()));
            this.push_undo({type:'del', i:this.items.length - 1});
        }
        if (idx < this.items.length - 1) {
            item.unselect();
            this.items[idx + 1].select();
            this.#begin_edit(this.items[idx + 1]);
        }
    }
    #renumber() {
        let i = 0;
        for (const item of this.items) {
            item.elem.dataset.i = i;
            i++;
        }
    }
    #create_voice_select(item) {
        this.voice_select.replaceChildren();
        for (let i = 0; i < this.voices.length; i++) {
            const voice = this.voices[i];
            const v_item = $e('div', {'class':'tss-voice-select-item', 'data-i':i});
            v_item.appendChild($e('img', {src:voice.icon, alt:'', width:32, height:32}));
            v_item.appendChild($e('div', {class:'tss-voice-select-name'}, voice.name));
            if (item.voice === voice) {
                v_item.classList.add('tts-voice-selected');
            }
            this.voice_select.appendChild(v_item);
        }
    }
    #play_sound() {
        const sel_items = this.get_selected_contain_items();
        if (sel_items.length === 0) return;

        this.play_mark.style.display = 'none';
        this.stop_mark.style.display = '';
        for (const c2 of this.svg_chunk_list) {
            c2.classList.remove('note-chunk-selected');
        }
        this.selected_pfn = -1;
        this.#update_pfn_edit();

        const last_chunks = [];
        const scroll_area = document.getElementById('tts-note');
        let stopped = false;
        let next_time = 0;
        let i_pfn = -1;
        function set_chunk_hilight(self) {
            if (i_pfn >= 0 && i_pfn < self.svg_chunk_list.length) {
                self.svg_chunk_list[i_pfn].classList.remove('note-chunk-selected');
            }
            const c = last_chunks.shift();
            if (c && !stopped) {
                i_pfn++;
                const rc = self.svg_chunk_list[i_pfn];
                rc.classList.add('note-chunk-selected');
                const left = rc.x.baseVal.value
                if (scroll_area.scrollLeft < left - scroll_area.clientWidth * 2 / 3) {
                    scroll_area.scrollLeft = left;
                }
                next_time += c.len / SAMPLING_RATE;
                const wait = next_time - self.player.get_current_time();
                window.setTimeout(() => set_chunk_hilight(self), wait * 1000)
            }
        }

        this.player.play_seq(() => {
            const item = sel_items.shift();
            if (!item) return null;
            const synth = new VoiceSynth(item.voice, item.get_pfn_params());
            synth.add_pfn(item.pfn);
            for (const c of synth.get_chunk_list()) {
                if (c.len > 0) last_chunks.push(c);
            }
            if (!this.player.is_playing) {
                scroll_area.scrollLeft = 0;
                next_time = this.player.get_current_time();
                set_chunk_hilight(this);
            }

            const buf = new Float32Array(synth.get_remaining());
            synth.generate(buf);
            return buf;
        }).then(() => {
            stopped = true;
            this.play_mark.style.display = '';
            this.stop_mark.style.display = 'none';
            if (i_pfn >= 0 && i_pfn < this.svg_chunk_list.length) {
                this.svg_chunk_list[i_pfn].classList.remove('note-chunk-selected');
            }
        });
    }
    static #create_filename(format, n, item) {
        const a = [];
        for (const f of format) {
            switch (f) {
            case '{n}': a.push(n); break;
            case '{voice}': a.push(item.voice.name); break;
            case '{text}': a.push(item.get_text()); break;
            default: a.push(f); break;
            }
        }
        return a.join('').substring(0, 32) + '.wav';
    }
    #wavfile_download() {
        const sel_items = this.get_selected_contain_items();
        if (sel_items.length === 0) return;

        const list = [];
        let filename = '';
        for (const item of sel_items) {
            const synth = new VoiceSynth(item.voice, item.get_pfn_params());
            synth.add_pfn(item.pfn);
            list.push(synth);
            if (filename === '') {
                filename = TtsPage.#create_filename(this.db.get_filename_single(), 0, item);
            }
        }

        const wav = new WavFile(1, 1);
        this.dialog.show_download(new Blob([wav.create(list)]), filename);
    }
    #wavfile_download_list() {
        const sel_items = this.get_selected_contain_items();
        if (sel_items.length === 0) return;

        const list = [];
        for (let i = 0; i < sel_items.length; i++) {
            const item = sel_items[i];
            const synth = new VoiceSynth(item.voice, item.get_pfn_params());
            synth.add_pfn(item.pfn);
            const filename = TtsPage.#create_filename(this.db.get_filename_seq(), i + 1, item);
            const wav = new WavFile(1, 1)
            list.push([new Blob([wav.create([synth])]), filename]);
        }
        this.dialog.show_download_list(list);
    }
    #find_voice_by_name(name) {
        for (const v of this.voices) {
            if (v.name === name) return v;
        }
        return this.voices[0];
    }
    async #load_json_object(obj) {
        for (const it of this.items) {
            it.elem.remove();
        }
        this.items = [];
        if (obj) {
            for (const it of obj.items) {
                const ln = speech_langs[it.lang];
                if (!ln.is_loaded()) {
                    await ln.load(this.db);
                }
                this.#add_item(new TtsItem(this.#find_voice_by_name(it.voice), it));
            }
        }
        if (this.items.length > 0) {
            this.items[0].select();
        }
        this.#set_note();
        this.#enable_player_buttons();
        this.#update_parameter_ex();
    }
    #save_json_object() {
        const obj = {
            items: [],
        };
        for (const it of this.items) {
            obj.items.push(it.to_json_object());
        }
        return obj;
    }
}
