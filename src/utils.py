"""Shared utilities for configuration loading, path resolution, and logging."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import yaml


def get_project_root() -> Path:
    """Return the root directory of the university-teaching-data project."""
    return Path(__file__).resolve().parent.parent


def load_config(config_path: Path | str | None = None) -> dict[str, Any]:
    """Load YAML configuration settings from config/settings.yaml."""
    root = get_project_root()
    path = Path(config_path) if config_path else root / "config" / "settings.yaml"
    if not path.is_absolute():
        path = root / path
    if not path.exists():
        raise FileNotFoundError(f"Configuration file not found: {path}")
    with path.open("r", encoding="utf-8") as fh:
        config = yaml.safe_load(fh)
    if not isinstance(config, dict):
        raise ValueError(f"Invalid YAML configuration structure in: {path}")
    return config


def resolve_project_path(relative_or_abs: str | Path, base_dir: Path | None = None) -> Path:
    """Resolve a path relative to project root (or provided base_dir)."""
    root = base_dir if base_dir is not None else get_project_root()
    p = Path(relative_or_abs)
    return p if p.is_absolute() else root / p


def ensure_directories(config: dict[str, Any], base_dir: Path | None = None) -> dict[str, Path]:
    """Ensure all configured data/output/docs directories exist and return resolved paths."""
    resolved: dict[str, Path] = {}
    for key, rel_path in config.get("paths", {}).items():
        path = resolve_project_path(rel_path, base_dir=base_dir)
        # File targets (like .duckdb / .sqlite) need parent directory created
        if path.suffix:
            path.parent.mkdir(parents=True, exist_ok=True)
        else:
            path.mkdir(parents=True, exist_ok=True)
        resolved[key] = path
    return resolved


def setup_logging(level: int = logging.INFO, log_file: Path | None = None) -> logging.Logger:
    """Configure consistent pipeline logging to stdout and optionally a log file."""
    logger = logging.getLogger("university_etl")
    logger.setLevel(level)
    logger.handlers.clear()

    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    stream_handler = logging.StreamHandler()
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    if log_file is not None:
        log_file.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(log_file, encoding="utf-8")
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

    logger.propagate = False
    return logger


def write_json(data: Any, output_path: Path) -> None:
    """Write dictionary/list payload cleanly as formatted UTF-8 JSON."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False, default=str)

