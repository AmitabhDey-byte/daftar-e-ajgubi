extends RefCounted
class_name OfficeEnclosure

var walls: Array[Node3D] = []
var indoor := false

func build(parent: Node3D,id: String,data: Dictionary) -> void:
	walls.clear()
	indoor = not data.get("outside",false)
	if indoor:
		var shell: Node3D = load("res://assets/props/shell-%s.glb" % id).instantiate()
		parent.add_child(shell)
		for node: Node in shell.find_children("*","MeshInstance3D",true,false):walls.append(node)
	for point: Array in data.get("plants",[]):
		var plant: Node3D = load("res://assets/props/potted-plant.glb").instantiate()
		plant.position = Vector3(point[0],0,point[1])
		plant.rotation.y = point[0]*1.8+point[1]
		plant.scale = Vector3.ONE*(0.91+sin(plant.rotation.y)*0.19)
		parent.add_child(plant)

func cutaway(view: Vector3) -> void:
	for node: Node3D in walls:
		var title := String(node.name)
		if title.begins_with("Roof"):node.visible = false;continue
		var near_side := ("South" in title and view.z>0.2) or ("North" in title and view.z < -0.2) or ("East" in title and view.x>0.35) or ("West" in title and view.x < -0.35)
		node.visible = near_side if title.begins_with("Low_") else not near_side
