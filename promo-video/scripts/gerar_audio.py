"""Gera a narração (en e pt-BR) e a música do vídeo no ElevenLabs. Requer ELEVENLABS_API_KEY.

Uso: python3 scripts/gerar_audio.py voz|musica
Não sobrescreve arquivo existente: cada geração consome créditos.
"""
import json
import os
import pathlib
import subprocess
import sys


RAIZ = pathlib.Path(__file__).resolve().parent.parent
AUDIO = RAIZ / "assets" / "audio"
VOZ = "TX3LPaxmHKxFdv7VOQHJ"  # a mesma voz de narração do Academy

FALAS = {
    "en": {
        "s1": "Your data comes in many shapes.",
        "s2": "Documents. Tables. Graphs. Maps. Vectors. So you run five databases, with five languages and glue code in between.",
        "s3": "AxonBase brings them into one engine, with one query language.",
        "p1": "Store documents exactly as they are.",
        "p2": "Or keep them in tables, and query with the SQL you already know.",
        "p3": "Follow relationships through a graph.",
        "p4": "Ask what is nearby, on a map.",
        "p5": "Find what is similar, with vectors.",
        "p6": "Then ask for all of it in one query.",
        "p7": "AxonBase. One engine for every shape of data.",
    },
    "pt": {
        "s1": "Seus dados têm muitas formas.",
        "s2": "Documentos. Tabelas. Grafos. Mapas. Vetores. E você mantém cinco bancos de dados, com cinco linguagens e código de cola no meio.",
        "s3": "O AxonBase reúne tudo em um só motor, com uma só linguagem de consulta.",
        "p1": "Guarde documentos exatamente como são.",
        "p2": "Ou use tabelas e consulte com o SQL que você já conhece.",
        "p3": "Siga as relações por um grafo.",
        "p4": "Pergunte o que está por perto, no mapa.",
        "p5": "Encontre o que é parecido, com vetores.",
        "p6": "E peça tudo isso em uma única consulta.",
        "p7": "AxonBase. Um motor para todas as formas de dados.",
    },
}

MUSICA = (
    "Instrumental score for a product film about a database, about 100 BPM. "
    "First 15 seconds: restless and slightly tense, a fragmented plucked pulse with soft dissonant pads. "
    "At 16 seconds it opens into a warm, bright and optimistic groove: felt piano, soft marimba and kalimba plucks, "
    "airy synth pads, light shaker and a gentle kick. It builds steadily, adding a bass line and a rising arpeggio, "
    "peaks around 60 seconds with a full, uplifting statement, then resolves to a clean ending at about 74 seconds. "
    "No vocals. Leaves room for a narrator in the mid frequencies."
)


def postar(url: str, corpo: dict, destino: pathlib.Path, limite: int) -> str | None:
    """POST JSON via curl (usa o proxy e os certificados do ambiente). Devolve o erro, se houver."""
    temporario = destino.with_suffix(".parte")
    codigo = subprocess.run(
        ["curl", "-s", "-o", str(temporario), "-w", "%{http_code}", "--max-time", str(limite), "-X", "POST", url,
         "-H", f"xi-api-key: {os.environ['ELEVENLABS_API_KEY']}", "-H", "Content-Type: application/json",
         "-d", json.dumps(corpo)],
        capture_output=True, text=True,
    ).stdout.strip()
    if codigo != "200":
        detalhe = temporario.read_text(errors="replace")[:200] if temporario.exists() else ""
        temporario.unlink(missing_ok=True)
        return f"HTTP {codigo}: {detalhe}"
    temporario.rename(destino)
    return None


def duracao(arquivo: pathlib.Path) -> float:
    saida = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arquivo)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(saida.strip())


def voz() -> int:
    AUDIO.mkdir(parents=True, exist_ok=True)
    for idioma, falas in FALAS.items():
        for chave, texto in falas.items():
            destino = AUDIO / f"voz-{idioma}-{chave}.mp3"
            if destino.exists():
                print(f"já existe: {destino.name} ({duracao(destino):.2f}s)")
                continue
            erro = postar(
                f"https://api.elevenlabs.io/v1/text-to-speech/{VOZ}",
                {
                    "text": texto,
                    "model_id": "eleven_multilingual_v2",
                    "language_code": "pt" if idioma == "pt" else "en",
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.15},
                },
                destino, 120,
            )
            if erro:
                print(f"falhou {destino.name}: {erro}")
                return 1
            print(f"{destino.name}: {duracao(destino):.2f}s")
    return 0


def musica() -> int:
    versao = sys.argv[2] if len(sys.argv) > 2 else "a"
    destino = AUDIO / f"musica-{versao}.mp3"
    if destino.exists():
        print(f"já existe: {destino.name} ({duracao(destino):.2f}s)")
        return 1
    AUDIO.mkdir(parents=True, exist_ok=True)
    erro = postar(
        "https://api.elevenlabs.io/v1/music",
        {"prompt": MUSICA, "music_length_ms": 76000, "model_id": "music_v2", "force_instrumental": True},
        destino, 300,
    )
    if erro:
        print(f"falhou: {erro}")
        return 1
    print(f"{destino.name}: {duracao(destino):.2f}s")
    return 0


EFEITOS = {
    "impacto": ("A single deep, short cinematic sub-bass impact with a soft tail, clean, no music, no voice", 1.6),
    "whoosh-a": ("A soft, airy, short whoosh transition, gentle swell, clean, no music", 1.2),
    "whoosh-b": ("A smooth light airy swoosh with a subtle sparkle tail, short, clean, no music", 1.2),
    "subida": ("A short rising cinematic riser of about three seconds that ends in a bright clean impact hit, no music, no voice", 3.0),
}


def efeitos() -> int:
    AUDIO.mkdir(parents=True, exist_ok=True)
    for nome, (texto, segundos) in EFEITOS.items():
        destino = AUDIO / f"sfx-{nome}.mp3"
        if destino.exists():
            print(f"já existe: {destino.name} ({duracao(destino):.2f}s)")
            continue
        erro = postar(
            "https://api.elevenlabs.io/v1/sound-generation",
            {"text": texto, "duration_seconds": segundos, "prompt_influence": 0.5},
            destino, 120,
        )
        if erro:
            print(f"falhou {destino.name}: {erro}")
            return 1
        print(f"{destino.name}: {duracao(destino):.2f}s")
    return 0


if __name__ == "__main__":
    modo = sys.argv[1] if len(sys.argv) > 1 else ""
    sys.exit({"voz": voz, "musica": musica, "efeitos": efeitos}.get(modo, lambda: print(__doc__) or 2)())
