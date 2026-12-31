const path = findPath(MAP)
console.log(path ? `${path.length - 1} steps\n${draw(MAP, path)}` : 'The walls leave no way')
