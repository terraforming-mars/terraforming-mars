import {expect} from 'chai';
import {KuiperCooperativeMarsBot} from '@/server/automa/corps/promo/KuiperCooperativeMarsBot';
import {TRACK, recordingMarsBot, trackCubes} from '../RecordingMarsBot';

describe('KuiperCooperativeMarsBot', () => {
  for (const run of [
    {cube: 'white', expected: ['raiseTemperature(1)']},
    {cube: 'black', expected: ['placeOcean()']},
  ] as const) {
    it('raises the temperature for a white cube and places an ocean for a black one, ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();

      new KuiperCooperativeMarsBot().onTrackCubeTrigger(marsBot, TRACK.space, 4, run.cube);

      expect(calls).deep.eq(run.expected);
    });
  }

  it('puts its cubes on the space track', () => {
    expect(trackCubes(new KuiperCooperativeMarsBot())).to.have.members([
      'space white 4',
      'space white 8',
      'space white 12',
      'space black 7',
      'space black 10',
      'space black 14',
    ]);
  });
});
