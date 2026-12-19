extends SceneTree
var bureau: Node
var failures: Array[String] = []
func check(value: bool,message: String) -> void:
	if not value:failures.append(message)
func until(predicate: Callable,seconds: float) -> bool:
	var deadline: float = bureau.clock+seconds
	while bureau.clock<deadline:
		await physics_frame
		if predicate.call():return true
	return false
func _initialize() -> void:call_deferred("run")
func travel(to: String,seconds: float=25) -> bool:
	bureau.walk_to(to)
	var okay := await until(func():return bureau.room == to and bureau.transition_to == "",seconds)
	if not okay:print("TRAVEL_DEBUG ",to," from ",bureau.room," player ",bureau.actors.nyara.position," stair route ",bureau.stair_route," route ",bureau.player_route)
	return okay
func run() -> void:
	Engine.time_scale = 6
	bureau = load("res://bureau.tscn").instantiate();root.add_child(bureau)
	await physics_frame
	bureau.entered = true;bureau.welcome_sent = true;bureau.cycle.next_start = 10000
	bureau.actors.nyara.position = Vector3(2.7,0,2.8)
	bureau.moving_keys = {"s":true}
	check(await until(func():return bureau.actors.nyara.position.z>10,6),"Nyara can walk onto the carriage road")
	bureau.moving_keys = {"w":true}
	check(await until(func():return bureau.actors.nyara.position.z<2.7,6),"Nyara can walk back over the former floor lip into Bhootnath Lane")
	bureau.moving_keys.clear()
	check(bureau.actors.nyara.position.y>-.05,"Street and lane share a level physics surface")
	check(await travel("reception"),"The road-to-reception route remains usable")
	for id: String in ["reception","main_hall","accounting","archive","directors_room","corridor","upper_hall","washroom"]:
		bureau.change_room(id)
		await physics_frame
		check(bureau.enclosure.indoor and not bureau.neighbourhood.visible,id+" is an enclosed room without the repeated street backdrop")
		check(bureau.enclosure.walls.size()>8,id+" has independently cut-away walls and a ceiling")
	bureau.change_room("corridor")
	bureau.actors.nyara.position = Vector3(-3.65,0,-2.5)
	check(await travel("upper_hall",32),"Nyara climbs both stair flights and crosses the raised upper-floor door")
	check(bureau.rooms[bureau.room].get("floor",1)==2,"The upper landing belongs to the upper floor")
	check(await travel("washroom"),"The washroom is reached through its actual landing door")
	bureau.actors.nyara.position = Vector3(-3.0,0,-.35)
	bureau.interact()
	check(bureau.water_until>bureau.clock,"The washroom tap can be used")
	check(await travel("upper_hall"),"The washroom has a usable return door")
	check(await travel("terrace"),"The terrace is connected to the upper landing")
	check(bureau.neighbourhood.visible and bureau.neighbourhood.position.y< -6,"The terrace overlooks the street below rather than putting the road inside the room")
	check(await travel("upper_hall"),"The terrace return door works")
	check(await travel("corridor"),"The upper landing leads back to the stairs")
	check(await until(func():return bureau.stair_route.is_empty() and bureau.actors.nyara.position.y<.15,15),"Nyara descends both flights to the corridor floor")
	check(await travel("accounting"),"The lower Accounts door remains usable beside the staircase")
	var seen: Dictionary = {}
	var deadline: float = bureau.clock+60
	while bureau.clock<deadline and seen.size()<2:
		await physics_frame
		for id: String in bureau.folklore.actions:seen[id] = true
	check(seen.has("brahmadaitya") and seen.has("mecho_bhoot"),"Both folklore ghosts perform visible prop actions")
	if failures.is_empty():print("PASS enclosed office, road return, two-flight stairs, upper landing, washroom, terrace and folklore actions")
	else:
		for message: String in failures:push_error(message)
	quit(0 if failures.is_empty() else 1)
