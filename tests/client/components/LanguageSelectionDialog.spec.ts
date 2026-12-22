import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import LanguageSelectionDialog from '@/client/components/LanguageSelectionDialog.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {useFakeLocalStorage} from './FakeLocalStorage';

describe('LanguageSelectionDialog', () => {
  useFakeLocalStorage();

  it('mounts without errors', () => {
    const wrapper = shallowMount(LanguageSelectionDialog, {
      ...globalConfig,
      props: {
        preferencesManager: PreferencesManager.INSTANCE,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows progress for every language except English', () => {
    const wrapper = shallowMount(LanguageSelectionDialog, {
      ...globalConfig,
      props: {
        preferencesManager: PreferencesManager.INSTANCE,
      },
    });
    const labels = wrapper.findAll('label').map((label) => label.text());
    const withoutProgress = labels.filter((text) => !/\d+%$/.test(text));

    expect(withoutProgress).to.have.lengthOf(1);
    expect(withoutProgress[0]).to.contain('English');
  });
});
