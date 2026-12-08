"""Gera build-pt/index.html a partir de index.html (inglês): troca a voz, a duração dos clipes e o idioma do texto."""
import pathlib
import re
import shutil
import subprocess

RAIZ = pathlib.Path(__file__).resolve().parent.parent
fonte = (RAIZ / "index.html").read_text()


def duracao(arquivo: pathlib.Path) -> float:
    saida = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arquivo)],
        capture_output=True, text=True, check=True,
    ).stdout
    return round(float(saida.strip()) + 0.05, 2)


def trocar(m: re.Match) -> str:
    arquivo = RAIZ / "assets" / "audio" / f"voz-pt-{m.group(1)}.mp3"
    tag = m.group(0).replace("voz-en-", "voz-pt-")
    return re.sub(r'data-duration="[^"]+"', f'data-duration="{duracao(arquivo)}"', tag)


pt = re.sub(r'<audio id="vo-(\w+)"[^>]*>', trocar, fonte)
pt = pt.replace("data-variable-values='{\"lang\":\"en\"}'", "data-variable-values='{\"lang\":\"pt\"}'")
pt = pt.replace('<html lang="en"', '<html lang="pt-BR"')
destino = RAIZ / "build-pt"  # projeto irmão com a mesma pasta de recursos, só o index muda
destino.mkdir(exist_ok=True)
for nome in ("assets", "compositions", "lib", "hyperframes.json", "meta.json", "package.json"):
    origem, copia = RAIZ / nome, destino / nome
    if copia.is_symlink():
        copia.unlink()
    if origem.is_dir():
        shutil.copytree(origem, copia, dirs_exist_ok=True)
    else:
        shutil.copy2(origem, copia)
(destino / "index.html").write_text(pt)
print("build-pt/index.html gerado")
