export type ApiStatus = {
  status: 'planned'
  scope: 'catalog' | 'messaging' | 'borrow-requests'
}

export const apiStatus: ApiStatus = {
  status: 'planned',
  scope: 'catalog',
}
