import { $e, get_safe_name } from './utils.js';
import { create_icon } from './utils.js';

export class FileDialogSet
{
    /**
     * 
     * @param {SpeechLang} lang 
     */
    constructor(lang) {
        this.lang = lang;

        this.dialog = document.getElementById('dialog');
        this.file_input = document.getElementById('input-file-open');
        this.upload_area = document.getElementById('dialog-upload');
        this.download_area = document.getElementById('dialog-download');
        this.filelist_area = document.getElementById('dialog-filelist');
        this.filename_area = document.getElementById('dialog-filename');
        this.filename_input = document.getElementById('dialog-filename-input');
        this.ok_button = document.getElementById('dialog-ok');
        this.cancel_button = document.getElementById('dialog-cancel');
        this.warning_message = document.getElementById('dialog-warning-message');

        this.url = null;
        this.resolve = null;
        this.result = null;
        this.on_press_ok = null;
        this.list_selectable = false;
        this.on_upload_file = null;
        this.on_file_delete = null;
        this.on_file_copy = null;

        this.dialog.addEventListener('close', () => {
            if (this.url) {
                if (this.url instanceof Array) {
                    for (const url of this.url) {
                        URL.revokeObjectURL(url);
                    }
                } else {
                    URL.revokeObjectURL(this.url);
                }
                this.url = null;
            }
            this.#hide_controls();
            if (this.resolve) {
                this.resolve(this.result);
                this.resolve = null;
            }
        });
        this.ok_button.addEventListener('click', () => {
            if (this.on_press_ok) {
                this.on_press_ok();
            }
        });
        this.cancel_button.addEventListener('click', () => {
            this.result = null;
            this.dialog.close();
        });
        this.filename_input.addEventListener('input', () => {
            this.#on_update_filename();
        });
        this.file_input.addEventListener('change', e => {
            const f = e.currentTarget.files;
            if (f.length === 1) {
                if (this.on_upload_file) this.on_upload_file(f[0]);
            }
        });
        this.filelist_area.addEventListener('click', e => {
            let item;
            if ((item = e.target.closest('.file-list-delete')) !== null) {
                if (this.on_file_delete) this.on_file_delete(item.parentNode);
            } else if ((item = e.target.closest('.file-list-copy')) !== null) {
                if (this.on_file_copy) this.on_file_copy(item.parentNode);
            } else if (this.list_selectable && (item = e.target.closest('.file-list-item')) !== null) {
                this.filename_input.value = item.dataset.name;
                this.#on_update_filename();
            }
        });
        this.upload_area.addEventListener('click', () => {
            this.file_input.click();
        });
        this.upload_area.addEventListener('dragenter', e => {
            e.preventDefault();
            e.currentTarget.classList.add('dialog-drop-active');
        });
        this.upload_area.addEventListener('dragover', e => {
            e.preventDefault();
        });
        this.upload_area.addEventListener('dragleave', e => {
            if (!e.relatedTarget || !this.upload_area.contains(e.relatedTarget)) {
                e.currentTarget.classList.remove('dialog-drop-active');
            }
        });
        this.upload_area.addEventListener('drop', e => {
            e.preventDefault();
            e.currentTarget.classList.remove('dialog-drop-active');
            const f = e.dataTransfer.files;
            if (f.length === 1) {
                const fname = f[0].name.toLocaleLowerCase();
                for (const ext of this.drop_accept) {
                    if (fname.endsWith(ext) && this.on_upload_file) {
                        this.on_upload_file(f[0]);
                        break;
                    }
                }
            }
        });
        this.#hide_controls();
    }

    #hide_controls() {
        this.ok_button.style.display = 'none';
        this.upload_area.style.display = 'none';
        this.download_area.style.display = 'none';
        this.filelist_area.style.display = 'none';
        this.filename_area.style.display = 'none';
        this.filename_input.value = '';
        this.warning_message.style.display = 'none';
        this.on_press_ok = null;
        this.on_upload_file = null;
        this.on_file_delete = null;
        this.on_file_copy = null;
        this.list_selectable = false;
    }

    #show_dialog() {
        const { promise, resolve } = Promise.withResolvers();
        this.resolve = resolve;
        this.result = null;
        this.dialog.showModal();
        return promise;
    }

    /**
     * Confirm to delete all data
     * @param {void()} callback to delete database
     * @param {boolean} fallback
     * @returns {Promise<void>}
     */
    show_delete_conform(callback, fallback) {
        this.ok_button.textContent = this.lang.res.ok;
        this.ok_button.style.display = '';
        this.ok_button.disabled = false;
        if (fallback) {
            this.dialog.setAttribute('closedby', 'none');
            this.cancel_button.style.display = 'none';
        } else {
            this.cancel_button.textContent = this.lang.res.cancel;
        }
        this.warning_message.textContent = this.lang.res[fallback ? 'confirm-delete-fallback' : 'confirm-delete-all'];
        this.warning_message.style.display = '';
        this.on_press_ok = () => {
            this.dialog.setAttribute('closedby', 'none');
            this.ok_button.disabled = true;
            this.cancel_button.disabled = true;
            this.warning_message.textContent = this.lang.res['delete-complete'];
            callback();
        };

        this.#show_dialog();
    }

    /**
     * 
     * @param {string} message 
     * @returns {Promise<boolean>} true or null
     */
    show_confirm(message) {
        this.ok_button.textContent = this.lang.res.ok;
        this.ok_button.style.display = '';
        this.ok_button.disabled = false;
        this.cancel_button.textContent = this.lang.res.cancel;
        this.warning_message.style.display = '';
        this.warning_message.textContent = message;
        this.on_press_ok = () => {
            this.result = true;
            this.dialog.close();
        };

        return this.#show_dialog();
    }

    /**
     * 
     * @param {string} filename display only
     * @param {string} filter e.g. ".txt"
     * @returns {Promise<File>}
     */
    show_upload(filename, filter) {
        this.cancel_button.textContent = this.lang.res.close;
        this.upload_area.style.display = '';
        document.getElementById('drop-filename').textContent = filename;
        this.file_input.setAttribute('accept', filter);
        this.drop_accept = filter.split(',');
        this.on_upload_file = file => {
            this.result = file;
            this.dialog.close();
        };
        return this.#show_dialog();
    }

    /**
     * 
     * @param {File} file File to download
     * @param {string} filename Default filename
     * @returns {Promise<void>}
     */
    show_download(file, filename) {
        this.cancel_button.textContent = this.lang.res.close;
        this.download_area.style.display = '';

        this.url = URL.createObjectURL(file);
        const button = document.getElementById('dialog-download-button');
        button.setAttribute('href', this.url);
        button.setAttribute('download', filename);
        document.getElementById('dialog-download-filename').textContent = filename;
        return this.#show_dialog();
    }

    /**
     * 
     * @param {[File, string][]} files Array of file and filenames
     * @returns {Promise<void>}
     */
    show_download_list(files) {
        this.cancel_button.textContent = this.lang.res.close;
        this.filelist_area.style.display = '';
        this.filename_area.style.display = '';

        this.filelist_area.replaceChildren();
        this.url = [];
        for (const [f, fname] of files) {
            const url = URL.createObjectURL(f);
            this.url.push(url);
            const checkbox = $e('input',{type:'checkbox'});
            const link = $e('a', {href:url, download:fname}, fname);
            const row = $e('div', {'class':'file-list-item active', 'data-name':fname}, $e('div', {'class':'file-list-name'}, checkbox, link));
            this.filelist_area.appendChild(row);
            checkbox.addEventListener('change', e => {
                const t = e.currentTarget;
                const item = t.parentNode.parentNode;
                if (t.checked) {
                    item.classList.remove('active');
                } else {
                    item.classList.add('active');
                }
            });
            link.addEventListener('click', e => {
                const t = e.currentTarget;
                const item = t.parentNode.parentNode;
                const check = item.getElementsByTagName('input');
                if (!check.checked) {
                    check.checked = true;
                    item.classList.remove('active');
                }
            });
        }
        return this.#show_dialog();
    }

    /**
     * 
     * @param {object[]} list 
     * @param {boolean} is_save OK button as "save" or "open"
     * @returns {Promise<string>}
     */
    select_project(list, is_save) {
        this.ok_button.textContent = is_save ? this.lang.res.save : this.lang.res.open;
        this.ok_button.style.display = '';
        this.ok_button.disabled = true;
        this.list_selectable = true;
        this.cancel_button.textContent = this.lang.res.cancel;
        this.filelist_area.style.display = '';
        this.filename_area.style.display = '';

        this.filelist_area.replaceChildren();
        for (const pj of list) {
            const row = $e('div', {'class':'file-list-item', 'data-name':pj.name}, $e('div', {'class':'file-list-name'}, pj.name));
            this.filelist_area.appendChild(row);
        }
        this.on_press_ok = () => {
            this.result = this.filename_input.value;
            this.dialog.close();
        };
        return this.#show_dialog();
    }

    #on_update_filename() {
        const s = this.filename_input.value;
        this.ok_button.disabled = s.length === 0;
        for (const item of this.filelist_area.childNodes) {
            if (s === item.dataset.name) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        }
    }

    /**
     * 
     * @param {object[]} list 
     * @param {string} filter e.g. ".txt"
     * @param {string} filename display only
     * @param {DataHolder} db 
     * @returns {Promise<void>}
     */
    manage_project(list, filter, filename, db) {
        this.cancel_button.textContent = this.lang.res.close;
        this.filelist_area.style.display = '';
        this.upload_area.style.display = '';
        this.file_input.setAttribute('accept', '.nvtts');
        this.drop_accept = filter;
        document.getElementById('drop-filename').textContent = filename;

        this.url = [];
        this.filelist_area.replaceChildren();

        const pj_map = new Map();
        for (const pj of list) {
            pj_map.set(pj.name, pj.value);
        }

        function is_name_valid(name) {
            return name.length > 0 && !pj_map.has(name);
        }

        for (const pj of list) {
            this.#filelist_add(pj.name, pj.value, null);
        }
        this.on_upload_file = async file => {
            const name = file.name.replace(/\.nvtts$/i, '');
            const src = await file.text();
            const obj = JSON.parse(src);
            const name2 = get_safe_name(name, null, pj_map);
            db.save_project(name2, obj);
            this.#filelist_add(name2, obj, null);
            pj_map.set(name2, obj);
        };
        this.on_file_copy = t => {
            const proj = pj_map.get(t.dataset.name);
            const edit = $e('input', {type:'text', 'class':'invalid', value:t.dataset.name});
            const copy_row = $e('div', {'class':'file-list-item'}, edit);
            this.filelist_area.insertBefore(copy_row, t.nextSibling);
            edit.addEventListener('blur', () => {
                copy_row.remove();
            });
            edit.addEventListener('input', () => {
                if (is_name_valid(edit.value)) {
                    edit.classList.remove('invalid');
                } else {
                    edit.classList.add('invalid');
                }
            });
            edit.addEventListener('keydown', e => {
                const name = edit.value;
                if (e.key === 'Enter' && is_name_valid(name)) {
                    db.save_project(name, proj);
                    pj_map.set(name, proj);
                    this.#filelist_add(name, proj, copy_row);
                    copy_row.remove();
                }
            });
            edit.focus();
            edit.select();
        };
        this.on_file_delete = t => {
            db.delete_project(t.dataset.name);
            t.remove();
        };

        return this.#show_dialog();
    }

    #filelist_add(name, obj, before) {
        const dl = $e('a', {'class':'file-list-name'}, create_icon('d'), ' ', name);
        const row = $e('div', {'class':'file-list-item', 'data-name':name}, $e('div', null, dl),
            $e('div', {'class':'file-list-copy'}, create_icon('c')),
            $e('div', {'class':'file-list-delete'}, create_icon('x')));

        const url = URL.createObjectURL(new Blob([JSON.stringify(obj)]));
        dl.setAttribute('href', url);
        this.url.push(url);
        dl.setAttribute('download', name + '.nvtts');
        this.filelist_area.insertBefore(row, before);
    }
}
