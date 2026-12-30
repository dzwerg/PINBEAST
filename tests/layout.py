from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
out=Path(os.getenv('SCREENSHOTS','/tmp/pinbeast-screens'))
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True,ignore_https_errors=os.getenv('TEST_PROXY')=='1')
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8173')
 p.wait_for_selector('#keys button')
 issues=[]
 for w,h in [(1280,720),(1366,768),(1920,1080),(1920,1200),(2560,1440),(1024,768),(1180,820),(1366,1024),(844,390),(667,375),(1280,600),(390,844)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.screenshot(path=out/f'{w}x{h}.png',full_page=w<h)
  result=p.evaluate("""()=>{
  const els=[...document.querySelectorAll('main button:not(dialog button),select,.knob,#xy,canvas')]
  const fail=els.filter(e=>{
  const r=e.getBoundingClientRect()
  return !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.left<0||r.top<0||r.bottom>innerHeight+.1||r.right>innerWidth+.1
  })
  const rect=e=>[e.width,e.height].map(Math.round)
  const over=[...document.querySelectorAll('button,.knob,h2,#board em,#board strong,output')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)
  return [document.body.scrollWidth,document.body.scrollHeight,rect(document.querySelector('#board button').getBoundingClientRect()),rect(document.querySelector('.knob i').getBoundingClientRect()),fail.length,fail.slice(0,4).map(e=>e.outerHTML.slice(0,60)),over.slice(0,4).map(e=>e.innerText)]
  }""")
  print(w,h,result)
  assert p.locator('#board button').count()==256
  assert p.locator('.knob').count()==37
  assert p.locator('#keys button').count()==25
  assert p.eval_on_selector_all('#board button', """els=>els.every(e=>{
   const r=e.getBoundingClientRect()
   return Math.abs(r.width-r.height)<.1 && r.width>0
  })""")
  if result[0]>w or w>h and (result[1]>h or result[4] or result[6]):
   issues.append((w,h,result))
 assert not issues,issues
 p.set_viewport_size(dict(width=1280,height=720))
 p.click('#full')
 p.wait_for_function('!!document.fullscreenElement')
 p.click('#full')
 p.wait_for_function('!document.fullscreenElement')
 p.click('#help')
 p.click('#guide button')
 p.tap('#board button:last-child')
 assert p.locator('#board button').last.get_attribute('data-c')=='2'
 print('Fullscreen, help and last pin OK')
