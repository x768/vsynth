import { writeFileSync } from 'node:fs';
import { DEFAULT_VOICE, VoiceSynth } from './docs/lib/vsynth.js';
import { WavFile } from './docs/lib/misc.js';
import { get_dictionary } from './docs/lib/helper.js';
import * as ja from './docs/lang/ja.js';


const src = 'おはようございます。';

const to_phonemic = new ja.ToPhonemic();
to_phonemic.load(get_dictionary('dict_ja.txt'));
const phonemic = to_phonemic.conv(src);
const pfn = new ja.ToSound({}).conv(phonemic);

const synth = new VoiceSynth(DEFAULT_VOICE, ja.PARAMS);
synth.add_pfn(pfn);

const wav = new WavFile(1, 1);
writeFileSync('ohayou.wav', wav.create([synth]));
