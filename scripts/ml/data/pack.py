"""Packs the real data sets into src/ml/data/real/*.js.

Iris, wine, breast cancer and digits come from scikit-learn, which holds copies of the sets of the UCI repository.
The others are read from a folder that holds the files of the sources:
  penguins/penguins.csv  https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv
  mpg/data.csv           https://archive.ics.uci.edu/static/public/9/data.csv
  concrete/data.csv      https://archive.ics.uci.edu/static/public/165/data.csv
  co2/co2_mm_mlo.csv     https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv
  sonnets/pg1041.txt     https://www.gutenberg.org/cache/epub/1041/pg1041.txt
Messages are written by hand, the sentences by sentences.mjs.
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
       'colour intensity', 'hue', 'protein (OD280/OD315)', 'proline'], rows, y, ['variety 1', 'variety 2', 'variety 3'], 'grape variety')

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

full = [r for r in read('mpg', 'data.csv') if r['horsepower'] not in ('', '?', 'NaN')]
keys = ['cylinders', 'displacement', 'horsepower', 'weight', 'acceleration', 'model_year']
table('auto-mpg', f'Auto MPG, R. Quinlan, 1993. {UCI}10.24432/C5859H. The 392 rows without a gap, without the name and the origin of the car.',
      ['cylinders', 'engine size (cubic inches)', 'horsepower', 'weight (lb)', 'seconds to 60 mph', 'model year (19..)'],
      [[r[k] for k in keys] for r in full], [r['mpg'] for r in full], target='miles per gallon')

rows = read('concrete', 'data.csv')
keys = list(rows[0])
table('concrete', f'Concrete Compressive Strength, I-Cheng Yeh, 1998. {UCI}10.24432/C5PK67.',
      ['cement (kg/m³)', 'slag (kg/m³)', 'fly ash (kg/m³)', 'water (kg/m³)', 'plasticizer (kg/m³)', 'gravel (kg/m³)', 'sand (kg/m³)', 'age (days)'],
      [[r[k] for k in keys[:-1]] for r in rows], [r[keys[-1]] for r in rows], target='strength (MPa)')

# Whole years that NOAA measured itself: the years before come from the Scripps Institution, and the last months of the file may still change.
with open(os.path.join(FROM, 'co2', 'co2_mm_mlo.csv'), encoding='utf-8') as f:
    rows = [r for r in csv.DictReader(line for line in f if not line.startswith('#')) if 1975 <= int(r['year']) <= 2025]
months = [(int(r['year']) - 1975) * 12 + int(r['month']) - 1 for r in rows]
assert months == list(range(612))
table('co2', 'Monthly mean carbon dioxide at Mauna Loa, NOAA Global Monitoring Laboratory, https://gml.noaa.gov/ccgg/trends/. January 1975 to December 2025; December 2022 to early July 2023 from Maunakea, as the volcano had cut the way.',
      ['months since January 1975'], [[str(m)] for m in months], [r['average'] for r in rows], target='carbon dioxide (ppm)')

# The poems alone: no numbers, no indents, straight quotes, one empty line between two poems.
with open(os.path.join(FROM, 'sonnets', 'pg1041.txt'), encoding='utf-8-sig') as f:
    text = f.read()
text = text.split("SHAKESPEARE'S SONNETS ***")[1].split('*** END OF')[0].split('\nI\n', 1)[1]
for curly, plain in (('‘', "'"), ('’', "'"), ('“', '"'), ('”', '"'), ('—', '-')):
    text = text.replace(curly, plain)
poems, lines = [], []
for line in text.split('\n') + ['CLV']:
    line = line.strip()
    if line and set(line) <= set('IVXLC'):
        poems.append('\n'.join(lines))
        lines = []
    elif line:
        lines.append(line)
assert len(poems) == 154 and '\n\n'.join(poems).isascii()
write('sonnets', "Shakespeare's Sonnets, 1609, in the public domain. The poems alone, with straight quotes and without their numbers.", text='\n\n'.join(poems) + '\n')

# The penguins as they were published, gaps and all: a file to try the import with (samples.js).
with open(os.path.join(FROM, 'penguins', 'penguins.csv'), encoding='utf-8-sig') as f:
    write('penguins-table', 'Palmer penguins, Allison Horst, Alison Hill and Kristen Gorman, CC0 1.0, https://allisonhorst.github.io/palmerpenguins/. All 344 rows, gaps included.', text=f.read())
