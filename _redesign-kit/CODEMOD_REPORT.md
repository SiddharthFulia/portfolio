# Theme codemod report — 2026-12-04T18:23:42.409Z

Files changed: 292 · Replacements: 4134

## src/App.jsx
- bg-\[#0a0a0e\] → bg-bg: 2
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 4
- bg-gray-800(?![\d]) → bg-surface-2: 1

## src/components/aitools.jsx
- bg-black(?![\/\w-]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 5
- bg-gray-800(?![\d]) → bg-surface-2: 9
- border-gray-800(?![\d]) → border-line: 2
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 7
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/algorithms/Analyze/HoverTooltip.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/algorithms/Analyze/index.jsx
- border-white\/10(?![\d]) → border-line: 9
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/Analyze/TransportBar.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/algorithms/Analyze/VariablesPanel.jsx
- border-white\/10(?![\d]) → border-line: 5
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/ArrayViz.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 4

## src/components/algorithms/ComplexityTable.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 3
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/algorithms/ExplanationBlock.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/algorithms/GraphViz.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/algorithms/GridViz.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/layout.jsx
- border-white\/10(?![\d]) → border-line: 6
- white\/\[0\.0 → ink-1/[0.0: 7
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/algorithms/MonacoEditorPanel.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/algorithms/MultiLangCode.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 13
- white\/\[0\.0 → ink-1/[0.0: 15
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 9
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/PseudocodeBlock.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 4
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/RealWorldCard.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/algorithms/StepControls.jsx
- border-white\/10(?![\d]) → border-line: 5
- white\/\[0\.0 → ink-1/[0.0: 5
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 5
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 5

## src/components/algorithms/TopicShell.jsx
- bg-\[#0a0a0e\] → bg-bg: 2
- border-white\/10(?![\d]) → border-line: 8
- white\/\[0\.0 → ink-1/[0.0: 7
- text-white(?![\w-]) → text-ink-1: 7
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 5

## src/components/algorithms/TreeViz.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/arcade/DifficultySelect.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 3

## src/components/arcade/GameRules.jsx
- border-white\/10(?![\d]) → border-line: 3
- text-white(?![\w-]) → text-ink-1: 4

## src/components/arcade/GameShell.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-black(?![\/\w-]) → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 20

## src/components/AudioRecorder.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1

## src/components/CameraCapture.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 4
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2

## src/components/ChatInput.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/chess/Clocks.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/chess/EnginePanel.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/chess/EvalBar.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 1

## src/components/chess/LiveGamesLobby.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 4

## src/components/chess/MoveList.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/chess/OpeningExplorer.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 5
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 9
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 18
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/chess/PgnDatabase.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/chess/PieceSetPicker.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- border-gray-800(?![\d]) → border-line: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/chess/PuzzleTrainer.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 3
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 15
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/chess/SavedGames.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/chess/TimeControl.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/chess/VariantsHub.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/chess/Variations.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/cinema/CinemaRenderer.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2

## src/components/EasterEgg.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/explore/ArtGallery.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 3
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/explore/CountryExplorer.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 8

## src/components/explore/DogExplorer.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5

## src/components/explore/FoodGallery.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 4

## src/components/explore/MemeGenerator.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/explore/MTGCards.jsx
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/explore/Pokedex.jsx
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 9

## src/components/explore/QuoteWall.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 7
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/explore/RickMorty.jsx
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/explore/SpaceLaunches.jsx
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/GitHubHeatmap.jsx
- white\/\[0\.0 → ink-1/[0.0: 2

## src/components/HomeInfo.jsx
- text-white(?![\w-]) → text-ink-1: 2

## src/components/JobDetailPage.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 6
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/JobLogsAgentPlan.jsx
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1

## src/components/lab/BSTVisualizer.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 3
- text-white(?![\w-]) → text-ink-1: 7
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/lab/CodeRunner.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 5
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/lab/DPVisualizer.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 12
- text-white(?![\w-]) → text-ink-1: 12
- text-gray-400(?![\d]) → text-ink-2: 11
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/lab/FractalExplorer.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/lab/GameOfLife.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 4
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/lab/GlitchText.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 5
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/lab/GradientGenerator.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 6
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/lab/GraphTraversal.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 4
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/lab/GravitySimulator.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 2
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/lab/HeapVisualizer.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 4
- text-white(?![\w-]) → text-ink-1: 8
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/lab/HolographicCard.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1

## src/components/lab/MatrixRain.jsx
- bg-black(?![\/\w-]) → bg-bg: 1

## src/components/lab/ParticleCanvas.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/lab/ParticlePlayground.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 7
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/lab/PathfindingVisualizer.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/lab/RedBlackTree.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 4
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 5

## src/components/lab/ShadowGenerator.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 6
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-400(?![\d]) → text-ink-2: 9
- text-gray-500(?![\d]) → text-ink-3: 5

## src/components/lab/SolarSystem3D.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/lab/SortingVisualizer.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/lab/SQLPlayground.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 4
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 5

## src/components/lab/TextAnimator.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 4

## src/components/lab/ThinkingOrbsGallery.jsx
- border-white\/10(?![\d]) → border-line: 8
- white\/\[0\.0 → ink-1/[0.0: 3

## src/components/lab/TicTacToe.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 5
- bg-gray-800(?![\d]) → bg-surface-2: 3
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 8
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/lab/WarpSpeed.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 2

## src/components/lab/WaveGenerator.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 5
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/luxe/AgentPlan.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5

## src/components/luxe/AIMultiModalGenDemo.jsx
- text-white(?![\w-]) → text-ink-1: 8

## src/components/luxe/AnimatedAIChat.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 13
- text-white(?![\w-]) → text-ink-1: 23

## src/components/luxe/AnimatedShaderHero.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 1

## src/components/luxe/HeroGeometric.jsx
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 2

## src/components/luxe/IslandFlyScene.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/luxe/MeshLibrary.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 7
- border-gray-800(?![\d]) → border-line: 6
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 9
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 12
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/luxe/MeshVisualize.jsx
- border-gray-800(?![\d]) → border-line: 5
- text-gray-300(?![\d]) → text-ink-2: 5
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/luxe/PromptToMesh.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 7
- border-gray-800(?![\d]) → border-line: 10
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 12
- text-gray-300(?![\d]) → text-ink-2: 16
- text-gray-400(?![\d]) → text-ink-2: 15
- text-gray-500(?![\d]) → text-ink-3: 11

## src/components/luxe/PromptToThree.jsx
- border-gray-800(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 9

## src/components/luxe/RadialTimeline.jsx
- bg-black(?![\/\w-]) → bg-bg: 3
- border-white\/10(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 14

## src/components/MessageImage.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1

## src/components/Navbar.jsx
- bg-\[#0a0a0e\] → bg-bg: 3
- border-gray-800(?![\d]) → border-line: 3
- white\/\[0\.0 → ink-1/[0.0: 8
- text-white(?![\w-]) → text-ink-1: 9
- text-gray-300(?![\d]) → text-ink-2: 7
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 7

## src/components/osint/viz/AgeViz.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/AqiViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/osint/viz/AsnViz.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/AsteroidViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-500(?![\d]) → text-ink-3: 4

## src/components/osint/viz/BankViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/BookViz.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/CardViz.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/CryptoViz.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/DomainViz.jsx
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/FxViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/GenderViz.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/GenericViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/GithubRepoViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/GithubUserViz.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/ImageViz.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/JokeViz.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/LocationViz.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/MxViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/NationalityViz.jsx
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/osint/viz/UrbanViz.jsx
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/UserViz.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/osint/viz/WeatherViz.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/WikidataViz.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/osint/viz/WikipediaViz.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1

## src/components/osint/viz/_shared.jsx
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/PageLoader.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1

## src/components/PromptHelper.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 5
- border-gray-800(?![\d]) → border-line: 5
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/qr/QRScenes3D.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 1

## src/components/qr/TattooStudio.jsx
- border-white\/10(?![\d]) → border-line: 6
- white\/\[0\.0 → ink-1/[0.0: 2

## src/components/qr/VisionStudio.jsx
- border-white\/10(?![\d]) → border-line: 15
- white\/\[0\.0 → ink-1/[0.0: 3

## src/components/redesign/motion/PageTransition.jsx
- bg-\[#0a0a0e\] → bg-bg: 1

## src/components/redesign/nav/CommandPalette.jsx
- white\/\[0\.0 → ink-1/[0.0: 1

## src/components/redesign/nav/Navbar.jsx
- bg-\[#0a0a0e\] → bg-bg: 1

## src/components/redesign/sections/BentoProjects.jsx
- white\/\[0\.0 → ink-1/[0.0: 1

## src/components/redesign/sections/BigFooterCTA.jsx
- white\/\[0\.0 → ink-1/[0.0: 1

## src/components/redesign/sections/WorkbenchIndex.jsx
- text-white(?![\w-]) → text-ink-1: 3

## src/components/RouteErrorBoundary.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/runner/v2/GameOverModal.jsx
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/runner/v2/HUD.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/runner/v2/Leaderboard.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/runner/v2/StartMenu.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- border-gray-800(?![\d]) → border-line: 2
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/science/APODViewer.jsx
- bg-black(?![\/\w-]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 5
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 10
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/science/AsteroidTracker.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 9
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/science/EarthEvents.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/science/EarthImagery.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 8
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/science/EPICViewer.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 3
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/science/ErrorWithRetry.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/science/FireballTracker.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 3
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 3

## src/components/science/MarsRover.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/science/ModuleShell.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 4
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-400(?![\d]) → text-ink-2: 7
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/science/NASAMediaSearch.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 4
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 3
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/science/SatelliteViewer.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 5
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 11
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/science/SpaceWeather.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 4

## src/components/science/TechPortal.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 6
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 5
- text-white(?![\w-]) → text-ink-1: 7
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/science/utils.js
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1

## src/components/settings/AgentsTab.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 4
- bg-gray-800(?![\d]) → bg-surface-2: 3
- border-gray-800(?![\d]) → border-line: 5
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 8

## src/components/settings/apis/ApiDetailPane.jsx
- border-white\/10(?![\d]) → border-line: 5
- white\/\[0\.0 → ink-1/[0.0: 5
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/settings/apis/ApisOverview.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/settings/apis/ApisTable.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 4
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 3

## src/components/settings/apis/charts/BarChart.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/settings/apis/charts/LineChart.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/settings/apis/charts/PieChart.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/components/settings/apis/charts/Sparkline.jsx
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/settings/ApisTab.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 2
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/settings/DbExplorer.jsx
- border-white\/10(?![\d]) → border-line: 7
- white\/\[0\.0 → ink-1/[0.0: 8
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 6
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/settings/KeepAliveTab.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 3
- bg-gray-900(?![\d]) → bg-surface-1: 2
- border-gray-800(?![\d]) → border-line: 6
- text-gray-300(?![\d]) → text-ink-2: 7
- text-gray-400(?![\d]) → text-ink-2: 7
- text-gray-500(?![\d]) → text-ink-3: 10

## src/components/StudioLibrary.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 4
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 5
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/ui/Button.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/components/VaultGate.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-black(?![\/\w-]) → bg-bg: 2
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/VaultModal.jsx
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/components/vision/FaceLab.jsx
- bg-black(?![\/\w-]) → bg-bg: 3
- bg-gray-800(?![\d]) → bg-surface-2: 6
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/vision/ImageEdit.jsx
- bg-black(?![\/\w-]) → bg-bg: 3
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 2
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 2

## src/components/vision/ObjectDetect.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/components/vision/OCRTool.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- border-gray-800(?![\d]) → border-line: 1

## src/components/VoiceCloneAnalysis.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- border-gray-800(?![\d]) → border-line: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/About.jsx
- white\/\[0\.0 → ink-1/[0.0: 3

## src/pages/AIChat.jsx
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/AIStudio.jsx
- bg-black(?![\/\w-]) → bg-bg: 2
- bg-gray-800(?![\d]) → bg-surface-2: 3
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/AIVideo.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 11
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-white\/10(?![\d]) → border-line: 1
- border-gray-800(?![\d]) → border-line: 11
- text-white(?![\w-]) → text-ink-1: 12
- text-gray-300(?![\d]) → text-ink-2: 13
- text-gray-400(?![\d]) → text-ink-2: 13
- text-gray-500(?![\d]) → text-ink-3: 40
- text-gray-600(?![\d]) → text-ink-3: 10

## src/pages/AIVideoDetail.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 4
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/Arrays.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 1

## src/pages/algorithms/BalancedTrees.jsx
- border-white\/10(?![\d]) → border-line: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/BST.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/ConvexHull.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 3

## src/pages/algorithms/DijkstraBellman.jsx
- text-white(?![\w-]) → text-ink-1: 2

## src/pages/algorithms/DivideConquer.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/algorithms/DPKnapsack.jsx
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 4

## src/pages/algorithms/DPLCS.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 4

## src/pages/algorithms/DPLIS.jsx
- border-white\/10(?![\d]) → border-line: 3
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 6

## src/pages/algorithms/DSU.jsx
- text-gray-400(?![\d]) → text-ink-2: 1

## src/pages/algorithms/FenwickTrees.jsx
- text-gray-400(?![\d]) → text-ink-2: 1

## src/pages/algorithms/FloydWarshall.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 2

## src/pages/algorithms/Graphs.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-white\/10(?![\d]) → border-line: 2
- border-gray-800(?![\d]) → border-line: 1
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 2

## src/pages/algorithms/GraphTraversal.jsx
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/algorithms/GreedyIntervals.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2

## src/pages/algorithms/GreedyKnapsack.jsx
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 4

## src/pages/algorithms/HashTables.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/algorithms/Heaps.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 3

## src/pages/algorithms/KMP.jsx
- border-white\/10(?![\d]) → border-line: 5
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 11
- text-gray-300(?![\d]) → text-ink-2: 3

## src/pages/algorithms/LinkedLists.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5

## src/pages/algorithms/MST.jsx
- text-gray-400(?![\d]) → text-ink-2: 1

## src/pages/algorithms/Queues.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/Searching.jsx
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 3

## src/pages/algorithms/SegmentTrees.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/Sieve.jsx
- border-white\/10(?![\d]) → border-line: 3
- white\/\[0\.0 → ink-1/[0.0: 2
- text-white(?![\w-]) → text-ink-1: 10
- text-gray-300(?![\d]) → text-ink-2: 2

## src/pages/algorithms/Sorting.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/algorithms/Stacks.jsx
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/algorithms/TopologicalSort.jsx
- text-white(?![\w-]) → text-ink-1: 6

## src/pages/algorithms/Trees.jsx
- text-gray-500(?![\d]) → text-ink-3: 1

## src/pages/algorithms/Tries.jsx
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-white\/10(?![\d]) → border-line: 1
- text-gray-500(?![\d]) → text-ink-3: 1
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/arcade/AngrySlings.jsx
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/Asteroids.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 6

## src/pages/arcade/Breakout.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 1

## src/pages/arcade/BulletHell.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 14

## src/pages/arcade/Centipede.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/arcade/Checkers.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/ChineseCheckers.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 6

## src/pages/arcade/CityBuilder.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/ConnectFour.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/Defender.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 6

## src/pages/arcade/DoodleJump.jsx
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/FarmingSim.jsx
- border-white\/10(?![\d]) → border-line: 8
- text-white(?![\w-]) → text-ink-1: 17

## src/pages/arcade/FishingSim.jsx
- border-white\/10(?![\d]) → border-line: 11
- text-white(?![\w-]) → text-ink-1: 31

## src/pages/arcade/Flappy.jsx
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/arcade/Frogger.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 1

## src/pages/arcade/Galaga.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 3

## src/pages/arcade/GameOfLife.jsx
- border-white\/10(?![\d]) → border-line: 7
- text-white(?![\w-]) → text-ink-1: 11

## src/pages/arcade/Golf.jsx
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/IcyTower.jsx
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/IdleMiner.jsx
- border-white\/10(?![\d]) → border-line: 7
- text-white(?![\w-]) → text-ink-1: 21

## src/pages/arcade/LineRider.jsx
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/Minesweeper.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 8

## src/pages/arcade/MiniRts.jsx
- border-white\/10(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 8

## src/pages/arcade/MissileCommand.jsx
- bg-black(?![\/\w-]) → bg-bg: 1

## src/pages/arcade/NineMensMorris.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 8

## src/pages/arcade/Pacman.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/arcade/Pinball.jsx
- text-white(?![\w-]) → text-ink-1: 2

## src/pages/arcade/Powder.jsx
- border-white\/10(?![\d]) → border-line: 7
- text-white(?![\w-]) → text-ink-1: 9

## src/pages/arcade/Reaction.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 18

## src/pages/arcade/Reversi.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 8

## src/pages/arcade/RhythmTap.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 15

## src/pages/arcade/RopeCutter.jsx
- text-white(?![\w-]) → text-ink-1: 3

## src/pages/arcade/Simon.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 12

## src/pages/arcade/SnakeAi.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/arcade/Sokoban.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 23

## src/pages/arcade/SpaceInvaders.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/SubwayRunner.jsx
- text-white(?![\w-]) → text-ink-1: 5

## src/pages/arcade/Sudoku.jsx
- border-white\/10(?![\d]) → border-line: 6
- text-white(?![\w-]) → text-ink-1: 16

## src/pages/arcade/Tempest.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 4

## src/pages/arcade/TempleRunner.jsx
- border-white\/10(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 13

## src/pages/arcade/Tetris.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/TowerDefense.jsx
- border-white\/10(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 11

## src/pages/arcade/Twenty48.jsx
- border-white\/10(?![\d]) → border-line: 3
- text-white(?![\w-]) → text-ink-1: 9

## src/pages/arcade/Whack.jsx
- text-white(?![\w-]) → text-ink-1: 8

## src/pages/arcade/Wordle.jsx
- border-white\/10(?![\d]) → border-line: 3
- text-white(?![\w-]) → text-ink-1: 7

## src/pages/arcade/_PuzzleStub.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 3

## src/pages/Atoms.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 11

## src/pages/AudioDetail.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/AudioStudio.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 5
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 9
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 35
- text-gray-600(?![\d]) → text-ink-3: 9

## src/pages/Chernobyl.jsx
- border-white\/10(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1

## src/pages/Chess.jsx
- bg-\[#0a0a0e\] → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 12
- border-gray-800(?![\d]) → border-line: 10
- text-gray-300(?![\d]) → text-ink-2: 6
- text-gray-400(?![\d]) → text-ink-2: 16
- text-gray-500(?![\d]) → text-ink-3: 14
- text-gray-600(?![\d]) → text-ink-3: 7

## src/pages/ChessLive.jsx
- bg-\[#0a0a0e\] → bg-bg: 4
- bg-gray-900(?![\d]) → bg-surface-1: 6
- border-gray-800(?![\d]) → border-line: 2
- text-gray-300(?![\d]) → text-ink-2: 5
- text-gray-400(?![\d]) → text-ink-2: 9
- text-gray-500(?![\d]) → text-ink-3: 8

## src/pages/ChessViz.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 11
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/Cinema.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 6
- border-gray-800(?![\d]) → border-line: 10
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 11
- text-gray-400(?![\d]) → text-ink-2: 26
- text-gray-500(?![\d]) → text-ink-3: 51
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/CinemaDetail.jsx
- bg-gray-900(?![\d]) → bg-surface-1: 2
- bg-gray-800(?![\d]) → bg-surface-2: 1
- border-gray-800(?![\d]) → border-line: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 5
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/CinemaRenderPage.jsx
- bg-\[#0a0a0e\] → bg-bg: 3
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 12
- text-gray-600(?![\d]) → text-ink-3: 2

## src/pages/Contact.jsx
- white\/\[0\.0 → ink-1/[0.0: 1

## src/pages/Deepfake.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 5
- bg-gray-800(?![\d]) → bg-surface-2: 6
- border-gray-800(?![\d]) → border-line: 7
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 10
- text-gray-600(?![\d]) → text-ink-3: 6

## src/pages/ExploreModule.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/pages/FaceDetection.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 3
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 4
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/GestureHammy.jsx
- bg-black(?![\/\w-]) → bg-bg: 1

## src/pages/GestureMemes.jsx
- bg-black(?![\/\w-]) → bg-bg: 1

## src/pages/HandTracking.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 6
- bg-black(?![\/\w-]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 6
- border-gray-800(?![\d]) → border-line: 6
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 7
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 10
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/ImageEnhancer.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 19
- bg-gray-800(?![\d]) → bg-surface-2: 16
- border-white\/10(?![\d]) → border-line: 1
- border-gray-800(?![\d]) → border-line: 19
- text-white(?![\w-]) → text-ink-1: 19
- text-gray-300(?![\d]) → text-ink-2: 14
- text-gray-400(?![\d]) → text-ink-2: 30
- text-gray-500(?![\d]) → text-ink-3: 30
- text-gray-600(?![\d]) → text-ink-3: 16

## src/pages/ImageEnhancerDetail.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/Lab.jsx
- text-white(?![\w-]) → text-ink-1: 1

## src/pages/Learn.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 8
- border-white\/10(?![\d]) → border-line: 1
- border-gray-800(?![\d]) → border-line: 3
- text-white(?![\w-]) → text-ink-1: 9
- text-gray-300(?![\d]) → text-ink-2: 7
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 7

## src/pages/LipSync.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 4
- border-white\/10(?![\d]) → border-line: 2
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 5
- text-gray-600(?![\d]) → text-ink-3: 3

## src/pages/LipsyncDetail.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- bg-gray-900(?![\d]) → bg-surface-1: 1
- bg-gray-800(?![\d]) → bg-surface-2: 2
- border-gray-800(?![\d]) → border-line: 1
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/pages/OsintHub.jsx
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 7
- text-white(?![\w-]) → text-ink-1: 11
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 5
- text-gray-500(?![\d]) → text-ink-3: 21

## src/pages/Pathfinding.jsx
- bg-\[#0a0a0e\] → bg-bg: 2
- border-white\/10(?![\d]) → border-line: 6
- white\/\[0\.0 → ink-1/[0.0: 4
- text-white(?![\w-]) → text-ink-1: 9

## src/pages/PhysicsLab.jsx
- border-white\/10(?![\d]) → border-line: 1

## src/pages/Projects.jsx
- white\/\[0\.0 → ink-1/[0.0: 1

## src/pages/QRCompiler.jsx
- border-white\/10(?![\d]) → border-line: 4

## src/pages/QRShare.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 3
- white\/\[0\.0 → ink-1/[0.0: 2

## src/pages/Realism.jsx
- bg-black(?![\/\w-]) → bg-bg: 3
- border-white\/10(?![\d]) → border-line: 1
- white\/\[0\.0 → ink-1/[0.0: 16
- text-white(?![\w-]) → text-ink-1: 19
- text-gray-300(?![\d]) → text-ink-2: 6
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 16
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/RealismJob.jsx
- bg-\[#05050a\] → bg-bg: 1
- bg-black(?![\/\w-]) → bg-bg: 2
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 6
- text-gray-300(?![\d]) → text-ink-2: 2
- text-gray-400(?![\d]) → text-ink-2: 3
- text-gray-500(?![\d]) → text-ink-3: 3
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/RealismLibrary.jsx
- bg-\[#05050a\] → bg-bg: 1
- bg-black(?![\/\w-]) → bg-bg: 3
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 15
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 1

## src/pages/RoomDesign.jsx
- bg-black(?![\/\w-]) → bg-bg: 3
- bg-gray-900(?![\d]) → bg-surface-1: 1
- white\/\[0\.0 → ink-1/[0.0: 13
- text-white(?![\w-]) → text-ink-1: 14
- text-gray-300(?![\d]) → text-ink-2: 7
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 10
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/Runner.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/pages/ScienceModule.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/Settings.jsx
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 3
- bg-black(?![\/\w-]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 3
- bg-gray-800(?![\d]) → bg-surface-2: 3
- border-gray-800(?![\d]) → border-line: 6
- text-gray-300(?![\d]) → text-ink-2: 6
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 47
- text-gray-600(?![\d]) → text-ink-3: 6

## src/pages/Showreel.jsx
- white\/\[0\.0 → ink-1/[0.0: 1
- text-white(?![\w-]) → text-ink-1: 2
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/SimpleGame.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- border-white\/10(?![\d]) → border-line: 2
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 2
- text-gray-500(?![\d]) → text-ink-3: 4
- text-gray-600(?![\d]) → text-ink-3: 1

## src/pages/SplatViewer.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- white\/\[0\.0 → ink-1/[0.0: 3
- text-white(?![\w-]) → text-ink-1: 3
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 1
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/SummarizerPage.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- text-gray-400(?![\d]) → text-ink-2: 1

## src/pages/VideoEditor.jsx
- bg-black(?![\/\w-]) → bg-bg: 2
- border-white\/10(?![\d]) → border-line: 2
- white\/\[0\.0 → ink-1/[0.0: 21
- text-white(?![\w-]) → text-ink-1: 24
- text-gray-300(?![\d]) → text-ink-2: 6
- text-gray-400(?![\d]) → text-ink-2: 7
- text-gray-500(?![\d]) → text-ink-3: 13

## src/pages/VideoEditorAdvanced.jsx
- bg-black(?![\/\w-]) → bg-bg: 1
- white\/\[0\.0 → ink-1/[0.0: 10
- text-white(?![\w-]) → text-ink-1: 5
- text-gray-300(?![\d]) → text-ink-2: 1
- text-gray-400(?![\d]) → text-ink-2: 2

## src/pages/VideoLibrary.jsx
- bg-black(?![\/\w-]) → bg-bg: 2
- white\/\[0\.0 → ink-1/[0.0: 4
- text-white(?![\w-]) → text-ink-1: 18
- text-gray-300(?![\d]) → text-ink-2: 3
- text-gray-400(?![\d]) → text-ink-2: 4
- text-gray-500(?![\d]) → text-ink-3: 2

## src/pages/YoutubeDl.jsx
- bg-\[#0a0a0e\] → bg-bg: 1
- bg-(?:gray|slate|neutral|zinc)-950(?![\d]) → bg-bg: 2
- bg-gray-900(?![\d]) → bg-surface-1: 1
- border-gray-800(?![\d]) → border-line: 4
- text-white(?![\w-]) → text-ink-1: 1
- text-gray-300(?![\d]) → text-ink-2: 4
- text-gray-400(?![\d]) → text-ink-2: 6
- text-gray-500(?![\d]) → text-ink-3: 9
- text-gray-600(?![\d]) → text-ink-3: 1
