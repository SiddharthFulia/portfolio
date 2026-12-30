const FILES = {
  'A*': ['javascript/aStar.js', 'typescript/aStar.ts', 'python/a_star.py', 'java/AStar.java', 'cpp/a_star.cpp'],
  BFS: ['javascript/bfs.js', 'typescript/bfs.ts', 'python/bfs.py', 'java/BreadthFirst.java', 'cpp/bfs.cpp'],
  DFS: ['javascript/dfs.js', 'typescript/dfs.ts', 'python/dfs.py', 'java/DepthFirst.java', 'cpp/dfs.cpp'],
}

export default {
  values: { method: 'A*' },
  choices: { method: Object.keys(FILES) },
  files: ({ method }) => Object.fromEntries(['javascript', 'typescript', 'python', 'java', 'cpp'].map((kit, i) => [kit, [FILES[method][i]]])),
}
