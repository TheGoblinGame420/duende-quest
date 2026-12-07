"""Forma 3D (sin color) desde una imagen con el Space gratis de Hunyuan3D 2.1 (Hugging Face, ZeroGPU).

    python tools/blender/glb/hunyuan_forma.py imagen.png salida.glb [space]

space: tencent/Hunyuan3D-2.1 (por defecto) o tencent/Hunyuan3D-2 (2.0; otra cuota). Sin cuenta, ZeroGPU da pocas
corridas al dia; con HF_TOKEN en el entorno (token de lectura de una cuenta gratis) da mas.

Usa solo /shape_generation: forma + textura (/generation_all) pide mas GPU de la que da la cuota gratis.
La imagen: el personaje entero, de frente, sobre fondo blanco (el Space quita el fondo igual).
Licencia del resultado: ver HISTORIAL-DUENDE.md (v421).
"""
import sys, shutil
from gradio_client import Client, handle_file

import os
ent, sal = sys.argv[1], sys.argv[2]
space = sys.argv[3] if len(sys.argv) > 3 else 'tencent/Hunyuan3D-2.1'
tok = os.environ.get('HF_TOKEN')
c = Client(space, verbose=False, **({'hf_token': tok} if tok else {}))
extra = {'caption': None} if space == 'tencent/Hunyuan3D-2' else {}
r = c.predict(**extra, image=handle_file(ent), mv_image_front=None, mv_image_back=None, mv_image_left=None, mv_image_right=None,
              steps=30, guidance_scale=5.0, seed=1234, octree_resolution=256, check_box_rembg=True, num_chunks=8000,
              randomize_seed=False, api_name='/shape_generation')
f = r[0]
if isinstance(f, dict): f = f.get('value') or f.get('path')
shutil.copy(f, sal)
print('FORMA', sal, r[2] if len(r) > 2 else '')
