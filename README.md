<div align="center">

# 🧠 Alzheimer’s Disease Detection & Clinical Decision Support System

**An explainable AI research prototype combining brain MRI analysis, clinical assessment, and clinician review.**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![Scikit-learn](https://img.shields.io/badge/Scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![SHAP](https://img.shields.io/badge/Explainability-SHAP-6A5ACD?style=for-the-badge)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

---

## 🔎 Project Overview

# 🧠 Alzheimer’s Clinical Decision Support System
**🏥 Sponsored by Sanjivani Hospital, Pune | 2026 – Present**

<div align="center">

# 🎯 61% CLINICAL DIAGNOSTIC ACCURACY

### <sub>Validated by Sanjivani Hospital Neurologist</sub>

</div>

An AI-powered, full-stack clinical decision support platform built to assist doctors in Alzheimer’s disease assessment through MRI analysis, real-patient clinical records, and explainable AI.

**⚡ What makes it stand out?**

- 🧠 **MRI Intelligence** — Deep learning-based brain MRI assessment.
- 📊 **5-Stage Classification** — Clinical assessment across five Alzheimer’s-related stages.
- 🔍 **Explainable AI** — SHAP-based feature interpretation.
- 🩺 **Hospital Collaboration** — Evaluation using real patient records with neurologist validation at Sanjivani Hospital, Pune.
- 📄 **Automated Reports** — PDF-based clinical assessment reports.
- 🔐 **Secure Full-Stack Platform** — JWT authentication, patient management, and doctor dashboard.

**🛠 Tech Stack:** Python · FastAPI · React.js · MySQL · Neo4j · JWT · ReportLab

> ⚕️ Clinical decision-support research project. AI predictions assist assessment and do not replace professional medical judgement.

## ✨ Key features

- 🧠 MRI classification across four image categories.
- 📊 Clinical staging across five clinical stages.
- 🔍 SHAP explanations for structured clinical inputs.
- 🖼️ MRI heatmap overlays for visual interpretation.
- 🔗 Optional decision-level fusion of MRI findings with clinical assessment.
- 🩺 Clinician-in-the-loop review and sign-off.
- 📄 Downloadable PDF assessment reports.
- 🗂️ Doctor dashboard, patient registration, directory, and history.

## 🧬 Datasets

| Dataset | Size | Split / purpose |
|---|---:|---|
| Augmented Alzheimer MRI Dataset (Kaggle) | 6,400 2D images | 5,121 train / 1,279 test; four classes |
| Clinical dataset | 4,000 synthetic records | 3,200 train / 800 test; five stages |

**MRI classes:** Non Demented, Very Mild Demented, Mild Demented, Moderate Demented.

**Clinical stages:** Cognitively Normal, Mild Cognitive Impairment (MCI), Mild Dementia, Moderate Dementia, Severe Dementia.

The four MRI labels and five clinical stages are separate classification schemes and are not equivalent.

## 🤖 Models and methods

| Model / method | Role | Documented status |
|---|---|---|
| CNN (PyTorch) | Four-class MRI classification | Implemented MRI model |
| Random Forest | Five-stage clinical staging | Reported on synthetic clinical test data |
| SVM (RBF) | Comparative baseline | Included in research-paper results table |
| Random Forest | Comparative baseline | Included in research-paper results table |
| XGBoost | Comparative baseline | Included in research-paper results table |
| Hybrid 3D CNN | Research comparison | Paper-reported; not established as deployed |
| SHAP | Clinical feature attribution | Integrated into assessment explanations |
| MRI heatmap | Visual explanation | Shown with MRI prediction |

The resume also records benchmarking with KNN and Decision Tree. The black book does not provide numerical results for those models, so no scores are claimed here.

## 📈 Results from the implemented application

![Implemented model accuracy](implemented_model_accuracy.png)

| Model | Evaluation data | Accuracy | Precision | F1-score |
|---|---|---:|---:|---:|
| MRI CNN | Kaggle held-out MRI test set | **61.0%** | 70.0% | 54.0% |
| Clinical Random Forest | Synthetic clinical test set | **99.0%** | 99.0% | 99.0% |

**Interpretation:** these results are from different tasks and datasets. The clinical model’s 99% result is based on synthetic test data, not real-world clinical validation. The MRI CNN result is for the four-class image classifier.

## 📊 Comparative results transcribed from the research-paper table

![Research paper comparison](research_paper_comparison.png)

| Model | Accuracy | Precision | F1-score |
|---|---:|---:|---:|
| SVM (RBF) | 91.2% | 90.7% | 90.8% |
| Random Forest | 93.4% | 92.8% | 92.9% |
| XGBoost | 94.7% | 94.2% | 94.3% |
| Hybrid 3D CNN | 96.3% | 95.9% | 96.0% |

> **Verification note:** the black book separates these research-paper comparison figures from the implemented application results pending confirmation that they came from the deployed models. They are shown separately and should not be described as verified deployed-model performance without checking the final manuscript and experiment logs.

## 🧪 MRI preprocessing

The report documents this pipeline:

1. Accept DICOM, PNG, and JPG files.
2. Convert to grayscale.
3. Resize to **224 × 224** pixels.
4. Convert to `float32` and scale pixel values to `[0, 1]`.
5. Convert to tensor shape `[1, 1, 224, 224]`.
6. Run CNN inference and return class probabilities and a heatmap.

## 🩺 Clinical assessment

Inputs include age, gender, education, MMSE, MoCA, ADL/IADL impairment, and optional behavioural, language, attention, and executive-function scores.

The black book’s demonstration case predicted **Mild Cognitive Impairment (MCI)** with a **59.3% model classification score**. This is an individual prediction probability, **not model accuracy**.

## 🏗️ Workflow

```mermaid
flowchart TD
 A[Doctor login and patient registration] --> B{MRI available?}
 B -->|Yes| C[MRI preprocessing]
 C --> D[PyTorch CNN]
 D --> E[Class probabilities and heatmap]
 B -->|No| F[Clinical assessment]
 E --> F
 F --> G[Clinical staging model]
 G --> H[Five-stage probabilities]
 H --> I[SHAP explanations]
 I --> J[Recommendations and narrative]
 J --> K[Physician review and sign-off]
 K --> L[PDF report]
```

## 🧰 Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite |
| Backend | Python, FastAPI |
| ML / Deep Learning | PyTorch, Scikit-learn |
| Explainability | SHAP, MRI heatmap visualisation |
| Database | SQLite (`cdss.db`) |
| Deployment | Docker, Docker Compose |

## 🔭 Future work

- Validate on larger, diverse, independently collected clinical datasets.
- Improve MRI generalisation and out-of-distribution detection.
- Evaluate 3D volumetric MRI analysis.
- Refine and validate MRI/clinical fusion.
- Validate SHAP and heatmap explanations with domain experts.
- Strengthen privacy, access control, and deployment testing.

## 📚 Research work

The resume records a co-authored research manuscript on Alzheimer’s disease classification as **submitted for publication**. Add the final paper title, DOI, venue, or public manuscript link only after confirming the details.

## 👥 Team

Academic project at **DES Pune University, Pune**, under the guidance of **Mrs. Neha Joshi**.

**Team:** Isha Karnawat · Rucha Atre · Sakshi Patil · Rachana Hinge

---

<div align="center">

**Research and clinical decision-support exploration — not autonomous diagnosis.**

</div>
