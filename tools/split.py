import pathlib
pathlib.Path('src').mkdir(exist_ok=True)
src = pathlib.Path('game.js').read_text(encoding='utf-8').splitlines()
def chunk(name, ranges):
    out = []
    for a, b in ranges:
        for i in range(a-1, b):
            line = src[i]
            if line.startswith('let ') or line.startswith('const '):
                line = 'var ' + line.split(' ', 1)[1]
            out.append(line)
    pathlib.Path(f'src/{name}').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(name, len(out))
chunk('render.js', [(1, 54)])
chunk('audio.js', [(55, 76)])
chunk('score.js', [(126, 129)])
chunk('stage1.js', [(100, 125)])
chunk('enemies.js', [(90, 99), (171, 199)])
chunk('boss.js', [(130, 150)])
chunk('combat.js', [(84, 89), (200, 203)])
chunk('input.js', [(151, 170)])
chunk('run.js', [(77, 83), (204, 247)])
