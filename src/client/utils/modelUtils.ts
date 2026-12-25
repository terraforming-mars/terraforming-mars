import {Color} from '@/common/Color';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';

export type NamedPlayer = Pick<PublicPlayerModel, 'name' | 'color'>;

/** Finds the player with this color, MarsBot's player included. */
export function getPlayer(model: ViewModel, color: Color): NamedPlayer | undefined {
  const marsBot = model.game.marsBot;
  return color === marsBot?.color ? marsBot : model.players.find((player) => player.color === color);
}

export function getPlayerName(model: ViewModel, color: Color): string | undefined {
  return getPlayer(model, color)?.name;
}
