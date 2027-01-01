"""Packs the real data sets into src/ml/data/real/*.js.

Iris, wine, breast cancer and digits come from scikit-learn, which holds copies of the sets of the UCI repository.
The others are read from a folder that holds the files of the sources:
  penguins/penguins.csv  https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv
  mpg/data.csv           https://archive.ics.uci.edu/static/public/9/data.csv
  concrete/data.csv      https://archive.ics.uci.edu/static/public/165/data.csv
  sonnets/pg1041.txt     https://www.gutenberg.org/cache/epub/1041/pg1041.txt
Use: python scripts/ml/data/pack.py <that folder>
"""
import csv, json, os, sys
from decimal import Decimal

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'src', 'ml', 'data', 'real')
FROM = sys.argv[1]


def column(texts):
    """Whole numbers and the places behind the point, such that number / 10^places is what the text says."""
    numbers = [Decimal(t) for t in texts]
    places = max(0, max(-v.normalize().as_tuple().exponent for v in numbers))
    return places, ' '.join(str(int(v.scaleb(places))) for v in numbers)


def write(name, head, **parts):
    with open(os.path.join(OUT, name + '.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {head} Packed by scripts/ml/data/pack.py, read by ../real.js.\nexport default {{\n')
        for key, value in parts.items():
            if key == 'data':
                f.write('  data: [\n' + ''.join(f"    '{line}',\n" for line in value) + '  ],\n')
            else:
                f.write(f'  {key}: {json.dumps(value, ensure_ascii=False)},\n')
        f.write('}\n')


def table(name, head, columns, rows, labels, classes=None, target=None, **more):
    """rows: lists of texts. labels: places in `classes`, or texts of numbers."""
    packed = [column([r[j] for r in rows]) for j in range(len(columns))]
    parts = dict(columns=columns, target=dict(name=target, kind='class', classes=classes) if classes else dict(name=target, kind='number'))
    parts['places'] = [p for p, _ in packed]
    if classes:
        parts['y'] = ' '.join(str(v) for v in labels)
    else:
        places, parts['y'] = column(labels)
        parts['yPlaces'] = places
    write(name, head, **parts, **more, data=[t for _, t in packed])


def sklearn_csv(name):
    import sklearn
    path = os.path.join(os.path.dirname(sklearn.__file__), 'datasets', 'data', name)
    with open(path, encoding='utf-8') as f:
        lines = list(csv.reader(f))
    return lines[0], [r[:-1] for r in lines[1:]], [int(r[-1]) for r in lines[1:]]


def read(*path):
    with open(os.path.join(FROM, *path), encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


UCI = 'UCI Machine Learning Repository, CC BY 4.0, https://doi.org/'

_, rows, y = sklearn_csv('iris.csv')
table('iris', f'Iris, R. A. Fisher, 1936. {UCI}10.24432/C56C76. With the two corrections of scikit-learn.',
      ['sepal length (cm)', 'sepal width (cm)', 'petal length (cm)', 'petal width (cm)'], rows, y, ['setosa', 'versicolor', 'virginica'], 'species')

_, rows, y = sklearn_csv('wine_data.csv')
table('wine', f'Wine, Stefan Aeberhard and M. Forina, 1992. {UCI}10.24432/C5PC7J.',
      ['alcohol', 'malic acid', 'ash', 'alkalinity of ash', 'magnesium', 'phenols', 'flavanoids', 'other phenols', 'proanthocyanins',
       'colour intensity', 'hue', 'protein (OD280/OD315)', 'proline'], rows, y, ['grower 1', 'grower 2', 'grower 3'], 'grower')

_, rows, y = sklearn_csv('breast_cancer.csv')
ten = ['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity', 'concave points', 'symmetry', 'fractal dimension']
table('breast-cancer', f'Breast Cancer Wisconsin (Diagnostic), William Wolberg, Olvi Mangasarian, Nick Street and W. Street, 1993. {UCI}10.24432/C5DW2B.',
      [f'{name}, {kind}' for kind in ('mean', 'error', 'worst') for name in ten], rows, y, ['malignant', 'benign'], 'diagnosis')

from sklearn.datasets import load_digits
digits = load_digits()
write('digits', f'Optical Recognition of Handwritten Digits, E. Alpaydin and C. Kaynak, 1998, the test part. {UCI}10.24432/C50P49.',
      columns=[f'row {r + 1}, column {c + 1}' for r in range(8) for c in range(8)],
      target=dict(name='digit', kind='class', classes=[str(i) for i in range(10)]), picture=[8, 8], most=16,
      y=''.join(str(int(v)) for v in digits.target), points=''.join('0123456789abcdefg'[int(v)] for v in digits.data.ravel()))

full = [r for r in read('penguins', 'penguins.csv') if 'NA' not in r.values()]
kinds = ['Adelie', 'Chinstrap', 'Gentoo']
keys = ['bill_length_mm', 'bill_depth_mm', 'flipper_length_mm', 'body_mass_g']
table('penguins', 'Palmer penguins, Allison Horst, Alison Hill and Kristen Gorman, CC0 1.0, https://allisonhorst.github.io/palmerpenguins/. The 333 rows without a gap.',
      ['bill length (mm)', 'bill depth (mm)', 'flipper length (mm)', 'body mass (g)'], [[r[k] for k in keys] for r in full],
      [kinds.index(r['species']) for r in full], kinds, 'species')
