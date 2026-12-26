// Made-up long texts for tools/ideas-check.cjs: nobody's own words. Each idea is written once; a text is many of them in a row, joined
// the way people really paste: clean headings, a list without empty lines, titles that may be titles, or one wall of words.
const IDEAS = [
  { t: 'Morning light', p: ['A lamp that follows the sun, cold in the morning and warm at night, without an app and without a single button.', 'The hard part is the sensor. It could sit in the window and talk to the lamp by radio, and run for years on a small battery.'] },
  { t: 'How to pick a paint', s: ['Collect ten samples and put them on the same wall', 'Look at them in the morning, at noon and in the evening', 'Throw away every one that looks grey after dark', 'Paint one square metre with the two that are left', 'Live with them for a week and choose the one you stopped noticing'] },
  { t: 'Verktygsbiblioteket', p: ['Ett bibliotek där man lånar verktyg i stället för böcker. De flesta borrmaskiner används tio minuter under hela sitt liv.', 'Det svåra är inte verktygen utan vem som lagar dem när de kommer tillbaka trasiga. Kanske en kväll i veckan med kaffe.'] },
  { t: 'Sommarstugan', s: ['Måla staketet mot vägen', 'Byt lås på boden', 'Beställ grus, det grå som grannen har', 'Rensa hängrännorna innan löven faller'], b: 1 },
  { p: ['What if every street had one bench that was a little too long, so that strangers had to share it? Nobody sits down beside someone on a short bench, but on a long one there is always room at the other end.'] },
  { t: 'The five questions', i: 'Ask these before starting anything that takes more than a month:', s: ['What would make this worth doing even if it fails?', 'Who has tried it already, and why did they stop?', 'What is the smallest version that still says something?', 'What will I not do while I am doing this?', 'How will I know when it is finished?'] },
  { p: ['Jag tror att jag blir lugnare av att gå till jobbet än av att cykla. När jag cyklar är jag redan framme i huvudet, men när jag går hinner tankarna ta slut innan dörren öppnas.'] },
  { t: 'A board game about weather', p: ['Everyone plays a farmer in the same valley, and the weather is a deck of cards you can see three days ahead but never change.', 'You win by helping the neighbour at the right moment, not by having the most hay. My guess is that children understand this faster than grown-ups.', 'The board could be cloth, so it folds into a pocket.'] },
  { t: 'Recept att spara', p: ['Rostad kål med brynt smör och hasselnötter. Hög värme, längre än man tror, tills kanterna är nästan svarta.', 'Går att göra dagen innan och värma, men nötterna ska i sist.'] },
  { p: ['Read the old letters in the attic before the house is sold, and scan the ones with drawings in them. The box with the blue ribbon is the oldest.'] },
  { t: 'Radio för två', p: ['En radio som bara spelar det som någon annan just nu lyssnar på, en enda person, någonstans. Man vet inte vem, men man vet att man är två.', 'Ingen lista, inget hjärta att trycka på. När den andra stänger av blir det tyst hos dig också.'] },
  { t: 'Rules for meetings', s: ['Nobody brings a problem without a first guess', 'Whoever talks most writes the notes', 'It ends when the question is answered, not when the hour is up'], b: 1 },
  { p: ['The museum in the old water tower has a staircase you can walk up inside the tank. Go there on a windy day, the whole building hums.'] },
  { t: 'Språkkvällar', p: ['En kväll i månaden där alla vid bordet pratar ett språk de är dåliga på. Man blir snällare när ingen kan vara rolig på riktigt.', 'Det behövs en regel om att ingen får rätta någon annan, och mat som tar lång tid att äta.'] },
  { t: 'Seven days without', i: 'One thing taken away each day, to see what comes back by itself:', s: ['No music while walking', 'No news before lunch', 'No sugar', 'No lamps after nine', 'No headphones on the train', 'No shopping', 'No plan'] },
  { p: ['Cheap hearing protection for children at concerts that looks like something they would want to wear. Ears of an animal, maybe, or a helmet from space. Parents buy it once, but the children have to want it every time.'] },
  { t: 'Så väljer du bok', s: ['Läs första sidan', 'Läs en sida i mitten', 'Lägg ifrån dig den i en minut', 'Köp den bara om du undrar vad som hände'] },
  { p: ['Skicka blommorna till Birgit innan den fjortonde och ring färghandlaren om nyansen. Han stänger klockan tre på lördagar.'] },
  { t: 'Slow delivery', p: ['A parcel service that promises to be late. You pay less, it comes some time this month, and the van only drives when it is full.', 'Most of what people order is not needed tomorrow. The honest question at the till would be: do you want it soon, or do you want it cheap and clean?'] },
  { p: ['Jag vill förstå varför vissa rum gör att man talar tyst. Det är inte storleken, för en liten hiss gör det också. Det kan vara att man hör sig själv komma tillbaka.'] },
  { t: 'A map of smells', p: ['The bakery at five, the rope shop by the harbour, the wet stone under the bridge. A city map where the streets are named after what you smell there.', 'It would need to be printed anew every season.'] },
  { t: 'Trädgård på taket', i: 'Det som måste vara klart innan mars:', s: ['Mät hur mycket taket tål', 'Fråga grannarna, alla, även de på nedre botten', 'Hitta någon som kan bära jord'], b: 1 },
  { p: ['I keep saying yes on Mondays to things I regret on Thursdays. Maybe the answer is to only answer invitations on Thursdays.'] },
  { t: 'Clock for grandparents', p: ['A clock that shows what the grandchildren are doing right now in one word: school, asleep, football. No pictures, no messages.', 'The word is set by the children themselves with one turn of a wheel, and if nobody turns it the clock simply shows the time.'] }
];
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// A bigger text needs more ideas than there are here: the same ones with a number word in them, so no two are alike.
const NUMBERS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const pick = (words, lang, seed) => {
  const next = random(seed), own = IDEAS.filter((idea) => { const sv = /[åäö]/i.test(JSON.stringify(idea)); return lang === 'mix' || sv === (lang === 'sv'); }), list = []; let count = 0;
  for (let round = 0; count < words; round += 1) for (const idea of [...own].map((one) => [next(), one]).sort(([a], [b]) => a - b).map(([, one]) => one)) {
    if (count >= words) break;
    const more = round ? ` ${lang === 'en' ? `This is the ${NUMBERS[round] || `${round}th`} time I come back to it.` : `Det här är ${round + 1}:e gången jag tänker på det.`}` : '';
    const one = { ...idea, p: idea.p && [...idea.p.slice(0, -1), idea.p.at(-1) + more], s: idea.s && (more ? [...idea.s, more.trim()] : idea.s), t: idea.t && round ? `${idea.t} ${'ABCDEFG'[round]}` : idea.t };
    list.push(one); count += JSON.stringify(one).split(/\s+/).length;
  }
  return list;
};
const steps = (idea) => (idea.s || []).map((step, at) => (idea.b ? `- ${step}` : `${at + 1}. ${step}`));
const SHAPES = {
  /* headings marked as headings */
  headings: (idea) => [`## ${idea.t || idea.p[0].split(' ').slice(0, 4).join(' ')}`, '', ...(idea.p || []).flatMap((one) => [one, '']), ...(idea.i ? [idea.i, ''] : []), ...steps(idea)].join('\n').trim(),
  /* as pasted from a phone's notes: titles are only short lines, one empty line between everything */
  titles: (idea) => [...(idea.t ? [idea.t] : []), ...(idea.p || []).flatMap((one, at) => (at ? ['', one] : [one])), ...(idea.i ? [idea.i] : []), ...steps(idea)].join('\n').trim(),
  /* not one empty line, as in the list that was cut into a note a line */
  dense: (idea) => [...(idea.t ? [idea.t] : []), ...(idea.i ? [idea.i] : []), ...(idea.p ? [idea.p.join(' ')] : []), ...steps(idea)].join('\n').trim(),
  /* said or typed in one go: no line breaks at all */
  wall: (idea) => [...(idea.t && idea.s ? [`${idea.t}.`] : []), ...(idea.p || []), ...(idea.i ? [idea.i.replace(/:$/, '.')] : []), ...(idea.s || []).map((step) => step.replace(/[^?.]$/, '$&.'))].join(' ')
};
const between = { headings: '\n\n', titles: '\n\n', dense: '\n', wall: ' ' };
// { text, starts, ideas }: where every idea begins in the text.
const make = (shape, words, lang, seed = 11) => {
  const ideas = pick(words, lang, seed).map(SHAPES[shape]), starts = []; let text = '';
  for (const idea of ideas) { if (text) text += between[shape]; starts.push(text.length); text += idea; }
  return { text, starts, ideas };
};
module.exports = { make };
