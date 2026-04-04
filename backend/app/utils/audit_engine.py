"""
Audit engine - runs an audit config against a folder snapshot tree.

Matches file naming patterns using placeholders:
  {first_initial}, {first_name}, {last_name}, {descriptor}, {date}, {any}

{date} matches flexibly: MM-DD-YYYY, M.D.YY, YYYY-MM-DD, MMDDYYYY, etc.
{any} matches any non-separator text (wildcard).

Handles:
  - Stray quote characters in tree keys (Windows paste artifacts)
  - Case-insensitive path navigation
  - Optional file-extension filter (file_ext field)
  - Rule types: required_file, required_folder, min_count, no_empty_folder, file_extension
"""
import json
import os
import re
from typing import Any

from app.schemas.audit_config import AuditRule, AuditResultItem


# ── Helpers ──────────────────────────────────────────────────────

# Flexible date regex: covers M-D-YY, MM-DD-YYYY, M.D.YY, YYYY-MM-DD, MMDDYYYY
_DATE_PATTERN = r"\d{1,4}[-/._]\d{1,2}[-/._]\d{1,4}|\d{6,8}"


def _strip_quotes(text: str) -> str:
    """Remove stray double-quote characters that sneak in from Windows-pasted paths."""
    return text.replace('"', "").strip()


def _navigate_to_scope(tree: dict, scope_path: str) -> dict | None:
    """
    Walk down the tree following *scope_path* (case-insensitive, quote-stripped).
    Returns the sub-dict at that scope, or None if any segment is missing.
    """
    if not scope_path:
        return tree
    node = tree
    for segment in scope_path.replace("\\", "/").split("/"):
        segment = _strip_quotes(segment).strip()
        if not segment:
            continue
        if not isinstance(node, dict):
            return None
        found = None
        for key in node:
            if _strip_quotes(key).lower() == segment.lower():
                found = key
                break
        if found is None:
            return None
        node = node[found]
    return node if isinstance(node, dict) else None


def _build_regex(pattern: str, first_name: str, last_name: str, descriptor: str) -> re.Pattern:
    """
    Convert a user-defined pattern with placeholders into a compiled regex.
    Placeholders are replaced first, then surrounding literals are escaped.
    Whitespace / separators between parts are made flexible.
    """
    placeholders = {
        "{first_initial}": re.escape(first_name[0]) if first_name else r"[A-Za-z]",
        "{first_name}": re.escape(first_name) if first_name else r"[A-Za-z]+",
        "{last_name}": re.escape(last_name) if last_name else r"[A-Za-z]+",
        "{descriptor}": re.escape(descriptor) if descriptor else r"[^/\\]+?",
        "{date}": _DATE_PATTERN,
        "{any}": r".+?",
    }

    parts: list[str] = []
    remaining = pattern
    while remaining:
        earliest_pos = len(remaining)
        earliest_ph = None
        for ph in placeholders:
            idx = remaining.lower().find(ph.lower())
            if idx != -1 and idx < earliest_pos:
                earliest_pos = idx
                earliest_ph = ph
        if earliest_ph is None:
            parts.append(re.escape(remaining))
            break
        if earliest_pos > 0:
            parts.append(re.escape(remaining[:earliest_pos]))
        parts.append(placeholders[earliest_ph])
        remaining = remaining[earliest_pos + len(earliest_ph):]

    # Allow flexible whitespace / separators between fragments
    regex_str = r"[\s_\-]*".join(p for p in parts if p)
    return re.compile(regex_str, re.IGNORECASE)


def _filter_by_extension(filenames: list[str], ext: str) -> list[str]:
    """If *ext* is provided (e.g. 'pdf'), keep only files whose extension matches."""
    if not ext:
        return filenames
    ext = ext.strip().lstrip(".").lower()
    return [f for f in filenames if f.rsplit(".", 1)[-1].lower() == ext]


def _collect_filenames(tree: dict, scope_path: str) -> list[str]:
    """
    Collect all leaf-node names (files) under *scope_path*.
    Empty scope = entire tree.  Names are quote-stripped.
    """
    node = _navigate_to_scope(tree, scope_path)
    if node is None:
        return []

    leaves: list[str] = []

    def walk(n: dict) -> None:
        for key, child in n.items():
            clean_key = _strip_quotes(key)
            if isinstance(child, dict) and len(child) > 0:
                walk(child)
            else:
                leaves.append(clean_key)

    walk(node)
    return leaves


def _collect_folder_names(tree: dict, scope_path: str) -> list[str]:
    """
    Collect all folder names (non-leaf nodes) under *scope_path*.
    Names are quote-stripped.
    """
    node = _navigate_to_scope(tree, scope_path)
    if node is None:
        return []

    folders: list[str] = []

    def walk(n: dict) -> None:
        for key, child in n.items():
            clean_key = _strip_quotes(key)
            if isinstance(child, dict) and len(child) > 0:
                folders.append(clean_key)
                walk(child)

    walk(node)
    return folders


def _count_items_in_node(node: dict) -> int:
    """Count immediate children (files + folders) of a node."""
    return len(node) if isinstance(node, dict) else 0


# ── Main entry point ─────────────────────────────────────────────

def run_audit(
    rules: list[AuditRule],
    tree_json: str,
    first_name: str,
    last_name: str,
) -> list[AuditResultItem]:
    """
    Run all rules against a parsed file tree and return results.
    """
    tree = json.loads(tree_json)
    results: list[AuditResultItem] = []

    for rule in rules:
        # ── required_file ────────────────────────────────────
        if rule.rule_type == "required_file":
            files = _collect_filenames(tree, rule.path_scope)
            files = _filter_by_extension(files, rule.file_ext)
            regex = _build_regex(rule.pattern, first_name, last_name, rule.descriptor)
            matched = [f for f in files if regex.search(f)]
            ext_note = f" (*.{rule.file_ext})" if rule.file_ext else ""
            results.append(AuditResultItem(
                rule_id=rule.id,
                rule_type=rule.rule_type,
                label=rule.label or rule.pattern,
                path_scope=rule.path_scope or "(entire tree)",
                pattern=rule.pattern,
                expected=f"At least 1 file matching pattern{ext_note}",
                passed=len(matched) >= 1,
                found_count=len(matched),
                matched_files=matched[:20],
            ))

        # ── required_folder ──────────────────────────────────
        elif rule.rule_type == "required_folder":
            target = rule.pattern.strip()
            if target:
                folders = _collect_folder_names(tree, rule.path_scope)
                matched = [f for f in folders if f.lower() == target.lower()]
                display_target = target
            else:
                scope = (rule.path_scope or "").replace("\\", "/").strip("/")
                if not scope:
                    results.append(AuditResultItem(
                        rule_id=rule.id,
                        rule_type=rule.rule_type,
                        label=rule.label or "(no folder specified)",
                        path_scope="(entire tree)",
                        pattern="",
                        expected="Folder must be specified via pattern or path scope",
                        passed=False,
                        found_count=0,
                        matched_files=[],
                    ))
                    continue
                node = _navigate_to_scope(tree, scope)
                display_target = scope.split("/")[-1]
                matched = [display_target] if node is not None else []

            results.append(AuditResultItem(
                rule_id=rule.id,
                rule_type=rule.rule_type,
                label=rule.label or f'Folder "{display_target}"',
                path_scope=rule.path_scope or "(entire tree)",
                pattern=target or display_target,
                expected=f'Folder "{display_target}" must exist',
                passed=len(matched) >= 1,
                found_count=len(matched),
                matched_files=matched[:10],
            ))

        # ── min_count ────────────────────────────────────────
        elif rule.rule_type == "min_count":
            files = _collect_filenames(tree, rule.path_scope)
            files = _filter_by_extension(files, rule.file_ext)
            regex = _build_regex(rule.pattern, first_name, last_name, rule.descriptor)
            matched = [f for f in files if regex.search(f)]
            ext_note = f" (*.{rule.file_ext})" if rule.file_ext else ""
            results.append(AuditResultItem(
                rule_id=rule.id,
                rule_type=rule.rule_type,
                label=rule.label or rule.pattern,
                path_scope=rule.path_scope or "(entire tree)",
                pattern=rule.pattern,
                expected=f"At least {rule.min_count} file(s){ext_note}",
                passed=len(matched) >= rule.min_count,
                found_count=len(matched),
                matched_files=matched[:20],
            ))

        # ── no_empty_folder ──────────────────────────────────
        elif rule.rule_type == "no_empty_folder":
            node = _navigate_to_scope(tree, rule.path_scope)
            if node is None:
                results.append(AuditResultItem(
                    rule_id=rule.id,
                    rule_type=rule.rule_type,
                    label=rule.label or "No empty folders",
                    path_scope=rule.path_scope or "(entire tree)",
                    pattern=rule.pattern,
                    expected="Folder must exist and not be empty",
                    passed=False,
                    found_count=0,
                    matched_files=["(scope path not found)"],
                ))
                continue

            # Check the scope folder itself
            item_count = _count_items_in_node(node)
            empty_folders: list[str] = []
            scope_label = rule.path_scope or "(root)"

            if item_count == 0:
                empty_folders.append(scope_label)

            # Optionally check immediate subfolders too
            if rule.check_subfolders:
                for key, child in node.items():
                    clean_key = _strip_quotes(key)
                    if isinstance(child, dict):
                        if _count_items_in_node(child) == 0:
                            empty_folders.append(f"{scope_label}/{clean_key}")

            passed = len(empty_folders) == 0
            results.append(AuditResultItem(
                rule_id=rule.id,
                rule_type=rule.rule_type,
                label=rule.label or f'No empty folders in "{scope_label}"',
                path_scope=rule.path_scope or "(entire tree)",
                pattern=rule.pattern,
                expected="No empty folders" + (" (including subfolders)" if rule.check_subfolders else ""),
                passed=passed,
                found_count=len(empty_folders),
                matched_files=empty_folders[:20],
            ))

        # ── file_extension ───────────────────────────────────
        elif rule.rule_type == "file_extension":
            files = _collect_filenames(tree, rule.path_scope)
            ext = rule.file_ext.strip().lstrip(".").lower() if rule.file_ext else ""
            if ext:
                matched = [f for f in files if f.rsplit(".", 1)[-1].lower() == ext]
            else:
                matched = files  # no ext filter = count all files
            results.append(AuditResultItem(
                rule_id=rule.id,
                rule_type=rule.rule_type,
                label=rule.label or f"*.{ext or '*'} files",
                path_scope=rule.path_scope or "(entire tree)",
                pattern=f"*.{ext}" if ext else "*.*",
                expected=f"At least {rule.min_count} .{ext} file(s)" if ext else f"At least {rule.min_count} file(s)",
                passed=len(matched) >= rule.min_count,
                found_count=len(matched),
                matched_files=matched[:20],
            ))

    return results
