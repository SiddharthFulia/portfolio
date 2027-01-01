const t = String.raw;

export default {
  slug: 'dbscan',
  title: 'DBSCAN',
  also: ['Density-based clustering', 'Clustering with noise'],
  family: 'clustering',
  level: 1,
  about: 'Finds crowded places of any shape, joins them into groups, and leaves lonely points out as noise.',
  idea: [
    'Draw a small circle around a point and count who is inside. If there are enough, the point stands in a crowd and is called a core point. DBSCAN does this for every point.',
    'Then it walks. From a core point it goes to everybody in its circle, from the core points among them to everybody in theirs, and so on. All points it can reach are one group. When nobody new is found, the next group begins somewhere else.',
    'A point that is in the circle of a core point but has too few neighbours of its own is on the border of the group. A point near no core point belongs to nobody. It is noise, and that is a real answer, not a failure.',
    'You don\'t say how many groups there are. You say what a crowd is: how wide the circle, and how many points in it.',
  ],
  phases: [
    { id: 'curve', title: 'How near is near?', say: 'For each point: how wide must the circle be to hold enough points? These distances are sorted into a curve. It is flat for points in a crowd and rises steeply for lonely ones. A good width is near the bend. Distances are measured with every column brought to deviation 1, unless you switch that off.', eq: ['reach'] },
    { id: 'sort', title: 'Sort into squares', say: 'All points go into squares as wide as the circle. Whoever is near a point must then be in its own square or in one that touches it, so nobody else has to be asked.', eq: ['cell'], ways: ['grid'] },
    { id: 'count', title: 'Count neighbours', say: 'The ring goes from point to point and counts who is inside, the point itself too. The more there are, the larger the point is drawn.', eq: ['core'] },
    { id: 'grow', title: 'Let the groups grow', say: 'A core point without a group begins a new one. Everybody in its circle joins, and every core point among them passes it on. Border points join but pass nothing on.', eq: ['chain'] },
    { id: 'noise', title: 'What is left', say: 'The groups are complete. Points that nobody reached are noise and get no colour.', eq: ['noise'] },
  ],
  math: [
    { id: 'core', title: 'Core point', tex: t`|N_\varepsilon(x_i)| = \#\{\, j : \lVert x_i - x_j \rVert \le \varepsilon \,\} \;\ge\; m`, say: 'The neighbourhood of a point holds all points within the distance, and the point itself. With m of them or more it is a core point.', signs: [['i', 'number of the point'], [t`N_\varepsilon(x_i)`, 'all rows near row i. With a stroke on each side: how many they are'], [t`\varepsilon`, 'the distance eps, radius of the circle'], ['m', 'least number of neighbours, often called minPts']] },
    { id: 'chain', title: 'Connected', tex: t`x \sim y \;\Longleftrightarrow\; x \overset{\le \varepsilon}{\longrightarrow} z_0 \overset{\le \varepsilon}{\longrightarrow} \cdots \overset{\le \varepsilon}{\longrightarrow} z_s \overset{\le \varepsilon}{\longrightarrow} y`, say: 'Two points are in one group when a chain of core points leads from one to the other, and no step of it is longer than the radius of the circle.', signs: [['z_0, z_s', 'first and last point of the chain, all from z₀ to zₛ are core points'], [t`\varepsilon`, 'longest step that is allowed']] },
    { id: 'noise', title: 'Border and noise', tex: t`x \text{ is noise} \;\Longleftrightarrow\; {\lVert x - z \rVert > \varepsilon} \;\text{ for every core point } z`, say: 'A point that is no core point itself but near one is a border point. Near two groups it goes to the one that was found first. All others are noise.', signs: [['z', 'a core point'], [t`\varepsilon`, 'the distance that counts as near']] },
    { id: 'reach', title: 'The curve of distances', tex: t`r_m(x_i) \le \varepsilon \;\Longleftrightarrow\; |N_\varepsilon(x_i)| \ge m`, say: 'Sorted from small to large, this curve tells before the search how many core points each width will give: where the curve crosses eps, that share of the points is core. The distance of a point to itself is 0 and counts as the first.', signs: [['r_m(x_i)', 'how far one must go from row i to find m points: the m-th smallest distance'], [t`N_\varepsilon(x_i)`, 'all points within eps of row i'], ['m', 'least number of neighbours'], [t`\varepsilon`, 'the chosen distance, a dashed line in the curve']] },
    { id: 'bend', title: 'The bend', tex: t`i^* = \arg\max_i \left( \frac{i - 1}{n - 1} - \frac{r_{(i)} - r_{(1)}}{r_{(n)} - r_{(1)}} \right)`, say: 'The place where the curve lies farthest below the straight line between its ends. The switch below the picture takes eps from there. It is a first guess: the writers of DBSCAN themselves found the right place hard to detect by machine and let a person look.', signs: [['r_{(i)}', 'distance number i of the sorted curve'], ['i^*', 'the place of the bend']] },
    { id: 'cell', title: 'The squares', tex: t`c_j(x) = \left\lfloor \frac{x_j}{\varepsilon} \right\rfloor, \quad \lVert x - y \rVert \le \varepsilon \;\Rightarrow\; |c_j(x) - c_j(y)| \le 1`, say: 'The number of the square in each direction. Two points that are near can\'t be more than one square apart. With more than two columns, the three widest make the boxes.', signs: [['c_j(x)', 'number of the square of point x in direction j'], [t`\varepsilon`, 'side of a square']] },
  ],
  derive: [
    { tex: t`\hat f(x) = \frac{|N_\varepsilon(x)|}{n\, V_d\, \varepsilon^d}, \qquad V_d = \frac{\pi^{d/2}}{\Gamma(d/2 + 1)}`, say: 'Counting in a ball is the simplest estimate of a density: the share of the rows in it, divided by its volume. In two columns the volume is πε².' },
    { tex: t`|N_\varepsilon(x)| \ge m \;\Longleftrightarrow\; \hat f(x) \ge \lambda, \qquad \lambda = \frac{m}{n\, V_d\, \varepsilon^d}`, say: 'So the rule for core points is a limit on the density. Together the two settings fix the height λ at which the landscape is cut, like the level of a flood. What stands out of the water are the groups. A larger m with a wider circle also makes the estimate calmer.' },
    { tex: t`m \approx n\, \hat f(x)\, V_d\, r_m(x)^d \;\Longrightarrow\; r_m(x) \approx \left( \frac{m}{n\, V_d\, \hat f(x)} \right)^{1/d}`, say: 'The same count, solved for the distance. The curve of distances is the density turned upside down: short in a crowd, long where it is empty.' },
    { tex: t`x \sim y,\; y \sim z \;\text{ with core points } x, y, z \;\Longrightarrow\; x \sim z`, say: 'Two chains that meet in a core point are one chain. A chain can also be walked backwards. So among core points being connected is an equivalence, and it splits them into groups in one way only. In which order the rows come plays no part.' },
    { tex: t`\lVert b - z \rVert \le \varepsilon, \quad \lVert b - z' \rVert \le \varepsilon, \quad z \not\sim z', \quad |N_\varepsilon(b)| < m`, say: 'For a border point b this fails. It can lie near two groups at once and can\'t join them, as it is no core point. It goes to the group that was found first. Apart from the numbers of the groups, that is the only thing the order of the rows can change.' },
    { tex: t`\max_{\text{valley}} \hat f \;<\; \lambda \;\le\; \min_{\text{groups}} \max \hat f`, say: 'To find all groups apart, the water must cover every valley and still leave the top of the lowest group dry. If the valley between two crowded groups is higher than the top of a thin third one, no height does both. Then no eps is right, and this is where DBSCAN fails.' },
  ],
  flow: {
    say: 'There is no differential equation here, and nothing is optimised. DBSCAN has no error that gets smaller and no slope to follow. It counts, compares and walks along neighbours until nobody is left, and then it is finished. What stands behind it is a density that is cut at one height. Mean shift uses the same kind of density in another way: there every point climbs it, and that climb is a true gradient flow.',
  },
  ways: {
    grid: { say: 'Points are sorted into squares of side eps first. Counting and growing then ask only the nine squares around a point.', good: 'For 20,000 points of Two moons with eps 0.05 it needed 0.05 seconds of processor time, where all pairs took 2.8.', bad: 'The gain is lost when eps is so wide that few squares are left, or with many columns, because only three of them are sorted.' },
    brute: { say: 'Every point is compared with every other, as the definition says. The groups are the same, number for number.', good: 'Nothing to build, and as good as the squares on a few hundred rows.', bad: 'Twice the rows are four times the work.' },
  },
  cost: { train: t`O(n\,q), \; q \le n`, predict: t`O(q)`, memory: 'O(n d)', say: 'q is how many points lie in the squares around a point. With a small eps it stays small, and the work grows with the rows. At worst everybody is near everybody, and it is n². On 200,000 points of Two moons with eps 0.05 it took about half a second, with eps 0.3 some six times as long. A new row joins the first group that has a core point near it.' },
  good: [
    'Groups may have any shape. On Two spirals it finds both arms without a mistake, with eps 0.3.',
    'The number of groups comes out by itself.',
    'It says which rows belong nowhere. On Two groups with strays, eps 0.3 left 17 rows out, and all 15 real strays were among them.',
    'No chance is involved. In another order of the rows only border points between two groups can change sides, and the numbers of the groups.',
  ],
  bad: [
    'One eps for the whole table. On Blobs of different density the best of 295 widths reached a Rand index of 0.905, a Gaussian mixture 0.974. With 15 neighbours it scores 0.982, but only because all of the thin blob then counts as noise.',
    'It is sensitive to eps. On Two moons 0.2 gives nine groups, 0.3 the right two, and 0.5 only one.',
    'With many columns the distances become more and more alike, and a circle hardly tells a crowd from a desert.',
  ],
  mistakes: [
    'Leaving eps at its usual value. It is a distance in your table, so it depends on the columns, their number and their scale.',
    'Forgetting to bring the columns to one scale. One with large numbers then decides alone who is near.',
    'Taking the bend of the curve as the truth. On Two moons it lies at 0.23 and breaks the moons into five groups. Look at the result and move eps.',
    'Being content with one giant group. When most points fall into a single one, eps is usually too wide.',
    'Calling noise an error. A small share of noise is what one should expect, often between 1 and 30 %.',
    'Forgetting that the point counts itself. With m = 1 everybody is a core point, and there is no noise at all.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle = np.pi * rng.random(300)
side = np.arange(300) % 2
X = np.column_stack([np.cos(angle) * (1 - 2 * side) + side, np.sin(angle) * (1 - 2 * side) + 0.5 * side]) + rng.normal(scale=0.07, size=(300, 2))
eps, least = 0.2, 5

near = ((X[:, None] - X) ** 2).sum(2) <= eps**2
core = near.sum(1) >= least

answer = np.full(len(X), -1)
group = 0
for first in range(len(X)):
    if not core[first] or answer[first] >= 0:
        continue
    answer[first], line = group, [first]
    while line:
        i = line.pop()
        for j in np.flatnonzero(near[i] & (answer < 0)):
            answer[j] = group
            if core[j]:
                line.append(j)
    group += 1

print(group, 'groups,', core.sum(), 'core points,', (answer < 0).sum(), 'noise')`,
    library: `import numpy as np
from sklearn.cluster import DBSCAN

rng = np.random.default_rng(0)
angle = np.pi * rng.random(300)
side = np.arange(300) % 2
X = np.column_stack([np.cos(angle) * (1 - 2 * side) + side, np.sin(angle) * (1 - 2 * side) + 0.5 * side]) + rng.normal(scale=0.07, size=(300, 2))

model = DBSCAN(eps=0.2, min_samples=5).fit(X)
print(model.labels_.max() + 1, 'groups,', len(model.core_sample_indices_), 'core points,', (model.labels_ < 0).sum(), 'noise')

answer = model.labels_`,
    way: 'grid',
    params: { eps: 0.2, least: 5, pick: false, scale: false },
    same: 'exact',
    near: 0,
  },
  stage: { sets: ['moons', 'spirals', 'circles', 'strays', 'blobs-density', 'moons-large'], set: 'moons', way: 'grid', show: [0, 1], views: ['plane', 'series:reach', 'bars', 'values'], params: { pick: false, eps: 0.3 }, names: { class: 'Group', values: { left: 'Points without a group', groups: 'Groups' } } },
  large: { server: 'moons-large', gpu: null },
  related: ['mean-shift', 'hierarchical-clustering', 'k-means', 'gaussian-mixture', 'isolation-forest', 'k-nearest-neighbours'],
  sources: [
    { title: 'M. Ester, H.-P. Kriegel, J. Sander, X. Xu: A density-based algorithm for discovering clusters in large spatial databases with noise (1996)', url: 'https://cdn.aaai.org/KDD/1996/KDD96-037.pdf' },
    { title: 'E. Schubert, J. Sander, M. Ester, H.-P. Kriegel, X. Xu: DBSCAN revisited, revisited (2017)', url: 'https://doi.org/10.1145/3068335' },
    { title: 'V. Satopää, J. Albrecht, D. Irwin, B. Raghavan: Finding a "Kneedle" in a haystack (2011)', url: 'https://doi.org/10.1109/ICDCSW.2011.20' },
    { title: 'scikit-learn: DBSCAN', url: 'https://scikit-learn.org/stable/modules/clustering.html#dbscan' },
  ],
};
