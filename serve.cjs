const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.txt':'text/plain','.png':'image/png'}
function serve(port=4173){
 const server=http.createServer((req,res)=>{
  const file=req.url.split('?')[0].split('/').at(-1)||'index.html'
  if(!/^[a-z0-9.-]+$/i.test(file)||!types[path.extname(file)])return res.writeHead(404).end()
  fs.readFile(path.join(__dirname,'docs',file),(e,data)=>{
   if(e)return res.writeHead(404).end()
   res.writeHead(200,{'Content-Type':types[path.extname(file)]+';charset=UTF-8'});res.end(data)
  })
 })
 return server.listen(port,'127.0.0.1')
}
module.exports=serve
if(require.main===module){serve();console.log('http://127.0.0.1:4173/kaikai-hq/')}
