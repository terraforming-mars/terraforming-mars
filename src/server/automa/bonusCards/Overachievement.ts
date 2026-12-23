import {IMarsBot} from '@/server/automa/IMarsBot';
import {BonusCardName} from '@/common/automa/BonusCardName';
import {MarsBotBonusCard} from '@/server/automa/bonusCards/MarsBotBonusCard';

export class Overachievement extends MarsBotBonusCard {
  constructor() {
    super(BonusCardName.OVERACHIEVEMENT);
  }

  public override resolve(marsBot: IMarsBot): boolean {
    // a. Claim a milestone; b. from generation 6 on, fund an award; c. otherwise gain 5 M€.
    if (marsBot.maybeClaimMilestone() || (marsBot.game.generation >= 6 && marsBot.maybeFundAward())) {
      return this.logDestroyed(marsBot);
    }
    marsBot.gainMc(5);
    marsBot.game.log('MarsBot (${0}): +${1}:r:mc:', (b) => b.bonusCardName(this.name).number(5));
    return false;
  }
}
