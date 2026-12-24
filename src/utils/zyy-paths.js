// 只开放现有商户的四个展示入口。地址不参与授权或预约门店选择。
const branchPaths = new Map([
    ['/zyy/manhattan', 'manhattan'],
    ['/zyy/brooklyn', 'brooklyn'],
    ['/zyy/zen', 'zen'],
])

export const zyyAliases = ['/zyy', ...branchPaths.keys()]

export function displayStore(path, queryStore) {
    return branchPaths.get(path.toLowerCase().replace(/\/$/, '')) ?? queryStore
}
