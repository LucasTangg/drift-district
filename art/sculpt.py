"""Build high, road and distance meshes with Blender 4.5 LTS."""
from variants import StreetCar,ROOT
from designs import styles
from aero import build_aero
import json,sys

cars=json.loads((ROOT/'tools'/'references.json').read_text())
if __name__=='__main__':
    ids=sys.argv[1:] or list(styles)
    for name in ids:
        spec=next(s for s in cars if s['id']==name)
        for lod in [0,1,2]:
            car=StreetCar(spec,lod,styles[name])
            car.buildShell()
            car.buildGlass()
            car.fascia()
            car.engine()
            car.cabin()
            car.wheel()
            car.finish()
            build_aero(car)
            car.export(name,save=lod==0)
