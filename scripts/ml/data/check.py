"""For test-data.mjs: a hash of every data set as sets.py makes it, and whether the real ones are those of scikit-learn."""
import hashlib, json, os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sets

of = lambda a: hashlib.sha256(a.tobytes()).hexdigest()[:20]
out = {'sets': {}, 'sklearn': {}}
for name, options in json.loads(sys.stdin.read()):
    d = sets.load(name, **options)
    out['sets'][json.dumps([name, options], separators=(',', ':'))] = [list(d['X'].shape), of(d['X']), of(d['y']), of(d['hidden']) if 'hidden' in d else None, d['names'], d['classes']]
try:
    from sklearn import datasets as S
    for name, load in (('iris', S.load_iris), ('wine', S.load_wine), ('breast-cancer', S.load_breast_cancer), ('digits', S.load_digits)):
        a, b = sets.load(name), load()
        out['sklearn'][name] = bool((a['X'] == b.data).all() and (a['y'] == b.target).all())
except ImportError:
    pass
print(json.dumps(out))
