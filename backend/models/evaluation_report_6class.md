# Onion Disease 6-Class CNN Evaluation Report

- **Best Epoch:** 40 / 56
- **Best Validation Accuracy:** 91.41%
- **Independent Test Accuracy:** 94.75%
- **Macro Precision / Recall / F1:** 94.49% / 95.32% / 94.89%
- **Weighted Precision / Recall / F1:** 94.79% / 94.75% / 94.76%

## Per-Class Accuracy
- `early_blight`: 94.74%
- `healthy`: 93.88%
- `iris_yellow_virus`: 94.12%
- `purple_blotch`: 96.92%
- `stemphylium_blight`: 95.59%
- `virosis`: 96.67%

## Classification Report
```
                    precision    recall  f1-score   support

      early_blight     0.9351    0.9474    0.9412        76
           healthy     0.9638    0.9388    0.9511       425
 iris_yellow_virus     0.9231    0.9412    0.9320       255
     purple_blotch     0.9767    0.9692    0.9730       130
stemphylium_blight     0.9353    0.9559    0.9455       227
           virosis     0.9355    0.9667    0.9508        30

          accuracy                         0.9475      1143
         macro avg     0.9449    0.9532    0.9489      1143
      weighted avg     0.9479    0.9475    0.9476      1143

```
