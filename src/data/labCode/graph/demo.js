const FILES = {
  bfs: ['javascript/breadthFirst.js', 'typescript/breadthFirst.ts', 'python/breadth_first.py', 'java/BreadthFirst.java', 'cpp/breadth_first.cpp'],
  dfs: ['javascript/depthFirst.js', 'typescript/depthFirst.ts', 'python/depth_first.py', 'java/DepthFirst.java', 'cpp/depth_first.cpp'],
}

export default {
  values: { way: 'bfs', start: 'A' },
  another: { start: 'D' },
  choices: { way: Object.keys(FILES) },
  files: ({ way }) => Object.fromEntries(['javascript', 'typescript', 'python', 'java', 'cpp'].map((kit, i) => [kit, [FILES[way][i]]])),
}
