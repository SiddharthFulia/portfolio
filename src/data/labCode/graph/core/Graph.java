// Every node with its neighbours. A line can be walked both ways, so it stands at both ends.
static final Map<String, List<String>> GRAPH = Map.of(
    "A", List.of("B", "C", "F"),
    "B", List.of("A", "D", "E"),
    "C", List.of("A", "F", "G"),
    "D", List.of("B", "E"),
    "E", List.of("B", "D", "H"),
    "F", List.of("A", "C", "G", "H"),
    "G", List.of("C", "F", "H"),
    "H", List.of("E", "F", "G")
);
