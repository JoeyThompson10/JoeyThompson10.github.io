// What the feedback form asks, from Car care. The page (questions.js) has the same file, and the API checks answers against it.
export const KINDS = ['An idea, or something missing', 'Something confused me', "Something didn't work", 'A question', 'Something I like'];
export const PARTS = ['Home', "What's due", 'Records', 'My pros', 'Signing in', 'The whole app'];
export const MATTERS = ['Nice to have', 'It would help a lot', "I can't do what I need without it"];
export const OFTEN = ['Every time', 'Sometimes', 'Just once'];
export const FEEDBACK_MOST = 2000; // letters in one answer

// The form changes with the first answer. For each kind: the main question, an example, a follow-up question (and what to call
// its answer in Jira), which of the smaller questions fit, and what the page says after it's sent.
const [IDEA, CONFUSED, BROKEN, QUESTION, LIKE] = KINDS;
export const ASKS = {
  [IDEA]: { text: 'What would you like the app to do?', eg: 'For example: remind me when to change the water filter.', more: 'When would you use it?', moreTitle: 'When they would use it', matters: true, back: true, thanks: 'Your idea is on our list. What people ask for shapes what gets built next.' },
  [CONFUSED]: { text: 'What confused you?', eg: 'A word, a button, or not knowing what to do next.', more: 'What did you expect instead?', moreTitle: 'What they expected', back: true, thanks: 'That shows us where the app isn’t clear, so we can fix it.' },
  [BROKEN]: { text: 'What were you trying to do?', eg: 'For example: add a photo of a receipt.', more: 'What happened instead?', moreTitle: 'What happened instead', often: true, matters: true, thanks: 'We’ll look into what went wrong.' },
  [QUESTION]: { text: 'What’s your question?', eg: 'Ask anything about the app or what it told you.', reply: 'I’d like an answer by email', thanks: 'We read every question.' },
  [LIKE]: { text: 'What do you like?', eg: 'Knowing what works helps us keep it.', back: true, thanks: 'That’s good to hear. It helps us know what to keep.' },
};
export const BACK = 'What would bring you back to this app?';

// Only what this kind of feedback asks for is kept, so a box that was filled in and then hidden never reaches Jira.
export function answersFor(kind, a) {
  if (!KINDS.includes(kind)) return null;
  const ask = ASKS[kind];
  return { kind, part: a.part || '', text: a.text || '', more: ask.more ? a.more || '' : '', back: ask.back ? a.back || '' : '', matters: ask.matters ? a.matters || '' : '', often: ask.often ? a.often || '' : '', reply: a.reply || '', name: a.name || '', device: a.device || '' };
}
