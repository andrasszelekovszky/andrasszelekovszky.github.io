# Blender pipeline for Kin: mesh from the SDF sculpt, retopology by decimation, paint masks,
# skeleton and skin weights, then a light GLB for the web. Also renders turntable previews.
import sys, math, numpy as np, bpy, bmesh
sys.path.insert(0, '/home/claude/kin3d')
import kin_sdf as K

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FACES = 15000


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mesh():
    raw = np.load('/home/claude/kin3d/kin_raw.npz')
    v, f = raw['v'], raw['f']
    me = bpy.data.meshes.new('Kin')
    me.from_pydata(v.tolist(), [], f.tolist())
    me.update()
    ob = bpy.data.objects.new('Kin', me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    # smooth the marching-cubes terracing, then reduce to a light, even mesh
    m = ob.modifiers.new('sm', 'CORRECTIVE_SMOOTH'); m.factor = 0.5; m.iterations = 4; m.smooth_type = 'SIMPLE'; m.use_only_smooth = True
    bpy.ops.object.modifier_apply(modifier='sm')
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = FACES / len(me.polygons); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
    # keep only the biggest piece
    bm = bmesh.new(); bm.from_mesh(me)
    islands, seen = [], set()
    for v0 in bm.verts:
        if v0.index in seen: continue
        stack, isl = [v0], []
        seen.add(v0.index)
        while stack:
            x = stack.pop(); isl.append(x)
            for e in x.link_edges:
                o = e.other_vert(x)
                if o.index not in seen: seen.add(o.index); stack.append(o)
        islands.append(isl)
    islands.sort(key=len, reverse=True)
    for isl in islands[1:]:
        bmesh.ops.delete(bm, geom=isl, context='VERTS')
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return ob


def paint(ob):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    me.calc_normals_split() if hasattr(me, 'calc_normals_split') else None
    nr = np.empty(n * 3, np.float32); me.vertices.foreach_get('normal', nr); nr = nr.reshape(-1, 3)
    m = K.masks(co, nr)
    attr = me.color_attributes.new('COLOR_0', 'FLOAT_COLOR', 'POINT')
    attr.data.foreach_set('color', m.reshape(-1))
    me.color_attributes.active_color = attr
    return co, m


def preview_material(ob, kc=(0.18, 0.81, 0.42)):
    mat = bpy.data.materials.new('KinSkin'); mat.use_nodes = True
    nt = mat.node_tree; N = nt.nodes; Lk = nt.links
    bsdf = N['Principled BSDF']
    at = N.new('ShaderNodeVertexColor'); at.layer_name = 'COLOR_0'
    sep = N.new('ShaderNodeSeparateColor')
    Lk.new(at.outputs['Color'], sep.inputs['Color'])
    def mix(a, b, fac):
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        Lk.new(fac, mx.inputs['Factor'])
        if isinstance(a, tuple): mx.inputs['A'].default_value = (*a, 1)
        else: Lk.new(a, mx.inputs['A'])
        if isinstance(b, tuple): mx.inputs['B'].default_value = (*b, 1)
        else: Lk.new(b, mx.inputs['B'])
        return mx.outputs['Result']
    belly = tuple(c * .4 + .6 for c in kc)
    dark = tuple(c * .55 for c in kc)
    c = mix(kc, belly, sep.outputs['Red'])
    c = mix(c, dark, sep.outputs['Green'])
    c = mix(c, (0.9, 0.35, 0.5), at.outputs['Alpha'])
    c = mix(c, (0.05, 0.08, 0.1), sep.outputs['Blue'])
    Lk.new(c, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.45
    ob.data.materials.append(mat)


def eyes_preview():
    for s in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=K.EYE_R, location=tuple(K.EYE_C[s]), segments=32, ring_count=16)
        e = bpy.context.object
        mt = bpy.data.materials.new('eye'); mt.use_nodes = True
        mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1)
        mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.15
        e.data.materials.append(mt)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, location=tuple(K.EYE_C[s] + K.EYE_N[s] * (K.EYE_R - 0.026)))
        pu = bpy.context.object
        mt = bpy.data.materials.new('pupil'); mt.use_nodes = True
        mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.02, 0.02, 0.03, 1)
        pu.data.materials.append(mt)


def render(path, views=((50, 12), (90, 4), (0, 6), (160, 14))):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
    sc.render.resolution_x = 420; sc.render.resolution_y = 420
    sc.render.film_transparent = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.95, 0.96, 0.97, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
    bpy.ops.object.light_add(type='SUN', location=(1, -1, 2)); sun = bpy.context.object
    sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
    cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 95
    cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); sc.camera = cam
    tgt = bpy.data.objects.new('tgt', None); bpy.context.collection.objects.link(tgt); tgt.location = (0.02, 0, 0.55)
    tc = cam.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
    outs = []
    for i, (az, el) in enumerate(views):
        a, e = math.radians(az), math.radians(el)
        dist = 3.3
        cam.location = (0.02 + dist * math.cos(e) * math.cos(a), dist * math.cos(e) * math.sin(a), 0.5 + dist * math.sin(e))
        sc.render.filepath = f'{path}_{i}.png'
        bpy.ops.render.render(write_still=True)
        outs.append(sc.render.filepath)
    return outs


if __name__ == '__main__':
    clean()
    K.carve_setup()
    ob = make_mesh()
    print('faces', len(ob.data.polygons), 'verts', len(ob.data.vertices))
    paint(ob)
    if 'preview' in ARGS:
        preview_material(ob)
        eyes_preview()
        render('/home/claude/kin3d/prev')
    bpy.ops.wm.save_as_mainfile(filepath='/home/claude/kin3d/kin_mesh.blend')


# ---------- skeleton and skin ----------
def seg_dist(p, a, b):
    ba = b - a
    t = np.clip(((p - a) @ ba) / float(ba @ ba), 0, 1)
    return np.sqrt(((p - a - t[:, None] * ba) ** 2).sum(-1))


def bone_list():
    B = []  # (name, head, tail, parent)
    v = K.v3
    B += [('root', v(0, 0, 0), v(0, 0, 0.1), None),
          ('hips', v(-0.16, 0, 0.39), v(0.02, 0, 0.41), 'root'),
          ('chest', v(0.02, 0, 0.41), v(0.18, 0, 0.49), 'hips'),
          ('neck', v(0.18, 0, 0.49), v(0.29, 0, 0.61), 'chest'),
          ('head', v(0.29, 0, 0.61), v(0.56, 0, 0.70), 'neck')]
    tp = K.TAIL_P
    idx = np.linspace(0, len(tp) - 1, 11).round().astype(int)
    prev = 'hips'
    for i in range(10):
        a, b = tp[idx[i]].copy(), tp[idx[i + 1]].copy()
        if i == 0: a = K.v3(-0.16, 0, 0.42)
        B.append((f'tail{i}', a, b, prev)); prev = f'tail{i}'
    for k, (s, e, w, palm) in K.LEGS.items():
        B.append((f'{k}_up', s, e, 'root'))
        B.append((f'{k}_low', e, palm, f'{k}_up'))
    return B


def rig(ob):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    B = bone_list()
    arm_d = bpy.data.armatures.new('KinRig')
    arm = bpy.data.objects.new('KinRig', arm_d)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for name, h, t, par in B:
        eb = arm_d.edit_bones.new(name); eb.head = tuple(h); eb.tail = tuple(t)
        if par: eb.parent = arm_d.edit_bones[par]
        eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    # which part each vertex belongs to
    d = K.parts(co)
    keys = ['torso', 'head', 'tail'] + list(K.LEGS)
    lab = np.argmin(np.stack([d[k] for k in keys], -1), -1)
    allowed = {'torso': ['hips', 'chest', 'neck', 'tail0'], 'head': ['head', 'neck'], 'tail': [f'tail{i}' for i in range(10)] + ['hips']}
    for k in K.LEGS:
        allowed[k] = [f'{k}_up', f'{k}_low', 'chest' if k[0] == 'F' else 'hips']
    bones = {b[0]: b for b in B}
    W = {b[0]: np.zeros(n, np.float32) for b in B}
    for li, key in enumerate(keys):
        sel = lab == li
        if not sel.any(): continue
        P = co[sel]
        ds = np.stack([seg_dist(P, bones[b][1], bones[b][2]) for b in allowed[key]], -1)
        if key == 'head':
            # the head is rigid in front of the neck
            fr = np.clip((P[:, 0] - 0.24) / 0.1, 0, 1)
            w = np.stack([fr, 1 - fr], -1)
        else:
            w = 1.0 / (ds ** 2 + 2e-4) ** 2
            # keep the 3 strongest
            o = np.argsort(-w, -1)[:, 3:]
            np.put_along_axis(w, o, 0, -1)
        w /= w.sum(-1, keepdims=True)
        for j, b in enumerate(allowed[key]):
            W[b][sel] = w[:, j]
    # soften the seams between parts: a few rounds of averaging with neighbours
    ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2)
    names = [b[0] for b in B]
    M = np.stack([W[k] for k in names], -1)
    deg = np.bincount(ed.ravel(), minlength=n).astype(np.float32)[:, None]
    for _ in range(4):
        acc = np.zeros_like(M)
        np.add.at(acc, ed[:, 0], M[ed[:, 1]]); np.add.at(acc, ed[:, 1], M[ed[:, 0]])
        M = 0.5 * M + 0.5 * acc / np.maximum(deg, 1)
    o = np.argsort(-M, -1)[:, 4:]
    np.put_along_axis(M, o, 0, -1)
    M /= M.sum(-1, keepdims=True)
    ob.parent = arm
    mod = ob.modifiers.new('rig', 'ARMATURE'); mod.object = arm
    for j, name in enumerate(names):
        g = ob.vertex_groups.new(name=name)
        for i in np.nonzero(M[:, j] > 1e-3)[0]:
            g.add([int(i)], float(M[i, j]), 'REPLACE')
    return arm


def export(ob, arm, path):
    mat = bpy.data.materials.new('KinSkin')
    ob.data.materials.clear(); ob.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); arm.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_skins=True,
                              export_animations=False, export_vertex_color='ACTIVE', export_normals=True,
                              export_materials='PLACEHOLDER', export_yup=True, export_influence_nb=4)


if __name__ == '__main__' and 'export' in ARGS:
    arm = rig(ob)
    export(ob, arm, '/home/claude/kin3d/kin_raw.glb')
    import json
    to_gl = lambda q: [float(q[0]), float(q[2]), float(-q[1])]
    meta = {'eyeC': {str(s): to_gl(K.EYE_C[s]) for s in (1, -1)}, 'eyeN': {str(s): to_gl(K.EYE_N[s]) for s in (1, -1)},
            'eyeR': K.EYE_R, 'mouth': to_gl(K.SMILE[len(K.SMILE) // 2]), 'mouthL': to_gl(K.SMILE[0]), 'mouthR': to_gl(K.SMILE[-1]), 'zb': K.ZB, 'rb': K.RB}
    json.dump(meta, open('/home/claude/kin3d/kin_meta.json', 'w'), indent=1)
    print('exported')
