import {mount, DOMWrapper, type VueWrapper} from '@vue/test-utils';
import {globalConfig} from './getLocalVue';
import {expect} from 'chai';
import SelectPlayer from '@/client/components/SelectPlayer.vue';
import {SelectPlayerModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {InputResponse} from '@/common/inputs/InputResponse';

describe('SelectPlayer', () => {
  let wrapper: VueWrapper<InstanceType<typeof SelectPlayer>>;
  let response: InputResponse | undefined = undefined;

  const players: Array<Partial<PublicPlayerModel>> = [
    {name: 'alpha', color: 'blue'},
    {name: 'beta', color: 'red'},
    {name: 'gamma', color: 'yellow'},
    {name: 'delta', color: 'green'},
  ];

  beforeEach(() => {
    const playerInput: SelectPlayerModel = {
      type: 'player',
      title: '',
      buttonLabel: '',
      // This is a different order from the order in `players`
      // because this is the order that players will be shown.
      players: ['red', 'yellow', 'green', 'blue'],
    };

    wrapper = mount(SelectPlayer, {
      ...globalConfig,
      props: {
        playerView: {players: players} as PlayerViewModel,
        playerinput: playerInput,
        onsave: (r: InputResponse) => {
          response = r;
        },
        showsave: true,
        showtitle: true,
      },
    });
  });

  it('content loaded', async () => {
    await wrapper.vm.$nextTick();

    const inputs = wrapper.findAll('input');
    expect(inputs).has.length(4);
    expect(inputs[0].element.getAttribute('value')).eq('red');
    expect(inputs[1].element.getAttribute('value')).eq('yellow');
    expect(inputs[2].element.getAttribute('value')).eq('green');
    expect(inputs[3].element.getAttribute('value')).eq('blue');

    const spans = wrapper.findAll('span');
    expect(spans[0].element.textContent).eq('beta');
    expect(spans[1].element.textContent).eq('gamma');
    expect(spans[2].element.textContent).eq('delta');
    expect(spans[3].element.textContent).eq('alpha');
  });

  for (const run of [
    {selected: undefined, expected: [false, false]},
    {selected: 'red', expected: [true, false]},
  ] as const) {
    it('selection at the start ' + JSON.stringify(run), () => {
      const selectPlayer = mount(SelectPlayer, {
        ...globalConfig,
        props: {
          playerView: {players: players} as PlayerViewModel,
          playerinput: {type: 'player', title: '', buttonLabel: '', players: ['red', 'blue'], selected: run.selected},
          onsave: () => {},
        },
      });

      expect(selectPlayer.findAll('input').map((input) => input.element.checked)).deep.eq(run.expected);
    });
  }

  it('input selection', async () => {
    await wrapper.vm.$nextTick();

    const inputs = wrapper.findAll<HTMLInputElement>('input');
    clickInput(inputs[0]);
    expect((inputs[0].element).checked).is.true;
    clickButton();
    expect(response).deep.eq({type: 'player', player: 'red'});

    clickInput(inputs[1]);
    expect((inputs[1].element).checked).is.true;
    clickButton();
    expect(response).deep.eq({type: 'player', player: 'yellow'});

    clickInput(inputs[2]);
    expect((inputs[2].element).checked).is.true;
    clickButton();
    expect(response).deep.eq({type: 'player', player: 'green'});

    clickInput(inputs[3]);
    expect((inputs[3].element).checked).is.true;
    clickButton();
    expect(response).deep.eq({type: 'player', player: 'blue'});
  });

  async function clickInput(input: DOMWrapper<HTMLInputElement>) {
    const radio = input.element;
    radio.checked = true;
    input.trigger('change');
    await wrapper.vm.$nextTick();
  }

  async function clickButton() {
    wrapper.find('button').trigger('click');
    await wrapper.vm.$nextTick();
  }
});
