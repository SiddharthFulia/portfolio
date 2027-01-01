"""Reference values for src/ml/ui/analysis/fewer.js, from scikit-learn: what principal components keep, the trustworthiness of maps, and how many
unusual rows lie above a limit.

    python scripts/ml/ref/analysis-open.py        writes analysis-open.json beside this file; scripts/ml/analysis-open.mjs reads it

scikit-learn leaves open which of two equally far rows comes first. So no two distances here are the same: the tables have a little noise, and a map on
which many rows share a place is spread by a hair, as fewer.js does it. Both sides then get the same numbers and there is nothing left to choose.
"""
import json
import sys
from pathlib import Path

import numpy as np
import sklearn
from sklearn.datasets import load_breast_cancer, load_digits, load_iris, load_wine
from sklearn.decomposition import PCA
from sklearn.ensemble import IsolationForest
from sklearn.manifold import TSNE, trustworthiness
from sklearn.metrics import confusion_matrix, precision_recall_curve, precision_score, recall_score
from sklearn.metrics.pairwise import euclidean_distances
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(20270101)
out = {"made": {"numpy": np.__version__, "sklearn": sklearn.__version__, "python": sys.version.split()[0]}, "tables": {}, "strays": {}}


def plain(v):
    if isinstance(v, dict):
        return {k: plain(x) for k, x in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)):
        return [plain(x) for x in v]
    return v.item() if isinstance(v, np.generic) else v


def untied(D):
    """No row has two others at the same distance."""
    S = np.sort(D + np.diag(np.full(len(D), np.nan)), axis=1)[:, :-1]
    return bool((np.diff(S, axis=1) > 1e-12).all())


digits = load_digits().data
tables = {"iris": load_iris().data, "wine": load_wine().data, "digits": digits[rng.permutation(len(digits))[:220]][:, digits.std(0) > 1]}
for name, X in tables.items():
    X = np.round(X + rng.normal(0, 0.002 * X.std(0), X.shape), 5)
    Z = StandardScaler().fit_transform(X)
    pca = PCA().fit(Z)
    share = pca.explained_variance_ratio_
    maps = {
        "flat": np.round(PCA(2).fit_transform(Z), 6),
        "near": np.round(TSNE(2, perplexity=20, random_state=0, init="pca").fit_transform(Z).astype(float), 6),
        "noise": np.round(rng.normal(size=(len(Z), 2)), 6),
    }
    maps["places"] = np.round(np.round(maps["near"] / 6) + rng.uniform(-1e-3, 1e-3, (len(Z), 2)), 8)
    here = {}
    for kind, Y in maps.items():
        assert untied(euclidean_distances(Z)) and untied(euclidean_distances(Y)), (name, kind)
        here[kind] = {"Y": Y, "trust": {k: trustworthiness(Z, Y, n_neighbors=k) for k in (1, 5, 10, 30)}}
    out["tables"][name] = {"X": X, "share": share, "need": {q: int(np.searchsorted(np.cumsum(share), q) + 1) for q in (0.5, 0.9, 0.99)}, "maps": here}

# Three tables with a rare class, scored by a forest of scikit-learn: what stands above a limit.
cancer = load_breast_cancer()
wine = load_wine()
blob = np.vstack([rng.normal(0, 1, (380, 3)), rng.uniform(-6, 6, (20, 3))])
strays = {
    "cancer": (cancer.data, (cancer.target == 0).astype(int)),
    "wine": (np.vstack([wine.data[wine.target != 2], wine.data[wine.target == 2][:8]]), np.r_[np.zeros((wine.target != 2).sum(), int), np.ones(8, int)]),
    "blob": (blob, np.r_[np.zeros(380, int), np.ones(20, int)]),
}
for name, (X, y) in strays.items():
    forest = IsolationForest(n_estimators=100, contamination=0.05, random_state=0).fit(X)
    score = np.round(-forest.score_samples(X), 9)
    limit = float(-forest.offset_)
    cuts = [limit, *np.quantile(score, [0.1, 0.5, 0.8, 0.95]), float(score.max()), float(score.min() - 1e-6)]
    rows = []
    for cut in cuts:
        said = (score > cut).astype(int)
        (tn, fp), (fn, tp) = confusion_matrix(y, said, labels=[0, 1])
        rows.append([cut, tp, fp, fn, tn, recall_score(y, said, zero_division=0), precision_score(y, said, zero_division=0)])
    precision, recall, _ = precision_recall_curve(y, score)
    f1 = 2 * precision * recall / np.maximum(precision + recall, 1e-12)
    out["strays"][name] = {"score": score, "y": y, "limit": limit, "marked": int((forest.predict(X) == -1).sum()), "rows": rows, "bestF1": f1.max()}

Path(__file__).with_suffix(".json").write_text(json.dumps(plain(out), separators=(",", ":")) + "\n")
print("written", Path(__file__).with_suffix(".json").stat().st_size, "bytes")
