if __name__ == "__main__":
    way = find_path(MAP)
    print(f"{len(way) - 1} steps\n{draw(MAP, way)}" if way else "The walls leave no way")
