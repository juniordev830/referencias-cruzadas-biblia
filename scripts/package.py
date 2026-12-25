"""ZIP reproducível de fonte, sem dados do navegador ou dependências instaladas."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib
import sys

ROOT = Path(__file__).resolve().parents[1]
FILES = ('LICENSE', 'README.md', 'index.html', 'package.json', 'package-lock.json',
         'tsconfig.json', 'vite.config.ts')
FILES += (
    'docs/CONSULTA-POR-TEMA.md',
    'docs/ENGENHARIA_REVERSA.md',
    'docs/FONTES.md',
    'docs/specs/alcance-do-filtro.md',
    'public/notices/Biblia-Livre.txt',
    'public/notices/CODE-MIT.txt',
    'public/notices/DM-Sans-OFL.txt',
    'public/notices/react-MIT.txt',
    'public/notices/react-dom-MIT.txt',
    'public/notices/scheduler-MIT.txt',
    'scripts/browser.mjs',
    'scripts/package.py',
    'src/App.tsx',
    'src/assets/DM-Sans-LICENSE.txt',
    'src/assets/dm-sans.woff2',
    'src/canon.ts',
    'src/download.ts',
    'src/links.ts',
    'src/main.tsx',
    'src/storage.ts',
    'src/style.css',
    'src/verse-counts.ts',
    'tests/links.test.ts',
    'tests/passage-address.test.ts',
    'tests/package_test.py',
    'tests/storage.test.ts',
    'tests/theme-search.test.ts',
)

def checked_path(path: Path) -> Path:
    absolute = path.absolute()
    if any(part.is_symlink() for part in (absolute, *absolute.parents)):
        raise ValueError('Links simbólicos não são permitidos no caminho')
    return absolute.resolve()

def pack(output: Path):
    output = checked_path(output)
    if output.is_relative_to(ROOT) or not output.parent.is_dir():
        raise ValueError('Escolha um arquivo novo fora do repositório, em uma pasta existente')
    payloads = []
    for name in sorted(FILES):
        path = checked_path(ROOT / name)
        if not path.is_relative_to(ROOT) or not path.is_file():
            raise ValueError('Arquivo fora da árvore de distribuição ou inexistente')
        payloads.append((name, path.read_bytes()))
    # Validate and read every input before creating the output. Exclusive mode
    # also protects a pre-existing file if it appeared after path validation.
    with ZipFile(output, 'x', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in payloads:
            info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
    print('ZIP', output.stat().st_size, 'bytes SHA-256', hashlib.sha256(output.read_bytes()).hexdigest())

if __name__ == '__main__':
    pack(Path(sys.argv[1]))
