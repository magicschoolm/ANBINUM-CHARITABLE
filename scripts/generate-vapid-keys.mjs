import { generateVapidKeys } from '@portable/web-push'

const keys = await generateVapidKeys()
process.stdout.write(`${JSON.stringify(keys, null, 2)}\n`)
