import bpy, math, os
BASE_DIR = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
OUT = os.path.join(BASE_DIR, "assets")
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic=0.3, rough=0.35):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    return m

def cube(name, loc, scale, material):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    if material: o.data.materials.append(material)
    return o

def cone(name, loc, radius, depth, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=radius, radius2=0.0, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    if material: o.data.materials.append(material)
    return o

def sphere(name, loc, radius, material):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc)
    o = bpy.context.active_object; o.name = name
    if material: o.data.materials.append(material)
    return o

def setup_scene():
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 6))
    bpy.context.active_object.data.energy = 1.2
    bpy.ops.object.light_add(type='POINT', location=(-3, -3, 4))
    bpy.context.active_object.data.energy = 12
    bpy.ops.object.light_add(type='POINT', location=(3, 3, 4))
    bpy.context.active_object.data.energy = 12
    bpy.ops.object.camera_add(location=(0, 0, 6), rotation=(0, 0, 0))
    cam = bpy.context.active_object
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.2
    bpy.context.scene.camera = cam
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = 256; sc.render.resolution_y = 256
    sc.render.film_transparent = True

def render(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)

def player():
    reset(); setup_scene()
    cyan = mat("cyan", (0.1, 0.7, 1.0)); white = mat("white", (0.95, 0.98, 1.0))
    gold = mat("gold", (1.0, 0.85, 0.1), 0.8, 0.25)
    cone("body", (0, 0, 0), 0.35, 1.6, cyan, rot=(math.radians(-90), 0, 0))
    cube("wingL", (-0.7, -0.1, 0), (0.55, 0.12, 0.18), white)
    cube("wingR", (0.7, -0.1, 0), (0.55, 0.12, 0.18), white)
    sphere("cockpit", (0, 0.35, 0.15), 0.22, gold)
    cube("engine", (0, -0.85, 0), (0.22, 0.12, 0.22), gold)
    render("player")

def fighter():
    reset(); setup_scene()
    red = mat("red", (1.0, 0.15, 0.3)); white = mat("white", (0.95, 0.95, 0.95))
    cone("body", (0, 0, 0), 0.32, 1.3, red, rot=(math.radians(90), 0, 0))
    cube("wingL", (-0.6, 0.1, 0), (0.5, 0.12, 0.16), white)
    cube("wingR", (0.6, 0.1, 0), (0.5, 0.12, 0.16), white)
    sphere("eye", (0, -0.3, 0.1), 0.18, white)
    render("fighter")

def tank():
    reset(); setup_scene()
    orange = mat("orange", (0.85, 0.3, 0.0), 0.4, 0.4); dark = mat("dark", (0.04, 0.02, 0.02), 0.6, 0.35)
    gold = mat("gold", (1.0, 0.8, 0.1), 0.8, 0.3)
    cone("hull", (0, 0, 0), 0.55, 1.4, orange, rot=(math.radians(90), 0, 0))
    cube("wingL", (-0.75, 0.15, 0), (0.45, 0.14, 0.22), dark)
    cube("wingR", (0.75, 0.15, 0), (0.45, 0.14, 0.22), dark)
    sphere("turret", (0, -0.45, 0.18), 0.28, gold)
    cube("cannon", (0, -0.95, 0.18), (0.13, 0.45, 0.13), dark)
    cube("podL", (-0.45, -0.3, 0.1), (0.18, 0.3, 0.18), dark)
    cube("podR", (0.45, -0.3, 0.1), (0.18, 0.3, 0.18), dark)
    render("tank")

def boss():
    reset(); setup_scene()
    red = mat("red", (0.65, 0.02, 0.1), 0.35, 0.35); gold = mat("gold", (0.9, 0.6, 0.05), 0.8, 0.3)
    dark = mat("dark", (0.03, 0.02, 0.05), 0.5, 0.4); purple = mat("purple", (0.35, 0.05, 0.5), 0.4, 0.35)
    cone("body", (0, 0, 0), 0.75, 1.9, red, rot=(math.radians(90), 0, 0))
    sphere("core", (0, -0.55, 0.25), 0.35, gold)
    sphere("eye", (0, -0.85, 0.2), 0.22, purple)
    cube("wingL", (-1.05, 0.25, 0.1), (0.55, 0.16, 0.3), dark)
    cube("wingR", (1.05, 0.25, 0.1), (0.55, 0.16, 0.3), dark)
    cube("finL", (-0.55, 0.55, 0.1), (0.16, 0.35, 0.2), gold)
    cube("finR", (0.55, 0.55, 0.1), (0.16, 0.35, 0.2), gold)
    cube("cannonL", (-0.35, -0.9, 0.15), (0.12, 0.4, 0.12), dark)
    cube("cannonR", (0.35, -0.9, 0.15), (0.12, 0.4, 0.12), dark)
    render("boss")

player(); fighter(); tank(); boss()
print("DONE")
