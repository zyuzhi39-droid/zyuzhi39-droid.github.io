import json,pathlib,subprocess,re
root=pathlib.Path(__file__).resolve().parent
folder=sorted((root/'自检录像').iterdir())[-1]
meta=json.loads((folder/'session.json').read_text())
assert meta['status']=='saved',meta
assert meta['mp4_ready'],meta
comments=[json.loads(x) for x in (folder/'comments.jsonl').read_text().splitlines()]
metrics=[json.loads(x) for x in (folder/'metrics.jsonl').read_text().splitlines()]
assert len(comments)>=4,len(comments)
assert all(0<=x['offset_ms']<9000 for x in comments),comments
assert any(x['online']=='120' and x['likes']=='350' and x['views']=='2800' for x in metrics),metrics
ff=str(root/'node_modules/ffmpeg-static/ffmpeg')
p=subprocess.run([ff,'-hide_banner','-i',str(folder/'录像.mp4'),'-af','volumedetect','-f','null','-'],capture_output=True,text=True,timeout=30)
assert p.returncode==0,p.stderr
assert '30 fps' in p.stderr,p.stderr
assert 'Video:' in p.stderr and 'Audio:' in p.stderr,p.stderr
m=re.search(r'mean_volume: ([-\d.]+) dB',p.stderr)
assert m and float(m[1])>-65,p.stderr
assert '00:00:06' in p.stderr or '00:00:07' in p.stderr,p.stderr
print(json.dumps({'status':'PASS','comments':len(comments),'metrics':len(metrics),'audio_mean_db':m[1],'video_bytes':(folder/'录像.mp4').stat().st_size,'folder':str(folder)},ensure_ascii=False,indent=2))
