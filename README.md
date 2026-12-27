# NinbosVoice Speech Synthesizer

[English](#english) | [日本語](#日本語)

---------------------------------------

## English

### Features

- Speech synthesis software implemented entirely in JavaScript.
- The synthesis process completes in a short time. (In fact, loading the dictionary takes longer.)
- The quality is such that you can tell it’s a robot’s voice.

### Web application

https://x768.github.io/vsynth/

Works with the PC versions of Chrome and Firefox.

### Set up an HTTP server locally

```sh
$ cd docs
$ python -m http.server 8000
```

### Open local file

Since ES Modules do not work in a local environment, run a script to remove them.

```sh
$ python make.py
```

You can use it by opening `file:///path-to-vsynth/local/index.html` in your browser.

### Use with Node.js

> [!CAUTION]
> 1. As this is a beta version, breaking changes occur frequently.
> 2. This library is licensed under the GPL.

```sh
$ npm install github:x768/vsynth
```

```js
import { writeFileSync } from 'node:fs';
import { DEFAULT_VOICE, VoiceSynth } from 'ninbosvoice-tts/lib/vsynth.js';
import { WavFile } from 'ninbosvoice-tts/lib/misc.js';
import { get_dictionary } from 'ninbosvoice-tts/lib/helper.js';
import * as en from 'ninbosvoice-tts/lang/en.js';


const src = 'I am a speech synthesizer.';

const to_phonemic = new en.ToPhonemic();
to_phonemic.load(get_dictionary('dict_en.txt'));
const phonemic = to_phonemic.conv(src);
const pfn = new en.ToSound({}).conv(phonemic);

const synth = new VoiceSynth(DEFAULT_VOICE, en.PARAMS);
synth.add_pfn(pfn);

const wav = new WavFile(1, 1);
writeFileSync('test.wav', wav.create([synth]));
```

It will work even if you import the individual file directly, without using npm.
Please refer to `sample.js` for an implementation example.

### Acknowledgments

This product uses modified portions of the eSpeak NG source code and audio data.

https://github.com/espeak-ng/espeak-ng/

---------------------------------------

## 日本語

### 特徴

- JavaScriptのみで実装した音声合成ソフトウェアです。
- 合成処理は短時間で完了します。(むしろ辞書のロードのほうが時間がかかる)
- 明らかにロボットボイスとわかる品質です。

### Webアプリ版を使う

https://x768.github.io/vsynth/

PC版の Chrome / Firefox で動作します。

### ローカルでhttpサーバーを立てて使う

```sh
$ cd docs
$ python -m http.server 8000
```

### ローカルファイルを開く

ローカルでは ES Module が動作しないため、ES Module を除去するスクリプトを実行します。

```sh
$ python make.py
```

`file:///vsynthのパス/local/index.html` をブラウザで開くと使えます。

### node.js で使う

> [!CAUTION]
> 1. ベータ版のため、破壊的変更が頻繁に入ります。
> 2. ライセンスはGPLです。

```sh
$ npm install github:x768/vsynth
```

```js
import { writeFileSync } from 'node:fs';
import { DEFAULT_VOICE, VoiceSynth } from 'ninbosvoice-tts/lib/vsynth.js';
import { WavFile } from 'ninbosvoice-tts/lib/misc.js';
import { get_dictionary } from 'ninbosvoice-tts/lib/helper.js';
import * as ja from 'ninbosvoice-tts/lang/ja.js';


const src = 'これは合成音声です。';

const to_phonemic = new ja.ToPhonemic();
to_phonemic.load(get_dictionary('dict_ja.txt'));
const phonemic = to_phonemic.conv(src);
const pfn = new ja.ToSound({}).conv(phonemic);

const synth = new VoiceSynth(DEFAULT_VOICE, ja.PARAMS);
synth.add_pfn(pfn);

const wav = new WavFile(1, 1);
writeFileSync('test.wav', wav.create([synth]));
```

npm を使用せず、ファイル単体を import しても動作します。
実装例は `sample.js` をご覧ください。

### 謝辞

本ソフトウェアは、 eSpeak NG のソースコード・音声データの一部を改変して利用しています。

https://github.com/espeak-ng/espeak-ng/
