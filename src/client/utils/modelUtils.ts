import {Color} from '@/common/Color';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';

/* Finds the player in `players` with `color`. */
export function getPlayer(model: ViewModel, color: Color): PublicPlayerModel | undefined {
  return model.players.find((player) => player.color === color);
}

export function getPlayerName(model: ViewModel, color: Color): string | undefined {
  return getPlayer(model, color)?.name;
}
