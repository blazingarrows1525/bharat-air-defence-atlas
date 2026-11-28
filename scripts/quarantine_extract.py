#!/usr/bin/env python3
"""
Isolated quarantine document inspection and extraction worker (Section 13.3 / THR-07).
Validates file size, magic bytes, archive/executable spoofing, and page/character
decompression bounds before safely reading plain text using pypdf.

Security guarantees:
- Treats every input file strictly as untrusted data (no eval/exec/shell).
- Never writes into public corpus stores or web directories.
- Emits deterministic single-line JSON for Node/TypeScript quarantine ingestion.
"""

import argparse
import hashlib
import io
import json
import os
import re
import sys

try:
    from pypdf import PdfReader
except Exception as exc:  # pragma: no cover - runtime guard
    PdfReader = None
    PYPDF_IMPORT_ERROR = str(exc)
else:
    PYPDF_IMPORT_ERROR = None


DISALLOWED_MAGIC_PREFIXES = (
    (b"MZ", "PE/DOS executable binary header detected (spoofed upload rejected)"),
    (b"\x7fELF", "ELF executable binary header detected (rejected)"),
    (b"PK\x03\x04", "ZIP/archive container detected; nested archives rejected under anti-bomb policy"),
    (b"\x1f\x8b", "GZIP archive stream detected (rejected)"),
    (b"Rar!", "RAR archive stream detected (rejected)"),
    (b"BZh", "BZIP2 compressed stream detected (rejected)"),
    (b"\xfe\xed\xfa\xce", "Mach-O binary header detected (rejected)"),
    (b"\xcf\xfa\xed\xfe", "Mach-O 64-bit binary header detected (rejected)"),
    (b"#!", "Executable script shebang header detected (rejected)"),
)

SUSPICIOUS_HTML_RE = re.compile(r"<\s*(script|iframe|object|embed|svg)\b", re.IGNORECASE)
CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def inspect_quarantined_file(
    file_path: str,
    declared_mime: str = "application/pdf",
    max_bytes: int = 5 * 1024 * 1024,
    max_pages: int = 40,
    max_chars: int = 250_000,
) -> dict:
    if not os.path.isfile(file_path):
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "missing",
            "sha256": "",
            "byte_size": 0,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "Quarantined file not found on disk.",
        }

    byte_size = os.path.getsize(file_path)
    if byte_size <= 0:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "empty",
            "sha256": hashlib.sha256(b"").hexdigest(),
            "byte_size": 0,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "Zero-byte upload rejected.",
        }

    if byte_size > max_bytes:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "oversized",
            "sha256": "",
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": f"Upload exceeds max limit ({byte_size} > {max_bytes} bytes).",
        }

    with open(file_path, "rb") as fh:
        raw = fh.read()

    digest = hashlib.sha256(raw).hexdigest()
    head = raw[:32].lstrip()

    for magic, reason in DISALLOWED_MAGIC_PREFIXES:
        if head.startswith(magic) or raw.startswith(magic):
            return {
                "ok": False,
                "scan_status": "rejected_unsafe",
                "detected_kind": "blocked_binary_or_archive",
                "sha256": digest,
                "byte_size": byte_size,
                "page_count": None,
                "extracted_text_preview": "",
                "full_extracted_text": "",
                "safety_notes": reason,
            }

    lower_head = raw[:512].decode("utf-8", errors="ignore")
    if SUSPICIOUS_HTML_RE.search(lower_head):
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "active_markup_spoof",
            "sha256": digest,
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "Active script/HTML/SVG markup detected in upload header (rejected).",
        }

    is_pdf_header = b"%PDF-" in raw[:16]
    ext = os.path.splitext(file_path)[1].lower()
    wants_pdf = declared_mime == "application/pdf" or ext == ".pdf"

    if wants_pdf and not is_pdf_header:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "mime_mismatch",
            "sha256": digest,
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "MIME/extension mismatch: file claims PDF but lacks %PDF- magic header.",
        }

    if is_pdf_header:
        if PdfReader is None:
            return {
                "ok": False,
                "scan_status": "rejected_unsafe",
                "detected_kind": "pypdf_unavailable",
                "sha256": digest,
                "byte_size": byte_size,
                "page_count": None,
                "extracted_text_preview": "",
                "full_extracted_text": "",
                "safety_notes": f"pypdf unavailable in isolated worker: {PYPDF_IMPORT_ERROR}",
            }

        try:
            reader = PdfReader(io.BytesIO(raw), strict=False)
            page_count = len(reader.pages)
            if page_count == 0 or page_count > max_pages:
                return {
                    "ok": False,
                    "scan_status": "rejected_unsafe",
                    "detected_kind": "application/pdf",
                    "sha256": digest,
                    "byte_size": byte_size,
                    "page_count": page_count,
                    "extracted_text_preview": "",
                    "full_extracted_text": "",
                    "safety_notes": f"PDF page count {page_count} violates policy bounds (1..{max_pages}).",
                }

            chunks = []
            total_chars = 0
            for idx, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                cleaned = CONTROL_CHARS_RE.sub(" ", text).strip()
                total_chars += len(cleaned)
                if total_chars > max_chars:
                    return {
                        "ok": False,
                        "scan_status": "rejected_unsafe",
                        "detected_kind": "application/pdf",
                        "sha256": digest,
                        "byte_size": byte_size,
                        "page_count": page_count,
                        "extracted_text_preview": "",
                        "full_extracted_text": "",
                        "safety_notes": f"Extracted PDF text exceeds decompression cap ({max_chars} chars at page {idx + 1}).",
                    }
                if cleaned:
                    chunks.append(cleaned)

            full_text = "\n\n".join(chunks)
            preview = full_text[:800] if full_text else "[PDF parsed cleanly; zero extractable text layer (scanned/image PDF).]"
            return {
                "ok": True,
                "scan_status": "quarantined_extracted",
                "detected_kind": "application/pdf",
                "sha256": digest,
                "byte_size": byte_size,
                "page_count": page_count,
                "extracted_text_preview": preview,
                "full_extracted_text": full_text,
                "safety_notes": f"Passed magic-byte & pypdf bounds ({page_count} page(s), {len(full_text)} chars). Held in quarantine pending human reviewer approval.",
            }
        except Exception as exc:
            return {
                "ok": False,
                "scan_status": "rejected_unsafe",
                "detected_kind": "corrupt_pdf",
                "sha256": digest,
                "byte_size": byte_size,
                "page_count": None,
                "extracted_text_preview": "",
                "full_extracted_text": "",
                "safety_notes": f"Malformed or encrypted PDF rejected safely: {str(exc)[:180]}",
            }

    # Plain UTF-8 text / markdown fallback
    if b"\x00" in raw:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "binary_nul",
            "sha256": digest,
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "NUL binary bytes detected in text upload (rejected).",
        }

    try:
        decoded = raw.decode("utf-8")
    except UnicodeDecodeError:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "non_utf8_binary",
            "sha256": digest,
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": "Non-UTF-8 byte stream rejected for text upload.",
        }

    if len(decoded) > max_chars:
        return {
            "ok": False,
            "scan_status": "rejected_unsafe",
            "detected_kind": "text/plain",
            "sha256": digest,
            "byte_size": byte_size,
            "page_count": None,
            "extracted_text_preview": "",
            "full_extracted_text": "",
            "safety_notes": f"Text upload exceeds char cap ({max_chars}).",
        }

    cleaned = CONTROL_CHARS_RE.sub(" ", decoded).strip()
    return {
        "ok": True,
        "scan_status": "quarantined_extracted",
        "detected_kind": "text/plain",
        "sha256": digest,
        "byte_size": byte_size,
        "page_count": 1,
        "extracted_text_preview": cleaned[:800],
        "full_extracted_text": cleaned,
        "safety_notes": "Passed UTF-8 text validation & script screening. Held in quarantine pending reviewer approval.",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Isolated quarantine upload inspector")
    parser.add_argument("--input", required=True, help="Path to quarantined upload file")
    parser.add_argument("--declared-mime", default="application/pdf")
    parser.add_argument("--max-bytes", type=int, default=5 * 1024 * 1024)
    parser.add_argument("--max-pages", type=int, default=40)
    parser.add_argument("--max-chars", type=int, default=250_000)
    args = parser.parse_args()

    result = inspect_quarantined_file(
        file_path=args.input,
        declared_mime=args.declared_mime,
        max_bytes=args.max_bytes,
        max_pages=args.max_pages,
        max_chars=args.max_chars,
    )
    sys.stdout.write(json.dumps(result, ensure_ascii=False) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
