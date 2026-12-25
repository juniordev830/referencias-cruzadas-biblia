"""Verifica que empacotamento não altera arquivos existentes."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('release_package', Path(__file__).resolve().parents[1] / 'scripts/package.py')
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)

class PackageSafety(unittest.TestCase):
    def test_preexisting_output_is_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / 'existing.zip'
            output.write_bytes(b'dados anteriores')
            with self.assertRaises(FileExistsError):
                package.pack(output)
            self.assertEqual(output.read_bytes(), b'dados anteriores')

    def test_rejects_output_inside_source_tree(self):
        current = package.ROOT / 'README.md'
        original = current.read_bytes()
        with self.assertRaises(ValueError):
            package.pack(current)
        self.assertEqual(current.read_bytes(), original)

    def test_rejects_symlink_ancestor_without_creating_output(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            target = root / 'target'
            target.mkdir()
            (root / 'redirect').symlink_to(target, target_is_directory=True)
            with self.assertRaises(ValueError):
                package.pack(root / 'redirect' / 'output.zip')
            self.assertFalse((target / 'output.zip').exists())

    def test_rejects_source_symlink_before_creating_output(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            original_root, original_files = package.ROOT, package.FILES
            try:
                source = root / 'source'
                source.mkdir()
                (source / 'sub').symlink_to(root, target_is_directory=True)
                (root / 'private.txt').write_text('synthetic private fixture')
                package.ROOT, package.FILES = source, ('sub/private.txt',)
                with self.assertRaises(ValueError):
                    package.pack(root / 'output.zip')
                self.assertFalse((root / 'output.zip').exists())
            finally:
                package.ROOT, package.FILES = original_root, original_files

if __name__ == '__main__':
    unittest.main()
