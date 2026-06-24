# Publication-Level Evaluation Summary

## Experimental Setup
The analysis uses the project transaction dataset and a logistic regression classifier with TF-IDF text features for category classification. An Isolation Forest was applied for anomaly detection, and ARIMA was used for multi-month expense forecasting.

## Classification Performance
**Total transactions tested:** 132
**Overall accuracy:** 0.902

### Table 1: Classification accuracy and per-category metrics
|               |   Precision |   Recall |   F1-score |   Support |
|---------------|-------------|----------|------------|-----------|
| Food & Drinks |    0.878788 | 0.988636 |   0.930481 |        88 |
| Investment    |    1        | 1        |   1        |        10 |
| Subscription  |    1        | 0.75     |   0.857143 |         8 |
| Medical       |    1        | 0.857143 |   0.923077 |         7 |
| Bill          |    1        | 0.428571 |   0.6      |         7 |
| Shopping      |    0.833333 | 0.833333 |   0.833333 |         6 |
| Transport     |    0        | 0        |   0        |         4 |
| Self Transfer |    1        | 1        |   1        |         2 |

### Figure references
- Figure 1: Classification performance by category (Precision, Recall, F1-score).
- Figure 2: Confusion matrix for category prediction.

## Confusion Matrix
Table 2 presents actual versus predicted category assignments for the top categories used in the evaluation.

|               |   Food & Drinks |   Investment |   Subscription |   Medical |   Bill |   Shopping |   Transport |   Self Transfer |
|---------------|-----------------|--------------|----------------|-----------|--------|------------|-------------|-----------------|
| Food & Drinks |              87 |            0 |              0 |         0 |      0 |          1 |           0 |               0 |
| Investment    |               0 |           10 |              0 |         0 |      0 |          0 |           0 |               0 |
| Subscription  |               2 |            0 |              6 |         0 |      0 |          0 |           0 |               0 |
| Medical       |               1 |            0 |              0 |         6 |      0 |          0 |           0 |               0 |
| Bill          |               4 |            0 |              0 |         0 |      3 |          0 |           0 |               0 |
| Shopping      |               1 |            0 |              0 |         0 |      0 |          5 |           0 |               0 |
| Transport     |               4 |            0 |              0 |         0 |      0 |          0 |           0 |               0 |
| Self Transfer |               0 |            0 |              0 |         0 |      0 |          0 |           0 |               2 |

## Forecasting Analysis
Monthly expense totals were constructed from debit transactions and used to train an ARIMA(1,1,1) model.

### Figure 3: Actual vs. Forecasted Monthly Expenses
The graph reports historical monthly totals and the forecast horizon for the next three months.

## Anomaly Detection
**Total debit transactions evaluated:** 709
**Anomalous transactions detected:** 0

### Table 3: Anomaly detection summary
| Label     |   Count |
|-----------|---------|
| Normal    |     674 |
| Anomalous |      35 |

### Figure 4: Normal vs anomalous transaction distribution
Anomalies are shown relative to the transaction amount distribution.

## System Comparison
Table 4 compares conventional transaction analysis capabilities with the proposed AI-enhanced system.

| Capability | Existing System | Proposed AI System | Improvement |
|---|---|---|---|
| Category assignment | Rule-based or manual labels | Context-aware classification using text and historical corrections | Higher accuracy and generalization |
| Anomaly detection | Threshold-based alerts | Isolation Forest on expense distributions | Better detection of unusual spending |
| Forecasting | Simple trend extrapolation | ARIMA-based monthly expense forecasting | More robust temporal predictions |
| Performance | Static analysis, limited automation | Real-time inference and anomaly scoring | Faster, production-ready inference |
| Interpretability | Spreadsheet summaries | Structured report tables and figures | Publication-ready research output |

## Performance Metrics
Average runtime estimates were measured over repeated inference operations.

| Operation | Average execution time (ms) |
|---|---|
| Classification inference | 0.17 |
| Anomaly scoring | 2.16 |

## Notes
Figures have been exported to the publication_evaluation/figures directory with IEEE-style labels in the report text.