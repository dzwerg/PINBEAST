from playwright.sync_api import sync_playwright
import os, sys, wave, json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(ignore_https_errors=os.getenv("TEST_PROXY")=="1",has_touch=True,viewport=dict(width=1280,height=1000))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
 p.set_default_timeout(12000)
 p.add_init_script('navigator.requestMIDIAccess=async()=>({inputs:new Map([[1,window.mock={}]])})')
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8173')
 p.wait_for_selector('#keys button')
 p.screenshot(path='/tmp/synth.png',full_page=True)
 assert p.locator('#board button').count()==256
 p.tap('#power');p.wait_for_selector('#power.lit')
 p.click('#record')
 p.keyboard.down('a');p.wait_for_timeout(650);p.keyboard.up('a')
 with p.expect_download() as d:p.click('#record')
 with wave.open(str(d.value.path())) as w:
  assert w.getnchannels()==2 and max(w.readframes(w.getnframes()))>0
  print('WAV',w.getframerate(),w.getnframes())
 p.click('#midi');p.click('#learn');p.locator('.knob').first.tap()
 p.evaluate('mock.onmidimessage({data:[176,74,127]})')
 assert p.locator('.knob b').first.inner_text()=='48'
 p.evaluate('mock.onmidimessage({data:[144,60,114]})')
 assert p.locator('#keys .active').count()==1
 p.click('#panic')
 assert p.locator('#keys .active').count()==0
 p.wait_for_timeout(150)
 p.click('#record')
 p.wait_for_timeout(200)
 with p.expect_download() as silence:p.click('#record')
 with wave.open(str(silence.value.path())) as w:assert not any(w.readframes(w.getnframes()))
 p.click('#colors button:last-child');p.locator('#board button').first.tap()
 p.click('#save')
 with p.expect_download() as d:p.click('#dump')
 saved=d.value.path()
 assert json.load(open(saved))['pins'][0]==3
 p.click('#sound');p.click('#patch');p.click('#wipe')
 p.set_input_files('#file',saved);p.wait_for_selector('text=Importiert')
 with p.expect_download() as d:p.click('#dump')
 assert saved.read_bytes()==d.value.path().read_bytes()
 p.reload();p.wait_for_selector('#keys button')
 assert p.locator('.knob b').first.inner_text()=='48'
 for width in [1024,768,390,320]:
  p.set_viewport_size(dict(width=width,height=820))
  print(width,p.evaluate('document.body.scrollWidth'))
  assert p.evaluate('document.body.scrollWidth')<=width
 p.tap('#power');p.wait_for_selector('#power.lit')
 p.locator('#xy').scroll_into_view_if_needed()
 r=p.locator('#xy').bounding_box()
 c=p.context.new_cdp_session(p)
 def touch(kind,points):c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
 a=dict(x=r['x']+8,y=r['y']+12,id=1)
 z=dict(x=r['x']+r['width']-8,y=r['y']+55,id=2)
 touch('Start',[a]);touch('Start',[a,z]);p.wait_for_timeout(100)
 print(p.locator('#xy i').get_attribute('style'))
 assert p.eval_on_selector('#xy i','e=>parseFloat(e.style.left)')>70
 touch('End',[]);p.wait_for_timeout(100)
 assert p.eval_on_selector('#xy i','e=>parseFloat(e.style.left)')==50
 knob=p.locator('.knob').first
 knob.scroll_into_view_if_needed()
 r=knob.bounding_box()
 finger=dict(x=r['x']+16,y=r['y']+12,id=3)
 touch('Start',[finger])
 finger['y']+=65
 touch('Move',[finger]);touch('End',[])
 p.wait_for_timeout(150)
 assert float(knob.locator('b').inner_text())<40
 p.locator('#keys button').first.tap()
 p.wait_for_timeout(100)
 assert not p.locator('#keys .active').count()
 assert not errors,errors
 print('Browser OK')
