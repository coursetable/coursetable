export type Segment =
  | { type: 'text'; text: string }
  | { type: 'course'; text: string; course: string };

export function parsePrereqs(requirements: string | null) {
  if (!requirements) return null;
  // We don't want to match "and 223", but we want to match "math 223"
  // We want to match "CHEM 134L" but not "CPSC 223a" (CPSC 381 says this)
  const codePattern =
    /\b(?<subject>(?!and|AND)[A-Za-z&]{3,4}) ?(?<number>\d{3,4}[A-Z]?)(?!\d)/uy;
  // Prereqs often say "MATH 225 or 226" and we want to match on "226", where
  // the subject is implied (taken from the previous match)
  const partialCodePattern = /\b\d{3,4}[A-Z]?(?!\d)/uy;
  let lastSubject = '';
  const segments: Segment[] = [];
  let lastIndex = 0;
  for (let i = 0; i < requirements.length; i++) {
    codePattern.lastIndex = i;
    partialCodePattern.lastIndex = i;
    const match = codePattern.exec(requirements);
    if (!match) {
      if (!lastSubject) continue;
      const partialMatch = partialCodePattern.exec(requirements);
      if (!partialMatch) continue;
      segments.push({ type: 'text', text: requirements.slice(lastIndex, i) });
      segments.push({
        type: 'course',
        text: partialMatch[0],
        course: `${lastSubject} ${partialMatch[0]}`,
      });
      i += partialMatch[0].length;
      lastIndex = i;
      continue;
    }
    let subject = match.groups!.subject!;
    const number = match.groups!.number!;
    subject = subject.toUpperCase();
    lastSubject = subject;
    segments.push({ type: 'text', text: requirements.slice(lastIndex, i) });
    segments.push({
      type: 'course',
      text: match[0],
      course: `${subject} ${number}`,
    });
    i += match[0].length;
    lastIndex = i;
  }
  segments.push({ type: 'text', text: requirements.slice(lastIndex) });
  return segments;
}
