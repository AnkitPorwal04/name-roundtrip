import { samples, testNames } from '../index.js'

const cases = ['short', 'zh'].map(id => samples.find(sample => sample.id === id))

function submitForm(name) {
  if ([...name].length < 2) throw new Error('Name too short')
  return name
}

// testNames catches the rejection and still tries the two-character control.
const results = await testNames(submitForm, { cases })
for (const [i, { id, reason }] of results.entries()) {
  const message = reason === 'callback threw'
    ? 'rejected: this form requires at least two characters'
    : reason
  console.log(`${id} (${cases[i].value}): ${message}`)
}
