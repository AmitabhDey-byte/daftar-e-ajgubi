extends RefCounted
# Stage the fight separately so Nyara can see it from any room.
const Actor = preload("res://scripts/actor.gd")
const Enclosure = preload("res://scripts/enclosure.gd")
const ORIGIN := Vector3(-96,0,0)
const PAIRS := [["udo","budho"],["hijibijbij","kakkeshwar"]]
var world: Node
var stage: Node3D
var staff: Dictionary = {}
var sheets: Array[Node3D] = []
var ghost: BureauActor
var green_light: OmniLight3D
var elapsed := 0.0
var warning := -1.0
var last_strike := -1

func _init(bureau: Node) -> void:
	world = bureau

func begin() -> void:
	stage = Node3D.new()
	stage.name = "MainHallBrawl"
	world.add_child(stage)
	stage.position = ORIGIN
	var hall: Node3D = load("res://assets/rooms/%s.glb" % world.rooms.main_hall.asset).instantiate()
	stage.add_child(hall)
	var walls := Enclosure.new()
	walls.build(stage,"main_hall",world.rooms.main_hall)
	walls.cutaway(Vector3.BACK)
	build_light(Vector3(-1.8,3.3,2.7),Color("ffe0a5"),1.78)
	build_light(Vector3(2.8,3.2,2.4),Color("abcbec"),1.47)
	green_light = build_light(Vector3(0,2.4,2.05),Color("70edbc"),0.0)
	for pair: Array in PAIRS:
		for id: String in pair:staff[id] = actor(id)
	for i in range(18):
		var paper: Node3D = world.visual_box(stage,Vector3.ZERO,Vector3(.22,.013,.31),Color("f5deb5") if i%5 else Color("7f2728"))
		sheets.append(paper)
		paper.visible = false
	elapsed = 0.0
	warning = -1.0
	last_strike = -1
	world.moving_keys.clear()
	animate(0)

func actor(id: String) -> BureauActor:
	var performer := Actor.new()
	stage.add_child(performer)
	performer.setup(id,"main_hall",Vector3.ZERO)
	performer.collision_layer = 0
	performer.collision_mask = 0
	return performer

func build_light(at: Vector3,tint: Color,power: float) -> OmniLight3D:
	var light := OmniLight3D.new()
	light.position = at
	light.light_color = tint
	light.light_energy = power
	light.omni_range = 7.5
	stage.add_child(light)
	return light

func warning_entrance() -> void:
	if not stage:return
	warning = elapsed
	ghost = actor("ghost")
	ghost.play("argue")

func face_shape(performer: BureauActor,key: String,value: float) -> void:
	for target: Array in performer.face_targets:
		if target[2] == key:target[0].set_blend_shape_value(target[1],value)

func animate(delta: float) -> void:
	if not stage:return
	elapsed += delta
	var motion := .43 if world.reduced_motion else 1.0
	var alarm := elapsed-warning if warning>=0 else -1.0
	for group in range(PAIRS.size()):
		var pair: Array = PAIRS[group]
		var tempo := elapsed+(1.43 if group else 0.0)
		var phrase := fposmod(tempo,3.4)
		var attack_side := int(tempo/3.4)%2
		var reach := sin(PI*smoothstep(.62,1.64,phrase))
		var counter := sin(PI*smoothstep(1.74,2.58,phrase))
		var scuffle := maxf(reach,counter)
		var pair_x := -2.43 if group == 0 else 2.43
		for member in range(2):
			var performer: BureauActor = staff[pair[member]]
			var side := -1.0 if member == 0 else 1.0
			var attacks := (member==attack_side and phrase<1.71) or (member!=attack_side and phrase>=1.74)
			var duck := scuffle if not attacks else 0.0
			var stride := (.62*scuffle if attacks else -.19*duck)*motion
			var shuffle := (.22*sin(tempo*3.4+member*PI)+.27*duck)*motion
			var z := (1.78 if group == 0 else 2.02)+shuffle
			var x := pair_x+side*(.84-stride)
			var heading := -side*(PI/2)-side*.26+sin(tempo*3.0)*.10
			if alarm>=0:
				var retreat := smoothstep(0,.9,alarm)
				x = pair_x+side*(.85+retreat*.25)
				z = 1.2+retreat*.15
				performer.position = Vector3(x,.13*sin(retreat*PI)*motion,z)
				performer.face(Vector3(0,1.1,2.3),delta)
				performer.model.rotation = Vector3(-retreat*.16,0,side*retreat*.09)
				performer.play("surprised" if alarm<2.6 else "nervous")
				performer.tick_face(delta)
				face_shape(performer,"MouthOpen",.48*exp(-alarm*.85))
				face_shape(performer,"BrowAngry",-.46 if alarm<2.6 else -.19)
				continue
			performer.position = Vector3(x,(.14*duck+.19*scuffle)*motion,z)
			performer.rotation.y = heading
			performer.model.rotation = Vector3((.3 if attacks else -.28)*scuffle*motion,0,side*scuffle*.26*motion)
			var pose := "point" if phrase<.65 else "argue" if scuffle>.2 and attacks else "stumble" if duck>.23 else "angry"
			performer.play(pose)
			performer.animator.speed_scale = 2.35 if pose in ["argue","stumble"] else 1.26
			performer.tick_face(delta)
			face_shape(performer,"MouthOpen",.39+.32*maxf(0,sin(tempo*17.0+member*4)))
			face_shape(performer,"BrowAngry",.88 if duck<.35 else -.54)
	if alarm>=0:
		green_light.light_energy = smoothstep(0,.9,alarm)*2.6
		ghost.position = Vector3(0,.23+smoothstep(0,.75,alarm)*.63+.12*sin(elapsed*3),2.27)
		ghost.rotation.y = .07*sin(elapsed*2)
		ghost.tick_face(delta,true)
	var strike := int((elapsed+.33)/1.7)
	if alarm<0 and strike!=last_strike:
		last_strike = strike
		if strike>0:world.emit("foley",{"cue":"clatter" if strike%2 else "paper"})
	for i in range(sheets.size()):
		var sheet: Node3D = sheets[i]
		var t := fposmod(elapsed+i*.17,2.56)
		var angle := i*2.39
		var origin := -2.25 if i%2 else 2.25
		var width := .4+t*.49*motion
		sheet.visible = (t<2.1 and elapsed>.4) if alarm<0 else alarm<.95
		var y := 1.25+t*1.85-t*t*1.13-maxf(0,alarm)*2.8
		sheet.position = Vector3(origin+cos(angle)*width,maxf(.03,y),1.76+sin(angle)*width)
		sheet.rotation = Vector3(t*4.4,angle+t*2.0,t*5.1)

func frame(camera: Camera3D) -> bool:
	if not stage:return false
	var pan := 0.0 if world.reduced_motion else .32*sin(elapsed*.8)
	camera.position = ORIGIN+Vector3(pan,3.05,8.2)
	camera.look_at(ORIGIN+Vector3(0,1.49,1.53))
	return true

func finish() -> void:
	if not stage:return
	stage.queue_free()
	stage = null
	staff.clear()
	sheets.clear()
	ghost = null
	world.camera_ready = false
	world.moving_keys.clear()
