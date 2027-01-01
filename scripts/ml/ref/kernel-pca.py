"""Reference values for kernel PCA: scikit-learn's KernelPCA. Its eigenvalues belong to the whole centred matrix, model.js divides them by the rows."""
import _ref
import numpy as np
from sklearn.decomposition import KernelPCA
from sklearn.metrics.pairwise import pairwise_kernels
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('kernel-pca', 'scikit-learn'), np.random.default_rng(6)
NAMES = {'bell': 'rbf', 'tent': 'laplacian', 'power': 'poly', 'line': 'linear'}


def case(name, X, way, kernel='bell', gamma=0.5, degree=2, free=1, k=3, scale=True, near=1e-8, test=None, **params):
    n, s = len(X), StandardScaler().fit(X) if scale else None
    Z, T = (s.transform(X), None if test is None else s.transform(test)) if scale else (X, test)
    more = {'bell': {'gamma': gamma}, 'tent': {'gamma': gamma}, 'power': {'gamma': gamma, 'degree': degree, 'coef0': free}, 'line': {}}[kernel]
    table = lambda A: pairwise_kernels(A, Z, metric=NAMES[kernel], **more)
    m = KernelPCA(k, kernel='precomputed', eigen_solver='dense').fit(table(Z))
    everything = KernelPCA(None, kernel='precomputed', eigen_solver='dense').fit(table(Z)).eigenvalues_.sum()
    ref.case(name, X=X, test=test, way=way, near=near, same={'space': 'sign'}, params={'kernel': kernel, 'gamma': gamma, 'degree': degree, 'free': free, 'k': k, 'scale': scale, **params},
             expect={'variance': m.eigenvalues_ / n, 'space': m.transform(table(Z if T is None else T)), 'score.kept': float(m.eigenvalues_.sum() / everything)})


circles = np.reshape(sets.load('circles', rows=120)['X'], (-1, 2))
moons = np.reshape(sets.load('moons', rows=100)['X'], (-1, 2))
iris = np.reshape(sets.load('iris')['X'], (-1, 4))[::2]
new = rng.normal(size=(20, 2))
case('two rings, bell, all eigenvectors', circles, 'eigen', test=new)
case('two rings, bell, turning', circles, 'turn', test=new, rounds=500)
case('two moons, sharp bell, all eigenvectors', moons, 'eigen', gamma=5)
case('two moons, sharp bell, turning', moons, 'turn', gamma=5, rounds=500)
case('two moons as they came, tent', moons, 'eigen', 'tent', gamma=1.5, scale=False, test=new)
case('two rings, squares and products', circles, 'turn', 'power', gamma=1, rounds=500)
case('iris, third powers', iris, 'eigen', 'power', gamma=0.25, degree=3, k=4)
case('iris, linear kernel', iris, 'turn', 'line', k=3, rounds=500)
# every row is a landmark: then nothing is left out, and the answer is that of the whole matrix
case('two moons, every row a landmark', moons, 'landmarks', gamma=5, landmarks=300, near=1e-6, test=new)
case('iris, every row a landmark, tent', iris, 'landmarks', 'tent', gamma=0.5, landmarks=300, near=1e-6)
Z = StandardScaler().fit_transform(circles)
m = KernelPCA(None, kernel='rbf', gamma=0.5, eigen_solver='dense').fit(Z)
ref.case('two rings, 40 landmarks keep nearly as much', X=circles, way='landmarks', params={'gamma': 0.5, 'k': 3, 'landmarks': 40}, same='score', near=0.01,
         expect={'score.kept': float(m.eigenvalues_[:3].sum() / m.eigenvalues_.sum())})
ref.write()
