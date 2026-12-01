import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.parts': 'What a container is made of',
    'group.compare': 'Containers vs virtual machines',
    'diagram.label':
      'The building blocks of a container and how containers compare with VMs. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.limits': 'What it separates or limits',
    'detail.how': 'How it works',
    'detail.example': 'Example',
    'detail.what': 'What it is',
    'detail.pro': 'Advantage',
    'detail.con': 'Limitation',
    'detail.does': 'What it does',
    'detail.note': 'Keep in mind',
    'detail.linux': 'On Linux',
    'detail.practice': 'In practice',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.parts': '容器由什麼組成',
    'group.compare': '容器與虛擬機器',
    'diagram.label': '容器的基本元件，以及容器與 VM 的比較。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.limits': '它區隔或限制什麼',
    'detail.how': '運作方式',
    'detail.example': '範例',
    'detail.what': '是什麼',
    'detail.pro': '優點',
    'detail.con': '限制',
    'detail.does': '它做什麼',
    'detail.note': '要注意',
    'detail.linux': '在 Linux 上',
    'detail.practice': '實務上',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
