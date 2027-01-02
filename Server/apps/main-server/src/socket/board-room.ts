// 房间名只由服务端用查出的 board.id 拼装，绝不接受客户端传参，避免串屏
export const boardRoom = (matchId: string, boardId: string) => `match_${matchId}_board_${boardId}`

export const boardsRoom = (matchId: string) => `match_${matchId}_boards`
