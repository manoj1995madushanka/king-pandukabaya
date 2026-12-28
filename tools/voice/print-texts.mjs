// Prints what the voice should read, for record.py.
import { runnerImport } from 'vite'
const { module } = await runnerImport('./tools/voice/texts.ts')
process.stdout.write(JSON.stringify(Object.fromEntries(module.texts('si'))))
