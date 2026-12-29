import {expect} from 'chai';
import {Resource} from '@/common/Resource';
import {Tag} from '@/common/cards/Tag';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotProduction} from '@/server/automa/MarsBotProduction';
import {testGame} from '../TestGame';
import {fakeMarsBot, setAllTracks, setTrack} from './FakeMarsBot';

describe('MarsBotProduction', () => {
  let marsBot: IMarsBot;
  let production: MarsBotProduction;

  beforeEach(() => {
    const [game] = testGame(1, {automa: {enabled: true}});
    marsBot = fakeMarsBot({game, player: game.marsBotPlayer});
    production = new MarsBotProduction(marsBot);
  });

  for (const run of [
    {resource: Resource.MEGACREDITS, tag: Tag.EVENT},
    {resource: Resource.STEEL, tag: Tag.BUILDING},
    {resource: Resource.TITANIUM, tag: Tag.SPACE},
    {resource: Resource.PLANTS, tag: Tag.PLANT},
    {resource: Resource.ENERGY, tag: Tag.POWER},
    {resource: Resource.HEAT, tag: Tag.EARTH},
  ]) {
    it(`moves one track back, ${JSON.stringify(run)}`, () => {
      setAllTracks(marsBot, 5);

      production.add(run.resource, -2);

      expect(production[run.resource]).eq(3);
      expect(marsBot.marsBotBoard.trackPosition(run.tag)).eq(3);
      expect(marsBot.marsBotBoard.tracks.filter((track) => track.position === 5)).has.length(marsBot.marsBotBoard.tracks.length - 1);
    });
  }

  it('stops at the start of the track', () => {
    setTrack(marsBot, Tag.BUILDING, 1);

    production.add(Resource.STEEL, -2);

    expect(production.steel).eq(0);
  });

  it('gains nothing', () => {
    setTrack(marsBot, Tag.BUILDING, 1);

    production.add(Resource.STEEL, 2);

    expect(production.steel).eq(1);
  });
});
