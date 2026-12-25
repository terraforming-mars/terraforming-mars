import {Color} from '@/common/Color';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';

/* Finds the player in `players` with `color`. */
export function getPlayer(model: ViewModel, color: Color): PublicPlayerModel | undefined {
  return model.players.find((player) => player.color === color);
}

/** Gets the name of the player with this color. MarsBot counts, though it isn't in the player list. */
export function getPlayerName(model: ViewModel, color: Color): string | undefined {
  return getPlayerOrMarsBot(model, color)?.name;
}

export type NamedPlayer = Pick<PublicPlayerModel, 'name' | 'color'>;

/** Like `getPlayer`, but also finds MarsBot, which is not in the player list. */
export function getPlayerOrMarsBot(model: ViewModel, color: Color): NamedPlayer | undefined {
  const marsBot = model.game?.marsBot;
  return color === marsBot?.color ? marsBot : getPlayer(model, color);
}
