import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import {globalConfig} from '../getLocalVue';
import LogPanel from '@/client/components/logpanel/LogPanel.vue';
import LogGenerationList from '@/client/components/logpanel/LogGenerationList.vue';
import LogMessageComponent from '@/client/components/logpanel/LogMessageComponent.vue';
import {fakeGameModel, fakeViewModel} from '../testHelpers';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {LogUpdate} from '@/common/models/LogUpdate';
import {range} from '@/common/utils/utils';

const LINE_HEIGHT = 20;
const PANEL_HEIGHT = 200;
const GENERATION_2 = 30;
const GENERATION_3 = 60;

describe('LogPanel', () => {
  let fetchCalls: Array<string>;
  let response: LogUpdate;
  let idCount = 0;

  /* Creates `count` messages. Generations 2 and 3 start at lines 30 and 60, and are 30 and `count` - 60 lines long. */
  function messages(count: number): Array<LogMessage> {
    return range(count).map((idx) => {
      const generation = {0: 1, [GENERATION_2]: 2, [GENERATION_3]: 3}[idx];
      return generation === undefined ?
        new LogMessage(LogMessageType.DEFAULT, `line ${idx}`, []) :
        new LogMessage(LogMessageType.NEW_GENERATION, 'Generation ${0}', [{type: LogMessageDataType.STRING, value: String(generation)}]);
    });
  }

  function isPanel(element: Element) {
    return element.id === 'logpanel-scrollable';
  }

  // jsdom has no layout. Every line is LINE_HEIGHT tall, in a panel at the top of the page.
  function installLayout() {
    const scrollTops = new WeakMap<Element, number>();
    const scrollHeight = (element: Element) => element.children.length * LINE_HEIGHT;
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(PANEL_HEIGHT);
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function(this: Element) {
      return scrollHeight(this);
    });
    vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function(this: Element) {
      return scrollTops.get(this) ?? 0;
    });
    vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function(this: Element, value: number) {
      scrollTops.set(this, Math.max(0, Math.min(value, scrollHeight(this) - PANEL_HEIGHT)));
    });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function(this: Element) {
      if (isPanel(this)) {
        return new DOMRect(0, 0, 0, PANEL_HEIGHT);
      }
      const panel = this.parentElement as Element;
      const idx = Array.from(panel.children).indexOf(this);
      return new DOMRect(0, idx * LINE_HEIGHT - panel.scrollTop, 0, LINE_HEIGHT);
    });
  }

  async function flushLogs(wrapper: ReturnType<typeof shallowMount>) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();
  }

  /* Mounts a panel showing `log`. */
  async function mountPanel(log: ReadonlyArray<LogMessage>) {
    response = {from: 0, messages: log, cursor: {lines: log.length, timestamp: 1000}};
    const viewModel = fakeViewModel({
      id: `p-log-panel-${idCount++}`,
      game: fakeGameModel({generation: 3}),
    });
    const wrapper = shallowMount(LogPanel, {
      ...globalConfig,
      props: {viewModel},
      attachTo: document.body,
    });
    await flushLogs(wrapper);
    return {wrapper, viewModel, panel: wrapper.find('#logpanel-scrollable')};
  }

  async function refresh({wrapper, viewModel}: Awaited<ReturnType<typeof mountPanel>>, update: LogUpdate) {
    response = update;
    await wrapper.setProps({viewModel: {...viewModel}});
    await flushLogs(wrapper);
  }

  async function scrollTo({panel}: Awaited<ReturnType<typeof mountPanel>>, line: number) {
    panel.element.scrollTop = line * LINE_HEIGHT;
    await panel.trigger('scroll');
  }

  beforeEach(() => {
    fetchCalls = [];
    installLayout();
    vi.spyOn(global, 'fetch').mockImplementation((url) => {
      fetchCalls.push(String(url));
      return Promise.resolve({ok: true, json: () => Promise.resolve(response)} as Response);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mounts without errors', () => {
    const wrapper = shallowMount(LogPanel, {
      ...globalConfig,
      props: {
        viewModel: fakeViewModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('emits spaceClicked when a log message emits spaceClicked', async () => {
    const {wrapper} = await mountPanel(messages(1));

    await wrapper.findComponent(LogMessageComponent).vm.$emit('spaceClicked', '05');

    expect(wrapper.emitted('spaceClicked')).to.deep.eq([['05']]);
  });

  it('opens at the end of the whole log', async () => {
    const {wrapper, panel} = await mountPanel(messages(100));

    expect(fetchCalls[0]).includes('&from=0');
    expect(fetchCalls[0]).does.not.include('last');
    expect(wrapper.findAllComponents(LogMessageComponent)).has.length(100);
    expect(panel.element.scrollTop).eq(1800);
    expect(wrapper.vm.selectedGeneration).eq(3);
  });

  it('shows the scroll button only when away from the bottom', async () => {
    const mounted = await mountPanel(messages(100));
    expect(mounted.wrapper.vm.showScrollToBottomButton).is.false;

    await scrollTo(mounted, 50);
    expect(mounted.wrapper.vm.showScrollToBottomButton).is.true;

    await mounted.wrapper.find('[data-test="log-latest"]').trigger('click');
    expect(mounted.panel.element.scrollTop).eq(1800);
    expect(mounted.wrapper.vm.showScrollToBottomButton).is.false;
  });

  it('adds new messages and stays at the bottom', async () => {
    const mounted = await mountPanel(messages(100));
    await refresh(mounted, {from: 100, messages: messages(5), cursor: {lines: 105, timestamp: 2000}});

    expect(fetchCalls[1]).includes('&from=100&last=1000');
    expect(mounted.wrapper.findAllComponents(LogMessageComponent)).has.length(105);
    expect(mounted.panel.element.scrollTop).eq(1900);
  });

  it('does not move when new messages arrive while scrolled up', async () => {
    const mounted = await mountPanel(messages(100));
    await scrollTo(mounted, 10);
    await refresh(mounted, {from: 100, messages: messages(5), cursor: {lines: 105, timestamp: 2000}});

    expect(mounted.wrapper.findAllComponents(LogMessageComponent)).has.length(105);
    expect(mounted.panel.element.scrollTop).eq(200);
  });

  it('replaces the log after an undo', async () => {
    const mounted = await mountPanel(messages(100));
    await refresh(mounted, {from: 0, messages: messages(90), cursor: {lines: 90, timestamp: 900}});

    expect(mounted.wrapper.findAllComponents(LogMessageComponent)).has.length(90);
  });

  it('ignores an update that does not start where the log ends', async () => {
    const mounted = await mountPanel(messages(100));
    await refresh(mounted, {from: 95, messages: messages(10), cursor: {lines: 105, timestamp: 2000}});

    expect(mounted.wrapper.findAllComponents(LogMessageComponent)).has.length(100);
  });

  it('keeps the log when mounted again', async () => {
    const {wrapper, viewModel} = await mountPanel(messages(100));
    wrapper.unmount();
    response = {from: 100, messages: [], cursor: {lines: 100, timestamp: 1000}};
    const wrapper2 = shallowMount(LogPanel, {...globalConfig, props: {viewModel}, attachTo: document.body});
    await flushLogs(wrapper2);

    expect(fetchCalls[1]).includes('&from=100&last=1000');
    expect(wrapper2.findAllComponents(LogMessageComponent)).has.length(100);
  });

  it('does not show one participant the log of another', async () => {
    const {wrapper, viewModel} = await mountPanel(messages(100));
    response = {from: 0, messages: messages(3), cursor: {lines: 3, timestamp: 1000}};
    await wrapper.setProps({viewModel: {...viewModel, id: 'p-someone-else'}});
    await flushLogs(wrapper);

    expect(fetchCalls[1]).includes('id=p-someone-else&from=0');
    expect(wrapper.findAllComponents(LogMessageComponent)).has.length(3);
  });

  // The panel shows 10 lines.
  for (const run of [
    {topLine: 0, expected: 1},
    {topLine: 20, expected: 1},
    {topLine: 21, expected: 2},
    {topLine: 50, expected: 2},
    {topLine: 51, expected: 3},
  ] as const) {
    it('selects the lowest generation on the screen ' + JSON.stringify(run), async () => {
      const mounted = await mountPanel(messages(100));
      await scrollTo(mounted, run.topLine);

      expect(mounted.wrapper.vm.selectedGeneration).eq(run.expected);
    });
  }

  for (const run of [
    {generation: 1, expected: 0},
    {generation: 2, expected: 600},
    {generation: 3, expected: 1200},
  ] as const) {
    it('scrolls to a clicked generation ' + JSON.stringify(run), async () => {
      const {wrapper, panel} = await mountPanel(messages(100));
      wrapper.findComponent(LogGenerationList).vm.$emit('selected', run.generation);
      await panel.trigger('scroll');

      expect(panel.element.scrollTop).eq(run.expected);
      expect(wrapper.vm.selectedGeneration).eq(run.generation);
    });
  }

  it('keeps a clicked generation selected until the next scroll', async () => {
    // Generation 2 has 1 line and generation 3 has 2, so both are in view when 2 is clicked.
    const mounted = await mountPanel([...messages(31), ...messages(62).slice(60)]);
    const {wrapper, panel} = mounted;
    expect(wrapper.vm.selectedGeneration).eq(3);

    wrapper.findComponent(LogGenerationList).vm.$emit('selected', 2);
    await panel.trigger('scroll');
    expect(wrapper.vm.selectedGeneration).eq(2);

    await scrollTo(mounted, 22);
    expect(wrapper.vm.selectedGeneration).eq(3);
  });

  it('keeps a clicked generation selected until the next message', async () => {
    const mounted = await mountPanel(messages(62));
    mounted.wrapper.findComponent(LogGenerationList).vm.$emit('selected', 2);
    await refresh(mounted, {from: 62, messages: [], cursor: {lines: 63, timestamp: 1100}});
    expect(mounted.wrapper.vm.selectedGeneration).eq(2);

    mounted.wrapper.findComponent(LogGenerationList).vm.$emit('selected', 1);
    await refresh(mounted, {from: 0, messages: messages(62).slice(25), cursor: {lines: 37, timestamp: 1200}});
    expect(mounted.wrapper.vm.selectedGeneration).eq(2);
  });

  for (const run of [
    {mode: 'solo', expected: 14},
    {mode: 'automa', expected: 14},
    {mode: 'multiplayer', expected: undefined},
  ] as const) {
    it('shows the last generation ' + JSON.stringify(run), () => {
      const viewModel = fakeViewModel({
        id: 'p-last-generation',
        game: fakeGameModel({mode: run.mode}),
      });
      const wrapper = shallowMount(LogPanel, {
        ...globalConfig,
        props: {viewModel},
      });

      expect(wrapper.vm.lastSoloGeneration).eq(run.expected);
    });
  }
});
