import { writeFileSync } from 'node:fs';
import { VoiceSynth } from './docs/lib/vsynth.js';
import { WavFile } from './docs/lib/misc.js';
import { get_dictionary } from './docs/lib/helper.js';
import * as ja from './docs/lang/ja.js';


const src = 'おはようございます。';

const to_phonemic = new ja.ToPhonemic();
to_phonemic.load(get_dictionary('dict_ja.txt'));
const phonemic = to_phonemic.conv(src);
const pfn = new ja.ToSound({}).conv(phonemic);

const synth = new VoiceSynth(VoiceSynth.default_voice());
synth.set_pfn(pfn, ja.PARAMS.speed, 4800, ja.PARAMS.accent, 1);

const wav = new WavFile(1, 1);
writeFileSync('ohayou.wav', wav.create([synth]));
