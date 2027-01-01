"""Reference values for src/ml/core/analysis.js, from scikit-learn, scipy and numpy.

    python scripts/ml/ref/analysis.py        writes analysis.json beside this file; scripts/ml/test-analysis.mjs reads it
"""
import json
import sys
from pathlib import Path

import numpy as np
import scipy
import sklearn
from scipy import stats
from scipy.special import betainc
from sklearn import metrics
from sklearn.calibration import calibration_curve
from sklearn.cluster import KMeans
from sklearn.datasets import load_iris, load_wine
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import partial_dependence, permutation_importance
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.model_selection import learning_curve, train_test_split

rng = np.random.default_rng(20270101)
out = {"made": {"numpy": np.__version__, "scipy": scipy.__version__, "sklearn": sklearn.__version__, "python": sys.version.split()[0]}}


def plain(v):
    if isinstance(v, dict):
        return {k: plain(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [plain(x) for x in v]
    if isinstance(v, np.ndarray):
        return plain(v.tolist())
    if isinstance(v, np.generic):
        v = v.item()
    if isinstance(v, float) and not np.isfinite(v):
        return None if np.isnan(v) else ("Infinity" if v > 0 else "-Infinity")
    return v


# chance
q = [1e-12, 1e-5, 0.01, 0.07, 0.3, 0.5, 0.77, 0.975, 0.9999, 1 - 1e-12]
out["chance"] = {
    "place": {"q": q, "x": stats.norm.ppf(q)},
    "student": [[t, df, 2 * stats.t.sf(abs(t), df)] for t in (0.1, 1.3, -2.5, 6, 30) for df in (1, 4, 29, 500)],
    "fisher": [[f, a, b, stats.f.sf(f, a, b)] for f in (0.2, 1, 3.3, 12) for a, b in ((1, 9), (4, 60), (9, 300))],
    "beta": [[x, a, b, betainc(a, b, x)] for x in (0.01, 0.4, 0.93) for a, b in ((0.5, 0.5), (2, 7), (40, 3.5), (150, 150))],
    "reach": [[df, stats.t.ppf(0.975, df)] for df in (1, 2, 5, 30, 1000)],
    "wilson": [[k, n, *stats.binomtest(k, n).proportion_ci(method="wilson")] for k, n in ((0, 5), (3, 7), (66, 67), (50, 100), (12, 12), (1, 2000))],
    "coin": [[a, b, stats.binomtest(a, a + b).pvalue if a + b else 1] for a, b in ((0, 0), (0, 1), (5, 5), (1, 8), (12, 3), (40, 61), (0, 30))],
}

# sums
v = np.round(rng.gamma(2.0, 3.0, 157), 2)
w = np.round(rng.normal(5, 2, 157) + 0.4 * v, 2)
g = rng.integers(0, 4, 157)
h = (g + rng.integers(0, 2, 157)) % 3
f = stats.f_oneway(*[v[g == c] for c in range(4)])
eta = sum((g == c).sum() * (v[g == c].mean() - v.mean()) ** 2 for c in range(4)) / ((v - v.mean()) ** 2).sum()
near = np.digitize(w, np.quantile(w, [0.3, 0.6]))
f2 = stats.f_oneway(*[v[near == c] for c in range(3)])
eta2 = sum((near == c).sum() * (v[near == c].mean() - v.mean()) ** 2 for c in range(3)) / ((v - v.mean()) ** 2).sum()
table = np.array([[np.sum((g == a) & (h == b)) for b in range(3)] for a in range(4)])
chi = stats.chi2_contingency(table, correction=False).statistic
n = len(v)
less = max(0, chi / n - 3 * 2 / (n - 1))
osm, (slope, middle, r) = stats.probplot(v)[0], stats.probplot(v)[1]
jb = stats.jarque_bera(v)
out["sums"] = {
    "v": v, "w": w, "g": g, "h": h, "mean": v.mean(), "sd": v.std(ddof=1), "skew": stats.skew(v), "kurtosis": stats.kurtosis(v), "quantiles": np.quantile(v, [0, 0.05, 0.25, 0.5, 0.75, 0.99, 1]),
    "pearson": stats.pearsonr(v, w)[0], "spearman": list(stats.spearmanr(v, w)), "ranks": stats.rankdata(v),
    "groups": {"F": f.statistic, "p": f.pvalue, "eta2": eta, "epsilon2": 1 - (1 - eta) * (n - 1) / (n - 4)},
    "close": {"of": near, "F": f2.statistic, "p": f2.pvalue, "eta2": eta2, "epsilon2": 1 - (1 - eta2) * (n - 1) / (n - 3)},
    "cramer": {"plain": stats.contingency.association(table, method="cramer"), "fair": np.sqrt(less / min(4 - 9 / (n - 1) - 1, 3 - 4 / (n - 1) - 1))},
    "auto": {"edges": np.histogram(v, bins="auto")[1], "counts": np.histogram(v, bins="auto")[0]},
    "seven": {"edges": np.histogram(v, bins=7)[1], "counts": np.histogram(v, bins=7)[0]},
    "normal": {"x": osm[0], "y": osm[1], "slope": slope, "middle": middle, "r": r, "jb": jb.pvalue},
}

# classes: three flowers, half of the rows held back and two columns only, so that there are mistakes
X, y = load_iris(return_X_y=True)
a, b, ya, yb = train_test_split(X[:, :2], y, test_size=0.5, random_state=3, stratify=y)
model = LogisticRegression(max_iter=2000).fit(a, ya)
P, p = model.predict_proba(b), model.predict(b)
P = np.round(P, 6)
prf = metrics.precision_recall_fscore_support(yb, p, zero_division=np.nan)
one = (yb == 1).astype(int)
fpr, tpr, cut = metrics.roc_curve(one, P[:, 1], drop_intermediate=False)
precision, recall, pcut = metrics.precision_recall_curve(one, P[:, 1])
sure, right = P.max(1), (P.argmax(1) == yb).astype(int)
cal = {}
for name, prob, hit, strategy, bins in (("one", P[:, 1], one, "uniform", 10), ("rows", P[:, 1], one, "quantile", 5), ("sure", sure, right, "uniform", 10)):
    share, mean = calibration_curve(hit, prob, n_bins=bins, strategy=strategy)
    edges = np.linspace(0, 1, bins + 1) if strategy == "uniform" else np.percentile(prob, np.linspace(0, 1, bins + 1) * 100)
    which = np.searchsorted(edges[1:-1], prob)
    count = np.bincount(which, minlength=bins)
    count = count[count > 0]
    cal[name] = {"share": share, "mean": mean, "n": count, "error": (count * abs(share - mean)).sum() / len(prob), "brier": metrics.brier_score_loss(hit, prob)}
out["classes"] = {
    "y": yb, "p": p, "P": P, "confusion": metrics.confusion_matrix(yb, p), "shares": metrics.confusion_matrix(yb, p, normalize="true"),
    "precision": prf[0], "recall": prf[1], "f1": prf[2], "rows": prf[3], "accuracy": metrics.accuracy_score(yb, p), "balanced": metrics.balanced_accuracy_score(yb, p),
    "roc": {"fpr": fpr, "tpr": tpr, "cut": cut, "auc": metrics.roc_auc_score(one, P[:, 1])},
    "pr": {"precision": precision, "recall": recall, "cut": pcut, "ap": metrics.average_precision_score(one, P[:, 1])},
    "calibration": cal,
}
# equal scores, as a tree gives them
score = np.round(rng.random(60) * 5) / 5
yes = (rng.random(60) < score * 0.7 + 0.15).astype(int)
fpr, tpr, cut = metrics.roc_curve(yes, score, drop_intermediate=False)
out["ties"] = {"yes": yes, "score": score, "fpr": fpr, "tpr": tpr, "cut": cut, "auc": metrics.roc_auc_score(yes, score), "ap": metrics.average_precision_score(yes, score)}

# numbers, and two models on the same rows
X = np.round(rng.normal(size=(120, 4)), 3)
X[:, 3] = np.round(0.9 * X[:, 0] + 0.1 * X[:, 3], 3)
y = np.round(3 + 2 * X[:, 0] - X[:, 1] + 0.5 * X[:, 2] ** 2 + rng.normal(0, 0.4, 120), 3)
line = LinearRegression().fit(X[:80], y[:80])
p, flat = line.predict(X[80:]), np.full(40, y[:80].mean())
t = stats.ttest_1samp((y[80:] - flat) ** 2 - (y[80:] - p) ** 2, 0)
out["numbers"] = {
    "X": X, "y": y, "w": line.coef_, "b": line.intercept_, "p": p, "r2": metrics.r2_score(y[80:], p), "mae": metrics.mean_absolute_error(y[80:], p), "rmse": metrics.root_mean_squared_error(y[80:], p),
    "flat": flat[0], "duel": {"p": t.pvalue, "low": t.confidence_interval().low, "high": t.confidence_interval().high},
}

# importance by shuffling: the orders that scikit-learn draws are written down by shuffling the row numbers in its own way
T, yt = X[80:], y[80:]
fit = permutation_importance(line, T, yt, n_repeats=4, random_state=7)
seeds, orders = np.random.RandomState(7).randint(np.iinfo(np.int32).max + 1), []
for col in range(4):
    state, index, now, mine = np.random.RandomState(seeds), np.arange(40), np.arange(40), []
    for _ in range(4):
        state.shuffle(index)
        now = now[index]
        mine.append(now.copy())
    orders.append(mine)
for col in range(4):
    for turn in range(4):
        Z = T.copy()
        Z[:, col] = T[orders[col][turn], col]
        assert abs(line.score(T, yt) - line.score(Z, yt) - fit.importances[col, turn]) < 1e-12
out["importance"] = {"orders": orders, "drops": fit.importances, "mean": fit.importances_mean, "sd": fit.importances_std}

# dependence: a line by its formula, and the same grid as scikit-learn for a forest of 120 rows
pd = partial_dependence(line, X, [1], grid_resolution=15, kind="both", method="brute")
out["dependence"] = {"grid": pd["grid_values"][0], "mean": pd["average"][0], "single": pd["individual"][0][0]}
few = np.round(X[:, [2]])
pf = partial_dependence(LinearRegression().fit(few, y), few, [0], grid_resolution=15)
out["dependence"]["few"] = {"values": few[:, 0], "grid": pf["grid_values"][0]}

# learning curve of a line over the first rows
sizes, train, test = learning_curve(LinearRegression(), X, y, train_sizes=[8, 20, 45, 80], cv=[(np.arange(80), np.arange(80, 120))], shuffle=False)
out["learning"] = {"sizes": sizes, "train": train[:, 0], "test": test[:, 0]}

# groups
W = load_wine().data[:, [0, 6, 9]]
W = np.round((W - W.mean(0)) / W.std(0), 4)
km = {k: KMeans(k, n_init=5, random_state=0).fit(W) for k in range(1, 9)}
labels = km[3].labels_.copy()
noisy = labels.copy()
noisy[::9] = -1
out["groups"] = {
    "X": W, "labels": labels, "each": metrics.silhouette_samples(W, labels), "mean": metrics.silhouette_score(W, labels), "noisy": metrics.silhouette_score(W[noisy >= 0], noisy[noisy >= 0]),
    "inertia": km[3].inertia_, "elbow": [km[k].inertia_ for k in range(1, 9)], "means": np.array([((W - W.mean(0)) / W.std(0, ddof=1))[labels == c].mean(0) for c in range(3)]),
}

Path(__file__).with_suffix(".json").write_text(json.dumps(plain(out), separators=(",", ":")) + "\n")
print("written", Path(__file__).with_suffix(".json").stat().st_size, "bytes")
