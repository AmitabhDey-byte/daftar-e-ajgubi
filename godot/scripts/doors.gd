extends RefCounted
class_name BureauDoors

var rooms: Dictionary
var states: Dictionary = {}
var views: Dictionary = {}
var scene: PackedScene

func _init(data: Dictionary) -> void:
	rooms = data
	scene = load("res://assets/props/office-door.glb")
	for from: String in rooms:
		for portal: Dictionary in rooms[from].portals:
			states[key(from,portal.to)] = {"open":false,"angle":0.0,"until":0.0}

func key(from: String,to: String) -> String:
	var pair: Array[String] = [from,to]
	pair.sort()
	return pair[0]+"/"+pair[1]

func portal(from: String,to: String) -> Dictionary:
	for candidate: Dictionary in rooms[from].portals:
		if candidate.to == to:return candidate
	return {}

func position_of(value: Dictionary) -> Vector3:return Vector3(value.at[0],float(value.get("level",0)),value.at[1])
func inward(value: Dictionary) -> Vector3:return Vector3(0,0,1).rotated(Vector3.UP,value.yaw)
func approach(value: Dictionary) -> Vector3:return position_of(value)+inward(value)*float(value.get("clearance",0.9))
func threshold(value: Dictionary) -> Vector3:return position_of(value)-inward(value)*0.28

func opened(from: String,to: String) -> bool:return states[key(from,to)].open
func passable(from: String,to: String) -> bool:return absf(states[key(from,to)].angle)>1.15

func request(from: String,to: String,now: float) -> bool:
	var state: Dictionary = states[key(from,to)]
	var changed: bool = not state.open
	state.open = true
	state.until = now+7.0
	return changed

func occupied(connection: String,actors: Dictionary,clearance: float = 1.15) -> bool:
	var pair: PackedStringArray = connection.split("/")
	for actor: BureauActor in actors.values():
		if actor.room not in pair or actor.identity in ["owl","ghost"]:continue
		var other: String = pair[1] if pair[0] == actor.room else pair[0]
		var value := portal(actor.room,other)
		var offset: Vector3 = actor.position-position_of(value)
		if absf(offset.y)<1.0 and absf(offset.dot(inward(value)))<clearance and absf(offset.dot(inward(value).cross(Vector3.UP)))<0.95:return true
	return false

func toggle(from: String,to: String,now: float,actors: Dictionary) -> bool:
	var connection := key(from,to)
	if not states[connection].open:
		request(from,to,now)
		return true
	if occupied(connection,actors,0.5):return false
	states[connection].open = false
	return true

func crossed(value: Dictionary,point: Vector3) -> bool:
	var offset := point-position_of(value)
	return absf(offset.y)<0.55 and offset.dot(inward(value)) < -0.08 and offset.dot(inward(value)) > -0.65 and absf(offset.dot(inward(value).cross(Vector3.UP)))<float(value.get("width",1.5))*0.5-0.16

func tick(delta: float,now: float,actors: Dictionary) -> void:
	for connection: String in states:
		var state: Dictionary = states[connection]
		if state.open and now>state.until and not occupied(connection,actors):state.open = false
		state.angle = move_toward(state.angle,-1.48 if state.open else 0.0,delta*5.0)
	for to: String in views:
		var view: Dictionary = views[to]
		if not is_instance_valid(view.hinge):continue
		var angle: float = states[view.key].angle
		if view.hinge.rotation.y != angle:view.hinge.rotation.y = angle
		var passable_now := absf(angle)>1.15
		if view.collider.disabled != passable_now:view.collider.set_deferred("disabled",passable_now)

func build(parent: Node3D,from: String) -> void:
	views.clear()
	for value: Dictionary in rooms[from].portals:
		var root: Node3D = scene.instantiate()
		parent.add_child(root)
		root.name = "DoorTo_"+value.to
		root.position = position_of(value)
		root.rotation.y = value.yaw
		root.scale.x = float(value.get("width",1.5))/1.5
		var hinge: Node3D = root.find_child("DoorHinge",true,false)
		var body := StaticBody3D.new()
		root.add_child(body)
		var collision := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(1.5,2.9,0.15)
		collision.shape = box
		collision.position.y = 1.45
		body.add_child(collision)
		var plaque := MeshInstance3D.new()
		var plate := BoxMesh.new()
		plate.size = Vector3(1.65,0.28,0.04)
		plaque.mesh = plate
		plaque.position = Vector3(0,3.28,0.05)
		var material := StandardMaterial3D.new()
		material.albedo_color = Color("594627")
		material.roughness = 0.8
		plaque.material_override = material
		root.add_child(plaque)
		var label := Label3D.new()
		label.text = {"street":"BHOOTNATH LANE","reception":"RECEPTION","corridor":"OFFICE CORRIDOR","main_hall":"MAIN HALL · UDO","accounting":"ACCOUNTS","archive":"RECORDS ARCHIVE","directors_room":"BYAKORON SINGH · B.A.","side_lane":"SIDE LANE","tea_stall":"TEA STALL","upper_hall":"UPPER FLOOR","washroom":"WASHROOM","terrace":"ROOF TERRACE"}[value.to]
		label.font_size = 26
		label.pixel_size = 0.003
		label.modulate = Color("e6d4a9")
		label.outline_size = 0
		label.position = Vector3(0,3.28,0.081)
		root.add_child(label)
		views[value.to] = {"hinge":hinge,"collider":collision,"key":key(from,value.to)}
		hinge.rotation.y = states[key(from,value.to)].angle

func snapshot(from: String) -> Array:
	var result: Array = []
	for value: Dictionary in rooms[from].portals:
		var state: Dictionary = states[key(from,value.to)]
		result.append({"to":value.to,"open":state.open,"x":value.at[0],"z":value.at[1],"angle":state.angle})
	return result
