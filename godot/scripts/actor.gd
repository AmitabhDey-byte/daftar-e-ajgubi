extends CharacterBody3D
class_name BureauActor

var identity := ""
var room := "reception"
var target_room := "reception"
var target := Vector3.ZERO
var route: Array[Vector3] = []
var speed := 2.0
var action := "idle"
var desired_action := "idle"
var model: Node3D
var animator: AnimationPlayer
var skeleton: Skeleton3D
var letter: Node3D
var carrying := false
var busy_until := 0.0
var last_animation := ""
var face_targets: Array = []
var clock := 0.0
var stage_position := Vector3.ZERO
var role := ""
var last_repath := -1.0
var seat_id := ""
var seating_state := ""
var seated_action := "sit"
var seat_until := 0.0
var seat_origin := Vector3.ZERO
var ambient_action := ""
var vertical_speed := 0.0
var tea_cup: Node3D
var progress_at := Vector3.ZERO
var progress_clock := 0.0

static var cloth: ShaderMaterial
static func dress(node: Node) -> void:
	if not cloth:
		cloth = ShaderMaterial.new()
		cloth.shader = preload("res://scripts/woven.gdshader")
	for part: MeshInstance3D in node.find_children("*","MeshInstance3D",true,false):
		part.layers = 3
		for idx in range(part.mesh.get_surface_count()):
			var mat := part.mesh.surface_get_material(idx)
			if mat and "Woven" in mat.resource_name:part.set_surface_override_material(idx,cloth)

func setup(id: String,start_room: String,at: Vector3) -> void:
	identity = id
	room = start_room
	target_room = room
	position = at
	target = at
	name = id
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = 0.35
	floor_max_angle = deg_to_rad(42)
	var shape := CapsuleShape3D.new()
	shape.radius = 0.19
	shape.height = 1.65
	var collider := CollisionShape3D.new()
	collider.shape = shape
	collider.position.y = 0.85
	add_child(collider)
	model = load("res://assets/cast/%s.glb" % id).instantiate()
	add_child(model)
	animator = model.find_child("AnimationPlayer",true,false) as AnimationPlayer
	combine_activities()
	skeleton = find_skeleton(model)
	find_faces(model)
	if skeleton:
		var attach := BoneAttachment3D.new()
		var bone := skeleton.find_bone("handR")
		if bone < 0:bone = skeleton.find_bone("hand.R")
		if bone >= 0:
			attach.bone_idx = bone
			skeleton.add_child(attach)
			letter = Node3D.new()
			attach.add_child(letter)
			var paper := MeshInstance3D.new()
			var box := BoxMesh.new()
			box.size = Vector3(0.27,0.012,0.19)
			paper.mesh = box
			var mat := StandardMaterial3D.new()
			mat.albedo_color = Color("e6d6ae")
			mat.roughness = 0.95
			paper.material_override = mat
			paper.position = Vector3(0,0.12,0.07)
			letter.add_child(paper)
			var seal := MeshInstance3D.new()
			var seal_shape := SphereMesh.new()
			seal_shape.radius = 0.026
			seal_shape.height = 0.012
			seal.mesh = seal_shape
			var wax := StandardMaterial3D.new()
			wax.albedo_color = Color("832e26")
			wax.roughness = 0.7
			seal.material_override = wax
			seal.position = Vector3(0,0.134,0.07)
			letter.add_child(seal)
			letter.visible = false
			tea_cup = load("res://assets/props/tea-cup.glb").instantiate()
			attach.add_child(tea_cup)
			tea_cup.position = Vector3(0,0.08,0.06)
			tea_cup.visible = false
	dress(model)
	if identity == "ghost":ghost_material(model)
	if identity in ["brahmadaitya","mecho_bhoot"]:folklore_material(model)
	play("idle")

func find_skeleton(node: Node) -> Skeleton3D:
	if node is Skeleton3D:return node
	for child: Node in node.get_children():
		var found := find_skeleton(child)
		if found:return found
	return null

func folklore_material(node: Node) -> void:
	if node is MeshInstance3D:
		for surface in range(node.mesh.get_surface_count()):
			var original: Material = node.mesh.surface_get_material(surface)
			if original and "Woven" in original.resource_name:
				var mask: StandardMaterial3D = original.duplicate()
				mask.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
				mask.vertex_color_use_as_albedo = true
				node.set_surface_override_material(surface,mask)
				continue
			if original is StandardMaterial3D:
				var mat: StandardMaterial3D = original.duplicate()
				mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
				mat.albedo_color.a = 0.96
				mat.emission_enabled = true
				mat.emission = mat.albedo_color*0.38
				node.set_surface_override_material(surface,mat)
	for child: Node in node.get_children():folklore_material(child)

func find_faces(node: Node) -> void:
	if node is MeshInstance3D:
		var mesh_node: MeshInstance3D = node
		for i in range(mesh_node.get_blend_shape_count()):
			face_targets.append([mesh_node,i,String(mesh_node.mesh.get_blend_shape_name(i))])
	for child: Node in node.get_children():find_faces(child)

func ghost_material(node: Node) -> void:
	if node is MeshInstance3D:
		for surface in range(node.mesh.get_surface_count()):
			var original: Material = node.mesh.surface_get_material(surface)
			if original and "Woven" in original.resource_name:
				var mask: StandardMaterial3D = original.duplicate()
				mask.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
				mask.vertex_color_use_as_albedo = true
				node.set_surface_override_material(surface,mask)
				continue
			var mat := StandardMaterial3D.new()
			var dark: bool = original is StandardMaterial3D and original.albedo_color.get_luminance()<0.09
			var eyes: bool = original and ("phosphor" in original.resource_name or "eye ivory" in original.resource_name)
			mat.albedo_color = Color(0.025,0.055,0.045,0.92) if dark else Color(0.63,0.92,0.74,0.95) if eyes else Color(0.065,0.165,0.164,0.75)
			mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			mat.emission_enabled = eyes
			mat.emission = Color(0.30,0.65,0.43)
			mat.cull_mode = BaseMaterial3D.CULL_BACK
			node.set_surface_override_material(surface,mat)
	for child: Node in node.get_children():ghost_material(child)

func play(next: String) -> void:
	if not animator or last_animation == next:return
	var clip := "bureau/walk_carry" if next == "carry" else "bureau/"+next+"_sit" if next in ["write","type","phone"] and seating_state == "seated" else next
	if not animator.has_animation(clip):
		for available: String in animator.get_animation_list():
			if available.get_slice("/",available.get_slice_count("/")-1) == next:
				clip = available
				break
	if not animator.has_animation(clip):return
	var animation := animator.get_animation(clip)
	animation.loop_mode = Animation.LOOP_NONE if next in ["pickup","putdown","pass","receive","sit_down","stand_up"] else Animation.LOOP_LINEAR
	animator.play(clip,0.22)
	animator.speed_scale = 1.0
	last_animation = next
	action = next

func upper_track(path: String) -> bool:
	var bone := path.get_slice(":",path.get_slice_count(":")-1).to_lower()
	for part: String in ["arm","hand","finger","thumb","head","neck","shoulder","chest"]:
		if part in bone:return true
	return false

func resolve_clip(wanted: String) -> Animation:
	for available: String in animator.get_animation_list():
		if available.get_slice("/",available.get_slice_count("/")-1) == wanted:return animator.get_animation(available)
	return null

func combine_activities() -> void:
	if not animator:return
	var library := AnimationLibrary.new()
	for pair: Array in [["walk","carry","walk_carry"],["sit","write","write_sit"],["sit","type","type_sit"],["sit","phone","phone_sit"]]:
		var lower := resolve_clip(pair[0])
		var upper := resolve_clip(pair[1])
		if not lower or not upper:continue
		var combined := Animation.new()
		combined.length = lower.length if pair[0] == "walk" else upper.length
		combined.loop_mode = Animation.LOOP_LINEAR
		for index in range(lower.get_track_count()):
			if not upper_track(String(lower.track_get_path(index))):lower.copy_track(index,combined)
		for index in range(upper.get_track_count()):
			if upper_track(String(upper.track_get_path(index))):upper.copy_track(index,combined)
		library.add_animation(pair[2],combined)
	animator.add_animation_library("bureau",library)

func tick_face(delta: float,talking: bool = false) -> void:
	clock += delta
	for entry: Array in face_targets:
		var weight := 0.0
		if entry[2] == "Blink":weight = pow(maxf(0,cos(clock*1.13+float(identity.hash()%11))),45)
		if entry[2] == "MouthOpen" and (talking or action in ["talk","argue","phone"]):weight = 0.32+sin(clock*12)*0.18
		if entry[2] == "BrowAngry" and action == "argue":weight = 0.8
		if entry[2] == "Smile" and action == "laugh":weight = 0.8
		entry[0].set_blend_shape_value(entry[1],weight)
	if letter:letter.visible = carrying

func face(point: Vector3,delta: float) -> void:
	var direction := point-position
	if direction.length_squared()>0.005:
		rotation.y = lerp_angle(rotation.y,atan2(direction.x,direction.z),minf(1,delta*7))
