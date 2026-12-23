/**
 * Devanagari → Akkha Lipi, one letter for one letter. Akkha is always derived from the Devanagari form,
 * so a word cannot end up with two spellings.
 */
const DEVA = 'अआइईउऊऋएऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहािीुूृेैोौ्ंः।॥०१२३४५६७८९ँ';
const AKKHA = [...'𑀅𑀆𑀇𑀈𑀉𑀊𑀋𑀏𑀐𑀑𑀒𑀓𑀔𑀕𑀖𑀗𑀘𑀙𑀚𑀛𑀜𑀝𑀞𑀟𑀠𑀡𑀢𑀣𑀤𑀥𑀦𑀧𑀨𑀩𑀪𑀫𑀬𑀭𑀮𑀯𑀰𑀱𑀲𑀳𑀸𑀺𑀻𑀼𑀽𑀾𑁂𑁃𑁄𑁅𑁆𑀁𑀂𑁇𑁈𑁦𑁧𑁨𑁩𑁪𑁫𑁬𑁭𑁮𑁯𑀁'];

const LETTERS = new Map<string, string>();
for (let i = 0; i < DEVA.length; i++) LETTERS.set(DEVA[i], AKKHA[i]);

export function devaToAkkha(text: string): string {
  let out = '';
  for (const c of text) out += LETTERS.get(c) ?? c;
  return out;
}
