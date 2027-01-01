"""Reference values for the lesson on cross-validation: scikit-learn trains on the same folds. The website gets the number of the fold for each row."""
import _ref
import numpy as np
from numpy.polynomial.legendre import legvander
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.model_selection import (KFold, LeaveOneOut, PredefinedSplit, StratifiedKFold, TimeSeriesSplit, cross_val_predict, cross_val_score)
from sklearn.neighbors import KNeighborsRegressor, NearestCentroid
from sklearn.pipeline import make_pipeline

ref, rng = _ref.Ref('cross-validation', 'scikit-learn'), np.random.default_rng(7)


def places(cv, X, y=None):
    """For every row the number of the fold that holds it out."""
    out = np.empty(len(X), int)
    for j, (_, test) in enumerate(cv.split(X, y)):
        out[test] = j
    return out


# plain folds and one row at a time
for name, n, d, alpha, k in [('ridge', 60, 3, 1.0, 5), ('least squares', 41, 5, 0.0, 7)]:
    X = rng.normal(size=(n, d)) * [1, 5, 0.2, 2, 1][:d]
    y = 3 + X @ rng.normal(size=d) + rng.normal(size=n)
    model = Ridge(alpha=alpha, solver='svd') if alpha else LinearRegression()
    fold = places(KFold(k, shuffle=True, random_state=1), X)
    cv = PredefinedSplit(fold)
    left = y - cross_val_predict(model, X, y, cv=cv)
    ref.case(f'{k} folds, {name}', X=X, y=y, way='kfold', params={'alpha': alpha, 'folds': k}, data={'folds': fold}, test=X[:9] + 0.5, near=1e-10,
             expect={'errors': left, 'scores': -cross_val_score(model, X, y, cv=cv, scoring='neg_mean_squared_error'), 'estimate': np.mean(left ** 2), 'predict': model.fit(X, y).predict(X[:9] + 0.5)})
    left = y - cross_val_predict(model, X, y, cv=LeaveOneOut())
    ref.case(f'one row at a time, {name}', X=X, y=y, way='loo', params={'alpha': alpha}, near=1e-10, expect={'errors': left, 'short': left, 'estimate': np.mean(left ** 2)})

# a rare class
n, rare = 60, 9
y = np.zeros(n)
y[rng.choice(n, rare, replace=False)] = 1
X = rng.normal(size=(n, 2)) + y[:, None] * [1.6, 1.2]
fold, strata = places(KFold(5, shuffle=True, random_state=4), X), places(StratifiedKFold(5, shuffle=True, random_state=4), X, y)
model = LinearDiscriminantAnalysis(solver='lsqr')


def missed(fold):
    said = cross_val_predict(model, X, y, cv=PredefinedSplit(fold))
    return {'there': [int(y[fold == j].sum()) for j in range(5)], 'missed': [int(((said == 0) & (y == 1) & (fold == j)).sum()) for j in range(5)]}


a, b = missed(fold), missed(strata)
model.fit(X, y)
ref.case('a rare class', X=X, y=y, way='stratified', data={'folds': fold, 'strata': strata}, near=1e-9, test=X + 0.3,
         expect={'plain.there': a['there'], 'plain.missed': a['missed'], 'stratified.there': b['there'], 'stratified.missed': b['missed'], 'w': model.coef_[0], 'b': model.intercept_[0], 'predict': model.predict(X + 0.3)})

# rows in time
for n, k, m in [(120, 5, 3), (77, 4, 6)]:
    t = np.arange(n)[:, None].astype(float)
    y = np.cumsum(rng.normal(size=n)) + np.sin(t[:, 0] / 5)
    model = KNeighborsRegressor(m)
    later = t[-1] + np.arange(1, 8)[:, None]
    ref.case(f'forward folds, {n} values', X=t, y=y, way='time', params={'folds': k, 'near': m}, near=1e-11, test=later,
             expect={'forward': -cross_val_score(model, t, y, cv=TimeSeriesSplit(k), scoring='neg_mean_squared_error'), 'predict': model.fit(t, y).predict(later)})

# a choice among 55 models, inside and outside
n, k = 50, 5
x = rng.uniform(-1, 1, n)
y = np.sin(1.5 * np.pi * x) + 0.4 * rng.normal(size=n)
A = legvander(x, 10) * np.sqrt(2 * np.arange(11) + 1)
models = [(p, a) for p in range(11) for a in (0.1, 0.3, 1, 3, 10)]


class Flat:
    """Degree 0: the mean, for which scikit-learn has no Ridge."""
    def fit(self, X, y):
        self.m = y.mean()
        return self

    def predict(self, X):
        return np.full(len(X), self.m)


def squares(train, test, p, a):
    model = Ridge(alpha=a, solver='svd') if p else Flat()
    return np.sum((model.fit(A[train, 1:p + 1], y[train]).predict(A[test, 1:p + 1]) - y[test]) ** 2)


def table(rows, fold):
    """The cross-validated error of every model over these rows."""
    return np.array([sum(squares(rows[fold != j], rows[fold == j], p, a) for j in range(fold.max() + 1)) for p, a in models]) / len(rows)


outer = places(KFold(k, shuffle=True, random_state=2), x)
scores, picks, inner, errors, lists = table(np.arange(n), outer), [], [], [], []
for j in range(k):
    train, test = np.flatnonzero(outer != j), np.flatnonzero(outer == j)
    fold = places(KFold(5, shuffle=True, random_state=10 + j), train)
    s = table(train, fold)
    picks.append(int(s.argmin()))
    inner.append(s.min())
    errors.append(squares(train, test, *models[s.argmin()]) / len(test))
    full = np.full(n, -1)
    full[train] = fold
    lists.append(full.tolist())
ref.case('a choice among 55 models', X=x[:, None], y=y, way='nested', data={'folds': outer, 'inner': lists}, near=1e-10,
         expect={'scores': scores, 'pick': int(scores.argmin()), 'best': scores.min(), 'picks': picks, 'inner': inner, 'errors': errors})

# the leak
n, d, q = 40, 120, 8
X, y = rng.normal(size=(n, d)), rng.permutation(n) % 2
fold = places(KFold(5, shuffle=True, random_state=3), X)
cv = PredefinedSplit(fold)
select = SelectKBest(f_classif, k=q).fit(X, y)
wrong = lambda model, Z: [round((1 - s) * (fold == j).sum()) for j, s in enumerate(cross_val_score(model, Z, y, cv=cv))]
ref.case('columns chosen early and inside', X=X, y=y, way='leak', params={'pick': q}, data={'folds': fold}, near=1e-10,
         expect={'columns': np.argsort(-select.scores_, kind='stable')[:q], 'r': np.abs([np.corrcoef(X[:, j], y)[0, 1] for j in range(d)]).max(),
                 'leak': wrong(NearestCentroid(), select.transform(X)), 'honest': wrong(make_pipeline(SelectKBest(f_classif, k=q), NearestCentroid()), X)})
ref.write()
