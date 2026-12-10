import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score

art = joblib.load(r'app/ml/artifacts/model.pkl')
m = art['model']

print("=" * 60)
print("  DEPLOYED MODEL EVALUATION REPORT")
print("=" * 60)
print(f"  Model Type     : {art['model_type'].upper()}")
print(f"  Stored Accuracy: {round(art['test_accuracy']*100, 2)} %")
print(f"  Stages         : {art['stages']}")
print(f"  Features       : {len(art['feature_names'])} features")
print(f"  N Estimators   : {getattr(m, 'n_estimators', 'N/A')}")
print(f"  Max Depth      : {getattr(m, 'max_depth', 'N/A')}")
print("=" * 60)

# Regenerate test set same way as train.py
rng = np.random.default_rng(42)
stages = art['stages']
X, y = [], []
for _ in range(4000):
    stage_idx = int(rng.integers(0, len(stages)))
    sev = stage_idx / (len(stages) - 1)
    age = np.clip(rng.normal(60 + sev * 20, 8), 40, 95)
    gender = rng.integers(0, 3)
    education = np.clip(rng.normal(14 - sev * 5, 3), 0, 22)
    family_history = int(rng.random() < (0.2 + sev * 0.4))
    medical_history = int(rng.random() < (0.2 + sev * 0.4))
    mmse = np.clip(rng.normal(29 - sev * 22, 2.5), 0, 30)
    moca = np.clip(rng.normal(28 - sev * 22, 2.5), 0, 30)
    adl = np.clip(rng.normal(sev * 90, 10), 0, 100)
    behaviour = np.clip(rng.normal(sev * 80, 12), 0, 100)
    language = np.clip(rng.normal(sev * 75, 12), 0, 100)
    attention = np.clip(rng.normal(sev * 78, 12), 0, 100)
    executive = np.clip(rng.normal(sev * 80, 12), 0, 100)
    mri = np.clip(rng.normal(sev * 0.9, 0.12), 0, 1)
    voice = np.clip(rng.normal(sev * 0.85, 0.12), 0, 1)
    X.append([age, gender, education, family_history, medical_history,
               mmse, moca, adl, behaviour, language, attention, executive, mri, voice])
    y.append(stage_idx)

X = np.array(X)
y = np.array(y)
_, X_test, _, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

y_pred = m.predict(X_test)

print("\n  PER-CLASS CLASSIFICATION REPORT:")
print("-" * 60)
print(classification_report(y_test, y_pred, target_names=stages))

print("  OVERALL METRICS:")
print("-" * 60)
print(f"  Accuracy   : {round(accuracy_score(y_test, y_pred)*100, 2)} %")
print(f"  F1 Macro   : {round(f1_score(y_test, y_pred, average='macro')*100, 2)} %")
print(f"  F1 Weighted: {round(f1_score(y_test, y_pred, average='weighted')*100, 2)} %")

print("\n  CONFUSION MATRIX (rows=actual, cols=predicted):")
print("-" * 60)
cm = confusion_matrix(y_test, y_pred)
print(f"  {'':12}", end="")
for s in stages:
    print(f"{s[:8]:>10}", end="")
print()
for i, row in enumerate(cm):
    print(f"  {stages[i][:12]:12}", end="")
    for val in row:
        print(f"{val:>10}", end="")
    print()

print("\n  FEATURE IMPORTANCES (Top 10):")
print("-" * 60)
importances = m.feature_importances_
feat_names = art['feature_names']
sorted_idx = np.argsort(importances)[::-1]
for rank, idx in enumerate(sorted_idx[:10]):
    bar = "#" * int(importances[idx] * 100)
    print(f"  {rank+1:2}. {feat_names[idx]:20} {importances[idx]:.4f}  {bar}")

print("=" * 60)
print("  MRI MODEL:")
print("-" * 60)
print("  This report evaluates the synthetic tabular model only.")
print("  Train and evaluate MRI images separately with:")
print("  python -m app.ml.train_mri")
print("=" * 60)
