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
func run() -> void:
	Engine.time_scale = 8
	bureau = load("res://bureau.tscn").instantiate();root.add_child(bureau)
	await physics_frame
	bureau.entered = true;bureau.cycle.next_start = 10000
	check(bureau.neighbourhood.crowd.size()>=8,"Street background has animated pedestrians")
	check(bureau.nav.walkable("street",Vector3(12,0,7)),"The wider street is explorable")
	check(await until(func():return bureau.actors.udo.seating_state == "seated" and bureau.actors.kakkeshwar.seating_state == "seated",10),"Udo and Kakkeshwar reach and sit at their actual desks")
	bureau.change_room("corridor")
	var walls: Dictionary = {}
	for portal: Dictionary in bureau.rooms.corridor.portals:walls[roundi(portal.yaw*10)] = true
	check(walls.size()>=3,"Corridor doors occupy different sides")
	bureau.actors.nyara.position = Vector3(3.65,0,1.45)
	bureau.moving_keys = {"w":true}
	check(await until(func():return bureau.actors.nyara.position.y>1.55 and bureau.actors.nyara.position.z < -2.4,5),"Nyara climbs the stairs to the half landing")
	bureau.moving_keys.clear()
	await until(func():return false,0.5)
	check(bureau.actors.nyara.position.y>1.5 and bureau.actors.nyara.position.y<1.8,"The landing supports the standing player")
	print("STAIR_TOP ",bureau.actors.nyara.position)
	bureau.moving_keys = {"s":true}
	check(await until(func():return bureau.actors.nyara.position.y<0.1 and bureau.actors.nyara.position.z>1.2,6),"Nyara walks down safely")
	bureau.moving_keys.clear()
	bureau.change_room("side_lane")
	bureau.actors.nyara.position = bureau.seats.approach("lane_bench_guest")
	check(bureau.seats.request(bureau.actors.nyara,"lane_bench_guest",bureau.clock),"Lane bench can be reserved")
	check(await until(func():return bureau.actors.nyara.seating_state == "seated",4),"Nyara sits on the bench")
	check(not bureau.seats.request(bureau.actors.visitor,"lane_bench_guest",bureau.clock),"An occupied seat cannot be double-booked")
	bureau.seats.stand(bureau.actors.nyara,bureau.clock)
	check(await until(func():return bureau.actors.nyara.seat_id == "",3),"Nyara stands and releases the bench")
	bureau.change_room("reception")
	bureau.actors.nyara.position = bureau.seats.approach("reception_right")
	bureau.seats.request(bureau.actors.nyara,"reception_right",bureau.clock)
	check(await until(func():return bureau.actors.nyara.seating_state == "seated",4),"Reception chair supports sitting")
	bureau.seats.stand(bureau.actors.nyara,bureau.clock)
	await until(func():return bureau.actors.nyara.seat_id == "",3)
	bureau.change_room("tea_stall")
	bureau.actors.nyara.position = Vector3(-0.4,0,0.6)
	bureau.interact()
	check(bureau.tea_state == "serving","Haripada begins serving tea")
	check(await until(func():return bureau.tea_state == "ready",5),"Tea is handed to Nyara")
	check(bureau.actors.nyara.tea_cup.visible,"The player holds the actual tea cup")
	bureau.interact()
	check(await until(func():return bureau.tea_state == "idle",4),"Tea can be drunk")
	var initial: Dictionary = {}
	for id: String in ["udo","kakkeshwar","peon","visitor","clerk","brahmadaitya","mecho_bhoot"]:initial[id] = bureau.actors[id].position
	await until(func():return false,35)
	for id: String in initial:check(bureau.actors[id].position.distance_to(initial[id])>0.2 or bureau.actors[id].seating_state == "seated",id+" has a real routine rather than standing in a doorway")
	check(bureau.actors.archivist.room == "archive" and bureau.actors.archive_assistant.room == "archive","Both records staff inhabit the archive")
	check(await until(func():return bureau.actors.peon.seat_id == "reception_left" and bureau.actors.peon.seating_state == "seated",70),"An NPC uses the reception waiting chair")
	if failures.is_empty():print("PASS background, mixed corridor doors, stairs, bench/chair occupancy, tea service, moving staff and folklore spirits")
	else:
		print("DEBUG_PEON ",bureau.actors.peon.room," ",bureau.actors.peon.position," target ",bureau.actors.peon.target_room," ",bureau.actors.peon.target," seat ",bureau.actors.peon.seating_state," routine ",bureau.life.states.get("peon")," owners ",bureau.seats.owners)
		for message: String in failures:push_error(message)
	quit(0 if failures.is_empty() else 1)
