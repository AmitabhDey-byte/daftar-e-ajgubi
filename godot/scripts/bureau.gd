extends Node3D

const Actor = preload("res://scripts/actor.gd")
const Nav = preload("res://scripts/navigation.gd")
const Cycle = preload("res://scripts/cycle.gd")
const Brawl = preload("res://scripts/brawl.gd")
const Doors = preload("res://scripts/doors.gd")
const Seats = preload("res://scripts/seating.gd")
const Life = preload("res://scripts/life.gd")
const Backdrop = preload("res://scripts/backdrop.gd")
const Enclosure = preload("res://scripts/enclosure.gd")
const Folklore = preload("res://scripts/folklore.gd")
const Incident = preload("res://scripts/incident.gd")
var incident: RefCounted
const TEAM := ["budho","udo","hijibijbij","kakkeshwar"]
const CAST := ["nyara","old_man","byakoron","budho","udo","hijibijbij","kakkeshwar","cat","owl","ghost","tea_seller","peon","visitor","clerk","archivist","archive_assistant","brahmadaitya","mecho_bhoot","nalin","charu"]
const HOME := {"budho":"street","udo":"main_hall","hijibijbij":"side_lane","kakkeshwar":"accounting","old_man":"reception","byakoron":"directors_room","cat":"reception","owl":"directors_room"}
const DESK := {"budho":Vector3(1.5,0,-0.25),"udo":Vector3(-0.45,0,0.85),"hijibijbij":Vector3(-1.5,0,0.65),"kakkeshwar":Vector3(0.2,0,1.0),"old_man":Vector3(-2.3,0,1.0),"byakoron":Vector3(0.4,0,-1.85),"cat":Vector3(-3.4,0,1.8),"owl":Vector3(0,0,-2.4)}
const ASSEMBLY := {"budho":Vector3(-3.1,0,1.3),"udo":Vector3(-1.5,0,1.4),"hijibijbij":Vector3(1.3,0,1.4),"kakkeshwar":Vector3(3.0,0,1.3),"cat":Vector3(4.1,0,1.6),"old_man":Vector3(-4.1,0,1.5),"byakoron":Vector3(0.4,0,-1.85),"owl":Vector3(0,0,-2.4)}

var rooms: Dictionary
var nav: RefCounted
var doors: RefCounted
var seats: RefCounted
var life: RefCounted
var neighbourhood: Node3D
var enclosure: RefCounted
var folklore: RefCounted
var environment: Environment
var stair_route: Array[Vector3] = []
var water_until := 0.0
var water_stream: MeshInstance3D
var settling_team := false
var tea_service_until := 0.0
var tea_drink_until := 0.0
var tea_servings := 0
var tea_state := "idle"
var cycle: RefCounted
var brawl: RefCounted
var actors: Dictionary = {}
var room := "street"
var set_root: Node3D
var collision_root: Node3D
var camera: Camera3D
var clock := 0.0
var flow := "waiting"
var commission_id := ""
var flow_until := 0.0
var arrived_sent := false
var welcome_sent := false
var current_role := ""
var completed := false
var blocked := false
var follow_courier := false
var yaw := 0.0
var pitch := 0.48
var zoom := 6.7
var camera_ready := false
var mouse_down := false
var moving_keys: Dictionary = {}
var frame_clock := 0.0
var last_context := ""
var bridge_callback: JavaScriptObject
var viewport_window: JavaScriptObject
var fog_root: Node3D
var fog_material: ShaderMaterial
var wardrobe_left: Node3D
var wardrobe_right: Node3D
var archive_open := false
var reduced_motion := false
var packed_rooms: Dictionary = {}
var simulation_speed := 1.0
var entered := false
var walking_to := ""
var walking_at := Vector3.ZERO
var player_route: Array[Vector3] = []
var player_repath := -1.0
var crossing_until := 0.0
var transition_from := ""
var transition_to := ""
var transition_at := 0.0
var phone_root: Node3D
var phone_receiver: Node3D
var phone_dial: Node3D
var phone_state := "idle"
var phone_callee := ""
var phone_until := 0.0
var phone_question := ""
var hall_lamp_on := true
var ceiling_practical: OmniLight3D

func _ready() -> void:
	rooms = JSON.parse_string(FileAccess.get_file_as_string("res://data/world.json"))
	nav = Nav.new(rooms)
	doors = Doors.new(rooms)
	seats = Seats.new()
	enclosure = Enclosure.new()
	cycle = Cycle.new(int(Time.get_unix_time_from_system())%2147483647)
	brawl = Brawl.new(self)
	build_lights()
	neighbourhood = Backdrop.new()
	add_child(neighbourhood)
	for id: String in CAST:
		var actor := Actor.new()
		add_child(actor)
		var home: String = HOME.get(id,"reception")
		var at: Vector3 = DESK.get(id,Vector3(2.6,0,2.8))
		if id in ["peon","visitor","clerk","brahmadaitya","mecho_bhoot"]:home = "corridor";at = Vector3(-2.4+CAST.find(id)%4*1.1,0,1.5)
		if id in ["archivist","archive_assistant"]:home = "archive";at = Vector3(-2.2 if id == "archivist" else 1.1,0,1.0)
		if id == "tea_seller":home = "tea_stall";at = Vector3(-0.4,0,-1.75)
		if id in ["nalin","charu"]:home = "terrace";at = Incident.ROOF
		actor.setup(id,home,at)
		actor.speed = 2.05 if id == "old_man" else 2.2 if id == "budho" else 2.75
		actors[id] = actor
		if id == "tea_seller":actor.ambient_action = "sort"
		if id in ["peon","visitor","clerk","archivist","archive_assistant"]:actor.speed = 1.3+float(CAST.find(id)%3)*0.12
		if id in ["brahmadaitya","mecho_bhoot"]:actor.speed = 0.9
	actors.nyara.room = room
	actors.nyara.position = Vector3(2.7,0,2.8)
	actors.ghost.visible = false
	actors.owl.visible = false
	life = Life.new(self)
	folklore = Folklore.new(self)
	incident = Incident.new(self)
	change_room("street",false)
	if OS.has_feature("web"):
		viewport_window = JavaScriptBridge.get_interface("window")
		bridge_callback = JavaScriptBridge.create_callback(_bridge_message)
		viewport_window.bureauReceive = bridge_callback
		emit("ready",{"engine":"Godot","version":Engine.get_version_info().string})
	else:
		print("BUREAU_READY Godot ",Engine.get_version_info().string)

func build_lights() -> void:
	var world_environment := WorldEnvironment.new()
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_material := ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color("172a35")
	sky_material.sky_horizon_color = Color("6b6b64")
	sky_material.ground_bottom_color = Color("252f2d")
	sky_material.ground_horizon_color = Color("6b6b64")
	sky.sky_material = sky_material
	environment.sky = sky
	environment.background_color = Color("0e1918")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("8ca8a2")
	environment.ambient_light_energy = 0.08
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 0.78
	world_environment.environment = environment
	add_child(world_environment)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color("9aafc0")
	sun.light_energy = 0.16
	sun.rotation_degrees = Vector3(-48,-28,0)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 20
	add_child(sun)
	var practical := OmniLight3D.new()
	ceiling_practical = practical
	practical.position = Vector3(0,3.7,-0.7)
	practical.light_color = Color("ffcc85")
	practical.light_energy = 0.35
	practical.omni_range = 5.5
	add_child(practical)
	for at: Vector3 in [Vector3(-2.4,2.0,-0.6),Vector3(2.1,1.9,-1.5)]:
		var desk_lamp := OmniLight3D.new()
		desk_lamp.position = at
		desk_lamp.light_color = Color("e5a258")
		desk_lamp.light_energy = 0.55
		desk_lamp.omni_range = 4.0
		add_child(desk_lamp)
	camera = Camera3D.new()
	camera.fov = 50
	camera.near = 0.1
	camera.far = 70
	add_child(camera)
	camera.current = true
	var fill := OmniLight3D.new()
	camera.add_child(fill)
	fill.light_color = Color("d6e0ec")
	fill.omni_range = 9
	fill.light_energy = 1.2
	fill.light_cull_mask = 2
	fill.position = Vector3(1.5,.4,-3.6)
	fog_root = Node3D.new()
	add_child(fog_root)
	var shader := Shader.new()
	shader.code = "shader_type spatial; render_mode unshaded,blend_mix,cull_disabled,depth_draw_never; uniform float amount=0.0; void vertex(){ VERTEX.y+=sin(TIME*0.8+VERTEX.x)*0.12; } void fragment(){ float edge=1.0-smoothstep(0.15,0.5,abs(UV.y-0.5)); float drift=0.55+0.25*sin(UV.x*18.0+TIME*1.9)+0.18*sin(UV.x*41.0-TIME); ALBEDO=vec3(0.66,0.78,0.67); ALPHA=edge*drift*amount; }"
	fog_material = ShaderMaterial.new()
	fog_material.shader = shader
	for i in range(5):
		var mist := MeshInstance3D.new()
		var plane := QuadMesh.new()
		plane.size = Vector2(18,2.3)
		mist.mesh = plane
		mist.material_override = fog_material
		mist.position = Vector3(0,0.45+i*0.32,2.5-i*1.1)
		fog_root.add_child(mist)
	fog_root.visible = false

func change_room(next: String,place_player: bool = true,from: String = "") -> void:
	if not rooms.has(next):return
	room = next
	if set_root:set_root.queue_free()
	if collision_root:collision_root.queue_free()
	if not packed_rooms.has(next):packed_rooms[next] = load("res://assets/%s/%s.glb" % ["props" if next in ["upper_hall","washroom","terrace"] else "rooms",rooms[next].asset])
	set_root = packed_rooms[next].instantiate()
	add_child(set_root)
	collision_root = Node3D.new()
	add_child(collision_root)
	add_collider(Vector3(0,-0.13,0),Vector3(12,0.25,8))
	if next == "street":
		# The city floor is continuous with the lane. No raised collider edge at z=4.
		wall_segments(-19.4,true)
		wall_segments(19.4,true)
		wall_segments(-3.65,false)
	else:
		wall_segments(-5.55,true)
		wall_segments(5.55,true)
		wall_segments(-3.65,false)
		wall_segments(3.65,false)
	for rect: Array in rooms[next].blocked:
		add_collider(Vector3((rect[0]+rect[1])/2,0.7,(rect[2]+rect[3])/2),Vector3(maxf(0.2,rect[1]-rect[0]-0.2),1.4,maxf(0.2,rect[3]-rect[2]-0.2)))
	actors.nyara.room = room
	if place_player:
		var entry: Dictionary = doors.portal(next,from)
		actors.nyara.position = doors.approach(entry) if not entry.is_empty() else Vector3(2.7,0,2.8)
		if not entry.is_empty():actors.nyara.rotation.y = float(entry.yaw)
		actors.nyara.velocity = Vector3.ZERO
		camera_ready = false
	player_route.clear()
	stair_route.clear()
	player_repath = -1.0
	crossing_until = clock+0.45
	wardrobe_left = null
	wardrobe_right = null
	phone_root = null
	phone_receiver = null
	phone_dial = null
	phone_state = "idle"
	doors.build(set_root,room)
	enclosure.build(set_root,room,rooms[room])
	neighbourhood.visible = room in ["street","terrace"]
	neighbourhood.process_mode = Node.PROCESS_MODE_INHERIT if neighbourhood.visible else Node.PROCESS_MODE_DISABLED
	neighbourhood.position.y = -6.6 if room == "terrace" else 0.0
	environment.background_mode = Environment.BG_COLOR if enclosure.indoor else Environment.BG_SKY
	if room == "street":place_prop("office-building-wings",Vector3.ZERO)
	if room == "accounting":build_wardrobe()
	if room in ["reception","directors_room"]:build_telephone()
	if room == "corridor":build_hall_directory()
	if room == "corridor":build_stairs()
	if room == "side_lane":place_prop("lane-bench",Vector3(1.55,0,-1.4))
	if room == "tea_stall":
		place_prop("tea-cart",Vector3(-0.4,0,-0.55))
		build_tea_steam()
	if room == "archive":place_prop("records-desk",Vector3.ZERO)
	if room == "terrace":place_prop("lane-bench",Vector3(-1.6,0,1.3))
	water_stream = null
	if room == "washroom":build_water_stream()
	if room == "corridor" and from == "upper_hall":
		if walking_to == "":walking_to = "corridor"
		prepare_stair_route(false)
	elif room == "corridor" and walking_to != "" and nav.next_room(room,walking_to) == "upper_hall":
		prepare_stair_route(true)
	incident.enter_room()
	ceiling_practical.light_energy = 0.35 if room != "corridor" or hall_lamp_on else 0.0
	update_visibility()
	emit("room",{"room":room,"label":rooms[room].label})
	if from != "":emit("door_crossed",{"from":from,"to":room})
	if room == "directors_room" and flow == "courtroom":emit("court_entered",{})

func place_prop(asset: String,at: Vector3) -> Node3D:
	var prop: Node3D = load("res://assets/props/%s.glb" % asset).instantiate()
	prop.position = at
	set_root.add_child(prop)
	return prop

func build_stairs() -> void:
	place_prop("office-stairs",Vector3.ZERO)
	for i in range(2):
		var body := StaticBody3D.new()
		var collision := CollisionShape3D.new()
		var ramp := BoxShape3D.new()
		ramp.size = Vector3(1.05,0.08,sqrt(3.3*3.3+1.65*1.65))
		collision.shape = ramp
		collision.position = Vector3(3.65+i*1.2,0.79+i*1.65,-0.35)
		collision.rotation.x = atan2(1.65,3.3)*(1 if i == 0 else -1)
		body.add_child(collision)
		collision_root.add_child(body)
	# Recess both platform edges so a capsule reaches the ramp top before touching a riser.
	add_collider(Vector3(4.25,1.585,-2.6),Vector3(2.3,0.13,0.8))
	add_collider(Vector3(4.85,3.235,2.55),Vector3(1.12,0.13,2.1))
	for x in [3.10,4.20]:add_collider(Vector3(x,1.65,-0.35),Vector3(0.055,3.3,3.3))
	for x in [4.31,5.39]:add_collider(Vector3(x,3.0,-0.35),Vector3(0.055,2.7,3.3))
	add_collider(Vector3(4.25,2.12,-3.04),Vector3(2.3,.94,.08))
	add_collider(Vector3(4.29,3.75,2.5),Vector3(.08,.9,2.2))

func prepare_stair_route(up: bool) -> void:
	stair_route.clear()
	var player: BureauActor = actors.nyara
	if up:
		if player.position.y<0.25:stair_route.append(Vector3(3.65,0,1.65))
		if player.position.y<0.25 or (player.position.y<1.8 and player.position.x<4.3):stair_route.append(Vector3(3.65,1.65,-2.5))
		if player.position.y<1.8:stair_route.append(Vector3(4.85,1.65,-2.5))
		if player.position.y<3.1:stair_route.append(Vector3(4.85,3.3,1.7))
		stair_route.append(Vector3(4.85,3.3,2.65))
	else:
		if player.position.y>3.0:stair_route.append(Vector3(4.85,3.3,1.7))
		if player.position.y>1.8 or player.position.x>4.3:stair_route.append(Vector3(4.85,1.65,-2.5))
		if player.position.y>0.25:stair_route.append(Vector3(3.65,1.65,-2.5))
		stair_route.append(Vector3(3.65,0,1.65))

func build_water_stream() -> void:
	water_stream = visual_box(set_root,Vector3(-4.37,1.19,-0.35),Vector3(.025,.32,.025),Color("9ebbb2"))
	water_stream.visible = false

func build_tea_steam() -> void:
	var shader := Shader.new()
	shader.code = "shader_type spatial; render_mode unshaded,blend_mix,cull_disabled,depth_draw_never; void vertex(){VERTEX.x+=sin(TIME*1.4+VERTEX.y*9.0)*0.025;} void fragment(){float x=UV.x-0.5-sin(UV.y*13.0-TIME*2.0)*0.09; ALBEDO=vec3(0.83,0.82,0.72); ALPHA=exp(-x*x*45.0)*(1.0-UV.y)*0.15;}"
	var material := ShaderMaterial.new()
	material.shader = shader
	for angle in [0.0,PI/2]:
		var steam := MeshInstance3D.new()
		var quad := QuadMesh.new()
		quad.size = Vector2(0.32,0.65)
		steam.mesh = quad
		steam.material_override = material
		steam.position = Vector3(-1.1,1.99,-0.57)
		steam.rotation.y = angle
		set_root.add_child(steam)

func wall_segments(boundary: float,vertical: bool) -> void:
	var spans: Array = []
	for portal: Dictionary in rooms[room].portals:
		var at: Vector3 = doors.position_of(portal)
		if absf((at.x if vertical else at.z)-boundary)<0.7:
			var centre: float = at.z if vertical else at.x
			var half: float = float(portal.get("width",1.5))*0.5+0.05
			spans.append(Vector3(centre-half,centre+half,at.y))
	var extent: float = 4.0 if vertical else 19.4 if room == "street" else 5.55
	var height: float = 6.65 if room == "corridor" else 6.0
	var cuts: Array[float] = [-extent,extent]
	for span: Vector3 in spans:cuts.append(span.x);cuts.append(span.y)
	cuts.sort()
	for i in range(cuts.size()-1):
		var a: float = cuts[i]
		var b: float = cuts[i+1]
		if b-a<0.01:continue
		var centre: float = (a+b)*0.5
		var ranges: Array = [Vector2(0,height)]
		for span: Vector3 in spans:
			if centre>span.x and centre<span.y:
				ranges.clear()
				if span.z>0.1:ranges.append(Vector2(0,span.z))
				if span.z+3.2<height:ranges.append(Vector2(span.z+3.2,height))
				break
		for value: Vector2 in ranges:
			var y: float = (value.x+value.y)*0.5
			add_collider(Vector3(boundary,y,centre) if vertical else Vector3(centre,y,boundary),Vector3(0.15,value.y-value.x,b-a) if vertical else Vector3(b-a,value.y-value.x,0.15))

func add_collider(at: Vector3,size: Vector3) -> void:
	var body := StaticBody3D.new()
	body.collision_layer = 1
	var collision := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	collision.shape = box
	body.position = at
	body.add_child(collision)
	collision_root.add_child(body)

func visual_box(parent: Node3D,at: Vector3,size: Vector3,color: Color,metal: float = 0.0) -> MeshInstance3D:
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.82
	material.metallic = metal
	mesh.material_override = material
	mesh.position = at
	parent.add_child(mesh)
	return mesh

func build_wardrobe() -> void:
	var cabinet := Node3D.new()
	cabinet.position = Vector3(-3.2,0,-2.75)
	set_root.add_child(cabinet)
	visual_box(cabinet,Vector3(0,1.3,-0.21),Vector3(1.8,2.6,0.36),Color("392719"))
	for side in [-1,1]:visual_box(cabinet,Vector3(side*0.96,1.33,0),Vector3(0.13,2.7,0.52),Color("6c4828"))
	for height in [0.12,2.65]:visual_box(cabinet,Vector3(0,height,0),Vector3(2.08,0.16,0.65),Color("795632"))
	for side in [-1,1]:
		var hinge := Node3D.new()
		hinge.position = Vector3(side*0.88,0,0.29)
		cabinet.add_child(hinge)
		visual_box(hinge,Vector3(-side*0.43,1.35,0),Vector3(0.84,2.36,0.08),Color("654329"))
		visual_box(hinge,Vector3(-side*0.43,1.35,0.05),Vector3(0.63,2.05,0.04),Color("46311f"))
		visual_box(hinge,Vector3(-side*0.74,1.34,0.10),Vector3(0.035,0.19,0.055),Color("c5a35b"),0.5)
		if side == -1:wardrobe_left = hinge
		else:wardrobe_right = hinge
	for i in range(5):
		visual_box(cabinet,Vector3(0,0.38+i*0.39,0.06),Vector3(1.66,0.055,0.44),Color("7b5731"))
		for j in range(3):visual_box(cabinet,Vector3(-0.52+j*0.49,0.49+i*0.39,0.08),Vector3(0.39,0.12,0.29),Color("c9b998") if j%2 else Color("6a322c"))

func build_telephone() -> void:
	phone_root = load("res://assets/props/office-telephone.glb").instantiate()
	phone_root.position = Vector3(0.45,1.25,-0.38) if room == "directors_room" else Vector3(0.45,1.31,0.08)
	set_root.add_child(phone_root)
	phone_receiver = phone_root.find_child("PhoneReceiver",true,false)
	phone_dial = phone_root.find_child("PhoneDial",true,false)

func build_hall_directory() -> void:
	var board := Node3D.new()
	set_root.add_child(board)
	board.position = Vector3(-5.42,0,0.4)
	board.rotation.y = PI/2
	visual_box(board,Vector3(0,1.9,0),Vector3(1.35,1.55,0.1),Color("53391f"))
	visual_box(board,Vector3(0,1.9,0.065),Vector3(1.18,1.37,0.04),Color("bca980"))
	var sign := Label3D.new()
	sign.text = "OFFICE DIRECTORY\n\n01  RECEPTION\n02  UDO · MAIN HALL\n03  ACCOUNTS\n04  RECORDS\n05  BYAKORON SINGH\nUPSTAIRS · WASHROOM / TERRACE"
	sign.font_size = 26
	sign.pixel_size = 0.003
	sign.modulate = Color("342d21")
	sign.outline_size = 0
	sign.position = Vector3(0,1.9,0.10)
	board.add_child(sign)
	visual_box(set_root,Vector3(-5.4,1.35,2.2),Vector3(0.1,0.24,0.16),Color("a28a50"),0.4)
	visual_box(set_root,Vector3(-5.3,1.35,2.2),Vector3(0.1,0.08,0.04),Color("ddd2b2"))

func hang_up() -> void:
	if phone_state != "idle":emit("foley",{"cue":"drop"})
	phone_state = "idle"
	phone_callee = ""
	phone_question = ""

func call_telephone(callee: String,question: String) -> void:
	if phone_state not in ["picked","connected"] or not phone_root:return
	if callee not in TEAM+["byakoron"]:return
	if actors.nyara.position.distance_to(Vector3(phone_root.position.x,0,phone_root.position.z))>1.85:return
	phone_state = "ringing"
	phone_callee = callee
	phone_question = question
	phone_until = clock+1.6
	actors.nyara.play("phone")
	actors.nyara.busy_until = clock+2.0
	emit("foley",{"cue":"ring"})

func update_telephone(delta: float) -> void:
	if phone_state == "ringing" and clock>=phone_until:
		phone_state = "connected"
		emit("phone_connected",{"recipient":phone_callee,"question":phone_question})
	if phone_receiver:
		var lifted: bool = phone_state != "idle" or (room == "directors_room" and flow == "phone")
		phone_receiver.position.y = lerpf(phone_receiver.position.y,0.75 if lifted else 0.39,delta*7)
		phone_receiver.rotation.z = lerpf(phone_receiver.rotation.z,-0.32 if lifted else 0.0,delta*7)
	if phone_dial:
		phone_dial.rotation.y = lerp_angle(phone_dial.rotation.y,sin(clock*6)*0.9 if phone_state == "ringing" else 0.0,delta*9)

func _bridge_message(args: Array) -> void:
	if args.is_empty():return
	var data: Variant = JSON.parse_string(String(args[0]))
	if data is Dictionary:command(data)

func command(data: Dictionary) -> void:
	if (incident.scene != "" or brawl.stage) and data.get("type","") in ["travel","interact","attend_court","follow","camera","keys","zoom","summon","washroom"]:return
	match data.get("type",""):
		"summon":incident.summon("mecho_bhoot")
		"washroom":
			if incident.can_report() and room != "washroom":walk_to("washroom")
		"incident":incident.resolve(String(data.get("choice","")))
		"terrace_beat":incident.terrace_beat(int(data.get("index",0)))
		"terrace_end":incident.end_terrace()
		"stroke":incident.stroke(float(data.get("pixels",0)))
		"release":
			if incident.scene == "":incident.release_guest()
		"entered":entered = true
		"attend_court":
			if flow in ["court_gathering","courtroom"]:
				walk_to("directors_room")
		"keys":
			moving_keys = data.get("keys",{})
			if not moving_keys.is_empty() and not blocked:
				walking_to = ""
				stair_route.clear()
				follow_courier = false
				if actors.nyara.seat_id != "":seats.stand(actors.nyara,clock)
		"phone_call":call_telephone(String(data.get("recipient","")),String(data.get("question","")))
		"phone_hang_up":hang_up()
		"blocked":
			blocked = data.get("value",false)
			if blocked:
				moving_keys.clear()
				mouse_down = false
		"camera":
			yaw -= float(data.get("x",0))*0.006
			pitch = clampf(pitch+float(data.get("y",0))*0.003,0.18,0.95)
		"zoom":zoom = clampf(zoom+float(data.get("value",0))*0.006,3.6,9.0)
		"travel":
			var destination := String(data.get("room",""))
			if destination in rooms[room].exits:walk_to(destination)
		"interact":interact()
		"follow":
			follow_courier = data.get("value",true)
			if follow_courier:walk_to("directors_room")
			else:walking_to = ""
		"letter":
			seats.stand(actors.nyara,clock)
			commission_id = String(data.get("id",""))
			flow = "handoff"
			flow_until = clock+0.7
			actors.nyara.play("pass")
			actors.old_man.play("receive")
			actors.old_man.busy_until = flow_until
			actors.nyara.busy_until = flow_until
		"work_started":
			if flow == "working":return
			cycle.start_assignment()
			incident.start(String(data.get("incident","")))
			flow = "working"
			settling_team = true
			for id: String in TEAM:destination(id,HOME[id],DESK[id])
			destination("byakoron","directors_room",DESK.byakoron)
			destination("old_man","reception",DESK.old_man)
		"task":
			current_role = String(data.get("role","") if data.get("role") != null else "")
			completed = data.get("status","") == "completed"
		"paid":
			incident.start("")
			flow = "paid"
			flow_until = clock+5.0
			actors.byakoron.play("celebrate")
		"archive":archive_open = data.get("open",false)
		"speaking":
			var id := String(data.get("speaker",""))
			if actors.has(id):
				actors[id].busy_until = clock+float(data.get("seconds",3.5))
				actors[id].play("argue" if id == "ghost" else "talk")
		"settings":reduced_motion = data.get("reduced_motion",false)
		"restore":restore(data)

func restore(data: Dictionary) -> void:
	commission_id = String(data.get("id",""))
	match data.get("phase",""):
		"letter_ready":command({"type":"letter","id":commission_id})
		"carrying":
			flow = "carrying"
			actors.old_man.carrying = true
			destination("old_man","directors_room",Vector3(-2.65,0,-1.8))
		"director_received":
			flow = "director_received"
			flow_until = clock+1.0
			actors.old_man.room = "directors_room"
			actors.old_man.position = Vector3(-2.65,0,-1.8)
		"assembling":
			flow = "assembling"
			for id: String in TEAM:destination(id,"directors_room",ASSEMBLY[id])
		"working":command({"type":"work_started","incident":data.get("incident","")})
		"courtroom":
			incident.start(String(data.get("incident","")))
			begin_court()
		"paid":flow = "waiting"

func destination(id: String,next_room: String,at: Vector3) -> void:
	var actor: BureauActor = actors[id]
	seats.stand(actor,clock)
	actor.ambient_action = ""
	actor.target_room = next_room
	actor.target = at
	actor.route.clear()
	actor.last_repath = -1

func arrived(id: String) -> bool:
	var actor: BureauActor = actors[id]
	if actor.seating_state in ["sitting_down","seated"]:return actor.room == actor.target_room
	return actor.room == actor.target_room and flat_distance(actor.position,actor.target) < 0.32

func flat_distance(first: Vector3,second: Vector3) -> float:return Vector2(first.x,first.z).distance_to(Vector2(second.x,second.z))

func update_npc(actor: BureauActor,delta: float) -> void:
	if actor.identity in ["nyara","ghost","owl"] or incident.owns(actor.identity):return
	if actor.seating_state in ["sitting_down","seated","standing_up"]:return
	if actor.busy_until > clock:return
	var goal: Vector3 = actor.target
	if actor.room != actor.target_room:
		var next_room: String = nav.next_room(actor.room,actor.target_room)
		var portal: Dictionary = doors.portal(actor.room,next_room)
		if portal.is_empty():return
		if flat_distance(actor.position,doors.position_of(portal))<1.5:
			if doors.request(actor.room,next_room,clock) and actor.room == room:emit("foley",{"cue":"door"})
		goal = doors.threshold(portal) if doors.passable(actor.room,next_room) else doors.approach(portal)
		if doors.passable(actor.room,next_room) and doors.crossed(portal,actor.position):
			var from: String = actor.room
			actor.room = next_room
			actor.position = doors.approach(doors.portal(next_room,from))
			actor.velocity = Vector3.ZERO
			actor.route.clear()
			actor.last_repath = -1
			return
	# Cross the threshold before accepting arrival; stopping 24 cm early can strand an NPC at the leaf.
	if flat_distance(actor.position,goal) < (0.10 if actor.room != actor.target_room else 0.24):
		if actor.room != actor.target_room:return
		if cycle.phase == "fighting":
			actor.play("argue" if sin(clock*3+actor.identity.hash()%7)>-0.5 else "stumble")
			actor.face(Vector3(0,0,1.6),delta)
		elif cycle.phase == "ghost":
			actor.play("surprised")
			actor.face(actors.ghost.position,delta)
		elif flow in ["assembling","court_gathering","courtroom"]:
			actor.play("read" if actor.identity == "byakoron" and flow == "courtroom" else "idle")
			actor.face(Vector3(0,0,2.8) if actor.identity == "byakoron" else actors.byakoron.position,delta)
		else:
			var role_owner := {"research":"budho","planning":"hijibijbij","execution":"udo","quality":"kakkeshwar"}
			var animation := {"budho":"read","udo":"type","hijibijbij":"sort","kakkeshwar":"write"}
			actor.play(actor.ambient_action if actor.ambient_action != "" else animation.get(actor.identity,"idle") if flow == "working" and role_owner.get(current_role,"") == actor.identity else "idle")
			actor.face(actor.position+Vector3(0,0,1 if actor.identity in ["byakoron","old_man"] else -1),delta)
		return
	if actor.route.is_empty() or clock-actor.last_repath > 2.5:
		actor.route = nav.path(actor.room,actor.position,goal)
		actor.last_repath = clock
	if actor.route.is_empty():return
	if flat_distance(actor.progress_at,actor.position)>0.2:
		actor.progress_at = actor.position
		actor.progress_clock = clock
	elif clock-actor.progress_clock>6.0:
		var safe_id: Vector2i = nav.nearest(actor.room,actor.position)
		var safe_at: Vector2 = nav.grids[actor.room].get_point_position(safe_id)
		actor.position.x = safe_at.x
		actor.position.z = safe_at.y
		actor.route.clear()
		actor.last_repath = -1
		actor.progress_clock = clock
		return
	while not actor.route.is_empty() and flat_distance(actor.position,actor.route[0])<0.18:actor.route.pop_front()
	if actor.route.is_empty():return
	var next: Vector3 = actor.route[0]
	var direction := Vector3(next.x-actor.position.x,0,next.z-actor.position.z).normalized()
	var movement := direction*minf(actor.speed*delta,flat_distance(actor.position,next))
	for other_id: String in actors:
		var other: BureauActor = actors[other_id]
		if other == actor or other.room != actor.room or other_id in ["ghost","owl"]:continue
		var away := actor.position-other.position
		if away.length()>0.02 and away.length()<0.46:movement += away.normalized()*delta*0.22
	var position_next: Vector3 = nav.step(actor.room,actor.position,movement)
	if actor.room == room and actor.identity not in ["brahmadaitya","mecho_bhoot"]:
		actor.velocity = (position_next-actor.position)/maxf(delta,0.001)
		actor.vertical_speed = -0.5 if actor.is_on_floor() else actor.vertical_speed-9.8*delta
		actor.velocity.y = actor.vertical_speed
		actor.move_and_slide()
	else:
		actor.position = position_next
		actor.position.y = 0.28+sin(clock*1.2+actor.identity.hash()%7)*0.12 if actor.identity in ["brahmadaitya","mecho_bhoot"] else 0.0
	actor.face(next,delta)
	actor.play("carry" if actor.carrying else "walk")
	if actor.animator:actor.animator.speed_scale = actor.speed/2.1

func walk_to(destination: String) -> void:
	if not rooms.has(destination):return
	seats.stand(actors.nyara,clock)
	walking_to = destination
	player_route.clear()
	player_repath = -1.0
	if room == "corridor":
		if nav.next_room(room,destination) == "upper_hall":prepare_stair_route(true)
		elif actors.nyara.position.y>0.25:prepare_stair_route(false)

func walk_direction() -> Vector3:
	if not stair_route.is_empty():
		var player: BureauActor = actors.nyara
		while not stair_route.is_empty() and flat_distance(player.position,stair_route[0])<0.14 and absf(player.position.y-stair_route[0].y)<0.25:stair_route.pop_front()
		if not stair_route.is_empty():return Vector3(stair_route[0].x-player.position.x,0,stair_route[0].z-player.position.z).normalized()
	if walking_to == room:
		walking_to = ""
		return Vector3.ZERO
	var next_room: String = nav.next_room(room,walking_to)
	var portal: Dictionary = doors.portal(room,next_room)
	if portal.is_empty():
		walking_to = ""
		return Vector3.ZERO
	var actor: BureauActor = actors.nyara
	if actor.position.distance_to(doors.position_of(portal))<1.5:
		if doors.request(room,next_room,clock):emit("foley",{"cue":"door"})
	var goal: Vector3 = doors.threshold(portal) if doors.passable(room,next_room) else doors.approach(portal)
	if player_route.is_empty() or clock-player_repath>0.6:
		player_route = nav.path(room,actor.position,goal)
		player_repath = clock
	while not player_route.is_empty() and flat_distance(actor.position,player_route[0])<0.12:player_route.pop_front()
	return Vector3(player_route[0].x-actor.position.x,0,player_route[0].z-actor.position.z).normalized() if not player_route.is_empty() else Vector3.ZERO

func begin_crossing(next: String) -> void:
	if transition_to != "" or clock<crossing_until:return
	transition_from = room
	transition_to = next
	transition_at = clock+0.13
	moving_keys.clear()
	actors.nyara.velocity = Vector3.ZERO
	hang_up()
	emit("transition",{"from":room,"to":next})

func update_player(delta: float) -> void:
	if incident.scene != "" or brawl.stage:return
	var actor: BureauActor = actors.nyara
	if actor.seating_state in ["sitting_down","seated","standing_up"]:
		if moving_keys.get("w",false) or moving_keys.get("s",false) or moving_keys.get("a",false) or moving_keys.get("d",false):seats.stand(actor,clock)
		return
	if blocked or transition_to != "":
		actor.velocity = actor.velocity.move_toward(Vector3.ZERO,delta*12)
		if actor.busy_until <= clock:actor.play("idle")
		return
	var input := Vector3(float(moving_keys.get("d",false))-float(moving_keys.get("a",false)),0,float(moving_keys.get("s",false))-float(moving_keys.get("w",false)))
	input = input.rotated(Vector3.UP,yaw)
	if walking_to != "":input = walk_direction()
	if actor.seating_state == "approaching":
		if player_route.is_empty() or clock-player_repath>0.6:
			player_route = nav.path(room,actor.position,actor.target)
			player_repath = clock
		while not player_route.is_empty() and flat_distance(actor.position,player_route[0])<0.1:player_route.pop_front()
		input = Vector3(player_route[0].x-actor.position.x,0,player_route[0].z-actor.position.z).normalized() if not player_route.is_empty() else Vector3.ZERO
	var sprinting: bool = moving_keys.get("shift",false)
	var speed := 5.5 if sprinting else 3.2
	# A steady pace on the narrow upper landing prevents overshooting stair turns.
	if not stair_route.is_empty():speed = minf(speed,2.5)
	var desired := input.normalized()*speed
	actor.velocity = actor.velocity.move_toward(desired,delta*(13 if input.length_squared()>0 else 18))
	if walking_to != "" and not player_route.is_empty():
		var remaining: Vector3 = player_route[0]-actor.position
		if actor.velocity.length()*delta>remaining.length():actor.velocity = remaining/maxf(delta,0.001)
	var previous: Vector3 = actor.position
	var allowed: Vector3 = nav.step(room,actor.position,actor.velocity*delta)
	actor.velocity = (allowed-actor.position)/maxf(delta,0.001)
	actor.vertical_speed = -0.5 if actor.is_on_floor() else actor.vertical_speed-9.8*delta
	actor.velocity.y = actor.vertical_speed
	actor.move_and_slide()
	if actor.position.distance_to(previous)>0.005:
		actor.face(actor.position+actor.velocity,delta)
		actor.play("run" if sprinting and speed>3 else "walk")
		if actor.animator:actor.animator.speed_scale = speed/4.1 if sprinting and speed>3 else speed/2.2
	elif actor.busy_until <= clock:actor.play("idle")
	for portal: Dictionary in rooms[room].portals:
		if doors.passable(room,portal.to) and doors.crossed(portal,actor.position):
			begin_crossing(portal.to)
			break

func update_camera(delta: float) -> void:
	if incident.camera() or brawl.frame(camera):return
	var player: BureauActor = actors.nyara
	var target := player.position+Vector3(0,1.28,0)
	if enclosure.indoor or room == "terrace":
		# Keep the room framed when Nyara stands beside a wall or doorway.
		target.x = clampf(player.position.x,-2.6,2.6)
		target.z = clampf(player.position.z,-1.0,1.0)
	var offset := Vector3(sin(yaw)*zoom*cos(pitch),sin(pitch)*zoom,cos(yaw)*zoom*cos(pitch))
	var desired := target+offset
	var query := PhysicsRayQueryParameters3D.create(target,desired,1)
	var collision := get_world_3d().direct_space_state.intersect_ray(query)
	if not enclosure.indoor and room != "terrace" and not collision.is_empty():desired = collision.position+(target-collision.position).normalized()*0.24
	if not camera_ready:
		camera.position = desired
		camera_ready = true
	else:camera.position = camera.position.lerp(desired,1-exp(-delta*9))
	camera.look_at(target,Vector3.UP)
	enclosure.cutaway((camera.position-target).normalized())
	if cycle.phase == "ghost" and not reduced_motion:camera.rotation.z += sin(clock*9)*0.003

func _physics_process(delta: float) -> void:
	if actors.is_empty():return
	clock += delta
	if transition_to != "" and clock>=transition_at:
		var next: String = transition_to
		transition_to = ""
		change_room(next,true,transition_from)
	doors.tick(delta,clock,actors)
	update_player(delta)
	update_telephone(delta)
	update_flow()
	life.tick(clock)
	folklore.tick(clock,delta)
	seats.tick(delta,clock,actors)
	update_tea()
	if water_stream:water_stream.visible = clock<water_until
	var phase_change: String = cycle.advance(delta,entered and incident.scene == "" and incident.guest == "" and (flow == "working" or cycle.phase != "quiet"))
	if phase_change != "":chaos_transition(phase_change)
	brawl.animate(delta)
	for id: String in actors:
		var actor: BureauActor = actors[id]
		update_npc(actor,delta)
		if actor.visible:actor.tick_face(delta)
	incident.tick(delta)
	if cycle.phase == "returning":
		var all_home := true
		for id: String in TEAM:
			if not arrived(id):all_home = false
		if all_home:cycle.returned()
	actors.ghost.position.y = 0.35+sin(clock*1.9)*0.22
	actors.ghost.rotation.y = sin(clock*0.7)*0.25
	fog_root.visible = true
	fog_material.set_shader_parameter("amount",0.26 if cycle.phase == "ghost" else 0.025)
	if wardrobe_left:
		wardrobe_left.rotation.y = lerp_angle(wardrobe_left.rotation.y,-1.2 if archive_open else 0.0,delta*5)
		wardrobe_right.rotation.y = lerp_angle(wardrobe_right.rotation.y,1.2 if archive_open else 0.0,delta*5)
	update_visibility()
	update_camera(delta)
	frame_clock += delta
	if frame_clock>0.2:
		frame_clock = 0
		emit("snapshot",snapshot())

func update_flow() -> void:
	match flow:
		"waiting":
			if room == "reception" and not welcome_sent and actors.old_man.room == "reception":
				if actors.old_man.target.distance_to(actors.nyara.position)>1.1:destination("old_man","reception",actors.nyara.position+Vector3(-0.8,0,0))
			if not welcome_sent and actors.old_man.position.distance_to(actors.nyara.position)<1.15 and room == "reception":
				welcome_sent = true
				actors.old_man.play("talk")
				emit("welcome",{})
		"handoff":
			if clock>=flow_until:
				flow = "carrying"
				actors.old_man.carrying = true
				destination("old_man","directors_room",Vector3(-2.65,0,-1.8))
				destination("byakoron","directors_room",Vector3(-2.15,0,-1.8))
				emit("letter_taken",{"id":commission_id})
		"carrying":
			if arrived("old_man") and arrived("byakoron"):
				flow = "director_received"
				flow_until = clock+0.8
				actors.old_man.play("pass")
				actors.byakoron.play("receive")
				actors.old_man.carrying = false
				actors.byakoron.carrying = true
				actors.old_man.busy_until = flow_until
				actors.byakoron.busy_until = flow_until
				emit("letter_delivered",{"id":commission_id})
		"director_received":
			if clock>=flow_until:
				flow = "phone"
				flow_until = clock+2.8
				actors.byakoron.play("phone")
				actors.byakoron.busy_until = flow_until
				emit("telephone",{"id":commission_id})
		"phone":
			if clock>=flow_until:
				flow = "assembling"
				for id: String in TEAM:destination(id,"directors_room",ASSEMBLY[id])
		"assembling":
			var all_present := true
			for id: String in TEAM:
				if not arrived(id):all_present = false
			if all_present and not arrived_sent:
				arrived_sent = true
				emit("team_assembled",{"id":commission_id})
		"working":
			if settling_team:
				var all_home := true
				for id: String in TEAM:
					if not arrived(id):all_home = false
				settling_team = not all_home
			if completed and incident.scene == "" and cycle.phase == "quiet":begin_court()
		"court_gathering":
			var all_present := true
			for id: String in TEAM+["old_man","byakoron","cat"]:
				if not arrived(id):all_present = false
			if all_present:
				flow = "courtroom"
				emit("court_ready",{"id":commission_id})
		"paid":
			if clock>=flow_until:
				flow = "waiting"
				commission_id = ""
				completed = false
				arrived_sent = false
				welcome_sent = false
				for id: String in HOME:
					if id != "owl":destination(id,HOME[id],DESK[id])

func begin_court() -> void:
	flow = "court_gathering"
	for id: String in TEAM+["old_man","byakoron","cat"]:destination(id,"directors_room",ASSEMBLY[id])
	actors.byakoron.carrying = true
	emit("court_gathering",{"id":commission_id})

func chaos_transition(next: String) -> void:
	match next:
		"gathering":
			var index := 0
			for id: String in TEAM+["old_man","byakoron","cat"]:
				var angle := index*TAU/7
				destination(id,"main_hall",Vector3(cos(angle)*1.85,0,1.6+sin(angle)*0.8))
				index += 1
			emit("chaos_gathering",{})
		"fighting":
			brawl.begin()
			emit("chaos",{"duration":cycle.fight_duration})
		"ghost":
			brawl.warning_entrance()
			actors.ghost.room = room
			actors.ghost.position = Vector3(0,0.4,1)
			actors.ghost.play("argue")
			emit("ghost",{})
		"returning":
			brawl.finish()
			for id: String in HOME:
				if id != "owl":destination(id,HOME[id],DESK[id])
			emit("back_to_work",{})

func update_visibility() -> void:
	for id: String in actors:
		var actor: BureauActor = actors[id]
		var visible_here := actor.room == room
		if id == "ghost":visible_here = cycle.phase == "ghost"
		if id == "owl":visible_here = room == "directors_room" and flow in ["court_gathering","courtroom","paid"]
		if actor.visible != visible_here:actor.visible = visible_here
		var layer := 2 if visible_here else 0
		var mask := 1 if visible_here and actor.seating_state not in ["sitting_down","seated","standing_up"] and id not in ["brahmadaitya","mecho_bhoot"] else 0
		if actor.collision_layer != layer:actor.collision_layer = layer
		if actor.collision_mask != mask:actor.collision_mask = mask
		# Offscreen people keep their navigation/state, but do not evaluate skeletons or faces.
		var mode := Node.PROCESS_MODE_INHERIT if visible_here else Node.PROCESS_MODE_DISABLED
		if actor.process_mode != mode:actor.process_mode = mode

func context() -> String:
	if incident.scene != "":return ""
	if actors.nyara.seat_id != "":return "stand"
	if actors.nyara.tea_cup and actors.nyara.tea_cup.visible:return "drink_tea"
	for portal: Dictionary in rooms[room].portals:
		if actors.nyara.position.distance_to(doors.position_of(portal))<1.3:return "door:"+portal.to
	if room == "accounting" and actors.nyara.position.distance_to(Vector3(-3.2,0,-1.9)) < 1.25:return "wardrobe"
	if room == "corridor":
		if actors.nyara.position.y>3.0 and actors.nyara.position.z>1.5:return "stairs_down"
		if actors.nyara.position.distance_to(Vector3(-5.0,0,0.4))<1.1:return "directory"
		if actors.nyara.position.distance_to(Vector3(-5.0,0,2.2))<1.1:return "hall_lamp"
	if phone_root and actors.nyara.position.distance_to(Vector3(phone_root.position.x,0,phone_root.position.z))<1.65:return "telephone"
	if room == "tea_stall" and flat_distance(actors.nyara.position,Vector3(-0.4,0,0.6))<1.8:return "tea"
	if room == "washroom":
		if flat_distance(actors.nyara.position,Vector3(-3.35,0,-0.35))<1.35:return "wash_hands"
		if flat_distance(actors.nyara.position,Vector3(2.4,0,-0.85))<1.35:return "flush"
	var best_seat := ""
	var occupied_seat := ""
	var seat_gap := 1.05
	for id: String in seats.seats:
		if seats.seats[id].room != room:continue
		var distance: float = flat_distance(actors.nyara.position,seats.approach(id))
		if distance<1.05 and not seats.available(id,"nyara"):occupied_seat = id
		if distance<seat_gap and seats.available(id,"nyara"):best_seat = id;seat_gap = distance
	if best_seat != "":return "seat:"+best_seat
	if occupied_seat != "":return "seat:"+occupied_seat
	for id: String in CAST:
		if id in ["nyara","ghost","owl","tea_seller","nalin","charu"]:continue
		if actors[id].room == room and actors[id].position.distance_to(actors.nyara.position)<1.7:return id
	return ""

func context_label() -> String:
	var target := context()
	if target.begins_with("door:"):
		var to := target.trim_prefix("door:")
		return ("Close door · " if doors.opened(room,to) else "Open door · ")+rooms[to].label
	match target:
		"stand":return "Stand up"
		"drink_tea":return "Drink your tea"
		"tea":return "Collect your tea" if tea_state == "on_counter" else "Order a cup of tea"
		"telephone":return "Use the telephone"
		"directory":return "Read the hall directory"
		"hall_lamp":return "Extinguish the hall lamp" if hall_lamp_on else "Light the hall lamp"
		"stairs_down":return "Walk downstairs"
		"wash_hands":return "Wash your hands"
		"flush":return "Pull the cistern chain"
	if target.begins_with("seat:"):
		var id := target.trim_prefix("seat:")
		return ("Sit on " if seats.available(id,"nyara") else "Occupied · ")+seats.seats[id].label
	return ""

func interact() -> void:
	if blocked or incident.scene != "" or brawl.stage:return
	if context() == "mecho_bhoot" and incident.state == "offered":
		incident.summon("mecho_bhoot")
		return
	if context() == "brahmadaitya" and incident.guest == "brahmadaitya":
		incident.cue("witness")
		return
	var target := context()
	if target == "stand":seats.stand(actors.nyara,clock)
	elif target == "stairs_down":
		walking_to = "corridor"
		prepare_stair_route(false)
	elif target in ["wash_hands","flush"]:
		water_until = clock+3.5
		actors.nyara.play("type" if target == "wash_hands" else "pickup")
		actors.nyara.busy_until = clock+2.0
		emit("foley",{"cue":"kettle"})
	elif target == "drink_tea":
		actors.nyara.seated_action = "phone"
		actors.nyara.play("phone")
		actors.nyara.busy_until = clock+1.8
		tea_drink_until = clock+1.8
		tea_state = "drinking"
	elif target == "tea":
		if tea_state == "serving":return
		if tea_state == "on_counter":give_tea();return
		tea_state = "serving"
		tea_service_until = clock+3.0
		actors.tea_seller.play("pass")
		actors.tea_seller.busy_until = clock+3.0
		actors.tea_seller.tea_cup.visible = true
		emit("tea_ordered",{})
	elif target.begins_with("seat:"):
		walking_to = ""
		if not seats.request(actors.nyara,target.trim_prefix("seat:"),clock):emit("notice",{"message":"That seat is occupied. There is another place nearby."})
	elif target.begins_with("door:"):
		walking_to = ""
		var to := target.trim_prefix("door:")
		if doors.toggle(room,to,clock,actors):emit("foley",{"cue":"door"})
		else:emit("notice",{"message":"Stand clear of the threshold before closing the door."})
	elif target == "telephone":
		if flow == "phone" and room == "directors_room":
			emit("notice",{"message":"Byakoron is summoning the officers. The line is busy."})
		else:
			phone_state = "picked"
			walking_to = ""
			actors.nyara.play("phone")
			actors.nyara.busy_until = clock+1.0
			emit("phone_picked",{})
			emit("foley",{"cue":"drop"})
	elif target == "directory":emit("directory",{})
	elif target == "hall_lamp":
		hall_lamp_on = not hall_lamp_on
		ceiling_practical.light_energy = 0.35 if hall_lamp_on else 0.0
		emit("foley",{"cue":"drop"})
	elif target == "wardrobe":
		archive_open = true
		emit("wardrobe",{})
	elif target != "":
		actors[target].busy_until = clock+2.5
		actors[target].play("talk")
		emit("interact",{"target":target})

func update_tea() -> void:
	if tea_state == "serving" and clock>=tea_service_until:
		actors.tea_seller.tea_cup.visible = false
		if room == "tea_stall" and flat_distance(actors.nyara.position,Vector3(-0.4,0,0.6))<2.0:give_tea()
		else:tea_state = "on_counter"
	if tea_state == "drinking" and clock>=tea_drink_until:
		actors.nyara.tea_cup.visible = false
		actors.nyara.seated_action = "sit"
		tea_state = "idle"
		emit("foley",{"cue":"drop"})

func give_tea() -> void:
	tea_servings += 1
	tea_state = "ready"
	actors.nyara.tea_cup.visible = true
	actors.nyara.play("receive")
	actors.nyara.busy_until = clock+0.8
	emit("tea_served",{})

func snapshot() -> Dictionary:
	var visible_actors: Array = []
	for id: String in actors:
		var actor: BureauActor = actors[id]
		visible_actors.append({"id":id,"room":actor.room,"x":actor.position.x,"y":actor.position.y,"z":actor.position.z,"action":actor.action,"carrying":actor.carrying,"seat":actor.seat_id,"seating":actor.seating_state})
	return {"incident":{"scene":incident.scene,"state":incident.state,"guest":incident.guest,"can_report":incident.can_report(),"missed":incident.missed,"force":incident.force,"elapsed":clock-incident.began},"room":room,"floor":rooms[room].get("floor",1),"indoor":enclosure.indoor,"street_visible":neighbourhood.visible,"folklore_actions":folklore.actions,"flow":flow,"chaos":cycle.phase,"next_chaos":maxf(0,cycle.next_start-cycle.clock),"context":context(),"context_label":context_label(),"walking_to":walking_to,"doors":doors.snapshot(room),"phone":{"state":phone_state,"callee":phone_callee},"hall_lamp":hall_lamp_on,"actors":visible_actors,"time":clock,"tea":{"state":tea_state,"servings":tea_servings},"background_people":neighbourhood.crowd.size(),"player":{"x":actors.nyara.position.x,"y":actors.nyara.position.y,"z":actors.nyara.position.z}}

func emit(event: String,data: Dictionary) -> void:
	if OS.has_feature("web") and viewport_window:
		viewport_window.bureauEmit(JSON.stringify({"event":event,"data":data}))
	elif event != "snapshot":print("BUREAU_EVENT ",event," ",JSON.stringify(data))

func _unhandled_input(event: InputEvent) -> void:
	if brawl.stage:return
	if incident.scene != "":
		if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:incident.stroke(event.relative.length())
		return
	if event is InputEventKey:
		var key := OS.get_keycode_string(event.physical_keycode).to_lower()
		if key in ["w","a","s","d","shift"]:
			moving_keys[key] = event.pressed
			if event.pressed:
				walking_to = ""
				follow_courier = false
				if actors.nyara.seat_id != "":seats.stand(actors.nyara,clock)
		if event.pressed and not event.echo and key == "e":interact()
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_RIGHT:mouse_down = event.pressed
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_UP:zoom = maxf(3.6,zoom-0.45)
		if event.pressed and event.button_index == MOUSE_BUTTON_WHEEL_DOWN:zoom = minf(9,zoom+0.45)
	if event is InputEventMouseMotion and mouse_down:
		yaw -= event.relative.x*0.006
		pitch = clampf(pitch+event.relative.y*0.003,0.18,0.95)
