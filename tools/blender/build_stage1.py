import bpy, math, os, json
# TIDEBREAK Stage1 sprites - EEVEE orthographic, +Z camera, player nose +Y, enemies -Y
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "assets", "stage1")
os.makedirs(OUT, exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, color, rough=0.45):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value=(*color,1); bs.inputs["Roughness"].default_value=rough
    return m
def box(name, loc, scale, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o=bpy.context.active_object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material: o.data.materials.append(material)
    return o
def cone(name, loc, radius, depth, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(location=loc, radius1=radius, radius2=0.0, depth=depth, rotation=rot)
    o=bpy.context.active_object; o.name=name
    if material: o.data.materials.append(material)
    return o
def cyl(name, loc, radius, depth, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=radius, depth=depth, rotation=rot)
    o=bpy.context.active_object; o.name=name
    if material: o.data.materials.append(material)
    return o
def setup_scene(scale=4, ortho=2.2):
    reset()
    sc=bpy.context.scene
    sc.render.engine='BLENDER_EEVEE'
    sc.render.resolution_percentage=100
    sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG'
    # orthographic camera looking -Z from +Z
    bpy.ops.object.camera_add(location=(0,0,10))
    cam=bpy.context.active_object; cam.data.type='ORTHO'; cam.data.ortho_scale=ortho
    sc.camera=cam
    # lights: warm key upper-left, cool rim lower-right, fill front
    def light(name, loc, energy, color):
        bpy.ops.object.light_add(type='POINT', location=loc)
        l=bpy.context.active_object; l.name=name; l.data.energy=energy; l.data.color=color
    light("key", (-3,3,6), 1200, (1.0,0.85,0.65))
    light("rim", (3,-3,5), 500, (0.6,0.8,1.0))
    light("fill", (0,0,8), 300, (1,1,1))
    return sc
def render(name, display_w, display_h, scale=4):
    sc=bpy.context.scene
    sc.render.resolution_x=int(display_w*scale); sc.render.resolution_y=int(display_h*scale)
    sc.render.filepath=os.path.join(OUT, name+".png")
    bpy.ops.render.render(write_still=True)
    return {"file":name+".png","display_w":display_w,"display_h":display_h,"render_scale":scale}
manifest={}
def build_player():
    setup_scene(); white=mat("ivory",(0.91,0.94,0.93),0.4); dark=mat("dark",(0.08,0.1,0.12),0.3); glass=mat("glass",(0.1,0.25,0.35),0.15); orange=mat("orange",(0.9,0.45,0.1),0.35)
    cone("nose",(0,0.55,0),0.16,0.7,white,rot=(math.radians(90),0,0))
    box("body",(0,0,0),(0.22,0.55,0.12),white)
    box("spine",(0,0.1,0.14),(0.08,0.5,0.05),dark)
    box("cockpit",(0,0.25,0.12),(0.12,0.22,0.06),glass)
    box("wingL",(-0.45,-0.15,0),(0.35,0.18,0.05),white,rot=(0,0,math.radians(18)))
    box("wingR",(0.45,-0.15,0),(0.35,0.18,0.05),white,rot=(0,0,math.radians(-18)))
    box("intakeL",(-0.28,0.05,0),(0.1,0.18,0.1),dark)
    box("intakeR",(0.28,0.05,0),(0.1,0.18,0.1),dark)
    box("nozzleL",(-0.12,-0.55,0),(0.08,0.1,0.08),orange)
    box("nozzleR",(0.12,-0.55,0),(0.08,0.1,0.08),orange)
    box("tailL",(-0.18,-0.45,0.05),(0.06,0.22,0.04),dark,rot=(0,0,math.radians(12)))
    box("tailR",(0.18,-0.45,0.05),(0.06,0.22,0.04),dark,rot=(0,0,math.radians(-12)))
    box("tipL",(-0.78,-0.15,0.02),(0.08,0.12,0.04),orange)
    box("tipR",(0.78,-0.15,0.02),(0.08,0.12,0.04),orange)
    box("panelL",(-0.22,0.05,0.13),(0.05,0.35,0.02),dark)
    box("panelR",(0.22,0.05,0.13),(0.05,0.35,0.02),dark)
    manifest["player"]=render("player",48,48,4); manifest["player"].update({"muzzle":[0.5,0.95],"nozzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_small():
    setup_scene(); rust=mat("rust",(0.64,0.31,0.21),0.5); dark=mat("dark2",(0.1,0.1,0.1),0.4)
    cone("nose",(0,-0.45,0),0.14,0.6,rust,rot=(math.radians(-90),0,0))
    box("body",(0,0,0),(0.18,0.4,0.1),rust)
    box("wing", (0,0.1,0),(0.45,0.12,0.04),rust)
    box("notch", (0,0.15,0.06),(0.12,0.08,0.03),dark)
    box("cockpit", (0,-0.15,0.08),(0.1,0.18,0.04),mat("glassS",(0.1,0.25,0.35),0.15))
    box("finL", (-0.35,0.25,0),(0.08,0.12,0.04),dark,rot=(0,0,math.radians(20)))
    box("finR", (0.35,0.25,0),(0.08,0.12,0.04),dark,rot=(0,0,math.radians(-20)))
    manifest["small"]=render("small",32,32,4); manifest["small"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_turret():
    setup_scene(); steel=mat("steel",(0.23,0.28,0.33),0.35); rust=mat("rust2",(0.64,0.31,0.21),0.45); dark=mat("dark3",(0.1,0.1,0.1),0.4)
    cyl("base",(0,0,0),0.5,0.25,steel,rot=(0,0,0))
    cyl("turret",(0,0.1,0.15),0.3,0.3,rust)
    box("barrel",(0,-0.45,0.15),(0.1,0.5,0.1),dark)
    box("shieldL",(-0.45,0,0.1),(0.12,0.35,0.12),steel)
    box("shieldR",(0.45,0,0.1),(0.12,0.35,0.12),steel)
    cyl("muzzle",(0,-0.72,0.15),0.09,0.12,dark)
    box("panel",(0,0.25,0.18),(0.2,0.1,0.04),rust)
    manifest["turret"]=render("turret",64,64,4); manifest["turret"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_interceptor():
    setup_scene(); rust=mat("rust3",(0.64,0.31,0.21),0.45); dark=mat("dark4",(0.1,0.1,0.1),0.35)
    cone("nose",(0,-0.5,0),0.15,0.6,rust,rot=(math.radians(-90),0,0))
    box("body",(0,0,0),(0.2,0.5,0.12),rust)
    box("wingL",(-0.45,0,0),(0.35,0.15,0.05),rust,rot=(0,0,math.radians(20)))
    box("wingR",(0.45,0,0),(0.35,0.15,0.05),rust,rot=(0,0,math.radians(-20)))
    box("cavity",(0,0,0.08),(0.12,0.3,0.04),dark)
    box("tipL",(-0.78,0,0.02),(0.08,0.12,0.04),dark)
    box("tipR",(0.78,0,0.02),(0.08,0.12,0.04),dark)
    box("tailL",(-0.2,-0.45,0.05),(0.06,0.2,0.04),dark,rot=(0,0,math.radians(-12)))
    box("tailR",(0.2,-0.45,0.05),(0.06,0.2,0.04),dark,rot=(0,0,math.radians(12)))
    manifest["interceptor"]=render("interceptor",52,52,4); manifest["interceptor"].update({"muzzle":[0.5,0.05],"hit":[0.5,0.5]})
def build_midboss():
    setup_scene(ortho=3.0); steel=mat("steel2",(0.23,0.28,0.33),0.4); rust=mat("rust4",(0.64,0.31,0.21),0.45)
    box("beam",(0,0,0),(1.3,0.18,0.2),steel)
    box("left",(-1.1,0,0.1),(0.25,0.3,0.25),rust)
    box("right",(1.1,0,0.1),(0.25,0.3,0.25),rust)
    box("center",(0,0,0.15),(0.35,0.35,0.3),steel)
    box("barrelL",(-1.1,-0.45,0.15),(0.08,0.4,0.08),steel)
    box("barrelR",(1.1,-0.45,0.15),(0.08,0.4,0.08),steel)
    box("finL",(-0.6,0.25,0.05),(0.3,0.12,0.05),rust)
    box("finR",(0.6,0.25,0.05),(0.3,0.12,0.05),rust)
    manifest["midboss"]=render("midboss",260,80,2); manifest["midboss"].update({"hit":[0.5,0.5]})
def build_boss():
    setup_scene(ortho=3.8); steel=mat("steel3",(0.23,0.28,0.33),0.4); rust=mat("rust5",(0.64,0.31,0.21),0.45); dark=mat("dark5",(0.1,0.1,0.1),0.35)
    box("frame",(0,0,0),(1.7,0.25,0.2),steel)
    box("plateL",(-1.35,0,0.1),(0.35,0.5,0.25),rust)
    box("plateR",(1.35,0,0.1),(0.35,0.5,0.25),rust)
    box("turretL",(-0.85,0,0.2),(0.3,0.35,0.25),rust)
    box("turretR",(0.85,0,0.2),(0.3,0.35,0.25),rust)
    box("barrelL",(-0.85,-0.5,0.2),(0.08,0.45,0.08),dark)
    box("barrelR",(0.85,-0.5,0.2),(0.08,0.45,0.08),dark)
    box("core",(0,0,0.25),(0.45,0.45,0.3),steel)
    box("shutter",(0,0.35,0.1),(0.6,0.15,0.1),mat("yellow",(0.85,0.65,0.1),0.4))
    box("coreRing",(0,0,0.32),(0.55,0.55,0.06),mat("yellow2",(0.85,0.65,0.1),0.4))
    box("ventL",(-1.6,0.3,0.1),(0.2,0.12,0.08),dark)
    box("ventR",(1.6,0.3,0.1),(0.2,0.12,0.08),dark)
    cyl("muzzleL",(-0.85,-0.72,0.2),0.09,0.12,dark)
    cyl("muzzleR",(0.85,-0.72,0.2),0.09,0.12,dark)
    manifest["boss"]=render("boss",336,120,2); manifest["boss"].update({"hit":[0.5,0.5]})
def build_sea():
    setup_scene(ortho=5.0); sea=mat("sea",(0.06,0.15,0.2),0.6)
    box("sea",(0,0,0),(2.4,1.6,0.05),sea)
    manifest["sea"]=render("sea",480,640,1); manifest["sea"].update({"hit":[0.5,0.5]})
if __name__=="__main__":
    import sys
    targets=sys.argv[sys.argv.index("--"):] if "--" in sys.argv else []
    funcs={"player":build_player,"small":build_small,"turret":build_turret,"interceptor":build_interceptor,"midboss":build_midboss,"boss":build_boss,"sea":build_sea}
    for k,f in funcs.items():
        if not targets or k in targets: f()
    with open(os.path.join(OUT,"manifest.json"),"w",encoding="utf-8") as fh: json.dump(manifest,fh,indent=2)
    print("DONE", OUT)
