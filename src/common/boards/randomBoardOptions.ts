import {BoardName} from '@/common/boards/BoardName';
import {RandomBoardOption} from '@/common/boards/RandomBoardOption';

const OFFICIAL_BOARDS = [
  BoardName.THARSIS,
  BoardName.HELLAS,
  BoardName.ELYSIUM,
  BoardName.UTOPIA_PLANITIA,
  BoardName.VASTITAS_BOREALIS,
  BoardName.TERRA_CIMMERIA,
];

export function boardOptions(board: RandomBoardOption): Array<BoardName> {
  const allBoards = Object.values(BoardName);

  switch (board) {
  case RandomBoardOption.ALL:
    return allBoards;
  case RandomBoardOption.OFFICIAL:
    return OFFICIAL_BOARDS;
  default:
    throw new Error('Unknown random board option :' + board);
  }
}
