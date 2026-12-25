import bpy, math, os, json
# TIDEBREAK Stage1 sprites - EEVEE orthographic, square renders (game sprites are square-scaled).
# +Z camera, player nose +Y, enemies nose -Y. Wing tips kept inside ortho frame with margin.
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "assets", "stage1")
os.makedirs(OUT, exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, color, rough=0.45, metallic=0.0, emissive=None, e_strength=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Roughness"].default_value=rough; bs.inputs["Metallic"].default_value=metallic
    if emissive is not None:
        bs.inputs["Emission Color"].default_value=(*emissive,1); bs.inputs["Emission Strength"].default_value=e_strength
    return m
def _finish(o, material, bevel=0.02):
    if material: o.data.materials.append(material)
    if bevel>0:
        mod=o.modifiers.new("bev","BEVEL"); mod.width=bevel; mod.segments=2
        bpy.context.view_layer.update(); bpy.ops.object.modifier_apply(modifier=mod.name)
    return o
def box(name, loc, scale, material, rot=(0,0,0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o=bpy.context.active_object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, bevel)
def cone(name, loc, radius, depth, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(location=loc, radius1=radius, radius2=0.0, depth=depth, rotation=rot)
    o=bpy.context.active_object; o.name=name; return _finish(o, material, 0.015)
def prism(name, loc, root_chord, tip_chord, span, thick, material, side=1, sweep=0.0):
    # Tapered wing: root chord long, tip chord short, swept tip. side=+1 right, -1 left.
    hx=span/2; y0=root_chord/2; y1=tip_chord/2; z=thick/2
    verts=[(-hx,-y0,-z),(-hx,y0,-z),(hx-sweep,-y1,-z),(hx-sweep,y1,-z),(-hx,-y0,z),(-hx,y0,z),(hx-sweep,-y1,z),(hx-sweep,y1,z)]
    faces=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(2,6,7,3),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.location=loc
    if side<0: o.scale.x=-1
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bpy.ops.object.editmode_toggle()
    try: bpy.ops.mesh.normals_make_consistent(inside=False)
    except Exception: pass
    bpy.ops.object.editmode_toggle()
    return _finish(o, material, 0.015)
def hull(name, loc, rx, ry, rz, material):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, segments=24, ring_count=12)
    o=bpy.context.active_object; o.name=name; o.scale=(rx,ry,rz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, 0.02)
def cyl(name, loc, radius, depth, material, rot=(0,0,0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=radius, depth=depth, rotation=rot, vertices=verts)
    o=bpy.context.active_object; o.name=name; return _finish(o, material, 0.015)
def setup_scene(scale=4, ortho=2.4):
    reset()
    sc=bpy.context.scene
    sc.render.engine='BLENDER_EEVEE'
    sc.render.resolution_percentage=100
    sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG'
    try: sc.eevee.use_soft_shadows=True
    except Exception: pass
    bpy.ops.object.camera_add(location=(0,0,10))
    cam=bpy.context.active_object; cam.data.type='ORTHO'; cam.data.ortho_scale=ortho
    sc.camera=cam
    def light(name, loc, energy, color, type='POINT'):
        bpy.ops.object.light_add(type=type, location=loc)
        l=bpy.context.active_object; l.name=name; l.data.energy=energy; l.data.color=color
    light("key", (-3,3,6), 700, (1.0,0.85,0.65))
    light("rim", (3,-3,5), 250, (0.6,0.8,1.0))
    light("fill", (0,0,8), 250, (1,1,1))
    return sc
def render(name, display, scale=4):
    sc=bpy.context.scene
    sc.render.resolution_x=int(display*scale); sc.render.resolution_y=int(display*scale)
    sc.render.filepath=os.path.join(OUT, name+".png")
    bpy.ops.render.render(write_still=True)
    return {"file":name+".png","display_w":display,"display_h":display,"render_scale":scale}
manifest={}
def rotate_all(deg):
    from mathutils import Matrix
    m=Matrix.Rotation(math.radians(deg),4,'Z')
    for o in bpy.context.scene.objects:
        if o.type=='MESH': o.matrix_world=m @ o.matrix_world
def render_variant(name, display, deg, scale=4):
    rotate_all(deg)
    r=render(name, display, scale); rotate_all(-deg)
    manifest[name]=r; return r
def build_player():
    setup_scene(ortho=2.4)
    white=mat("ivory",(1.0,1.0,1.0),0.25,0.05); dark=mat("dark",(0.08,0.1,0.12),0.3,0.4)
    glass=mat("glass",(0.1,0.25,0.35),0.12,0.2,emissive=(0.2,0.6,0.8),e_strength=0.6)
    orange=mat("orange",(0.9,0.45,0.1),0.35,0.3,emissive=(1.0,0.45,0.1),e_strength=0.8)
    stripe=mat("stripe",(0.85,0.65,0.1),0.4,0.2)
    cone("nose",(0,0.55,0),0.16,0.7,white,rot=(math.radians(90),0,0))
    box("noseStripe",(0,0.55,0.13),(0.05,0.3,0.02),stripe)
    hull("body",(0,0,0),0.22,0.55,0.12,white)
    box("deck",(0,0.05,0.13),(0.16,0.5,0.03),white)
    box("spine",(0,0.1,0.16),(0.06,0.5,0.03),dark)
    hull("cockpit",(0,0.25,0.12),0.12,0.22,0.06,glass)
    prism("wingL",(-0.45,-0.15,0),0.36,0.14,0.7,0.05,white,side=-1,sweep=0.15)
    prism("wingR",(0.45,-0.15,0),0.36,0.14,0.7,0.05,white,side=1,sweep=0.15)
    box("wingTopL",(-0.45,-0.15,0.045),(0.32,0.13,0.015),white,rot=(0,0,math.radians(18)))
    box("wingTopR",(0.45,-0.15,0.045),(0.32,0.13,0.015),white,rot=(0,0,math.radians(-18)))
    box("wingStripeL",(-0.45,-0.15,0.06),(0.3,0.04,0.02),stripe,rot=(0,0,math.radians(18)))
    box("wingStripeR",(0.45,-0.15,0.06),(0.3,0.04,0.02),stripe,rot=(0,0,math.radians(-18)))
    box("intakeL",(-0.28,0.05,0),(0.1,0.18,0.1),dark)
    box("intakeR",(0.28,0.05,0),(0.1,0.18,0.1),dark)
    box("intakeFrameL",(-0.28,0.05,0.06),(0.12,0.2,0.03),white)
    box("intakeFrameR",(0.28,0.05,0.06),(0.12,0.2,0.03),white)
    box("exhaustL",(-0.12,-0.58,0),(0.1,0.08,0.08),dark)
    box("exhaustR",(0.12,-0.58,0),(0.1,0.08,0.08),dark)
    cyl("engineL",(-0.12,-0.55,0),0.09,0.12,orange,rot=(math.radians(90),0,0))
    cyl("engineR",(0.12,-0.55,0),0.09,0.12,orange,rot=(math.radians(90),0,0))
    box("tailL",(-0.18,-0.45,0.05),(0.06,0.22,0.04),dark,rot=(0,0,math.radians(12)))
    box("tailR",(0.18,-0.45,0.05),(0.06,0.22,0.04),dark,rot=(0,0,math.radians(-12)))
    box("tipL",(-0.78,-0.15,0.02),(0.08,0.12,0.04),orange)
    box("tipR",(0.78,-0.15,0.02),(0.08,0.12,0.04),orange)
    box("panelL",(-0.22,0.05,0.13),(0.05,0.35,0.02),dark)
    box("panelR",(0.22,0.05,0.13),(0.05,0.35,0.02),dark)
    box("canopyFrame",(0,0.25,0.16),(0.14,0.24,0.03),dark)
    box("gunL",(-0.08,0.75,0.05),(0.03,0.25,0.03),dark)
    box("gunR",(0.08,0.75,0.05),(0.03,0.25,0.03),dark)
    box("wingLineL",(-0.45,-0.15,0.07),(0.28,0.02,0.01),dark,rot=(0,0,math.radians(18)))
    box("wingLineR",(0.45,-0.15,0.07),(0.28,0.02,0.01),dark,rot=(0,0,math.radians(-18)))
    cyl("glowL",(-0.12,-0.62,0),0.05,0.06,orange,rot=(math.radians(90),0,0))
    cyl("glowR",(0.12,-0.62,0),0.05,0.06,orange,rot=(math.radians(90),0,0))
    manifest["player"]=render("player",90,4); manifest["player"].update({"muzzle":[0.5,0.95],"nozzle":[0.5,0.05],"hit":[0.5,0.5]})
    for a in (-24,-12,12,24):
        render_variant(f"player_{a}",90,a); manifest[f"player_{a}"].update({"bank":a,"muzzle":[0.5,0.95],"nozzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_small():
    setup_scene(ortho=2.4)
    rust=mat("rust",(0.42,0.19,0.11),0.45,0.25); dark=mat("dark2",(0.1,0.1,0.1),0.35,0.4)
    glass=mat("glassS",(0.1,0.25,0.35),0.12,0.2,emissive=(0.2,0.6,0.8),e_strength=0.5)
    glow=mat("glowS",(0.9,0.45,0.1),0.35,0.3,emissive=(1.0,0.45,0.1),e_strength=0.8)
    cone("nose",(0,-0.45,0),0.14,0.6,rust,rot=(math.radians(-90),0,0))
    hull("body",(0,0,0),0.18,0.4,0.1,rust)
    prism("wingL",(-0.35,0.1,0),0.24,0.08,0.7,0.04,rust,side=-1,sweep=0.1)
    prism("wingR",(0.35,0.1,0),0.24,0.08,0.7,0.04,rust,side=1,sweep=0.1)
    box("wingTopL",(-0.35,0.1,0.045),(0.22,0.1,0.015),rust,rot=(0,0,math.radians(10)))
    box("wingTopR",(0.35,0.1,0.045),(0.22,0.1,0.015),rust,rot=(0,0,math.radians(-10)))
    box("wingStripe", (0,0.1,0.06),(0.4,0.04,0.02),dark)
    box("notch", (0,0.15,0.06),(0.12,0.08,0.03),dark)
    box("frameL",(-0.18,0.1,0.02),(0.04,0.3,0.03),dark,rot=(0,0,math.radians(15)))
    box("frameR",(0.18,0.1,0.02),(0.04,0.3,0.03),dark,rot=(0,0,math.radians(-15)))
    box("cockpit", (0,-0.15,0.08),(0.1,0.18,0.04),glass)
    cyl("engine",(0,0.45,0),0.08,0.12,glow,rot=(math.radians(90),0,0))
    box("finL", (-0.35,0.25,0),(0.08,0.12,0.04),dark,rot=(0,0,math.radians(20)))
    box("finR", (0.35,0.25,0),(0.08,0.12,0.04),dark,rot=(0,0,math.radians(-20)))
    box("panelL",(-0.15,0,0.06),(0.04,0.3,0.02),dark)
    box("panelR",(0.15,0,0.06),(0.04,0.3,0.02),dark)
    box("gun",(0,-0.75,0.05),(0.03,0.2,0.03),dark)
    cyl("glow",(0,0.52,0),0.04,0.06,glow,rot=(math.radians(90),0,0))
    manifest["small"]=render("small",64,4); manifest["small"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
    for a in (-12,12):
        render_variant(f"small_{a}",64,a); manifest[f"small_{a}"].update({"tilt":a,"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_turret():
    setup_scene(ortho=2.6)
    steel=mat("steel",(0.14,0.17,0.21),0.3,0.6); rust=mat("rust2",(0.42,0.19,0.11),0.4,0.3)
    dark=mat("dark3",(0.1,0.1,0.1),0.35,0.4)
    warn=mat("warn",(0.9,0.1,0.1),0.3,0.1,emissive=(1.0,0.1,0.1),e_strength=1.2)
    cyl("base",(0,0,0),0.5,0.25,steel,verts=8)
    cyl("quayShadow",(0,0,-0.18),0.62,0.04,dark,verts=24)
    cyl("turret",(0,0.1,0.15),0.3,0.3,rust)
    box("barrel",(0,-0.45,0.15),(0.1,0.5,0.1),dark)
    cyl("muzzle",(0,-0.72,0.15),0.09,0.12,dark,rot=(math.radians(90),0,0))
    box("barrelRing",(0,-0.35,0.15),(0.13,0.06,0.13),steel)
    box("shieldL",(-0.45,0,0.1),(0.12,0.35,0.12),steel)
    box("shieldR",(0.45,0,0.1),(0.12,0.35,0.12),steel)
    box("panel",(0,0.25,0.18),(0.2,0.1,0.04),rust)
    box("warnLight",(0,0.25,0.22),(0.06,0.06,0.04),warn)
    box("panelL",(-0.25,0.15,0.2),(0.08,0.2,0.03),rust)
    box("panelR",(0.25,0.15,0.2),(0.08,0.2,0.03),rust)
    box("rivetL",(-0.35,0.2,0.18),(0.04,0.04,0.03),dark)
    box("rivetR",(0.35,0.2,0.18),(0.04,0.04,0.03),dark)
    # articulated barrel: segmented rings + side pipes + base collar
    for i,dy in enumerate((-0.28,-0.42,-0.56)):
        cyl(f"barrelSeg{i}",(0,dy,0.15),0.11,0.07,steel,rot=(math.radians(90),0,0))
    cyl("baseCollar",(0,0,0.05),0.42,0.08,steel)
    cyl("turretRing",(0,0.1,0.12),0.36,0.06,dark,verts=16)
    cyl("pipeL",(-0.55,-0.1,0.1),0.05,0.35,dark,rot=(math.radians(90),0,0))
    cyl("pipeR",(0.55,-0.1,0.1),0.05,0.35,dark,rot=(math.radians(90),0,0))
    box("shieldStripeL",(-0.45,0.1,0.18),(0.04,0.2,0.02),dark)
    box("shieldStripeR",(0.45,0.1,0.18),(0.04,0.2,0.02),dark)
    manifest["turret"]=render("turret",90,4); manifest["turret"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
    # barrel states: rotate barrel/muzzle/ring around Z (aim left/right)
    for a,tag in ((-30,'aimL'),(30,'aimR')):
        from mathutils import Matrix
        m=Matrix.Rotation(math.radians(a),4,'Z')
        for o in bpy.context.scene.objects:
            if o.name in ('barrel','muzzle','barrelRing') or o.name.startswith('barrelSeg'): o.matrix_world=m @ o.matrix_world
        render(f"turret_{tag}",90,4); manifest[f"turret_{tag}"]={"file":f"turret_{tag}.png","display_w":90,"display_h":90,"render_scale":4,"barrel":tag,"muzzle":[0.5,0.05],"hit":[0.5,0.5]}
        m2=Matrix.Rotation(math.radians(-a),4,'Z')
        for o in bpy.context.scene.objects:
            if o.name in ('barrel','muzzle','barrelRing') or o.name.startswith('barrelSeg'): o.matrix_world=m2 @ o.matrix_world
    # recoil: barrel parts shift back (+Y, ~3px at display 90) for 0.12s
    from mathutils import Vector
    for o in bpy.context.scene.objects:
        if o.name in ('barrel','muzzle','barrelRing') or o.name.startswith('barrelSeg'): o.location+=Vector((0,0.08,0))
    render("turret_recoil",90,4); manifest["turret_recoil"]={"file":"turret_recoil.png","display_w":90,"display_h":90,"render_scale":4,"barrel":"recoil","muzzle":[0.5,0.05],"hit":[0.5,0.5]}
    for o in bpy.context.scene.objects:
        if o.name in ('barrel','muzzle','barrelRing') or o.name.startswith('barrelSeg'): o.location-=Vector((0,0.08,0))
    # opening glow: bright muzzle disc shown during the 0.55s warning
    glow=mat("muzzleGlow",(1.0,0.5,0.1),0.3,0.1,emissive=(1.0,0.45,0.1),e_strength=1.6)
    cyl("muzzleGlow",(0,-0.78,0.15),0.13,0.05,glow,rot=(math.radians(90),0,0))
    render("turret_open",90,4); manifest["turret_open"]={"file":"turret_open.png","display_w":90,"display_h":90,"render_scale":4,"barrel":"open","muzzle":[0.5,0.05],"hit":[0.5,0.5]}
    bpy.data.objects.remove(bpy.data.objects["muzzleGlow"],do_unlink=True)
def build_interceptor():
    setup_scene(ortho=2.4)
    rust=mat("rust3",(0.42,0.19,0.11),0.4,0.3); dark=mat("dark4",(0.1,0.1,0.1),0.3,0.4)
    glow=mat("glowI",(0.9,0.45,0.1),0.35,0.3,emissive=(1.0,0.45,0.1),e_strength=0.8)
    cone("nose",(0,-0.5,0),0.15,0.6,rust,rot=(math.radians(-90),0,0))
    hull("body",(0,0,0),0.2,0.5,0.12,rust)
    prism("wingL",(-0.45,0,0),0.3,0.1,0.7,0.05,rust,side=-1,sweep=0.22)
    prism("wingR",(0.45,0,0),0.3,0.1,0.7,0.05,rust,side=1,sweep=0.22)
    box("wingTopL",(-0.45,0,0.045),(0.28,0.12,0.015),rust,rot=(0,0,math.radians(22)))
    box("wingTopR",(0.45,0,0.045),(0.28,0.12,0.015),rust,rot=(0,0,math.radians(-22)))
    box("cavityFrame",(0,0,0.1),(0.08,0.2,0.02),dark)
    box("wingStripeL",(-0.45,0,0.06),(0.3,0.04,0.02),dark,rot=(0,0,math.radians(20)))
    box("wingStripeR",(0.45,0,0.06),(0.3,0.04,0.02),dark,rot=(0,0,math.radians(-20)))
    box("cavity",(0,0,0.08),(0.12,0.3,0.04),dark)
    cyl("engine",(0,0.5,0),0.09,0.12,glow,rot=(math.radians(90),0,0))
    box("tipL",(-0.78,0,0.02),(0.08,0.12,0.04),dark)
    box("tipR",(0.78,0,0.02),(0.08,0.12,0.04),dark)
    box("tailL",(-0.2,-0.45,0.05),(0.06,0.2,0.04),dark,rot=(0,0,math.radians(-12)))
    box("tailR",(0.2,-0.45,0.05),(0.06,0.2,0.04),dark,rot=(0,0,math.radians(12)))
    # twin gun barrels + wing panel lines + tail fins
    cyl("gunL",(-0.12,-0.75,0.05),0.04,0.3,dark,rot=(math.radians(90),0,0))
    cyl("gunR",(0.12,-0.75,0.05),0.04,0.3,dark,rot=(math.radians(90),0,0))
    box("panelL",(-0.45,0,0.06),(0.04,0.3,0.02),dark)
    box("panelR",(0.45,0,0.06),(0.04,0.3,0.02),dark)
    box("finL",(-0.3,0.35,0),(0.08,0.14,0.04),dark,rot=(0,0,math.radians(18)))
    box("finR",(0.3,0.35,0),(0.08,0.14,0.04),dark,rot=(0,0,math.radians(-18)))
    cyl("engineRing",(0,0.5,0),0.11,0.05,dark,rot=(math.radians(90),0,0))
    # below-hull twin guns (underside, visible from front as paired muzzles)
    cyl("gunUnderL",(-0.12,-0.55,-0.08),0.035,0.22,dark,rot=(math.radians(90),0,0))
    cyl("gunUnderR",(0.12,-0.55,-0.08),0.035,0.22,dark,rot=(math.radians(90),0,0))
    box("frameL",(-0.2,0,0.02),(0.04,0.35,0.03),dark,rot=(0,0,math.radians(12)))
    box("frameR",(0.2,0,0.02),(0.04,0.35,0.03),dark,rot=(0,0,math.radians(-12)))
    manifest["interceptor"]=render("interceptor",90,4); manifest["interceptor"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
    # open wings: left/right wing assemblies swing outward ~12deg
    from mathutils import Matrix
    for o in bpy.context.scene.objects:
        if o.name in ('wingL','wingTopL','wingStripeL','panelL','tipL','finL'): o.matrix_world=Matrix.Rotation(math.radians(12),4,'Z') @ o.matrix_world
        if o.name in ('wingR','wingTopR','wingStripeR','panelR','tipR','finR'): o.matrix_world=Matrix.Rotation(math.radians(-12),4,'Z') @ o.matrix_world
    render("interceptor_open",90,4); manifest["interceptor_open"]={"file":"interceptor_open.png","display_w":90,"display_h":90,"render_scale":4,"wings":"open","muzzle":[0.5,0.05],"hit":[0.5,0.5]}
def build_midboss():
    setup_scene(ortho=3.4)
    steel=mat("steel2",(0.14,0.17,0.21),0.3,0.6); rust=mat("rust4",(0.42,0.19,0.11),0.4,0.3)
    yellow=mat("yellowM",(0.55,0.42,0.08),0.45,0.1,emissive=(0.55,0.42,0.08),e_strength=0.35)
    dark=mat("darkM",(0.1,0.1,0.1),0.35,0.4)
    coreGlow=mat("coreGlow",(0.9,0.3,0.08),0.3,0.2,emissive=(1.0,0.35,0.1),e_strength=1.2)
    hull("beam",(0,0,0),1.3,0.18,0.25,steel)
    hull("left",(-1.1,0,0.05),0.28,0.28,0.12,rust)
    hull("right",(1.1,0,0.05),0.28,0.28,0.12,rust)
    hull("center",(0,0,0.12),0.38,0.38,0.22,steel)
    # shutter slats on the nose side (below the core), muted yellow
    for i,dy in enumerate((-0.08,0.0,0.08)):
        box(f"shutter{i}",(0,dy-0.42,0.12),(0.3,0.06,0.04),yellow,rot=(0,0,math.radians(4 if i%2 else -4)))
    cyl("barrelL",(-1.1,-0.45,0.15),0.07,0.45,steel,rot=(math.radians(75),0,0))
    cyl("barrelR",(1.1,-0.45,0.15),0.07,0.45,steel,rot=(math.radians(75),0,0))
    prism("finL",(-0.6,0.25,0.05),0.24,0.08,0.6,0.05,rust,side=-1,sweep=0.1)
    prism("finR",(0.6,0.25,0.05),0.24,0.08,0.6,0.05,rust,side=1,sweep=0.1)
    # pipe segmentation along beam + muzzle rings + rivets
    for i,x in enumerate((-0.9,-0.45,0.45,0.9)):
        cyl(f"pipeSeg{i}",(x,0,0.22),0.09,0.28,steel,rot=(math.radians(90),0,0))
        box(f"pipeRivet{i}",(x,0.12,0.24),(0.05,0.05,0.03),dark)
    cyl("muzzleL",(-1.1,-0.68,0.15),0.09,0.12,steel,rot=(math.radians(75),0,0))
    cyl("muzzleR",(1.1,-0.68,0.15),0.09,0.12,steel,rot=(math.radians(75),0,0))
    hull("coreRing",(0,0,0.35),0.28,0.28,0.05,dark)
    hull("core",(0,0,0.37),0.17,0.17,0.06,coreGlow)
    manifest["midboss"]=render("midboss",300,3); manifest["midboss"].update({"hit":[0.5,0.5]})
def build_boss():
    setup_scene(ortho=4.2)
    steel=mat("steel3",(0.07,0.09,0.11),0.55,0.3); rust=mat("rust5",(0.42,0.19,0.11),0.4,0.3)
    dark=mat("dark5",(0.1,0.1,0.1),0.3,0.4)
    yellow=mat("yellowB",(0.42,0.31,0.05),0.45,0.2,emissive=(0.42,0.31,0.05),e_strength=0.25)
    hull("frame",(0,0,0),1.7,0.45,0.3,steel)
    hull("plateL",(-1.35,0,0.15),0.35,0.5,0.3,steel)
    hull("plateR",(1.35,0,0.15),0.35,0.5,0.3,steel)
    # damaged armor: cracked rust plates offset/tilted, exposed dark frame beneath
    box("plateRustL",(-1.35,-0.2,0.32),(0.3,0.15,0.05),rust,rot=(0,0,math.radians(6)))
    box("plateRustR",(1.35,-0.2,0.32),(0.3,0.15,0.05),rust,rot=(0,0,math.radians(-6)))
    box("plateCrackL",(-1.35,0.05,0.34),(0.06,0.3,0.03),dark,rot=(0,0,math.radians(12)))
    box("plateCrackR",(1.35,0.05,0.34),(0.06,0.3,0.03),dark,rot=(0,0,math.radians(-12)))
    box("plateStripeL",(-1.35,0,0.24),(0.3,0.06,0.02),dark)
    box("plateStripeR",(1.35,0,0.24),(0.3,0.06,0.02),dark)
    # articulated turrets: cylindrical base + angled barrel (aimed down-forward)
    cyl("turretBaseL",(-0.85,0,0.15),0.32,0.25,rust)
    cyl("turretBaseR",(0.85,0,0.15),0.32,0.25,rust)
    cyl("turretL",(-0.85,0,0.3),0.22,0.2,rust)
    cyl("turretR",(0.85,0,0.3),0.22,0.2,rust)
    cyl("barrelL",(-0.85,-0.45,0.3),0.07,0.5,dark,rot=(math.radians(75),0,0))
    cyl("barrelR",(0.85,-0.45,0.3),0.07,0.5,dark,rot=(math.radians(75),0,0))
    cyl("muzzleL",(-0.85,-0.68,0.3),0.09,0.12,dark,rot=(math.radians(75),0,0))
    cyl("muzzleR",(0.85,-0.68,0.3),0.09,0.12,dark,rot=(math.radians(75),0,0))
    # curved core + shutter slats (yellow industrial shutter, partially open)
    hull("core",(0,0,0.25),0.45,0.45,0.3,dark)
    for i,dy in enumerate((-0.18,0.0,0.18)):
        box(f"shutter{i}",(0,dy,0.42),(0.55,0.1,0.04),yellow,rot=(0,0,math.radians(4 if i%2 else -4)))
    hull("coreRing",(0,0,0.32),0.55,0.55,0.06,yellow)
    hull("corePanel",(0,0,0.42),0.3,0.3,0.04,dark)
    cyl("ventL",(-1.6,0.3,0.1),0.12,0.2,dark,rot=(math.radians(90),0,0))
    cyl("ventR",(1.6,0.3,0.1),0.12,0.2,dark,rot=(math.radians(90),0,0))
    # back frame struts
    box("strutL",(-0.6,0.35,-0.15),(0.08,0.3,0.08),dark,rot=(0,0,math.radians(20)))
    box("strutR",(0.6,0.35,-0.15),(0.08,0.3,0.08),dark,rot=(0,0,math.radians(-20)))
    manifest["boss"]=render("boss",336,3); manifest["boss"].update({"hit":[0.5,0.5]})
    # damaged variant (phase>=1): extra cracks, tilted plates, dim core, sparks
    spark=mat("spark",(1.0,0.6,0.1),0.3,0.1,emissive=(1.0,0.55,0.1),e_strength=1.4)
    for nm,loc,rot in [("dmgCrackL",(-1.35,0.28,0.36),(0,0,math.radians(18))),("dmgCrackR",(1.35,0.28,0.36),(0,0,math.radians(-18))),("dmgCrackC",(0,0.3,0.44),(0,0,math.radians(10)))]:
        box(nm,loc,(0.05,0.34,0.03),dark,rot=rot)
    box("dmgPlateL",(-1.35,-0.28,0.34),(0.28,0.12,0.04),rust,rot=(0,0,math.radians(14)))
    box("dmgPlateR",(1.35,-0.28,0.34),(0.28,0.12,0.04),rust,rot=(0,0,math.radians(-14)))
    cyl("dmgSparkL",(-0.85,-0.55,0.32),0.1,0.06,spark,rot=(math.radians(75),0,0))
    cyl("dmgSparkR",(0.85,-0.55,0.32),0.1,0.06,spark,rot=(math.radians(75),0,0))
    manifest["boss_damaged"]=render("boss_damaged",336,3); manifest["boss_damaged"].update({"hit":[0.5,0.5]})
def build_quay(side=1):
    setup_scene(ortho=3.0)
    quay=mat("quay",(0.22,0.29,0.34),0.55,0.2); dark=mat("qdark",(0.08,0.1,0.12),0.6,0.3)
    rust=mat("qrust",(0.64,0.31,0.21),0.6,0.2); yellow=mat("qyellow",(0.42,0.31,0.05),0.5,0.1,emissive=(0.42,0.31,0.05),e_strength=0.25)
    box("quayBase",(0,0,0),(1.2,1.5,0.08),quay)
    for i in range(4):
        box(f"quayPanel{i}",(side*0.55,-1.1+i*0.72,0.06),(0.28,0.3,0.04),dark)
        box(f"quayStripe{i}",(side*0.55,-1.1+i*0.72,0.09),(0.28,0.06,0.02),yellow)
    box("quayEdge",(side*0.95,0,0.05),(0.12,1.5,0.04),rust)
    cyl("quayBollard",(side*0.6,0.9,0.12),0.09,0.12,dark,rot=(math.radians(90),0,0))
    name="quayL" if side<0 else "quayR"
    manifest[name]=render(name,140,2); manifest[name].update({"hit":[0.5,0.5]})
def build_pipe():
    setup_scene(ortho=3.0)
    pipe=mat("pipe",(0.22,0.29,0.34),0.45,0.4); dark=mat("pdark",(0.08,0.1,0.12),0.6,0.3)
    rust=mat("prust",(0.64,0.31,0.21),0.6,0.2)
    cyl("pipeMain",(0,0,0.1),0.28,2.6,pipe,rot=(math.radians(90),0,0))
    for i in range(4):
        cyl(f"pipeRing{i}",(0,-1.0+i*0.66,0.12),0.32,0.08,dark,rot=(math.radians(90),0,0))
    box("pipeFlange",(0,1.35,0.1),(0.5,0.12,0.3),rust)
    box("pipeFlange2",(0,-1.35,0.1),(0.5,0.12,0.3),rust)
    manifest["pipe"]=render("pipe",140,2); manifest["pipe"].update({"hit":[0.5,0.5]})
def build_pier():
    setup_scene(ortho=3.0)
    pier=mat("pier",(0.22,0.29,0.34),0.55,0.2); dark=mat("pierdark",(0.08,0.1,0.12),0.6,0.3)
    box("pierBase",(0,0,0),(0.45,1.5,0.1),pier)
    box("pierTop",(0,1.35,0.06),(0.7,0.18,0.12),dark)
    box("pierBottom",(0,-1.35,0.06),(0.7,0.18,0.12),dark)
    for i in range(3):
        box(f"pierRivet{i}",(0.3,-0.8+i*0.8,0.08),(0.08,0.08,0.04),dark)
    manifest["pier"]=render("pier",140,2); manifest["pier"].update({"hit":[0.5,0.5]})
def build_shutter():
    setup_scene(ortho=3.0)
    steel=mat("shutter",(0.22,0.29,0.34),0.45,0.4); dark=mat("shdark",(0.08,0.1,0.12),0.6,0.3)
    yellow=mat("shyellow",(0.42,0.31,0.05),0.5,0.1,emissive=(0.42,0.31,0.05),e_strength=0.25)
    box("shutterBase",(0,0,0),(1.1,1.5,0.08),steel)
    slat=mat("slat",(0.35,0.42,0.48),0.45,0.4)
    for i in range(3):
        box(f"shutterSlat{i}",(-0.6+i*0.6,0,0.08),(0.42,1.3,0.05),slat,rot=(0,0,math.radians(4 if i%2 else -4)))
    box("shutterMark",(0,0.9,0.09),(0.5,0.12,0.02),yellow)
    manifest["shutter"]=render("shutter",140,2); manifest["shutter"].update({"hit":[0.5,0.5]})
def build_sea():
    setup_scene(ortho=5.0); sea=mat("sea",(0.06,0.15,0.2),0.6)
    box("sea",(0,0,0),(2.4,1.6,0.05),sea)
    manifest["sea"]=render("sea",480,1); manifest["sea"].update({"hit":[0.5,0.5]})
if __name__=="__main__":
    import sys
    targets=sys.argv[sys.argv.index("--"):] if "--" in sys.argv else []
    funcs={"player":build_player,"small":build_small,"turret":build_turret,"interceptor":build_interceptor,"midboss":build_midboss,"boss":build_boss,"sea":build_sea,"quayL":lambda:build_quay(-1),"quayR":lambda:build_quay(1),"pipe":build_pipe,"pier":build_pier,"shutter":build_shutter}
    for k,f in funcs.items():
        if not targets or k in targets: f()
    with open(os.path.join(OUT,"manifest.json"),"w",encoding="utf-8") as fh: json.dump(manifest,fh,indent=2)
    print("DONE", OUT)
