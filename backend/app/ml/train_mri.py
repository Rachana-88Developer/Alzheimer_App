"""Download, train, and evaluate the MRI classifier on the Kaggle dataset."""
import argparse
import os
import shutil
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import torch
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from torch import nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from torchvision.transforms import InterpolationMode

from .mri_classifier import AlzheimerMRICNN, KAGGLE_MRI_CLASSES, WEIGHTS_PATH

BACKEND_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BACKEND_DIR / "data" / "kaggle_alzheimer"
ARCHIVE_PATH = BACKEND_DIR / "data" / "kaggle_alzheimer.zip"
DATASET_URL = (
    "https://www.kaggle.com/api/v1/datasets/download/"
    "karthickm18itr043/alzheimer?datasetVersionNumber=1"
)
FOLDER_TO_CLASS = {
    "NonDemented": "Non Demented",
    "VeryMildDemented": "Very Mild Demented",
    "MildDemented": "Mild Demented",
    "ModerateDemented": "Moderate Demented",
}


def _find_split(root: Path, split: str) -> Path:
    expected = set(FOLDER_TO_CLASS)
    for candidate in sorted(root.rglob(split)):
        if candidate.is_dir() and expected.issubset(
            {path.name for path in candidate.iterdir() if path.is_dir()}
        ):
            return candidate
    raise FileNotFoundError(
        f"Could not find Kaggle '{split}' directory with the four expected class folders in {root}"
    )


def _download_dataset() -> None:
    DATA_DIR.parent.mkdir(parents=True, exist_ok=True)
    if not ARCHIVE_PATH.is_file():
        temporary_archive = ARCHIVE_PATH.with_suffix(".zip.part")
        try:
            print(f"Downloading Kaggle dataset to {ARCHIVE_PATH}")
            urllib.request.urlretrieve(DATASET_URL, temporary_archive)
            temporary_archive.replace(ARCHIVE_PATH)
        finally:
            if temporary_archive.exists():
                temporary_archive.unlink()

    with tempfile.TemporaryDirectory(prefix="alzheimer-kaggle-", dir=DATA_DIR.parent) as temp:
        extraction_dir = Path(temp)
        with zipfile.ZipFile(ARCHIVE_PATH) as archive:
            root = extraction_dir.resolve()
            for member in archive.infolist():
                destination = (extraction_dir / member.filename).resolve()
                if os.path.commonpath((str(root), str(destination))) != str(root):
                    raise ValueError(f"Unsafe path in Kaggle archive: {member.filename}")
            archive.extractall(extraction_dir)

        _find_split(extraction_dir, "train")
        _find_split(extraction_dir, "test")
        if DATA_DIR.exists():
            raise FileExistsError(
                f"Dataset destination already exists but is incomplete: {DATA_DIR}"
            )
        shutil.move(str(extraction_dir), str(DATA_DIR))


def _get_dataset_root() -> Path:
    if DATA_DIR.exists():
        _find_split(DATA_DIR, "train")
        _find_split(DATA_DIR, "test")
        return DATA_DIR
    _download_dataset()
    return DATA_DIR


def _make_dataset(split_dir: Path, transform):
    dataset = datasets.ImageFolder(str(split_dir), transform=transform)
    missing = set(FOLDER_TO_CLASS) - set(dataset.class_to_idx)
    if missing:
        raise ValueError(f"Missing Kaggle class folders in {split_dir}: {sorted(missing)}")

    class_indices = {
        folder_index: KAGGLE_MRI_CLASSES.index(FOLDER_TO_CLASS[folder_name])
        for folder_name, folder_index in dataset.class_to_idx.items()
    }
    dataset.target_transform = class_indices.__getitem__
    return dataset


def train(epochs: int = 5, batch_size: int = 32) -> None:
    if epochs < 1 or batch_size < 1:
        raise ValueError("epochs and batch_size must be positive integers")

    torch.manual_seed(42)
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    transform = transforms.Compose(
        [
            transforms.Grayscale(num_output_channels=1),
            transforms.Resize((224, 224), interpolation=InterpolationMode.BILINEAR),
            transforms.ToTensor(),
        ]
    )
    root = _get_dataset_root()
    train_data = _make_dataset(_find_split(root, "train"), transform)
    test_data = _make_dataset(_find_split(root, "test"), transform)
    train_loader = DataLoader(train_data, batch_size=batch_size, shuffle=True, num_workers=0)
    test_loader = DataLoader(test_data, batch_size=batch_size, shuffle=False, num_workers=0)

    labels = [train_data.target_transform(label) for label in train_data.targets]
    counts = torch.bincount(torch.tensor(labels), minlength=len(KAGGLE_MRI_CLASSES))
    class_weights = len(labels) / (len(KAGGLE_MRI_CLASSES) * counts.float().clamp_min(1))

    model = AlzheimerMRICNN(num_classes=len(KAGGLE_MRI_CLASSES)).to(device)
    criterion = nn.CrossEntropyLoss(weight=class_weights.to(device))
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)

    print(f"Dataset: Kaggle karthickm18itr043/alzheimer (version 1)")
    print(f"Training images: {len(train_data)}; held-out test images: {len(test_data)}")
    print(f"Classes: {KAGGLE_MRI_CLASSES}")
    print(f"Training device: {device}; epochs: {epochs}; batch size: {batch_size}")

    for epoch in range(epochs):
        model.train()
        total_loss = 0.0
        correct = 0
        seen = 0
        for images, targets in train_loader:
            images, targets = images.to(device), targets.to(device)
            optimizer.zero_grad(set_to_none=True)
            logits = model(images)
            loss = criterion(logits, targets)
            loss.backward()
            optimizer.step()

            count = targets.size(0)
            total_loss += loss.item() * count
            correct += (logits.argmax(dim=1) == targets).sum().item()
            seen += count
        print(
            f"Epoch {epoch + 1}/{epochs}: "
            f"loss={total_loss / seen:.4f}, accuracy={correct / seen:.4f}"
        )

    model.eval()
    actual, predicted = [], []
    with torch.no_grad():
        for images, targets in test_loader:
            logits = model(images.to(device))
            predicted.extend(logits.argmax(dim=1).cpu().tolist())
            actual.extend(targets.tolist())

    print(f"\nHeld-out test accuracy: {accuracy_score(actual, predicted):.4f}")
    print(
        classification_report(
            actual,
            predicted,
            labels=list(range(len(KAGGLE_MRI_CLASSES))),
            target_names=KAGGLE_MRI_CLASSES,
            zero_division=0,
        )
    )
    print("Confusion matrix (rows=actual, columns=predicted):")
    print(confusion_matrix(actual, predicted, labels=list(range(len(KAGGLE_MRI_CLASSES)))))

    weights_path = Path(WEIGHTS_PATH)
    weights_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_weights = weights_path.with_suffix(".pt.part")
    try:
        torch.save(model.cpu().state_dict(), temporary_weights)
        temporary_weights.replace(weights_path)
    finally:
        if temporary_weights.exists():
            temporary_weights.unlink()
    print(f"Saved trained MRI weights to {weights_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=5)
    parser.add_argument("--batch-size", type=int, default=32)
    arguments = parser.parse_args()
    train(epochs=arguments.epochs, batch_size=arguments.batch_size)
