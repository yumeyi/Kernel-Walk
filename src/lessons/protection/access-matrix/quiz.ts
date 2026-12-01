import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'copy' },
    prompt: {
      en: 'D1 holds `read*` on F3 and copies `read` to D2. Which cell does D2 end up with?',
      'zh-TW': 'D1 對 F3 擁有 `read*`，並把 `read` 複製給 D2。D2 的格子最後是什麼？',
    },
    options: [
      { en: '`read` (without the star)', 'zh-TW': '`read`（不帶星號）' },
      { en: '`read*`', 'zh-TW': '`read*`' },
      { en: '`read` and `owner`', 'zh-TW': '`read` 與 `owner`' },
      { en: 'Nothing: copy is refused', 'zh-TW': '什麼都沒有：複製被拒絕' },
    ],
    answer: 0,
    explanation: {
      en: 'This is a limited copy: the receiver gets the right but not the power to pass it on. A “transfer” variant would instead move the star along, and D1 would lose it. See the Copy scenario.',
      'zh-TW':
        '這是受限複製：接收者得到權利，但不能再轉交它。若是「轉移」變體，星號會跟著過去，D1 就會失去它。請看「copy」情境。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'owner-control' },
    prompt: {
      en: 'Which right lets D2 remove rights from the whole row of D3, even for objects D2 does not own?',
      'zh-TW': '哪一種權利讓 D2 能移除 D3 整列的權利，即使那些物件不是 D2 擁有的？',
    },
    options: [
      { en: '`control` on D3', 'zh-TW': '對 D3 的 `control`' },
      { en: '`switch` to D3', 'zh-TW': '切換到 D3 的 `switch`' },
      { en: '`owner` on D3', 'zh-TW': '對 D3 的 `owner`' },
      { en: '`read*` on D3', 'zh-TW': '對 D3 的 `read*`' },
    ],
    answer: 0,
    explanation: {
      en: '`owner` works on a column (one object), `control` on a row (one domain). `switch` only lets you run in the other domain.',
      'zh-TW':
        '`owner` 作用在一欄（一個物件），`control` 作用在一列（一個 domain（域））。`switch` 只讓你進入另一個 domain 執行。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the matrix model offer a limited copy (the plain `read` is copied, not `read*`) besides the unrestricted copy (`read*`)?',
      'zh-TW':
        '除了不受限的複製（`read*`）之外，矩陣模型為什麼還提供受限複製（複製出去的是普通的 `read`，而不是 `read*`）？',
    },
    options: [
      {
        en: 'Unrestricted copying spreads the right to domains the owner never meant, and is hard to undo',
        'zh-TW': '不受限的複製會讓權利擴散到擁有者沒打算給的 domain，而且難以收回',
      },
      {
        en: 'Copying `read*` would double the size of the matrix row, so the model limits it',
        'zh-TW': '複製 `read*` 會讓矩陣那一列大小加倍，因此模型限制它',
      },
      { en: 'It makes access checks slower', 'zh-TW': '存取檢查會變慢' },
      { en: 'It is impossible to express', 'zh-TW': '無法表達' },
    ],
    answer: 0,
    explanation: {
      en: 'Rights that can be copied freely leak; that is why the model has a limited copy and why revocation (see the revocation lesson) is a topic of its own. (The simulator only offers the limited copy.)',
      'zh-TW':
        '可以自由複製的權利會外洩；所以這個模型才有受限複製，也因此撤銷（見撤銷那一課）自成一個主題。（模擬器只提供受限複製。）',
    },
  },
];

export default quiz;
