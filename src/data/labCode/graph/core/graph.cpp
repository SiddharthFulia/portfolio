// Every node with its neighbours. A line can be walked both ways, so it stands at both ends.
using Graph = std::unordered_map<char, std::vector<char>>;
const Graph GRAPH = {
    {'A', {'B', 'C', 'F'}},
    {'B', {'A', 'D', 'E'}},
    {'C', {'A', 'F', 'G'}},
    {'D', {'B', 'E'}},
    {'E', {'B', 'D', 'H'}},
    {'F', {'A', 'C', 'G', 'H'}},
    {'G', {'C', 'F', 'H'}},
    {'H', {'E', 'F', 'G'}},
};
