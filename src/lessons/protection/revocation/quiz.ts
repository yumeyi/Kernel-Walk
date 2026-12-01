import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'D1 gave D2 a capability, and D2 copied it to D3. D1 revokes D2 using indirection (one table entry per grant from the owner). Who loses access?',
      'zh-TW':
        'D1 給了 D2 一個 capability（能力），D2 又複製給 D3。D1 用間接參照（擁有者每次發放就建立一個表項目）撤銷（revocation）D2。誰會失去存取權利？',
    },
    options: [
      { en: 'D2 and D3', 'zh-TW': 'D2 與 D3' },
      { en: 'Only D2', 'zh-TW': '只有 D2' },
      { en: 'Only D3', 'zh-TW': '只有 D3' },
      { en: 'Nobody until the next reboot', 'zh-TW': '到下次重新開機前都沒有人' },
    ],
    answer: 0,
    explanation: {
      en: 'D3’s copy points through the same table entry as D2’s, so deleting the entry kills both. Back-pointers could separate them, because they track every copy. Replay the scenario under both methods.',
      'zh-TW':
        'D3 的副本與 D2 的指向同一個表項目，所以刪除項目會讓兩者一起失效。反向指標能把它們分開，因為它追蹤每一份副本。請在兩種方法下重播這個情境。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which method gives the simplest implementation but the slowest revocation?',
      'zh-TW': '哪一種方法實作最簡單，但撤銷最慢？',
    },
    options: [
      { en: 'Reacquisition (periodic expiry)', 'zh-TW': '重新取得（定期到期）' },
      {
        en: 'Back-pointers from the object to every copy',
        'zh-TW': '從物件指向每份副本的反向指標',
      },
      { en: 'Indirection', 'zh-TW': '間接參照' },
      { en: 'Keys', 'zh-TW': '鑰匙' },
    ],
    answer: 0,
    explanation: {
      en: 'The system never tracks copies; revoked holders just fail to renew. The price is a window in which the revoked capability still works — the “pending” status in the simulator.',
      'zh-TW':
        '系統完全不追蹤副本；被撤銷的持有者只是無法續期。代價是一段被撤銷的 capability 仍然有效的空窗——模擬器中的「撤銷尚未生效」狀態。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With a single master key per object, which kind of revocation is possible?',
      'zh-TW': '當每個物件只有一把主鑰匙時，可以做到哪一種撤銷？',
    },
    options: [
      {
        en: 'General only: replacing the key revokes every outstanding capability',
        'zh-TW': '只有全面撤銷：替換鑰匙會撤銷所有已發出的 capability',
      },
      {
        en: 'Selective: the owner can revoke one holder at a time by changing the key',
        'zh-TW': '選擇性的：擁有者更換鑰匙就能一次撤銷其中一個持有者',
      },
      { en: 'None', 'zh-TW': '無法撤銷' },
      { en: 'Only temporary revocation', 'zh-TW': '只能暫時撤銷' },
    ],
    answer: 0,
    explanation: {
      en: 'To spare some holders the owner has to reissue new capabilities to them. Giving each grant its own key is how key schemes become selective — which looks very much like indirection.',
      'zh-TW':
        '要保留某些持有者，擁有者就得重新發給他們新的 capability。讓每次發放都有自己的鑰匙，鑰匙法才會具有選擇性——這看起來非常像間接參照。',
    },
  },
];

export default quiz;
