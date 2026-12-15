import {expect} from 'chai';
import {BoardName, normalizeBoardName} from '@/common/boards/BoardName';

describe('BoardName', () => {
  // Don't remove this test. It's a placeholder for board renames.
  it('finds renamed boards', () => {
    expect(normalizeBoardName('vastitas borealis novus')).to.equal(BoardName.VASTITAS_BOREALIS);
    expect(normalizeBoardName('terra cimmeria novus')).to.equal(BoardName.TERRA_CIMMERIA);
    expect(normalizeBoardName('vastitas borealis nova')).to.equal(BoardName.VASTITAS_BOREALIS);
    expect(normalizeBoardName('terra cimmeria nova')).to.equal(BoardName.TERRA_CIMMERIA);
    expect(normalizeBoardName('vastitas borealis')).to.equal(BoardName.VASTITAS_BOREALIS_FAN);
    expect(normalizeBoardName('amazonis p.')).to.equal(BoardName.AMAZONIS_PLANITIA_FAN);
    expect(normalizeBoardName('t. cimmeria')).to.equal(BoardName.TERRA_CIMMERIA_FAN);
    expect(normalizeBoardName('tharsis')).to.equal(BoardName.THARSIS);
    expect(normalizeBoardName('hellas')).to.equal(BoardName.HELLAS);
    expect(normalizeBoardName('elysium')).to.equal(BoardName.ELYSIUM);
    expect(normalizeBoardName('utopia planitia')).to.equal(BoardName.UTOPIA_PLANITIA);
    expect(normalizeBoardName('amazonis planitia')).to.equal(BoardName.AMAZONIS_PLANITIA);
    expect(normalizeBoardName('arabia terra')).to.equal(BoardName.ARABIA_TERRA);
  });

  it('keeps current board names', () => {
    for (const boardName of Object.values(BoardName)) {
      expect(normalizeBoardName(boardName)).to.equal(boardName);
    }
  });
});
