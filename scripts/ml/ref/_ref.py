"""Reference values for scripts/test-ml.mjs, worked out by scikit-learn, scipy or PyTorch.

    import _ref                                  # first: it also keeps numpy and torch to two threads
    import numpy as np
    from sklearn.linear_model import Ridge
    r = _ref.Ref('ridge-regression', 'scikit-learn')
    m = Ridge(alpha=2).fit(X, y)
    r.case('three columns', X=X, y=y, params={'alpha': 2}, way='exact', expect={'predict': m.predict(X), 'w': m.coef_}, near=1e-9)
    r.write()

expect   what model.js must give: 'predict', 'proba', 'space' (the map of a model that reduces), 'score.<name>' or the path of a field of save(), such as 'w' or 'layers.0.w'
same     how it is compared, one word or {name: word}: exact (default) | labels (names of groups may differ) | sign (each column may have
         the other sign) | rows (the same rows in any order) | score (not worse than this by more than `near`, better is fine)
near     how far apart values may be, in parts of the greatest one: |a - b| <= near * (1 + max|b|)
test     the rows that are predicted, default X.   classes: names of the classes, for a model that learns classes.   data: other fields of the set
"""
import os
for name in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ.setdefault(name, '2')
if os.name == 'nt':
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x40)
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent / 'data'))          # `import sets` gives the data sets of the website


def plain(v):
    """numpy and torch values as lists and numbers."""
    if hasattr(v, 'detach'):
        v = v.detach().cpu().numpy()
    if hasattr(v, 'tolist'):
        v = v.tolist()
    if isinstance(v, dict):
        return {str(k): plain(w) for k, w in v.items()}
    if isinstance(v, (list, tuple)):
        return [plain(w) for w in v]
    return v


class Ref:
    def __init__(self, slug, made):
        self.slug, self.made, self.cases = slug, made, []

    def case(self, name, X=None, y=None, expect=None, params=None, way=None, near=1e-6, same='exact', test=None, classes=None, columns=None, seed=1, data=None):
        import numpy as np
        if X is not None:
            X = np.asarray(X, dtype=float)
            X = X.reshape(len(X), -1)
        if test is not None:
            test = np.asarray(test, dtype=float)
            test = test.reshape(len(test), -1)
        self.cases.append({k: plain(v) for k, v in dict(name=name, X=X, y=y, test=test, classes=classes, columns=columns, params=params or {}, way=way,
                                                        seed=seed, near=near, same=same, expect=expect or {}, data=data).items() if v is not None})

    def write(self):
        text = json.dumps({'slug': self.slug, 'made': self.made, 'cases': self.cases}, separators=(',', ':'), allow_nan=False)
        (HERE / f'{self.slug}.json').write_text(text + '\n', encoding='utf8', newline='\n')
        print(f'{self.slug}.json: {len(self.cases)} cases, {len(text) // 1024} KB' + ('  (large: keep it below 300 KB, take fewer rows)' if len(text) > 300000 else ''))
