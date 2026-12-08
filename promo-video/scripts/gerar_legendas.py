"""Gera as legendas WebVTT (en e pt-BR) a partir das falas e dos tempos do filme.

Uso: python3 scripts/gerar_legendas.py <pasta-de-saida>
"""
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gerar_audio import AUDIO, FALAS  # noqa: E402

INICIOS = {"s1": 0.6, "s2": 6.0, "s3": 17.6, "p1": 24.6, "p2": 31.8, "p3": 38.9, "p4": 46.1, "p5": 53.4, "p6": 60.6, "p7": 68.8}


def duracao(arquivo: pathlib.Path) -> float:
    saida = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arquivo)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(saida.strip())


def tempo(s: float) -> str:
    h, resto = divmod(s, 3600)
    m, seg = divmod(resto, 60)
    return f"{int(h):02d}:{int(m):02d}:{seg:06.3f}"


def vtt(idioma: str) -> str:
    linhas = ["WEBVTT", ""]
    for chave, inicio in INICIOS.items():
        texto = FALAS[idioma][chave]
        total = duracao(AUDIO / f"voz-{idioma}-{chave}.mp3")
        frases = [f.strip() for f in re.split(r"(?<=[.!?])\s+", texto) if f.strip()]
        pesos = [len(f) for f in frases]
        cursor = inicio
        for frase, peso in zip(frases, pesos):
            fim = cursor + total * peso / sum(pesos)
            linhas += [f"{tempo(cursor)} --> {tempo(fim)}", frase, ""]
            cursor = fim
    return "\n".join(linhas)


if __name__ == "__main__":
    destino = pathlib.Path(sys.argv[1])
    destino.mkdir(parents=True, exist_ok=True)
    for idioma in ("en", "pt"):
        (destino / f"axonbase-{idioma}.vtt").write_text(vtt(idioma))
        print("legenda", idioma)
