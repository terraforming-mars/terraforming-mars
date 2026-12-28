import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import PlayerInfo from '@/client/components/overview/PlayerInfo.vue';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {RecursivePartial} from '@/common/utils/utils';
import {fakeGameModel, fakePlayerViewModel, fakePublicPlayerModel, fakeTimerModel} from '../testHelpers';
import {asComplete} from '../utils/models';

describe('PlayerInfo', () => {
  it('Played card count test', () => {
    const thisPlayer: RecursivePartial<PublicPlayerModel> = {
      color: 'blue',
      tableau: [
        {name: CardName.HELION},
        {name: CardName.ACQUIRED_COMPANY},
        {name: CardName.BACTOVIRAL_RESEARCH},
      ],
      timer: fakeTimerModel(),
      victoryPointsBreakdown: {
        total: 1,
      },
      tags: {},
    };
    const playerView: RecursivePartial<PlayerViewModel> = {
      thisPlayer: thisPlayer,
      id: 'playerid-foo',
      game: {
        gameOptions: {
          showTimers: false,
        },
      },
      players: [thisPlayer],
    };
    const playerInfo = shallowMount(PlayerInfo, {
      ...globalConfig,
      global: {
        ...globalConfig.global,
        mocks: {
          getVisibilityState: () => false,
          setVisibilityState: () => {},
          isServerSideRequestInProgress: false,
        },
      },
      props: {
        player: asComplete<PublicPlayerModel>(thisPlayer),
        playerView: asComplete<PlayerViewModel>(playerView),
        playerIndex: 0,
        actionLabel: 'none',
      },
    });
    const test = playerInfo.find('div[class*="played-cards-count"]');
    expect(test.text()).to.eq('3');
  });

  for (const run of [
    {discordId: undefined, expected: undefined},
    {discordId: '111', expected: 'https://discord.com/users/111'},
  ] as const) {
    it('Discord profile link ' + JSON.stringify(run), () => {
      const thisPlayer: RecursivePartial<PublicPlayerModel> = {
        color: 'blue',
        discordId: run.discordId,
        tableau: [],
        timer: fakeTimerModel(),
        victoryPointsBreakdown: {total: 0},
        tags: {},
      };
      const playerView: RecursivePartial<PlayerViewModel> = {
        thisPlayer: thisPlayer,
        id: 'playerid-foo',
        game: {gameOptions: {showTimers: false}},
        players: [thisPlayer],
      };
      const playerInfo = shallowMount(PlayerInfo, {
        ...globalConfig,
        global: {
          ...globalConfig.global,
          mocks: {
            getVisibilityState: () => false,
            setVisibilityState: () => {},
            isServerSideRequestInProgress: false,
          },
        },
        props: {
          player: asComplete<PublicPlayerModel>(thisPlayer),
          playerView: asComplete<PlayerViewModel>(playerView),
          playerIndex: 0,
          actionLabel: 'none',
        },
      });
      const link = playerInfo.find('a.player-info-discord');
      expect(link.exists() ? link.attributes('href') : undefined).eq(run.expected);
    });
  }

  for (const run of [
    {mode: 'solo', expected: false},
    {mode: 'automa', expected: false},
    {mode: 'multiplayer', expected: true},
  ] as const) {
    it('first player badge ' + JSON.stringify(run), () => {
      const thisPlayer = fakePublicPlayerModel({color: 'blue'});
      const playerInfo = shallowMount(PlayerInfo, {
        ...globalConfig,
        global: {
          ...globalConfig.global,
          mocks: {
            getVisibilityState: () => false,
            setVisibilityState: () => {},
            isServerSideRequestInProgress: false,
          },
        },
        props: {
          player: thisPlayer,
          playerView: fakePlayerViewModel({thisPlayer, players: [thisPlayer], game: fakeGameModel({mode: run.mode})}),
          playerIndex: 0,
          actionLabel: 'none',
          firstForGen: true,
        },
      });

      expect(playerInfo.find('.icon-first-player').exists()).eq(run.expected);
    });
  }
});
