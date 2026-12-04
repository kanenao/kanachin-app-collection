"""Offline, short, authorized WAV transcription adapter. No recording or downloads."""
import argparse
import json
import math
import os
from pathlib import Path
import sys
import wave

def convert_segments(segments, duration_ms):
    result = []
    chars = 0
    for s in segments:
        if not isinstance(s.text, str) or not math.isfinite(s.start) or not math.isfinite(s.end):
            raise ValueError("invalid segment")
        text = s.text.strip()
        if not text:
            continue
        start, end = round(s.start * 1000), round(s.end * 1000)
        if start < 0 or end <= start or end > duration_ms or len(text) > 500:
            raise ValueError("invalid segment bounds")
        chars += len(text)
        if len(result) >= 30 or chars > 6000:
            raise ValueError("segment budget exceeded")
        result.append({"id": "s" + str(len(result) + 1), "startMs": start, "endMs": end, "text": text})
    return {"schema": 1, "durationMs": duration_ms, "segments": result}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("audio")
    p.add_argument("model")
    args = p.parse_args()
    audio, model = Path(args.audio), Path(args.model)
    if not audio.is_file() or audio.stat().st_size > 5 * 1024 * 1024 or not model.is_dir():
        raise ValueError("local file or model unavailable")
    with wave.open(str(audio), "rb") as wav:
        if wav.getnchannels() != 1 or wav.getsampwidth() != 2 or wav.getframerate() != 16000 or wav.getcomptype() != "NONE":
            raise ValueError("require PCM16 mono 16kHz WAV")
        frames = wav.getnframes()
        if not 0 < frames <= 60 * 16000 or len(wav.readframes(frames)) != frames * 2:
            raise ValueError("invalid audio length")
        duration_ms = round(frames / 16)
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    from faster_whisper import WhisperModel
    worker = WhisperModel(str(model.resolve()), device="cpu", compute_type="int8", cpu_threads=2, num_workers=1, local_files_only=True)
    segments, _ = worker.transcribe(str(audio.resolve()), language="ja", beam_size=1, vad_filter=True, condition_on_previous_text=False)
    # No transcript logging; only the invoking private process receives the JSON.
    sys.stdout.buffer.write(json.dumps(convert_segments(segments, duration_ms), ensure_ascii=False).encode("utf-8"))

if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("Local transcription failed", file=sys.stderr)
        sys.exit(1)
