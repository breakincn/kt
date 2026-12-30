import { PaginateReqDTO } from './paginate.req.dto'

export const getPaginateFromQueryObj = (queryObj: PaginateReqDTO) => {
  let perPage = parseInt(queryObj.perPage as any)
  let currentPage = parseInt(queryObj.currentPage as any)
  if (isNaN(perPage) && isNaN(currentPage)) {
    return null
  }
  perPage = isNaN(perPage) ? 10 : perPage
  currentPage = isNaN(currentPage) ? 1 : currentPage
  return {
    perPage,
    currentPage
  }
}
