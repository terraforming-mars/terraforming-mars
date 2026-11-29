import {expect} from 'chai';
import {getPlayer, getPlayerName} from '@/client/utils/modelUtils';
import {fakePublicPlayerModel, fakeViewModel} from '@tests/client/components/testHelpers';

describe('modelUtils', () => {
  it('getPlayer', () => {
    const red = fakePublicPlayerModel({color: 'red'});
    const blue = fakePublicPlayerModel({color: 'blue'});
    const model = fakeViewModel({players: [red, blue]});

    expect(getPlayer(model, 'blue')).eq(blue);
    expect(getPlayer(model, 'green')).is.undefined;
  });

  it('getPlayerName', () => {
    const red = fakePublicPlayerModel({color: 'red', name: 'Alice'});
    const model = fakeViewModel({players: [red]});

    expect(getPlayerName(model, 'red')).eq('Alice');
    expect(getPlayerName(model, 'green')).is.undefined;
  });
});
