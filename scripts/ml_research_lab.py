#!/usr/bin/env python3
"""
Bharat Air Defence Atlas - Offline Reproducible ML Research Lab Pipeline (Section 12)

Implements strictly non-operational, rights-clean educational ML prototypes:
1. Synthetic procedural documentary silhouette classification (PyTorch CUDA/MPS/CPU
   with pure NumPy fallback if torch is unavailable in minimal headless environments).
2. Perceptual difference hash (dHash) & cosine similarity near-duplicate triage.
3. Canonical research corpus evidence-gap & timeline consistency summary.

Policy Notice: Outputs are strictly advisory research prototypes trained exclusively
on procedural geometric silhouettes (zero copyrighted media, zero operational targets).
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import platform
import random
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

try:
    import torch
    import torch.nn as nn

    HAS_TORCH = True
except Exception:
    torch = None  # type: ignore
    nn = None  # type: ignore
    HAS_TORCH = False

try:
    import sklearn

    SKLEARN_VERSION = getattr(sklearn, "__version__", "unknown")
except Exception:
    SKLEARN_VERSION = "unavailable"


SEED = 42
CLASSES = [
    "missile_airframe",
    "launcher_vehicle",
    "radar_sensor",
    "naval_vls",
    "diagram_schematic",
]
SAMPLES_PER_CLASS = 14
IMAGE_SIZE = 64


def detect_compute_environment() -> dict[str, Any]:
    if HAS_TORCH and torch is not None:
        if torch.cuda.is_available():
            dev_name = torch.cuda.get_device_name(0)
            return {
                "runtime_mode": "pytorch_cuda",
                "device_label": f"cuda:0 ({dev_name})",
                "cuda_available": True,
                "mps_available": False,
                "torch_version": torch.__version__,
                "numpy_version": np.__version__,
                "sklearn_version": SKLEARN_VERSION,
                "python_version": platform.python_version(),
            }
        mps_avail = bool(
            hasattr(torch.backends, "mps") and torch.backends.mps.is_available()
        )
        if mps_avail:
            return {
                "runtime_mode": "pytorch_mps",
                "device_label": "mps (Apple Metal)",
                "cuda_available": False,
                "mps_available": True,
                "torch_version": torch.__version__,
                "numpy_version": np.__version__,
                "sklearn_version": SKLEARN_VERSION,
                "python_version": platform.python_version(),
            }
        return {
            "runtime_mode": "pytorch_cpu",
            "device_label": "cpu (PyTorch)",
            "cuda_available": False,
            "mps_available": False,
            "torch_version": torch.__version__,
            "numpy_version": np.__version__,
            "sklearn_version": SKLEARN_VERSION,
            "python_version": platform.python_version(),
        }

    return {
        "runtime_mode": "numpy_cpu_fallback",
        "device_label": "cpu (NumPy deterministic fallback)",
        "cuda_available": False,
        "mps_available": False,
        "torch_version": "not_installed",
        "numpy_version": np.__version__,
        "sklearn_version": SKLEARN_VERSION,
        "python_version": platform.python_version(),
    }


def render_procedural_silhouette(
    cls_name: str, variant_idx: int, rng: random.Random
) -> Image.Image:
    """Render synthetic procedural educational documentary geometry (CC BY 4.0)."""
    bg = 18 + (variant_idx % 4) * 3
    img = Image.new("L", (IMAGE_SIZE, IMAGE_SIZE), color=bg)
    draw = ImageDraw.Draw(img)
    jitter = rng.randint(-3, 3)

    if cls_name == "missile_airframe":
        y0 = 32 + jitter
        # Slender horizontal airframe body + tapered ogive nose + aft fins
        draw.rectangle([10, y0 - 3, 50, y0 + 3], fill=215)
        draw.polygon([(50, y0 - 3), (58, y0), (50, y0 + 3)], fill=235)
        draw.polygon([(12, y0 - 3), (18, y0 - 11), (22, y0 - 3)], fill=190)
        draw.polygon([(12, y0 + 3), (18, y0 + 11), (22, y0 + 3)], fill=190)
        draw.line([(0, 56), (63, 56)], fill=70, width=1)
    elif cls_name == "launcher_vehicle":
        base_y = 44 + (jitter // 2)
        draw.line([(2, base_y + 7), (61, base_y + 7)], fill=110, width=2)
        draw.rectangle([12, base_y - 8, 48, base_y + 2], fill=185)
        for wx in (16, 28, 42):
            draw.ellipse([wx - 4, base_y + 1, wx + 4, base_y + 7], fill=230)
        # Angled canister tubes
        draw.line([(24, base_y - 8), (48, base_y - 26)], fill=245, width=4)
        draw.line([(22, base_y - 12), (45, base_y - 30)], fill=215, width=3)
    elif cls_name == "radar_sensor":
        cx = 32 + jitter
        draw.line([(cx - 8, 56), (cx + 8, 56)], fill=160, width=2)
        draw.rectangle([cx - 3, 24, cx + 3, 55], fill=175)
        # Parabolic dish / array dome top
        draw.arc([cx - 15, 8, cx + 15, 32], start=190, end=350, fill=240, width=3)
        draw.line([(cx, 18), (cx + 12, 10)], fill=220, width=2)
        draw.ellipse([cx - 6, 14, cx + 6, 26], outline=210, width=2)
    elif cls_name == "naval_vls":
        hy = 48 + (jitter // 2)
        # Ship deck profile + vertical cold/hot launch column
        draw.polygon([(4, hy), (58, hy), (50, hy + 10), (10, hy + 10)], fill=175)
        draw.rectangle([18, hy - 8, 30, hy], fill=200)
        # Vertical canister hatches & vertical upward trajectory line
        for vx in (35, 41, 47):
            draw.rectangle([vx, hy - 2, vx + 3, hy], fill=235)
        draw.line([(42, hy - 4), (42, 8)], fill=250, width=2)
    elif cls_name == "diagram_schematic":
        # Clean technical blueprint card with bounding frames & horizontal callouts
        draw.rectangle([4, 4, 59, 59], outline=140, width=1)
        draw.line([(4, 15), (59, 15)], fill=120, width=1)
        draw.line([(32, 15), (32, 59)], fill=110, width=1)
        draw.rectangle([8 + (jitter % 2), 20, 27, 36], outline=220, width=1)
        draw.line([(36, 24), (54, 24)], fill=230, width=1)
        draw.line([(36, 32), (52, 32)], fill=210, width=1)
        draw.line([(36, 40), (55, 40)], fill=190, width=1)

    if variant_idx % 3 == 1:
        img = img.filter(ImageFilter.GaussianBlur(radius=0.5))
    return img


def extract_features(img: Image.Image) -> np.ndarray:
    """Extract deterministic 12-dim interpretable morphology descriptor."""
    arr = np.asarray(img, dtype=np.float32) / 255.0
    gx = np.abs(np.diff(arr, axis=1))
    gy = np.abs(np.diff(arr, axis=0))

    h, w = arr.shape
    top_mean = float(arr[: h // 2, :].mean())
    bot_mean = float(arr[h // 2 :, :].mean())
    left_mean = float(arr[:, : w // 2].mean())
    right_mean = float(arr[:, w // 2 :].mean())
    center_mean = float(arr[16:48, 16:48].mean())

    horiz_edge = float(gy.mean())
    vert_edge = float(gx.mean())
    edge_ratio = float(horiz_edge / (vert_edge + 1e-5))
    active_ratio = float((arr > 0.35).mean())
    peak_ratio = float((arr > 0.75).mean())
    row_profile_std = float(arr.mean(axis=1).std())
    col_profile_std = float(arr.mean(axis=0).std())

    return np.array(
        [
            top_mean,
            bot_mean,
            left_mean,
            right_mean,
            center_mean,
            horiz_edge,
            vert_edge,
            min(edge_ratio, 5.0) / 5.0,
            active_ratio,
            peak_ratio,
            row_profile_std,
            col_profile_std,
        ],
        dtype=np.float32,
    )


def compute_dhash(img: Image.Image, size: int = 8) -> int:
    """Compute 64-bit difference hash (dHash) over grayscale gradient."""
    resized = img.convert("L").resize((size + 1, size), Image.Resampling.BILINEAR)
    pixels = np.asarray(resized, dtype=np.int16)
    diff = pixels[:, 1:] > pixels[:, :-1]
    bits = 0
    for val in diff.flatten():
        bits = (bits << 1) | int(bool(val))
    return bits


def hamming_distance(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def run_classifier_benchmark(env_info: dict[str, Any]) -> dict[str, Any]:
    rng = random.Random(SEED)
    np.random.seed(SEED)

    train_x: list[np.ndarray] = []
    train_y: list[int] = []
    test_x: list[np.ndarray] = []
    test_y: list[int] = []

    # Strictly grouped split by style parity / index to avoid duplicate leakage
    for c_idx, cls_name in enumerate(CLASSES):
        for sample_i in range(SAMPLES_PER_CLASS):
            img = render_procedural_silhouette(cls_name, sample_i, rng)
            feat = extract_features(img)
            if sample_i % 7 in (0, 1):
                test_x.append(feat)
                test_y.append(c_idx)
            else:
                train_x.append(feat)
                train_y.append(c_idx)

    X_tr = np.vstack(train_x)
    y_tr = np.array(train_y, dtype=np.int64)
    X_te = np.vstack(test_x)
    y_te = np.array(test_y, dtype=np.int64)

    mean = X_tr.mean(axis=0, keepdims=True)
    std = np.maximum(X_tr.std(axis=0, keepdims=True), 1e-4)
    X_tr_norm = (X_tr - mean) / std
    X_te_norm = (X_te - mean) / std

    t0 = time.perf_counter()
    if HAS_TORCH and torch is not None and nn is not None:
        torch.manual_seed(SEED)
        if torch.cuda.is_available():
            torch.cuda.manual_seed_all(SEED)
            device = torch.device("cuda:0")
        elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            device = torch.device("mps")
        else:
            device = torch.device("cpu")

        model = nn.Sequential(
            nn.Linear(X_tr_norm.shape[1], 32),
            nn.ReLU(),
            nn.Linear(32, len(CLASSES)),
        ).to(device)
        opt = torch.optim.AdamW(model.parameters(), lr=0.03, weight_decay=1e-4)
        loss_fn = nn.CrossEntropyLoss()

        tx = torch.tensor(X_tr_norm, dtype=torch.float32, device=device)
        ty = torch.tensor(y_tr, dtype=torch.long, device=device)
        for _ in range(180):
            opt.zero_grad()
            logits = model(tx)
            loss = loss_fn(logits, ty)
            loss.backward()
            opt.step()

        with torch.no_grad():
            test_logits = model(torch.tensor(X_te_norm, dtype=torch.float32, device=device))
            preds = torch.argmax(test_logits, dim=1).cpu().numpy()
    else:
        # Closed-form one-hot ridge classifier fallback cleanly preserving Section 12.3 CPU portability
        num_c = len(CLASSES)
        Y_oh = np.eye(num_c, dtype=np.float32)[y_tr]
        reg = 1e-2 * np.eye(X_tr_norm.shape[1], dtype=np.float32)
        weights = np.linalg.solve(X_tr_norm.T @ X_tr_norm + reg, X_tr_norm.T @ Y_oh)
        preds = np.argmax(X_te_norm @ weights, axis=1)

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    cm = np.zeros((len(CLASSES), len(CLASSES)), dtype=int)
    for actual, pred in zip(y_te, preds):
        cm[int(actual), int(pred)] += 1

    per_class = []
    for idx, cls_name in enumerate(CLASSES):
        tp = int(cm[idx, idx])
        fp = int(cm[:, idx].sum() - tp)
        fn = int(cm[idx, :].sum() - tp)
        support = int(cm[idx, :].sum())
        prec = round(tp / max(tp + fp, 1), 3)
        rec = round(tp / max(tp + fn, 1), 3)
        per_class.append(
            {
                "class_name": cls_name,
                "support": support,
                "precision": prec,
                "recall": rec,
            }
        )

    accuracy = round(float((preds == y_te).mean()), 4)
    return {
        "task_id": "ml_task_documentary_silhouette_cls",
        "title": "Procedural Documentary Silhouette Classification (Advisory)",
        "runtime": env_info,
        "random_seed": SEED,
        "dataset_provenance": "100% synthetic procedural PIL geometric renders (CC BY 4.0; zero copyrighted external photos)",
        "train_samples": int(len(X_tr)),
        "eval_samples": int(len(X_te)),
        "eval_accuracy": accuracy,
        "execution_ms": elapsed_ms,
        "classes": CLASSES,
        "confusion_matrix": cm.tolist(),
        "per_class_metrics": per_class,
        "human_review_boundary": "Advisory prototype only: coarse visual category tags require curator verification before linking to system dossiers.",
    }


def run_dedupe_benchmark() -> dict[str, Any]:
    rng = random.Random(SEED + 100)
    anchors = [
        ("sim_akash_profile", "missile_airframe"),
        ("sim_qrsam_launcher", "launcher_vehicle"),
        ("sim_rajendra_mfr", "radar_sensor"),
        ("sim_vlsrsam_cell", "naval_vls"),
        ("sim_blueprint_card", "diagram_schematic"),
    ]

    pairs = []
    tp = fp = fn = tn = 0
    for idx, (anchor_id, cls_name) in enumerate(anchors):
        base_img = render_procedural_silhouette(cls_name, idx, rng)
        dup_img = base_img.point(lambda p: min(255, int(p * 1.04) + 2)).filter(
            ImageFilter.GaussianBlur(radius=0.4)
        )
        other_cls = CLASSES[(CLASSES.index(cls_name) + 1) % len(CLASSES)]
        diff_img = render_procedural_silhouette(other_cls, idx + 3, rng)

        d_dup = hamming_distance(compute_dhash(base_img), compute_dhash(dup_img))
        d_diff = hamming_distance(compute_dhash(base_img), compute_dhash(diff_img))

        f_base = extract_features(base_img)
        f_dup = extract_features(dup_img)
        f_diff = extract_features(diff_img)
        cos_dup = round(
            float(np.dot(f_base, f_dup) / (np.linalg.norm(f_base) * np.linalg.norm(f_dup) + 1e-6)),
            4,
        )
        cos_diff = round(
            float(np.dot(f_base, f_diff) / (np.linalg.norm(f_base) * np.linalg.norm(f_diff) + 1e-6)),
            4,
        )

        dup_pred = d_dup <= 12
        diff_pred = d_diff <= 12
        if dup_pred:
            tp += 1
        else:
            fn += 1
        if diff_pred:
            fp += 1
        else:
            tn += 1

        pairs.append(
            {
                "anchor_id": anchor_id,
                "documentary_class": cls_name,
                "near_duplicate_dhash_distance": d_dup,
                "near_duplicate_cosine_sim": cos_dup,
                "distinct_class_dhash_distance": d_diff,
                "distinct_class_cosine_sim": cos_diff,
                "triage_status": "advisory_duplicate_candidate" if dup_pred else "distinct_keep",
            }
        )

    return {
        "task_id": "ml_task_media_dhash_dedupe",
        "title": "64-Bit Perceptual dHash & Feature Cosine Media Deduplication (Advisory)",
        "threshold_dhash_bits": 12,
        "precision": round(tp / max(tp + fp, 1), 3),
        "recall": round(tp / max(tp + fn, 1), 3),
        "evaluated_pairs": len(pairs) * 2,
        "sample_results": pairs,
        "human_review_boundary": "Flagged near-duplicates require human curator sign-off preserving rights and archival crop provenance.",
    }


def summarize_seed_corpus(repo_root: Path) -> dict[str, Any]:
    sys_doc = json.loads((repo_root / "data/seed/systems.json").read_text("utf-8"))
    claims = [
        json.loads(line)
        for line in (repo_root / "data/seed/claims.jsonl").read_text("utf-8").splitlines()
        if line.strip()
    ]
    events = [
        json.loads(line)
        for line in (repo_root / "data/seed/timeline_events.jsonl").read_text("utf-8").splitlines()
        if line.strip()
    ]
    gaps = [
        json.loads(line)
        for line in (repo_root / "data/seed/research_gaps.jsonl").read_text("utf-8").splitlines()
        if line.strip()
    ]

    tier_counts = {}
    for c in claims:
        st = c.get("evidence_status", "unknown")
        tier_counts[st] = tier_counts.get(st, 0) + 1

    return {
        "dataset_version": sys_doc.get("dataset_version", "unknown"),
        "verified_systems": len(sys_doc.get("systems", [])),
        "variants": len(sys_doc.get("variants", [])),
        "approved_claims": len(claims),
        "timeline_events": len(events),
        "research_gaps": len(gaps),
        "evidence_status_distribution": tier_counts,
    }


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    env_info = detect_compute_environment()
    cls_res = run_classifier_benchmark(env_info)
    dedupe_res = run_dedupe_benchmark()
    corpus = summarize_seed_corpus(repo_root)

    report = {
        "report_id": "ml_research_lab_slice6_v1",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "model_card": {
            "model_id": "atlas-procedural-silhouette-mlp-v1",
            "revision_hash": hashlib.sha256(
                f"{SEED}:{','.join(CLASSES)}:{cls_res['dataset_provenance']}".encode("utf-8")
            ).hexdigest()[:16],
            "licence": "MIT code / CC BY 4.0 procedural training samples",
            "training_data_policy": "Exclusively procedural synthetic silhouettes; zero copyrighted news/archival images used for training.",
            "intended_use": "Offline research curation aid for broad visual class hints, media deduplication, and timeline anomaly auditing.",
            "prohibited_uses": [
                "No autonomous approval into canonical public database.",
                "No system/variant identification from unlabelled photographs.",
                "No operational telemetry, trajectory, guidance, or targeting inference.",
            ],
            "known_limitations": [
                f"Trained on {cls_res['train_samples']} synthetic geometric abstractions; accuracy on noisy historical black-and-white scan artifacts requires separate human-curated evaluation.",
                "Never overrides human attribution or rights clearance checks.",
            ],
        },
        "corpus_snapshot": corpus,
        "classifier_experiment": cls_res,
        "dedupe_experiment": dedupe_res,
    }

    out_path = repo_root / "data/seed/ml_lab_report.json"
    out_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(
        f"ML LAB COMPLETE: mode={env_info['runtime_mode']} device='{env_info['device_label']}' "
        f"acc={cls_res['eval_accuracy']} dedupe_prec={dedupe_res['precision']} "
        f"dedupe_rec={dedupe_res['recall']} -> {out_path}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
