"""Verify, clean, and split the Oxford 102 Flowers dataset without data leakage."""

import argparse
import json
import tarfile
from pathlib import Path
import pandas as pd
from PIL import Image
import requests
from scipy.io import loadmat
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATASET_DIR = Path(__file__).resolve().parent
RAW_DIR = DATASET_DIR / "raw"
SPLITS_DIR = DATASET_DIR / "splits"
EVAL_DIR = BASE_DIR / "AI_Model" / "evaluation"
SPECIES_THUMB_DIR = BASE_DIR / "uploads" / "species"

S3_ARCHIVE_URL = "https://s3.amazonaws.com/fast-ai-imageclas/oxford-102-flowers.tgz"


def download_file(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        print(f"Using cached {dest.name}")
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {url} -> {dest}...")
    with requests.get(
        url,
        headers={"User-Agent": "FloraVisionAI/1.0"},
        stream=True,
        timeout=180,
    ) as resp:
        resp.raise_for_status()
        with open(dest, "wb") as out:
            for chunk in resp.iter_content(chunk_size=1024 * 512):
                if chunk:
                    out.write(chunk)
    print(f"Downloaded {dest.name} ({dest.stat().st_size / (1024 * 1024):.1f} MB)")


def verify_image(path: Path) -> bool:
    try:
        with Image.open(path) as img:
            img.verify()
        with Image.open(path) as img:
            img.convert("RGB")
        return True
    except Exception:
        return False


def _collect_records_from_fastai_layout(fastai_dir: Path) -> list[dict]:
    records = []
    seen = set()
    for split_txt in ("train.txt", "valid.txt", "test.txt"):
        txt_path = fastai_dir / split_txt
        if not txt_path.exists():
            continue
        with open(txt_path, "r", encoding="utf-8") as fh:
            for line in fh:
                parts = line.strip().split()
                if len(parts) != 2:
                    continue
                rel_img, label_str = parts
                img_path = fastai_dir / rel_img
                if img_path in seen:
                    continue
                seen.add(img_path)
                records.append({"path": img_path, "label": int(label_str)})
    return records


def _collect_records_from_vgg_layout(raw_dir: Path) -> list[dict]:
    labels_mat = loadmat(raw_dir / "imagelabels.mat")
    labels = labels_mat["labels"][0]
    jpg_dir = raw_dir / "jpg"
    records = []
    for idx, label_1based in enumerate(labels, start=1):
        records.append(
            {
                "path": jpg_dir / f"image_{idx:05d}.jpg",
                "label": int(label_1based) - 1,
            }
        )
    return records


def prepare_dataset(val_size: float = 0.15, test_size: float = 0.15, seed: int = 42):
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    SPLITS_DIR.mkdir(parents=True, exist_ok=True)
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    SPECIES_THUMB_DIR.mkdir(parents=True, exist_ok=True)

    fastai_dir = RAW_DIR / "oxford-102-flowers"
    if not fastai_dir.exists() and not (RAW_DIR / "imagelabels.mat").exists():
        archive_path = RAW_DIR / "oxford-102-flowers.tgz"
        download_file(S3_ARCHIVE_URL, archive_path)
        print("Extracting oxford-102-flowers.tgz...")
        with tarfile.open(archive_path, "r:gz") as tar:
            tar.extractall(path=RAW_DIR, filter="data")

    if fastai_dir.exists():
        raw_records = _collect_records_from_fastai_layout(fastai_dir)
    else:
        raw_records = _collect_records_from_vgg_layout(RAW_DIR)

    verified_records = []
    corrupted = 0
    for rec in raw_records:
        img_path = rec["path"]
        if not img_path.exists() or not verify_image(img_path):
            corrupted += 1
            continue
        verified_records.append(
            {
                "filepath": str(img_path.resolve()),
                "label": rec["label"],
            }
        )

    df = pd.DataFrame(verified_records)
    print(
        f"Verified {len(df)} valid images across {df['label'].nunique()} classes "
        f"(corrupted/skipped: {corrupted})."
    )

    # Copy 1 clean representative thumbnail per class for the Botanical Atlas
    for class_idx, group in df.groupby("label"):
        thumb_dest = SPECIES_THUMB_DIR / f"class_{int(class_idx):03d}.jpg"
        if not thumb_dest.exists():
            src_img = Path(group.iloc[0]["filepath"])
            with Image.open(src_img) as im:
                rgb = im.convert("RGB")
                rgb.thumbnail((640, 640))
                rgb.save(thumb_dest, format="JPEG", quality=88)

    # Stratified train / val / test split with zero overlap
    train_df, temp_df = train_test_split(
        df,
        test_size=(val_size + test_size),
        stratify=df["label"],
        random_state=seed,
    )
    rel_test = test_size / (val_size + test_size)
    val_df, test_df = train_test_split(
        temp_df,
        test_size=rel_test,
        stratify=temp_df["label"],
        random_state=seed,
    )

    train_df.to_csv(SPLITS_DIR / "train.csv", index=False)
    val_df.to_csv(SPLITS_DIR / "val.csv", index=False)
    test_df.to_csv(SPLITS_DIR / "test.csv", index=False)

    class_map = {str(i): i for i in range(102)}
    (EVAL_DIR / "class_indices.json").write_text(
        json.dumps(class_map, indent=2), encoding="utf-8"
    )

    summary = {
        "dataset": "Oxford 102 Flowers",
        "total_images": len(df),
        "num_classes": int(df["label"].nunique()),
        "corrupted_skipped": corrupted,
        "train_count": len(train_df),
        "val_count": len(val_df),
        "test_count": len(test_df),
        "seed": seed,
    }
    (DATASET_DIR / "dataset_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    print(f"Splits saved -> Train: {len(train_df)}, Val: {len(val_df)}, Test: {len(test_df)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Prepare Oxford 102 Flowers dataset")
    parser.add_argument("--val-size", type=float, default=0.15)
    parser.add_argument("--test-size", type=float, default=0.15)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    prepare_dataset(val_size=args.val_size, test_size=args.test_size, seed=args.seed)
