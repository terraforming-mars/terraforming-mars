import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import LogMessageComponent from '@/client/components/logpanel/LogMessageComponent.vue';
import {fakeGameModel, fakePlayerViewModel, fakeViewModel} from '../testHelpers';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {CardName} from '@/common/cards/CardName';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {Resource} from '@/common/Resource';
import {CardResource} from '@/common/CardResource';
import {setTranslationContext, translateMessage} from '@/client/directives/i18n';
import {MarsBotModel} from '@/common/models/MarsBotModel';

describe('LogMessageComponent', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {
        message: new LogMessage(LogMessageType.DEFAULT, 'Test message', []),
        viewModel: fakeViewModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('calls the parent click listener once per click', async () => {
    let clicks = 0;
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {
        message: new LogMessage(LogMessageType.DEFAULT, 'Test message', []),
        viewModel: fakeViewModel(),
      },
      attrs: {onClick: () => clicks++},
    });

    await wrapper.find('li').trigger('click');

    expect(clicks).to.eq(1);
  });

  it('renders CARD type as a single card span', () => {
    const message = new LogMessage(LogMessageType.DEFAULT, '${0}', [
      {type: LogMessageDataType.CARD, value: CardName.ANTS},
    ]);
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {
        message,
        viewModel: fakeViewModel(),
      },
    });

    const cardContainer = wrapper.find('.log-card').element.parentElement!;
    expect(cardContainer.innerHTML).to.equal(
      '<span class="log-card background-color-active">Ants</span>',
    );
  });

  it('renders CARDS type as multiple card spans with locale-correct separator in English', () => {
    const message = new LogMessage(
      LogMessageType.DEFAULT,
      '${0}',
      [{type: LogMessageDataType.CARDS, value: [CardName.ALGAE, CardName.BIRDS, CardName.CELESTIC]}]);

    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {message, viewModel: fakeViewModel()},
    });

    const cardsContainer = wrapper.find('.log-card').element.parentElement!;
    expect(cardsContainer.innerHTML).to.equal(
      '<span class="log-card background-color-automated">Algae</span>' +
      ', ' +
      '<span class="log-card background-color-active">Birds</span>' +
      ', and ' +
      '<span class="log-card background-color-corporation">Celestic</span>',
    );
  });

  it('renders CARDS type as multiple card spans', () => {
    const message = new LogMessage(LogMessageType.DEFAULT, '${0}', [
      {type: LogMessageDataType.CARDS, value: [CardName.ANTS, CardName.ECOLINE, CardName.BIRDS]},
    ]);
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {
        message,
        viewModel: fakeViewModel(),
      },
    });

    const cardsContainer = wrapper.find('.log-card').element.parentElement!;
    expect(cardsContainer.innerHTML).to.equal(
      '<span class="log-card background-color-active">Ants</span>' +
      ', ' +
      '<span class="log-card background-color-corporation">Ecoline</span>' +
      ', and ' +
      '<span class="log-card background-color-active">Birds</span>',
    );
  });

  it('renders CARDS with locale-correct separator for French (fr)', () => {
    PreferencesManager.INSTANCE.set('lang', 'fr');
    try {
      const message = new LogMessage(
        LogMessageType.DEFAULT,
        '${0}',
        [{type: LogMessageDataType.CARDS, value: [CardName.ALGAE, CardName.BIRDS, CardName.CELESTIC]}]);
      const wrapper = shallowMount(LogMessageComponent, {
        ...globalConfig,
        props: {message, viewModel: fakeViewModel()},
      });
      // French conjunction list format: "A, B et C" (no Oxford comma)
      const cardsContainer = wrapper.find('.log-card').element.parentElement!;
      expect(cardsContainer.innerHTML).to.equal(
        '<span class="log-card background-color-automated">Algae</span>' +
        ', ' +
        '<span class="log-card background-color-active">Birds</span>' +
        ' et ' +
        '<span class="log-card background-color-corporation">Celestic</span>',
      );
    } finally {
      PreferencesManager.resetForTest();
    }
  });

  it('renders CARDS with locale-correct separator for Japanese (jp)', () => {
    PreferencesManager.INSTANCE.set('lang', 'jp');
    try {
      const message = new LogMessage(
        LogMessageType.DEFAULT,
        '${0}',
        [{type: LogMessageDataType.CARDS, value: [CardName.ALGAE, CardName.BIRDS, CardName.CELESTIC]}]);
      const wrapper = shallowMount(LogMessageComponent, {
        ...globalConfig,
        props: {message, viewModel: fakeViewModel()},
      });
      // Japanese conjunction list format: "A、B、C" (Japanese comma separator)
      const cardsContainer = wrapper.find('.log-card').element.parentElement!;
      expect(cardsContainer.innerHTML).to.equal(
        '<span class="log-card background-color-automated">Algae</span>' +
        '、' +
        '<span class="log-card background-color-active">Birds</span>' +
        '、' +
        '<span class="log-card background-color-corporation">Celestic</span>',
      );
    } finally {
      PreferencesManager.resetForTest();
    }
  });

  it('renders icons in plain text and STRING data', () => {
    const message = new LogMessage(LogMessageType.DEFAULT, 'spent :r:energy: for ${0}', [
      {type: LogMessageDataType.STRING, value: ':p:mc:'},
    ]);
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {message, viewModel: fakeViewModel()},
    });

    const html = wrapper.html();
    expect(html).includes('<span class="markdown-resource resource-icon--energy"></span>');
    expect(html).includes(
      '<span class="markdown-production"><span class="markdown-resource resource-icon--megacredits"></span></span>');
  });

  it('renders RESOURCE, PRODUCTION, and CARD_RESOURCE data as icons', () => {
    const message = new LogMessage(LogMessageType.DEFAULT, '${0} ${1} ${2}', [
      {type: LogMessageDataType.RESOURCE, value: Resource.STEEL},
      {type: LogMessageDataType.PRODUCTION, value: Resource.HEAT},
      {type: LogMessageDataType.CARD_RESOURCE, value: CardResource.SYNDICATE_FLEET},
    ]);
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {message, viewModel: fakeViewModel()},
    });

    const html = wrapper.html();
    expect(html).includes('<span class="markdown-resource resource-icon--steel"></span>');
    expect(html).includes(
      '<span class="markdown-production"><span class="markdown-resource resource-icon--heat"></span></span>');
    expect(html).includes('<span class="markdown-resource card-resource-syndicate-fleet"></span>');
  });

  it('renders MARKDOWN data as icons only', () => {
    const message = new LogMessage(LogMessageType.DEFAULT, '[ ${0} ]', [
      {type: LogMessageDataType.MARKDOWN, value: '-3:r:mc: *x*'},
    ]);
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {message, viewModel: fakeViewModel()},
    });

    const html = wrapper.html();
    expect(html).includes('-3<span class="markdown-resource resource-icon--megacredits"></span> *x*');
  });

  it('names MarsBot, which is not in the player list', () => {
    const marsBot = {name: 'MarsBot', color: 'bronze'} as MarsBotModel;
    const viewModel = fakePlayerViewModel({game: fakeGameModel({marsBot})});
    const data = [{type: LogMessageDataType.PLAYER, value: 'bronze'} as const];
    const neutral = {type: LogMessageDataType.PLAYER, value: 'neutral'} as const;
    const wrapper = shallowMount(LogMessageComponent, {
      ...globalConfig,
      props: {message: new LogMessage(LogMessageType.DEFAULT, '${0} ${1}', [...data, neutral]), viewModel},
    });
    setTranslationContext(viewModel);

    expect(wrapper.findAll('.log-player').map((player) => player.text())).deep.eq(['MarsBot', 'neutral']);
    expect(translateMessage({message: 'Steal from ${0}', data})).eq('Steal from MarsBot');
  });
});
