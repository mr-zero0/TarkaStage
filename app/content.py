from pathlib import Path

from pydantic import ValidationError

from app.models import PhilosophyModule


class ContentError(Exception):
    pass


def load_modules(directory: Path) -> dict[str, PhilosophyModule]:
    if not directory.is_dir():
        raise ContentError(f"content folder not found: {directory}")

    modules: dict[str, PhilosophyModule] = {}
    slug_owner: dict[str, str] = {}
    for path in sorted(directory.glob("*.json")):
        try:
            # utf-8-sig: content is UTF-8 whatever the machine's default encoding is,
            # and Windows editors may add a byte order mark.
            module = PhilosophyModule.model_validate_json(path.read_text(encoding="utf-8-sig"))
        except (ValidationError, UnicodeDecodeError) as error:
            raise ContentError(f"{path.name}: {error}") from error
        if module.id != path.stem:
            raise ContentError(f"{path.name}: module id '{module.id}' must match the file name")
        if module.slug in slug_owner:
            raise ContentError(
                f"{path.name}: slug '{module.slug}' is already used by {slug_owner[module.slug]}"
            )
        slug_owner[module.slug] = path.name
        modules[module.id] = module
    return modules
