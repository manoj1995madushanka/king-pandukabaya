#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy==2.3.4", "onnxruntime==1.23.2"]
# ///
"""Records the Sinhala texts of the game with a computer voice, on this computer. No text is sent anywhere.

    npm run voice                      records what is new or has changed
    npm run voice -- --all             records everything again
    npm run voice -- --all --voice nipunika    with another voice

Needs uv, node and ffmpeg. The voice (114 MB) is downloaded once, into tools/voice/models.
The voice says a text a little differently every time. takes.json names the lines where another take than the first is clearer.
The voices are Nipunika and Sanuki, from Dialog Axiata and the Dialog - University of Moratuwa Research Lab, MPL-2.0.
"""
import argparse, hashlib, json, subprocess, unicodedata, urllib.request, zlib
from pathlib import Path

import numpy as np
import onnxruntime as ort

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
RECORDINGS = ROOT / 'src/audio/voice/si'
LIST = ROOT / 'src/audio/voice/si.json'
RATE = 22050

# Both were made from dialoglk/SinhalaVITS-TTS-F1 and -F2. The addresses name one exact version.
VOICES = {
    'nipunika': ('heyleydotdev/bedub-sinhala-nipunika/resolve/2803b2b433d67a0d1f21d2a04a1bb52cad95a2d7/Nipunika_210000.onnx', 'b54ba0de165ed9c5f27f6acf32811c9a75ef92144e49b9ed0d4fdc3e89e50d22'),
    'sanuki': ('heyleydotdev/bedub-sinhala-sanuki/resolve/1922eeca0fdf8249f7ac0d4a4b2cd5ce552fab44/Sanuki_190000.onnx', 'a5943700826679d66db6f368c0adf5cf937318ae8b0d95110919a0d8d52ab13d'),
}

# The voice reads Latin letters, one for each Sinhala sound. This is the spelling it was trained with.
CONSONANTS = dict(zip('ඛඨඝඡඣඦඪඬථධඵභඹඳඟඥකගචජඤටඩණතදනපබමයරලවශෂසහළෆ',
    'kh ṭh gh ch jh ñj ḍh ṇḍ th dh ph bh mb ṉd ṉg gn k g c j ñ ṭ ḍ ṇ t d n p b m y r l v ś ş s h ḷ f'.split(), strict=True))
VOWELS = dict(zip('අආඇඈඉඊඋඌඍඎඑඒඓඔඕඖ', 'a ā æ ǣ i ī u ū ṛ ṝ e ē ai o ō au'.split(), strict=True))
SIGNS = {'්': '', **dict(zip('ාැෑිීුූෘෲෙේෛොෝෞ', 'ā æ ǣ i ī u ū ṛ ṝ e ē ai o ō au'.split(), strict=True))}
MARKS = {'ං': 'ṁ', 'ඃ': 'ḥ'}
PUNCTUATION = " !'(),-.:;=?"
LETTERS = PUNCTUATION + 'abcdefghijklmnoprstuvyæñāēīōśşūǣḍḥḷṁṅṇṉṛṝṭ'
# Number 0 is padding. The list counts the punctuation twice, and the second time is the one that is used.
NUMBERS = {letter: 1 + len(PUNCTUATION) + i for i, letter in enumerate(LETTERS)}
BLANK = 1 + len(PUNCTUATION) + len(LETTERS)


def spell(text: str) -> str:
    """Sinhala in the Latin letters that the voice knows. Fails on a letter it does not know."""
    out, text = [], unicodedata.normalize('NFC', text).replace('\u200d', '').replace('"', '')
    for i, letter in enumerate(text):
        after = text[i + 1:i + 2]
        if letter in CONSONANTS: out.append(CONSONANTS[letter] + ('' if after in SIGNS and after else 'a'))
        elif letter in SIGNS: out.append(SIGNS[letter])
        else: out.append(VOWELS.get(letter) or MARKS.get(letter) or letter)
    spelled = ''.join(out)
    unknown = sorted(set(spelled) - set(NUMBERS))
    if unknown: raise SystemExit(f'The voice cannot read {unknown} in: {text}')
    return spelled


def load(voice: str) -> ort.InferenceSession:
    address, checksum = VOICES[voice]
    file = HERE / 'models' / f'{voice}.onnx'
    if not file.exists():
        print(f'Downloading the voice {voice} (114 MB)...')
        file.parent.mkdir(exist_ok=True)
        part = file.with_suffix('.part')
        urllib.request.urlretrieve(f'https://huggingface.co/{address}', part)
        part.rename(file)
    if hashlib.sha256(file.read_bytes()).hexdigest() != checksum: raise SystemExit(f'{file} is not the file that was expected. Delete it and try again.')
    return ort.InferenceSession(str(file), providers=['CPUExecutionProvider'])


def say(voice: ort.InferenceSession, text: str, take: int) -> np.ndarray:
    numbers = [NUMBERS[letter] for letter in spell(text)]
    x = np.full((1, 2 * len(numbers) + 1), BLANK, np.int64)
    x[0, 1::2] = numbers
    # The same text and take always give the same sound.
    chance = np.random.default_rng([zlib.crc32(text.encode()), take])
    some = lambda value: np.array(value, np.float32)
    sound = voice.run(None, {
        'x': x, 'x_lengths': np.array([x.shape[1]], np.int64),
        'sdp_noise': chance.standard_normal((1, 2, x.shape[1]), np.float32), 'z_noise': chance.standard_normal((1, 192, 4000), np.float32),
        'noise_scale': some(0.667), 'noise_scale_dp': some(0.8), 'length_scale': some(1),
    })[0].reshape(-1)
    return level(trim(sound))


def loudness(sound: np.ndarray, frame=441) -> np.ndarray:
    """How loud every fiftieth of a second is."""
    cut = sound[:len(sound) // frame * frame].reshape(-1, frame)
    return np.sqrt((cut ** 2).mean(axis=1))


def trim(sound: np.ndarray) -> np.ndarray:
    """Without the silence before the first word and after the last one."""
    loud = np.flatnonzero(loudness(sound) > 0.008)
    start, end = max(0, (loud[0] - 2) * 441), (loud[-1] + 6) * 441
    sound = sound[start:end].copy()
    fade = np.linspace(0, 1, 220)
    sound[:220] *= fade
    sound[-220:] *= fade[::-1]
    return sound


def level(sound: np.ndarray) -> np.ndarray:
    """Every recording is equally loud, and none is too loud to be clear."""
    parts = loudness(sound)
    sound = sound * (0.11 / np.sqrt((parts[parts > parts.max() * 0.1] ** 2).mean()))
    return np.tanh(sound / 0.8) * 0.8


def save(sound: np.ndarray, file: Path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', str(file)],
        input=sound.astype('<f4').tobytes(), check=True)


def main():
    options = argparse.ArgumentParser()
    options.add_argument('--voice', choices=VOICES, default='sanuki')
    options.add_argument('--all', action='store_true')
    chosen = options.parse_args()
    texts = json.loads(subprocess.run(['node', HERE / 'print-texts.mjs'], cwd=ROOT, capture_output=True, check=True).stdout)
    takes = json.loads((HERE / 'takes.json').read_text())
    known = json.loads(LIST.read_text()) if LIST.exists() else {}
    RECORDINGS.mkdir(parents=True, exist_ok=True)
    voice, result = None, {}
    for name, text in texts.items():
        file = RECORDINGS / f'{name}.mp3'
        if not chosen.all and file.exists() and known.get(name, {}).get('text') == text:
            result[name] = known[name]
            continue
        voice = voice or load(chosen.voice)
        sound = say(voice, text, takes.get(name, 0))
        save(sound, file)
        result[name] = {'text': text, 'seconds': round(len(sound) / RATE, 2)}
        print(f'{name}  {result[name]["seconds"]} s')
    for file in RECORDINGS.glob('*.mp3'):
        if file.stem not in texts: file.unlink(); print(f'{file.stem}  is not said any more')
    LIST.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__': main()
