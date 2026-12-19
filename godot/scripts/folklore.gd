extends RefCounted
class_name FolkloreActions

var bureau: Node
var props: Dictionary = {}
var actions: Dictionary = {}
var next_at := {"brahmadaitya":8.0,"mecho_bhoot":13.0}

func _init(world: Node) -> void:
	bureau = world
	for id: String in next_at:
		var group := Node3D.new()
		group.name = "FolkloreProps_"+id
		bureau.add_child(group)
		for i in range(1 if id == "brahmadaitya" else 3):
			var prop: Node3D = load("res://assets/props/ghost-%s.glb" % ("register" if id == "brahmadaitya" else "fish")).instantiate()
			group.add_child(prop)
		group.visible = false
		props[id] = group

func tick(now: float,delta: float) -> void:
	for id: String in next_at:
		if bureau.incident.owns(id):continue
		var actor: BureauActor = bureau.actors[id]
		var group: Node3D = props[id]
		if actions.has(id):
			var data: Dictionary = actions[id]
			var t: float = now-data.start
			group.visible = actor.room == bureau.room
			group.position = actor.position
			actor.position.y = 0.30+sin(now*1.7)*0.13
			if id == "brahmadaitya":
				var book: Node3D = group.get_child(0)
				book.position = Vector3(sin(t*.9)*.30,1.8+sin(t*2.1)*.13,.6)
				book.rotation = Vector3(-.25,sin(t*.8)*.35,cos(t)*.08)
				actor.play("read" if t<4 else "celebrate")
			else:
				for i in range(3):
					var fish: Node3D = group.get_child(i)
					var angle: float = t*2.6+i*TAU/3
					fish.position = Vector3(cos(angle)*.72,1.65+sin(angle*1.5)*.34,sin(angle)*.72)
					fish.rotation = Vector3(0,-angle+PI/2,sin(angle)*.23)
				actor.play("laugh")
				actor.rotation.y += delta*.5
			if now>=data.until:
				actions.erase(id)
				group.visible = false
				actor.busy_until = now
				next_at[id] = now+(18 if id == "brahmadaitya" else 15)
		elif now>=next_at[id] and actor.busy_until<=now and bureau.arrived(id):
			actions[id] = {"start":now,"until":now+7,"action":"levitating register" if id == "brahmadaitya" else "juggling silver fish"}
			actor.busy_until = now+7
			bureau.emit("folklore_action",{"actor":id,"action":actions[id].action})
