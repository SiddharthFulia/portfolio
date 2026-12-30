int main() {
    const std::vector<int> path = find_path(MAP);
    if (path.empty()) {
        std::cout << "The walls leave no way\n";
        return 0;
    }
    std::vector<std::string> picture = MAP;
    const int width = static_cast<int>(MAP[0].size());
    for (std::size_t i = 1; i + 1 < path.size(); ++i) picture[path[i] / width][path[i] % width] = '*';
    std::cout << path.size() - 1 << " steps\n";
    for (const std::string& row : picture) std::cout << row << "\n";
}
