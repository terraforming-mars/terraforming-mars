import {expect} from 'chai';
import {TRSource} from '@/common/cards/TRSource';

describe('TRSource', () => {
  it('add sums shared keys and keeps the others', () => {
    expect(TRSource.add({oceans: 1, tr: 2}, {tr: 3, venus: 1})).deep.eq({oceans: 1, tr: 5, venus: 1});
  });

  it('add does not change its arguments', () => {
    const a: TRSource = {tr: 1};
    const b: TRSource = {tr: 2, oxygen: 1};

    TRSource.add(a, b);

    expect(a).deep.eq({tr: 1});
    expect(b).deep.eq({tr: 2, oxygen: 1});
  });

  it('add with an undefined first argument', () => {
    expect(TRSource.add(undefined, {tr: 1})).deep.eq({tr: 1});
  });
});
