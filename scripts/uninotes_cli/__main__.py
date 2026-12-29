"""Module entrypoint for `python -m scripts.uninotes_cli <command>`."""

from .cli import main

if __name__ == "__main__":
    raise SystemExit(main())
