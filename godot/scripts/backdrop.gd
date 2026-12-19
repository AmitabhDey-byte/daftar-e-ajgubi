extends Node3D
class_name CalcuttaBackdrop

var crowd: Array[Node3D] = []
var clock := 0.0
func _ready() -> void:
	add_child(load("res://assets/props/calcutta-street.glb").instantiate())
	var body := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var floor_shape := BoxShape3D.new()
	floor_shape.size = Vector3(110,0.2,110)
	shape.shape = floor_shape
	# One continuous physics surface: the old 10 cm floor lip trapped returning walkers.
	shape.position.y = -0.1
	body.add_child(shape)
	add_child(body)
	for i in range(10):
		var id: String = ["peon","visitor","clerk","archive_assistant"][i%4]
		var person: Node3D = load("res://assets/cast/%s.glb" % id).instantiate()
		person.name = "StreetPedestrian_"+str(i)
		person.scale = Vector3.ONE*(0.84+float(i%3)*0.06)
		BureauActor.dress(person)
		add_child(person)
		var animator: AnimationPlayer = person.find_child("AnimationPlayer",true,false)
		if animator:
			var walk: String = ""
			for clip: String in animator.get_animation_list():
				if clip.get_slice("/",clip.get_slice_count("/")-1) == "walk":walk = clip
			if walk != "":animator.play(walk);animator.speed_scale = 0.6+float(i%3)*0.08
		crowd.append(person)
	for at: Vector3 in [Vector3(-9,4.4,-2),Vector3(11,4.4,-3),Vector3(-18,4.4,10),Vector3(18,4.4,10),Vector3(-7.15,2.45,13.6),Vector3(.9,2.45,13.6),Vector3(8.98,2.45,13.6)]:
		var lamp := OmniLight3D.new()
		lamp.position = at
		lamp.light_color = Color("d6a66a")
		lamp.light_energy = 0.7
		lamp.omni_range = 7
		add_child(lamp)
func _process(delta: float) -> void:
	clock += delta
	for i in range(crowd.size()):
		var phase: float = clock*(0.045+float(i%3)*0.007)+float(i)*1.9
		if i<6:
			crowd[i].position = Vector3((-1 if i%2 else 1)*(8.0+float(i%3)*0.8),-0.1,1.0+sin(phase)*7.0)
			crowd[i].rotation.y = 0.0 if cos(phase)>0 else PI
		else:
			crowd[i].position = Vector3(sin(phase)*15.0,0.0,12.1+float(i%3)*0.26)
			crowd[i].rotation.y = PI/2 if cos(phase)>0 else -PI/2
