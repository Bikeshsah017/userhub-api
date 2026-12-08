export const sampleUsers = [
  ['Alex Morgan', 'alex', 22], ['Sam Taylor', 'sam', 17], ['Jordan Lee', 'jordan', 31],
  ['Casey Wilson', 'casey', 46], ['Jamie Brown', 'jamie', 65], ['Riley Davis', 'riley', 29]
].map(([name, alias, age]) => ({ name, email: alias + '@example.com', age }));
