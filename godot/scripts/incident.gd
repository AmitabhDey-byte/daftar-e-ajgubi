extends RefCounted
# Optional encounters share the bureau clock and never move a working officer off his route.
const Actor = preload("res://scripts/actor.gd")
const ROOF := Vector3(-3.55,0.035,-2.86)
const STAGE := Vector3(96,0,0)
const DURATION := 16.0
var world: Node
var state := ""
var guest := ""
var visits := 0
var missed := false
var pending_witness := false
var punishment_seen := false
var scene := ""
var began := 0.0
var seen := false
var terrace_index := -1
var terrace_at := 0.0
var blushing: Array[Node3D] = []
var blush: StandardMaterial3D
var stage: Node3D
var papers: Array[Node3D] = []
var crown: Array[Node3D] = []
var demon: BureauActor
var udo: BureauActor
var flash: OmniLight3D
var force := 0.0
var spin := 0.0
var coins: Array[Node3D] = []
var delivered_at := -10.0
var roof_lamp: OmniLight3D
var third_eye: OmniLight3D
var hidden_door: Node3D
var saved_speed := 2.1

func _init(bureau: Node) -> void:
	world = bureau
	saved_speed = world.actors.udo.speed
	blush = StandardMaterial3D.new()
	blush.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	blush.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var lady: BureauActor = world.actors.charu
	var attach := BoneAttachment3D.new()
	attach.bone_idx = lady.skeleton.find_bone("head")
	lady.skeleton.add_child(attach)
	# Paint follows the animated head, including the shy tilt.
	var rest := lady.skeleton.get_bone_global_rest(attach.bone_idx)
	for s in [-1,1]:
		var cheek := MeshInstance3D.new()
		var mesh := SphereMesh.new()
		mesh.radius = .065
		mesh.height = .071
		cheek.mesh = mesh
		cheek.material_override = blush
		attach.add_child(cheek)
		cheek.transform = rest.affine_inverse()*Transform3D(Basis.IDENTITY,Vector3(s*.148,1.672,.24))
		cheek.visible = false
		blushing.append(cheek)
	roof_lamp = lamp(world,ROOF+Vector3(0,2.52,-1.32),"ffce98",1.65)
	roof_lamp.visible = false

func lamp(parent: Node,at: Vector3,tint: String,power: float) -> OmniLight3D:
	var light := OmniLight3D.new()
	parent.add_child(light)
	light.position = at
	light.light_color = Color(tint)
	light.light_energy = power
	light.omni_range = 5
	return light

func cue(which: String) -> void:
	world.emit("incident",{"cue":which})

func start(value: String) -> void:
	release_guest()
	state = value
	world.actors.udo.speed = saved_speed*1.38 if state == "paid" else saved_speed
	visits = 0
	missed = false
	punishment_seen = false
	pending_witness = world.room == "washroom" and can_report()

func can_report() -> bool:
	return not punishment_seen and state in ["offered","paid","reported"]

func can_start_encounter() -> bool:
	return scene == "" and world.transition_to == "" and world.cycle.phase not in ["fighting","ghost"]

func owns(id: String) -> bool:
	return id in ["nalin","charu"] or id == guest

func enter_room() -> void:
	release_guest()
	roof_lamp.visible = world.room == "terrace"
	missed = false
	pending_witness = false
	if world.room != "washroom" or not can_report():return
	if not can_start_encounter():
		pending_witness = true
		return
	roll_witness()

func roll_witness() -> void:
	visits += 1
	if state != "reported" and visits < 3 and randf() >= .58:
		missed = true
		return
	summon("brahmadaitya")

func summon(id: String) -> void:
	if not can_start_encounter():return
	if id == "mecho_bhoot" and (state != "offered" or world.cycle.phase != "quiet"):return
	release_guest()
	guest = id
	var a: BureauActor = world.actors[id]
	world.folklore.actions.erase(id)
	world.folklore.props[id].visible = false
	world.life.states.erase(id)
	var nyara: BureauActor = world.actors.nyara
	world.walking_to = ""
	world.stair_route.clear()
	world.follow_courier = false
	var target := nyara.position+Vector3(-1.2,0,-.75).rotated(Vector3.UP,world.yaw)
	if not world.nav.walkable(world.room,target):
		target = nyara.position+Vector3(1.12,0,-.45)
		if not world.nav.walkable(world.room,target):target = nyara.position+Vector3(-.7,0,.52)
	if id == "brahmadaitya":
		target = Vector3(3.22,0,1.04)
		hidden_door = world.set_root.get_node_or_null("DoorTo_upper_hall")
		if hidden_door:hidden_door.visible = false
	a.room = world.room
	a.position = target
	a.target_room = a.room
	a.target = target
	a.route.clear()
	a.busy_until = world.clock
	a.play("talk")
	nyara.face(a.position,1)
	cue("courier" if id == "mecho_bhoot" else "witness")

func release_guest() -> void:
	if guest == "":return
	var a: BureauActor = world.actors[guest]
	if is_instance_valid(hidden_door):hidden_door.visible = true
	hidden_door = null
	world.camera_ready = false
	a.room = "corridor"
	a.position = Vector3(-2.3,0.3,1.5)
	a.target_room = a.room
	a.target = a.position
	a.busy_until = 0
	a.route.clear()
	world.life.states.erase(guest)
	world.folklore.next_at[guest] = world.clock+9
	guest = ""
	for coin in coins:coin.queue_free()
	coins.clear()

func resolve(choice: String) -> void:
	if choice == "pay" and state == "offered":
		state = "paid"
		world.actors.udo.speed = saved_speed*1.38
		delivered_at = world.clock
		if guest == "mecho_bhoot":
			world.actors.mecho_bhoot.play("receive")
			world.actors.nyara.play("pass")
			world.actors.nyara.busy_until = world.clock+.95
			for i in range(2):
				var coin := MeshInstance3D.new()
				var disc := CylinderMesh.new()
				disc.top_radius = .074
				disc.bottom_radius = .074
				disc.height = .019
				coin.mesh = disc
				var gold := StandardMaterial3D.new()
				gold.albedo_color = Color("ffca56")
				gold.emission_enabled = true
				gold.emission = Color("c88130")
				coin.material_override = gold
				world.add_child(coin)
				coins.append(coin)
	elif choice == "report" and can_report() and guest == "brahmadaitya":
		state = "reported"
		punishment_seen = true
		world.actors.udo.speed = saved_speed
		scene = "confession"
		began = world.clock
		world.actors.nyara.play("talk")
		world.actors.brahmadaitya.play("argue")
		cue("confessed")

func tick(delta: float) -> void:
	if pending_witness and world.room == "washroom" and can_report() and can_start_encounter():
		pending_witness = false
		roll_witness()
	var t: float = world.clock-began
	var player: BureauActor = world.actors.nyara
	if guest != "":
		var a: BureauActor = world.actors[guest]
		a.face(player.position,delta)
		a.position.y = player.position.y+.17+.09*sin(world.clock*2)
		if scene == "confession":
			a.position.y += 2*maxf(0,t-3.6)**2
			if t>=4.6:
				release_guest()
				begin_punishment()
				return
		elif not coins.is_empty():
			var elapsed: float = world.clock-delivered_at
			for i in range(2):
				var f := clampf(elapsed-i*.23,0,1)
				coins[i].position = player.position.lerp(a.position,f)+Vector3(.11*i,1.12+.74*sin(PI*f),.2)
				coins[i].rotation.x = 1.2+elapsed*8
			if elapsed>=1.3:
				release_guest()
				cue("delivered")
		elif guest != "brahmadaitya" and world.flat_distance(a.position,player.position)>2.7:
			release_guest()
			cue("dismiss")
	if world.room == "terrace":terrace(t,delta)
	if scene == "punishment":punish(t,delta)
	var worker: BureauActor = world.actors.udo
	if state == "paid" and worker.action in ["write","type","sort","read"] and worker.animator:
		worker.animator.speed_scale = 1.75
	elif state != "paid" and worker.animator and worker.animator.speed_scale == 1.75:
		worker.animator.speed_scale = 1.0

func terrace_beat(index: int) -> void:
	if scene != "caught" or index<0 or index>4 or index<=terrace_index:return
	terrace_index = index
	terrace_at = world.clock

func end_terrace() -> void:
	if scene != "caught":return
	end_scene()
	cue("terrace_end")

func expression(actor: BureauActor,key: String,weight: float) -> void:
	for item: Array in actor.face_targets:
		if item[2] == key:item[0].set_blend_shape_value(item[1],weight)

func terrace(t: float,delta: float) -> void:
	var p: Vector3 = world.actors.nyara.position
	var man: BureauActor = world.actors.nalin
	var lady: BureauActor = world.actors.charu
	if not seen and can_start_encounter() and p.z < -2.18 and p.distance_to(ROOF)<3.35 and not world.blocked:
		seen = true
		terrace_index = -1
		scene = "kiss"
		began = world.clock
		t = 0
		world.actors.nyara.face(ROOF,1)
		world.actors.nyara.play("idle")
		cue("dismiss")
	if scene == "kiss" and t>=1.65:
		scene = "caught"
		cue("caught")
	var caught := seen and scene != "kiss"
	var startled := maxf(0,t-1.65)
	var f := smoothstep(0.0,.49,startled) if caught else 0.0
	var hop := sin(f*PI)*.31 if not world.reduced_motion else 0.0
	man.position = ROOF+Vector3(-.375-.44*f,hop,-.045)
	lady.position = ROOF+Vector3(.375+.27*f,0,.04)
	man.rotation.y = lerp_angle(PI*.5,2.68,f)
	lady.rotation.y = lerp_angle(-PI*.5,-2.77,f)
	man.model.rotation.x = .071*(1-f)
	lady.model.rotation.x = .07*(1-f)
	lady.model.rotation.z = -.065*f
	if not caught:
		for actor: BureauActor in [man,lady]:
			actor.play("read" if actor == man else "idle")
			for item: Array in actor.face_targets:
				if item[2] == "Blink":item[0].set_blend_shape_value(item[1],.99)
	else:
		for cheek in blushing:cheek.visible = true
		if scene != "caught":
			man.play("nervous")
			lady.play("idle")
			return
		var beat := maxi(0,terrace_index)
		var pause: float = world.clock-terrace_at if terrace_index>=0 else startled
		var man_turn := 0.0
		var lady_turn := 0.0
		var man_pose: String = ["surprised","confused","nervous","look_at","shrug"][beat]
		var lady_pose: String = ["nervous","talk","idle","talk","look_at"][beat]
		# The listeners glance at each other. Nalin checks the tank over his shoulder.
		if beat in [1,3]:man_turn = -.54
		if beat in [0,2,4]:lady_turn = .48
		if beat == 0 and pause>.75:man_pose = "point" if pause<2.4 else "nervous"
		if beat == 2 and pause>.55:man_pose = "shrug"
		if beat == 3:
			lady.position.x -= .24*smoothstep(0.4,1.5,pause)
			lady_turn = .68
			if pause>1.6:lady_pose = "point"
		if beat == 4:
			man_turn = .46*smoothstep(0.4,1.4,pause)
			if pause>1.4:man_pose = "point"
		if beat == 2:lady_pose = "idle"
		man.rotation.y += man_turn*smoothstep(0.0,.47,pause)
		lady.rotation.y += lady_turn*smoothstep(0.0,.52,pause)
		if man.busy_until<=world.clock or pause<.58:man.play(man_pose)
		if lady.busy_until<=world.clock or pause<.46:lady.play(lady_pose)
		var flinch := exp(-pause*4.8)
		man.model.rotation.z = f*(.07*flinch if beat in [0,2] else -.03)
		lady.model.rotation.z = f*(-.105 if beat in [1,3] else -.04)
		lady.model.rotation.x = f*(-.08 if beat == 3 else .018)
		expression(man,"BrowAngry",-.35*flinch if beat in [0,2,4] else 0.0)
		expression(man,"Smile",.34 if beat>=4 else .07)
		expression(lady,"Smile",.86 if beat in [1,3] else .42)
		blush.albedo_color = Color(1,.11,.19,(.29+(.19 if beat in [1,3] else .04))*f)
		if t>105.0:end_terrace()

func end_scene() -> void:
	if stage:
		stage.queue_free()
		stage = null
		papers.clear()
		crown.clear()
		cue("verdict")
	scene = ""
	world.camera_ready = false
	world.moving_keys.clear()

func camera() -> bool:
	var cam: Camera3D = world.camera
	if guest == "brahmadaitya" and world.room == "washroom":
		cam.position = Vector3(4.46,2.61,6.52)
		cam.look_at(Vector3(3.68,1.66,1.7))
		world.enclosure.cutaway(Vector3.BACK)
		return true
	if scene in ["kiss","caught"]:
		var focus: float = 0.0
		if scene == "caught" and terrace_index>=0:
			focus = -.14 if terrace_index%2 == 0 else .14
		var target := ROOF+Vector3(focus,1.31,0)
		cam.position = cam.position.lerp(ROOF+Vector3(-.18+focus,2.18,-2.83),.16) if scene == "caught" else ROOF+Vector3(-.18,2.18,-2.83)
		cam.look_at(target)
		return true
	if scene == "punishment":
		var sway := 0.0 if world.reduced_motion else sin(spin*.43)*.21
		cam.position = STAGE+Vector3(sway,2.26,6.88)
		cam.look_at(STAGE+Vector3(0,1.79,1.35))
		return true
	return false

func begin_punishment() -> void:
	scene = "punishment"
	force = 0
	spin = 0
	stage = Node3D.new()
	world.add_child(stage)
	stage.position = STAGE
	# A cut to the hall leaves the live assignment, seats and court procession untouched.
	var hall: Node3D = load("res://assets/rooms/%s.glb" % world.rooms.main_hall.asset).instantiate()
	stage.add_child(hall)
	var enclosure = world.Enclosure.new()
	enclosure.build(stage,"main_hall",world.rooms.main_hall)
	enclosure.cutaway(Vector3.BACK)
	demon = Actor.new()
	udo = Actor.new()
	for actor: BureauActor in [demon,udo]:
		stage.add_child(actor)
		actor.setup("udo" if actor == udo else "brahmadaitya","main_hall",Vector3.ZERO)
		actor.collision_layer = 0
		actor.collision_mask = 0
	var socket := BoneAttachment3D.new()
	socket.bone_idx = demon.skeleton.find_bone("head")
	demon.skeleton.add_child(socket)
	var rest := demon.skeleton.get_bone_global_rest(socket.bone_idx)
	third_eye = lamp(socket,rest.affine_inverse()*Vector3(0,2.71,.52),"ff2405",.22)
	third_eye.omni_range = .55
	demon.play("argue")
	udo.play("surprised")
	lamp(stage,Vector3(.9,3,3.4),"ffdfaa",1.53)
	lamp(stage,Vector3(-1.6,2.5,.24),"96eaed",2.25)
	flash = lamp(stage,Vector3(-.93,2.6,2.06),"ff4316",1.3)
	for i in range(19):
		var spike := MeshInstance3D.new()
		var shard := CylinderMesh.new()
		shard.top_radius = 0
		shard.bottom_radius = .106
		shard.height = .95
		shard.radial_segments = 6
		spike.mesh = shard
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("250820")
		mat.emission_enabled = true
		mat.emission = Color("9f1e0b" if i%2 else "390c26")
		spike.material_override = mat
		stage.add_child(spike)
		crown.append(spike)
	for i in range(26):
		var sheet := world.visual_box(stage,Vector3.ZERO,Vector3(.216,.009,.31),Color("ead7ae") if i%6 else Color("943925")) as MeshInstance3D
		world.visual_box(sheet,Vector3(.047,.006,.09),Vector3(.064,.008,.047),Color("9b2d21"))
		papers.append(sheet)
	began = world.clock
	cue("humbaa")
	punish(0,0)

func stroke(pixels: float) -> void:
	if scene == "punishment":force = clampf(force+minf(absf(pixels),120)*.0016,0,1)

func punish(t: float,delta: float) -> void:
	if t>=DURATION:
		end_scene()
		return
	var drop := maxf(0,t-1.6)
	var pulse := maxf(0,sin(drop*TAU*2.08))
	force = move_toward(force,0,.108*delta)
	var motion := .28 if world.reduced_motion else 1.0
	spin += delta*(2.42+force*5.5)*motion
	demon.position = Vector3(-.94,.11+.082*sin(spin),1.23)
	demon.rotation.y = .43
	demon.scale = Vector3.ONE*(1+.11*force)
	demon.tick_face(delta,true)
	flash.light_energy = .42+.57*force+motion*pulse*.31
	third_eye.light_energy = .13+.5*force+motion*pulse*.24
	var lift := minf(1,drop*3)
	udo.position = Vector3(.98+sin(spin)*.25*motion,.03+lift*motion*(.18+absf(sin(spin))*(.24+.91*force)+pulse*.157),1.71)
	udo.rotation = Vector3(.14*sin(spin),-.36+motion*lift*(sin(spin)*.6+spin*force*.24),motion*lift*sin(spin*1.9)*(.31+force*.67))
	udo.play("surprised" if drop<=0 else "stumble" if force<.52 else "argue")
	udo.tick_face(delta,true)
	for i in range(crown.size()):
		var a := lerpf(-2.06,2.06,i/18.0)
		var spike := crown[i]
		spike.rotation.z = -a
		spike.scale.y = .61+.15*sin(spin+i)+force*.47
		spike.position = demon.position+Vector3(sin(a)*.89,2.34+cos(a)*.93+.21*force,-.44)
	for i in range(papers.size()):
		var a := spin+i*2.399
		var h := fposmod(i*.712+t*(.69+force*.34),3.4)
		var r := (.36+h*.25+force*.37)
		var sheet := papers[i]
		sheet.visible = i<9+force*17 and drop>0
		sheet.position = Vector3(.93+r*cos(a),h,1.68+r*sin(a))
		sheet.rotation = Vector3(.48*sin(a),-a,a)
