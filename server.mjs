import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'

const game = readFileSync(new URL('./index.html', import.meta.url))
const server = createServer((req,res) => {
  if (req.url !== '/' && req.url !== '/index.html') return res.writeHead(404).end()
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
  res.end(game)
})
server.listen(8080,'0.0.0.0',()=>{
  console.log('PC  http://localhost:8080/')
  for (const device of Object.values(networkInterfaces()).flat()) {
    if (!device.internal && device.family==='IPv4') console.log('スマホ  http://'+device.address+':8080/')
  }
  console.log('終了するには Ctrl+C を押してください。')
})

