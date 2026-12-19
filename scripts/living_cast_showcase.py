"""Matched inspection scene for the new staff and folklore silhouettes."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'scripts/new_cast_showcase.py').read_text(encoding='utf-8')
source=source.replace("[('byakoron',-2.2),('old_man',0),('ghost',2.3)]","[(name,(i-3.5)*1.75) for i,name in enumerate(['tea_seller','peon','visitor','clerk','archivist','archive_assistant','brahmadaitya','mecho_bhoot'])]")
source=source.replace("{'byakoron':'BYAKORON SINGH, B.A.','old_man':'THE LITTLE OLD MAN','ghost':'THE OFFICE GHOST'}","{'tea_seller':'HARIPADA','peon':'GOPAL','visitor':'BIMALA','clerk':'NIREN','archivist':'HARICHARAN','archive_assistant':'MOLINA','brahmadaitya':'BRAHMADAITYA','mecho_bhoot':'MECHHO BHOOT'}")
source=source.replace("data.ortho_scale=7.6","data.ortho_scale=15.0").replace("scene.render.resolution_x=1280","scene.render.resolution_x=1600").replace("new-cast.png","living-cast.png").replace("new-cast-showcase.blend","living-cast-showcase.blend")
exec(compile(source,str(ROOT/'scripts/new_cast_showcase.py'),'exec'))
